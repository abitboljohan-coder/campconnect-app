-- Jours sans pain et places par repas (30/12/2026). Complète 2026-12-30_commandes.sql.
alter table public.produits add column places integer
  check (places is null or (type = 'repas' and places between 1 and 2000));

-- Table à part : l'app lit campings avec « * », une colonne ajoutée sans droit
-- de lecture y casserait le chargement de toutes les versions installées.
create table public.reglages_commandes (
  camping_id uuid primary key references public.campings(id) on delete cascade,
  jours_sans_pain smallint[] not null default '{}'   -- 1 = lundi … 7 = dimanche
    check (jours_sans_pain <@ '{1,2,3,4,5,6,7}'::smallint[])
);
alter table public.reglages_commandes enable row level security;
revoke all on public.reglages_commandes from anon, authenticated;
grant select, insert, update on public.reglages_commandes to authenticated;
create policy reglages_select on public.reglages_commandes for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));
create policy reglages_insert on public.reglages_commandes for insert to authenticated
  with check (public.is_gerant(camping_id));
create policy reglages_update on public.reglages_commandes for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));

-- Places libres des repas à venir : un nombre, jamais qui a réservé.
create function public.places_restantes(p_camping_id uuid)
returns table (produit_id uuid, restantes integer)
language sql stable security definer set search_path to 'public' as $$
  select p.id, greatest(0, p.places - coalesce(sum(c.quantite), 0))::integer
    from produits p left join commandes c on c.produit_id = p.id and c.jour = p.jour
   where p.camping_id = p_camping_id and p.places is not null
     and p.jour > (now() at time zone 'Europe/Paris')::date
     and (p_camping_id = my_camping_id() or is_gerant(p_camping_id))
   group by p.id
$$;
revoke execute on function public.places_restantes(uuid) from public, anon;
grant execute on function public.places_restantes(uuid) to authenticated;

create or replace function public.commander(p_lignes jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v vacanciers%rowtype;
  p produits%rowtype;
  l jsonb;
  j date;
  q integer;
  fermes smallint[];
  deja integer;
  paris timestamp := now() at time zone 'Europe/Paris';
begin
  select * into v from vacanciers where id = my_vacancier_id();
  if v.id is null then return jsonb_build_object('ok', false, 'erreur', 'profil'); end if;
  if v.banni then return jsonb_build_object('ok', false, 'erreur', 'banni'); end if;
  if jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes) > 100 then
    return jsonb_build_object('ok', false, 'erreur', 'invalide');
  end if;

  select jours_sans_pain into fermes from reglages_commandes where camping_id = v.camping_id;

  -- Toujours dans le même ordre : deux commandes simultanées ne se bloquent pas.
  for l in select e from jsonb_array_elements(p_lignes) e order by e->>'produit_id' loop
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
    if q > 0 and p.type = 'pain' and extract(isodow from j) = any (fermes) then raise exception 'sans_pain'; end if;
    if p.places is not null and q > 0 then
      -- Verrou : les deux dernières places ne se vendent pas deux fois.
      perform 1 from produits where id = p.id for update;
      select coalesce(sum(quantite) filter (where vacancier_id = v.id), 0) into deja
        from commandes where produit_id = p.id and jour = j;
      -- Réduire sa réservation reste possible même si le gérant a baissé le nombre de places.
      if q > deja and q > p.places - (select coalesce(sum(quantite), 0) from commandes
           where produit_id = p.id and jour = j and vacancier_id is distinct from v.id) then
        raise exception 'complet';
      end if;
    end if;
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
