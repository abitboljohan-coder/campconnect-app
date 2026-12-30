-- Commande de pain et réservation de repas (30/12/2026). Pas de paiement dans
-- l'app : le gérant encaisse lui-même et marque la famille « encaissée ».
create table public.produits (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  type text not null check (type in ('pain', 'repas')),
  nom text not null check (char_length(btrim(nom)) between 1 and 60),
  detail text check (char_length(detail) <= 200),
  prix_centimes integer not null check (prix_centimes between 0 and 100000),
  heure_limite time not null default '20:00',   -- la veille, heure de Paris
  jour date,                                     -- repas : sa date
  actif boolean not null default true,
  check ((type = 'repas') = (jour is not null))
);
create index produits_camping on public.produits (camping_id);

-- Nom, prix, pseudo et emplacement sont recopiés : la note d'une famille ne
-- change pas quand un prix change, ni quand un profil disparaît sans payer.
create table public.commandes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  vacancier_id uuid references public.vacanciers(id) on delete set null,
  produit_id uuid references public.produits(id) on delete set null,
  jour date not null,
  quantite integer not null check (quantite between 1 and 50),
  nom text not null,
  prix_centimes integer not null,
  pseudo text,
  emplacement text,
  payee boolean not null default false,
  unique (vacancier_id, produit_id, jour)
);
create index commandes_camping_jour on public.commandes (camping_id, jour);
create index commandes_produit on public.commandes (produit_id);

alter table public.produits enable row level security;
alter table public.commandes enable row level security;
revoke all on public.produits, public.commandes from anon, authenticated;
grant select, insert, update, delete on public.produits to authenticated;
-- Une commande ne s'écrit que par commander() ; le gérant encaisse ou retire.
grant select, delete on public.commandes to authenticated;
grant update (payee) on public.commandes to authenticated;

create policy produits_select on public.produits for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));
create policy produits_insert on public.produits for insert to authenticated
  with check (public.is_gerant(camping_id));
create policy produits_update on public.produits for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));
create policy produits_delete on public.produits for delete to authenticated
  using (public.is_gerant(camping_id));

create policy commandes_select on public.commandes for select to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));
create policy commandes_update on public.commandes for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));
create policy commandes_delete on public.commandes for delete to authenticated
  using (public.is_gerant(camping_id));

-- p_lignes : [{ "produit_id": …, "jour": "AAAA-MM-JJ", "quantite": 0…50 }]
-- Quantité 0 : la ligne est annulée. Tout passe, ou rien.
create function public.commander(p_lignes jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v vacanciers%rowtype;
  p produits%rowtype;
  l jsonb;
  j date;
  q integer;
  paris timestamp := now() at time zone 'Europe/Paris';
begin
  select * into v from vacanciers where id = my_vacancier_id();
  if v.id is null then return jsonb_build_object('ok', false, 'erreur', 'profil'); end if;
  if v.banni then return jsonb_build_object('ok', false, 'erreur', 'banni'); end if;
  if jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes) > 100 then
    return jsonb_build_object('ok', false, 'erreur', 'invalide');
  end if;

  for l in select * from jsonb_array_elements(p_lignes) loop
    j := (l->>'jour')::date;
    q := (l->>'quantite')::integer;
    select * into p from produits
     where id = (l->>'produit_id')::uuid and camping_id = v.camping_id and actif;
    if p.id is null then raise exception 'produit'; end if;
    if q is null or q < 0 or q > 50 or j is null then raise exception 'invalide'; end if;
    if j <= paris::date or j > paris::date + 60
       or (p.type = 'repas' and j <> p.jour) then raise exception 'jour'; end if;
    if j = paris::date + 1 and paris::time >= p.heure_limite then raise exception 'trop_tard'; end if;
    if q > 0 and j > v.date_depart then raise exception 'depart'; end if;
    if exists (select 1 from commandes c where c.vacancier_id = v.id and c.produit_id = p.id
                and c.jour = j and c.payee) then raise exception 'payee'; end if;

    if q = 0 then
      delete from commandes where vacancier_id = v.id and produit_id = p.id and jour = j;
    else
      insert into commandes (camping_id, vacancier_id, produit_id, jour, quantite, nom, prix_centimes, pseudo, emplacement)
      values (v.camping_id, v.id, p.id, j, q, p.nom, p.prix_centimes, v.pseudo, v.emplacement)
      on conflict (vacancier_id, produit_id, jour) do update
        set quantite = excluded.quantite, nom = excluded.nom, prix_centimes = excluded.prix_centimes,
            pseudo = excluded.pseudo, emplacement = excluded.emplacement;
    end if;
  end loop;
  return jsonb_build_object('ok', true);
-- Le bloc annule toutes les lignes déjà écrites dès qu'une seule est refusée.
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erreur', sqlerrm);
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
    or numeric_value_out_of_range then
    return jsonb_build_object('ok', false, 'erreur', 'invalide');
end $$;
revoke execute on function public.commander(jsonb) from public, anon;
grant execute on function public.commander(jsonb) to authenticated;

-- Un compte supprimé emporte ses commandes réglées ; les autres restent dues.
create function public.nettoyer_commandes_reglees() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  delete from commandes where vacancier_id = old.id and payee;
  return old;
end $$;
revoke execute on function public.nettoyer_commandes_reglees() from public, anon, authenticated;
create trigger commandes_reglees before delete on public.vacanciers
  for each row execute function public.nettoyer_commandes_reglees();
