-- Suivi interne des campings par CampConnect (outils/mes-campings).
-- Aucun accès depuis l'app : RLS sans politique et aucun droit accordé.
-- Appliqué le 1/01/2027.
create table public.suivi_campings (
  camping_id uuid primary key references public.campings(id) on delete cascade,
  statut text not null default 'demo' check (statut in ('demo', 'apercu', 'essai', 'client', 'arrete')),
  formule text not null default 'base' check (formule in ('base', 'commandes')),
  note text not null default '' check (char_length(note) <= 2000),
  maj timestamptz not null default now()
);
alter table public.suivi_campings enable row level security;
revoke all on public.suivi_campings from anon, authenticated;
