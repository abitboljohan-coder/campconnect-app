-- Compteur de visites de campconnect.fr, sans cookie ni identifiant.
-- Seulement des totaux par jour : aucune ligne ne correspond à une personne.
-- genre : page (vue), source (arrivée sur le site, donc une visite), action (clic clé).
create table if not exists public.compteur_site (
  jour  date not null default (now() at time zone 'Europe/Paris')::date,
  genre text not null check (genre in ('page', 'source', 'action')),
  nom   text not null,
  n     integer not null default 0,
  primary key (jour, genre, nom)
);
alter table public.compteur_site enable row level security;   -- aucune politique : lecture par la direction via SQL seulement
revoke all on public.compteur_site from anon, authenticated;

create or replace function public.compter_site(p_page text default null, p_source text default null, p_action text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare j date := (now() at time zone 'Europe/Paris')::date; x record;
begin
  for x in select * from (values ('page', p_page), ('source', p_source), ('action', p_action)) v(genre, nom) where nom is not null loop
    -- Valeurs attendues seulement : la fonction est publique, elle ne doit pas servir à stocker n'importe quoi.
    continue when x.genre = 'page'   and x.nom !~ '^/[a-z0-9/._-]{0,80}$';
    continue when x.genre = 'source' and x.nom not in ('direct', 'google', 'autre moteur', 'ia', 'reseaux', 'app', 'autre site');
    continue when x.genre = 'action' and x.nom !~ '^[a-z0-9_]{3,40}$';
    continue when not exists (select 1 from public.compteur_site c where c.jour = j and c.genre = x.genre and c.nom = x.nom)
              and (select count(*) from public.compteur_site c where c.jour = j) >= 200;
    insert into public.compteur_site as c (jour, genre, nom, n) values (j, x.genre, x.nom, 1)
    on conflict (jour, genre, nom) do update set n = c.n + 1;
  end loop;
end $$;
revoke all on function public.compter_site(text, text, text) from public;
grant execute on function public.compter_site(text, text, text) to anon, authenticated;
