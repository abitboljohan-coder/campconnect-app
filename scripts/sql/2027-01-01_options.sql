-- Quatre options par camping (1/01/2027) : créneaux, services, arrivée, avis.
-- Toutes éteintes par défaut. Seule la direction (2027-01-01_direction.sql)
-- les allume ; une option éteinte est refusée ici aussi, pas seulement cachée.

create table public.options_camping (
  camping_id uuid primary key references public.campings(id) on delete cascade,
  creneaux boolean not null default false,
  services boolean not null default false,
  arrivee boolean not null default false,
  avis boolean not null default false
);

-- 1. Créneaux : terrain, salle, machine à laver. Un créneau = une famille.
create table public.lieux_reservables (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 60),
  detail text check (char_length(detail) <= 200),
  ouvre time not null default '09:00',
  ferme time not null default '21:00',
  duree smallint not null default 60 check (duree in (30, 60, 90, 120)),
  actif boolean not null default true,
  check (ferme > ouvre)
);
create index lieux_reservables_camping on public.lieux_reservables (camping_id);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  lieu_id uuid not null references public.lieux_reservables(id) on delete cascade,
  vacancier_id uuid not null references public.vacanciers(id) on delete cascade,
  jour date not null,
  heure time not null,
  fin time not null,
  pseudo text,
  emplacement text,
  unique (lieu_id, jour, heure)
);
create index reservations_camping_jour on public.reservations (camping_id, jour);
create index reservations_vacancier on public.reservations (vacancier_id);

-- 2. Services : départ tardif, gaz, lit bébé. Le gérant répond oui ou non.
create table public.services_proposes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 60),
  detail text check (char_length(detail) <= 200),
  prix_centimes integer check (prix_centimes between 0 and 100000),  -- vide : gratuit ou sur demande
  actif boolean not null default true
);
create index services_proposes_camping on public.services_proposes (camping_id);

-- Nom et prix recopiés, comme pour les commandes.
create table public.demandes_services (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  vacancier_id uuid not null references public.vacanciers(id) on delete cascade,
  service_id uuid references public.services_proposes(id) on delete set null,
  nom text not null,
  prix_centimes integer,
  message text check (char_length(message) <= 300),
  pseudo text,
  emplacement text,
  statut text not null default 'attente' check (statut in ('attente', 'oui', 'non')),
  reponse text check (char_length(reponse) <= 300)
);
create index demandes_services_camping on public.demandes_services (camping_id, statut);
create index demandes_services_vacancier on public.demandes_services (vacancier_id);
create index demandes_services_service on public.demandes_services (service_id);

-- 3. Arrivée : jour, heure et message pour l'accueil.
create table public.arrivees (
  vacancier_id uuid primary key references public.vacanciers(id) on delete cascade,
  camping_id uuid not null references public.campings(id) on delete cascade,
  jour date not null,
  heure time not null,
  personnes smallint check (personnes between 1 and 30),
  message text check (char_length(message) <= 300),
  pseudo text,
  emplacement text,
  maj timestamptz not null default now()
);
create index arrivees_camping_jour on public.arrivees (camping_id, jour);

-- 4. Avis de fin de séjour, lu par le gérant seul. Un profil supprimé laisse
-- sa note, sans nom ni emplacement.
create table public.avis_sejour (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  vacancier_id uuid unique references public.vacanciers(id) on delete set null,
  note smallint not null check (note between 1 and 5),
  texte text check (char_length(texte) <= 500),
  pseudo text,
  emplacement text
);
create index avis_sejour_camping on public.avis_sejour (camping_id, created_at);

alter table public.options_camping enable row level security;
alter table public.lieux_reservables enable row level security;
alter table public.reservations enable row level security;
alter table public.services_proposes enable row level security;
alter table public.demandes_services enable row level security;
alter table public.arrivees enable row level security;
alter table public.avis_sejour enable row level security;
revoke all on public.options_camping, public.lieux_reservables, public.reservations, public.services_proposes,
  public.demandes_services, public.arrivees, public.avis_sejour from anon, authenticated;

grant select on public.options_camping, public.reservations, public.demandes_services, public.arrivees, public.avis_sejour to authenticated;
grant select, insert, update, delete on public.lieux_reservables, public.services_proposes to authenticated;
-- Un vacancier n'écrit que par les fonctions plus bas ; il peut retirer sa ligne.
grant delete on public.reservations, public.demandes_services, public.arrivees, public.avis_sejour to authenticated;
grant update (statut, reponse) on public.demandes_services to authenticated;

create policy options_select on public.options_camping for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));

create policy lieux_select on public.lieux_reservables for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));
create policy lieux_insert on public.lieux_reservables for insert to authenticated
  with check (public.is_gerant(camping_id));
create policy lieux_update on public.lieux_reservables for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));
create policy lieux_delete on public.lieux_reservables for delete to authenticated
  using (public.is_gerant(camping_id));

create policy services_select on public.services_proposes for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));
create policy services_insert on public.services_proposes for insert to authenticated
  with check (public.is_gerant(camping_id));
create policy services_update on public.services_proposes for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));
create policy services_delete on public.services_proposes for delete to authenticated
  using (public.is_gerant(camping_id));

create policy reservations_select on public.reservations for select to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));
create policy reservations_delete on public.reservations for delete to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));

create policy demandes_select on public.demandes_services for select to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));
create policy demandes_update on public.demandes_services for update to authenticated
  using (public.is_gerant(camping_id)) with check (public.is_gerant(camping_id));
create policy demandes_delete on public.demandes_services for delete to authenticated
  using ((vacancier_id = (select public.my_vacancier_id()) and statut = 'attente') or public.is_gerant(camping_id));

create policy arrivees_select on public.arrivees for select to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));
create policy arrivees_delete on public.arrivees for delete to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));

create policy avis_sejour_select on public.avis_sejour for select to authenticated
  using (vacancier_id = (select public.my_vacancier_id()) or public.is_gerant(camping_id));
create policy avis_sejour_delete on public.avis_sejour for delete to authenticated
  using (public.is_gerant(camping_id));

-- Le vacancier qui agit, si l'option est allumée chez lui. Sinon, l'erreur.
create function public._vacancier_option(p_option text) returns public.vacanciers
language plpgsql stable security definer set search_path to 'public' as $$
declare v vacanciers%rowtype;
begin
  select * into v from vacanciers where id = my_vacancier_id();
  if v.id is null then raise exception 'profil'; end if;
  if v.banni then raise exception 'banni'; end if;
  if not exists (select 1 from options_camping o
                  where o.camping_id = v.camping_id and (to_jsonb(o) ->> p_option)::boolean) then
    raise exception 'option';
  end if;
  return v;
end $$;
revoke execute on function public._vacancier_option(text) from public, anon, authenticated;

create function public.reserver(p_lieu uuid, p_jour date, p_heure time) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v vacanciers%rowtype;
  l lieux_reservables%rowtype;
  paris timestamp := now() at time zone 'Europe/Paris';
  depuis integer;   -- minutes depuis l'ouverture
  f time;
begin
  v := _vacancier_option('creneaux');
  -- Verrou : deux familles ne prennent pas le même créneau.
  select * into l from lieux_reservables
   where id = p_lieu and camping_id = v.camping_id and actif for update;
  if l.id is null then raise exception 'lieu'; end if;
  if p_jour is null or p_heure is null then raise exception 'horaire'; end if;
  if p_jour + p_heure <= paris then raise exception 'passe'; end if;
  if p_jour > paris::date + 6 then raise exception 'horaire'; end if;
  if p_jour > v.date_depart then raise exception 'depart'; end if;
  depuis := extract(epoch from p_heure - l.ouvre) / 60;
  if depuis < 0 or depuis % l.duree <> 0
     or depuis + l.duree > extract(epoch from l.ferme - l.ouvre) / 60 then raise exception 'horaire'; end if;
  f := p_heure + l.duree * interval '1 minute';
  if exists (select 1 from reservations r where r.lieu_id = l.id and r.jour = p_jour
              and r.heure < f and r.fin > p_heure) then raise exception 'pris'; end if;
  if (select count(*) from reservations r where r.lieu_id = l.id and r.vacancier_id = v.id
       and r.jour + r.fin > paris) >= 2 then raise exception 'limite'; end if;
  insert into reservations (camping_id, lieu_id, vacancier_id, jour, heure, fin, pseudo, emplacement)
  values (v.camping_id, l.id, v.id, p_jour, p_heure, f, v.pseudo, v.emplacement);
  return jsonb_build_object('ok', true);
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erreur', sqlerrm);
  when unique_violation then return jsonb_build_object('ok', false, 'erreur', 'pris');
end $$;

-- Créneaux pris des sept jours : l'heure et « c'est moi », jamais qui d'autre.
create function public.creneaux_pris(p_lieu uuid)
returns table (jour date, heure time, fin time, a_moi boolean)
language sql stable security definer set search_path to 'public' as $$
  select r.jour, r.heure, r.fin, r.vacancier_id = my_vacancier_id()
    from reservations r
   where r.lieu_id = p_lieu and r.jour >= (now() at time zone 'Europe/Paris')::date
     and (r.camping_id = my_camping_id() or is_gerant(r.camping_id))
$$;

create function public.demander_service(p_service uuid, p_message text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v vacanciers%rowtype;
  s services_proposes%rowtype;
begin
  v := _vacancier_option('services');
  select * into s from services_proposes where id = p_service and camping_id = v.camping_id and actif;
  if s.id is null then raise exception 'service'; end if;
  if char_length(p_message) > 300 then raise exception 'invalide'; end if;
  perform pg_advisory_xact_lock(hashtext('demande' || v.id::text));
  if (select count(*) from demandes_services where vacancier_id = v.id and statut = 'attente') >= 5 then
    raise exception 'limite';
  end if;
  insert into demandes_services (camping_id, vacancier_id, service_id, nom, prix_centimes, message, pseudo, emplacement)
  values (v.camping_id, v.id, s.id, s.nom, s.prix_centimes, nullif(btrim(p_message), ''), v.pseudo, v.emplacement);
  return jsonb_build_object('ok', true);
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erreur', sqlerrm);
end $$;

create function public.declarer_arrivee(p_jour date, p_heure time, p_personnes integer, p_message text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v vacanciers%rowtype;
  auj date := (now() at time zone 'Europe/Paris')::date;
begin
  v := _vacancier_option('arrivee');
  if p_jour is null or p_heure is null or p_jour < auj or p_jour > auj + 365 then raise exception 'horaire'; end if;
  if p_jour > v.date_depart then raise exception 'depart'; end if;
  if p_personnes not between 1 and 30 or char_length(p_message) > 300 then raise exception 'invalide'; end if;
  insert into arrivees (vacancier_id, camping_id, jour, heure, personnes, message, pseudo, emplacement)
  values (v.id, v.camping_id, p_jour, p_heure, p_personnes, nullif(btrim(p_message), ''), v.pseudo, v.emplacement)
  on conflict (vacancier_id) do update set jour = excluded.jour, heure = excluded.heure, personnes = excluded.personnes,
    message = excluded.message, pseudo = excluded.pseudo, emplacement = excluded.emplacement, maj = now();
  return jsonb_build_object('ok', true);
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erreur', sqlerrm);
end $$;

create function public.donner_avis(p_note integer, p_texte text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v vacanciers%rowtype;
begin
  v := _vacancier_option('avis');
  if p_note is null or p_note not between 1 and 5 or char_length(p_texte) > 500 then raise exception 'invalide'; end if;
  insert into avis_sejour (camping_id, vacancier_id, note, texte, pseudo, emplacement)
  values (v.camping_id, v.id, p_note, nullif(btrim(p_texte), ''), v.pseudo, v.emplacement)
  on conflict (vacancier_id) do update set note = excluded.note, texte = excluded.texte, created_at = now();
  return jsonb_build_object('ok', true);
exception
  when raise_exception then return jsonb_build_object('ok', false, 'erreur', sqlerrm);
end $$;

revoke execute on function public.reserver(uuid, date, time), public.creneaux_pris(uuid), public.demander_service(uuid, text),
  public.declarer_arrivee(date, time, integer, text), public.donner_avis(integer, text) from public, anon;
grant execute on function public.reserver(uuid, date, time), public.creneaux_pris(uuid), public.demander_service(uuid, text),
  public.declarer_arrivee(date, time, integer, text), public.donner_avis(integer, text) to authenticated;

create function public.anonymiser_avis_sejour() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  update avis_sejour set pseudo = null, emplacement = null where vacancier_id = old.id;
  return old;
end $$;
revoke execute on function public.anonymiser_avis_sejour() from public, anon, authenticated;
create trigger avis_sejour_anonyme before delete on public.vacanciers
  for each row execute function public.anonymiser_avis_sejour();
