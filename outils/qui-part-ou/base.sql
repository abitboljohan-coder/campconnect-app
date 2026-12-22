-- « Qui part où ? » : test de demande côté vacanciers. NON APPLIQUÉ en production (attend l'accord de Johan).
-- Aucune table n'est lisible ni modifiable par l'API : tout passe par trois fonctions qui ne renvoient que des compteurs.
-- Sans lien avec les tables des campings clients (rien n'est rattaché à un camping_id).
begin;
create table public.departs_campings (cle text primary key, nom text not null, commune text not null, code_postal text not null);
create table public.departs (
  id bigint generated always as identity primary key,
  camping text not null references public.departs_campings(cle),
  semaine date not null check (extract(isodow from semaine) = 6 and semaine between '2027-04-03' and '2027-10-30'),
  ages smallint[] not null default '{}' check (ages <@ array[0,1,2,3,4]::smallint[] and cardinality(ages) <= 5),
  email text not null check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  jeton uuid not null default gen_random_uuid(),
  cree_le timestamptz not null default now(),
  unique (camping, semaine, email)
);
create index departs_jeton on public.departs (jeton);
create index departs_cree_le on public.departs (cree_le);
alter table public.departs_campings enable row level security;
alter table public.departs enable row level security;
revoke all on public.departs_campings, public.departs from public, anon, authenticated;

-- Combien de familles ? Le détail par âge n'apparaît qu'à partir de 3 familles, pour ne désigner personne.
create function public.departs_compter(p_camping text, p_semaine date, p_ages smallint[] default '{}')
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('familles', count(*),
    'memes_ages', case when count(*) >= 3 and cardinality(p_ages) between 1 and 5 then count(*) filter (where d.ages && p_ages) end)
  from public.departs d where d.camping = p_camping and d.semaine = p_semaine;
$$;

-- S'inscrire. La réponse est la même que l'adresse soit déjà inscrite ou non (on ne révèle pas qui est inscrit).
create function public.departs_inscrire(p_camping text, p_semaine date, p_ages smallint[], p_email text, p_majeur boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_jeton uuid; v_mail text := lower(btrim(coalesce(p_email, ''))); v_total bigint;
begin
  if p_majeur is not true then raise exception 'reserve_aux_adultes'; end if;
  if length(v_mail) > 254 or v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'email_invalide'; end if;
  if not exists (select 1 from public.departs_campings c where c.cle = p_camping) then raise exception 'camping_inconnu'; end if;
  if p_semaine is null or extract(isodow from p_semaine) <> 6 or p_semaine not between '2027-04-03' and '2027-10-30' then raise exception 'semaine_invalide'; end if;
  perform pg_advisory_xact_lock(727401);
  if (select count(*) from public.departs where cree_le > now() - interval '1 hour') >= 400
     or (select count(*) from public.departs where camping = p_camping and cree_le > now() - interval '1 hour') >= 40
     or (select count(*) from public.departs where email = v_mail) >= 10 then raise exception 'trop_de_demandes'; end if;
  insert into public.departs (camping, semaine, ages, email)
  values (p_camping, p_semaine, coalesce((select array_agg(distinct a order by a) from unnest(p_ages) a), '{}'), v_mail)
  on conflict (camping, semaine, email) do nothing returning jeton into v_jeton;
  select count(*) into v_total from public.departs where camping = p_camping and semaine = p_semaine;
  return jsonb_build_object('autres', v_total - 1, 'jeton', coalesce(v_jeton, gen_random_uuid()));
end $$;

-- Se retirer, avec le jeton gardé dans le navigateur.
create function public.departs_retirer(p_jeton uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.departs where jeton = p_jeton;
$$;
revoke all on function public.departs_compter(text, date, smallint[]), public.departs_inscrire(text, date, smallint[], text, boolean), public.departs_retirer(uuid) from public;
grant execute on function public.departs_compter(text, date, smallint[]), public.departs_inscrire(text, date, smallint[], text, boolean), public.departs_retirer(uuid) to anon, authenticated;
commit;
-- À la mise en ligne : effacer un mois après la semaine de séjour.
-- select cron.schedule('departs-menage', '20 3 * * *', $$delete from public.departs where semaine < current_date - 37$$);
