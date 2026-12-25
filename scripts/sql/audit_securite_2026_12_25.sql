-- Audit de sécurité du 25 décembre 2026. Appliqué le jour même (migration audit_securite_2026_12_25).

-- 1. Exclusion contournable (prouvé) : my_camping_id() suivait la dernière entrée dans un camping, mais
--    my_vacancier_id() et est_banni() suivaient le dernier profil créé. Une personne exclue d'un camping,
--    avec un second profil ailleurs, pouvait donc continuer d'y publier. Les trois suivent le même profil.
create or replace function public.my_vacancier_id() returns uuid
language sql stable security definer set search_path to 'public' as $$
  select id from vacanciers where user_id = (select auth.uid())
   order by coalesce(cgu_acceptees_at, created_at) desc, created_at desc, id desc limit 1
$$;

create or replace function public.est_banni() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select banni from vacanciers where user_id = (select auth.uid())
                    order by coalesce(cgu_acceptees_at, created_at) desc, created_at desc, id desc limit 1), false)
$$;

-- 2. Une annonce modifiée par son auteur reste dans son camping.
alter policy ann_update on public.annonces
  with check ((vacancier_id = my_vacancier_id() and camping_id = my_camping_id() and not est_banni())
              or is_gerant(camping_id));

-- 3. Un profil ne change pas de compte : un gérant ne peut pas attribuer un profil à quelqu'un d'autre.
create or replace function public.figer_camping_vacancier() returns trigger
language plpgsql set search_path to '' as $$
begin
if current_user in ('anon', 'authenticated') then
  if new.camping_id is distinct from old.camping_id then
    raise exception 'Un profil vacancier ne change pas de camping' using errcode = '42501';
  end if;
  if new.user_id is distinct from old.user_id then
    raise exception 'Un profil vacancier ne change pas de compte' using errcode = '42501';
  end if;
end if;
return new;
end $$;

-- 4. Droits inutiles retirés (la RLS les bloquait déjà : seconde barrière).
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on public.campings, public.gerants, public.demo_prospects from anon;
revoke insert, update, delete on public.demo_prospects from authenticated;
revoke select, update, delete on public.candidatures from authenticated;
