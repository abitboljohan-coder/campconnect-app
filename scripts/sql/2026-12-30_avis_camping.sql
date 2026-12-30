-- Message du gérant à tous les vacanciers (appliqué en production le 30/12/2026).
-- Un INSERT déclenche send-push ; l'accueil des vacanciers l'affiche 24 h.
create table public.avis_camping (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camping_id uuid not null references public.campings(id) on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 200)
);
create index avis_camping_recents on public.avis_camping (camping_id, created_at desc);

alter table public.avis_camping enable row level security;
revoke all on public.avis_camping from anon, authenticated;
grant select, delete on public.avis_camping to authenticated;
-- La date n'est pas inscriptible : elle porte la limite quotidienne.
grant insert (camping_id, texte) on public.avis_camping to authenticated;

create policy avis_select on public.avis_camping for select to authenticated
  using (camping_id = (select public.my_camping_id()) or public.is_gerant(camping_id));
create policy avis_insert on public.avis_camping for insert to authenticated
  with check (public.is_gerant(camping_id));
create policy avis_delete on public.avis_camping for delete to authenticated
  using (public.is_gerant(camping_id));

-- Chaque avis fait sonner tous les téléphones du camping : 5 par 24 h au plus.
create function public.limiter_avis_camping() returns trigger
language plpgsql set search_path to 'public' as $$
begin
  perform pg_advisory_xact_lock(hashtext('avis' || new.camping_id::text));
  if (select count(*) from avis_camping
       where camping_id = new.camping_id and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'limite_avis' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.limiter_avis_camping() from public, anon, authenticated;

create trigger avis_limite before insert on public.avis_camping
  for each row execute function public.limiter_avis_camping();
create trigger push_sur_avis after insert on public.avis_camping
  for each row execute function public.notifier_push();
