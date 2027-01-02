-- Pain et repas dans la démo Les Flots Bleus (demande de Johan, 2/01/2027).
-- Les prix sont ceux d'un camping fictif.
insert into public.produits (camping_id, type, nom, detail, prix_centimes, heure_limite, jour, places)
select c.id, v.* from public.campings c cross join (values
  ('pain',  'Baguette tradition', null, 130, time '20:00', null::date, null::int),
  ('pain',  'Croissant', null, 120, time '20:00', null, null),
  ('pain',  'Pain au chocolat', null, 140, time '20:00', null, null),
  ('pain',  'Pain de campagne', null, 290, time '20:00', null, null),
  ('repas', 'Paella géante', 'À 19 h 30, sur la terrasse', 1200, time '20:00', (now() at time zone 'Europe/Paris')::date + 3, 40),
  ('repas', 'Soirée pizza au feu de bois', 'À 19 h, près de la piscine', 950, time '20:00', (now() at time zone 'Europe/Paris')::date + 6, 30)
) v(type, nom, detail, prix, limite, jour, places)
where c.slug = 'les-flots-bleus' and not exists (select 1 from public.produits p where p.camping_id = c.id);

insert into public.commandes (camping_id, vacancier_id, produit_id, jour, quantite, nom, prix_centimes, pseudo, emplacement)
select p.camping_id, v.id, p.id, coalesce(p.jour, (now() at time zone 'Europe/Paris')::date + 1), x.q, p.nom, p.prix_centimes, v.pseudo, v.emplacement
from (values ('Julie', 'Croissant', 4), ('Julie', 'Baguette tradition', 1), ('Marc', 'Baguette tradition', 2), ('Marc', 'Paella géante', 2),
  ('Sophie', 'Pain au chocolat', 3), ('Sophie', 'Paella géante', 4), ('Léa', 'Croissant', 2), ('Karim', 'Pain de campagne', 1),
  ('Nadia', 'Soirée pizza au feu de bois', 5), ('Tom', 'Paella géante', 3), ('Tom', 'Baguette tradition', 1), ('Hugo', 'Croissant', 3)) x(pseudo, nom, q)
join public.campings c on c.slug = 'les-flots-bleus'
join public.vacanciers v on v.camping_id = c.id and v.user_id is null and v.pseudo = x.pseudo
join public.produits p on p.camping_id = c.id and p.nom = x.nom
on conflict do nothing;

-- Chaque nuit : un repas passé revient la semaine suivante, le même jour. Les
-- commandes des personnages suivent ; celles des testeurs s'effacent une fois
-- le jour passé, sinon « À encaisser » se remplirait d'essais.
create or replace function public.rafraichir_demo_commandes() returns void
language plpgsql security definer set search_path to 'public' as $$
declare
  cid uuid := (select id from campings where slug = 'les-flots-bleus');
  auj date := (now() at time zone 'Europe/Paris')::date;
begin
  if cid is null then return; end if;
  delete from commandes c using vacanciers v
   where c.camping_id = cid and v.id = c.vacancier_id and v.user_id is not null and c.jour < auj;
  update produits set jour = jour + 7 * ((auj - jour) / 7 + 1)
   where camping_id = cid and type = 'repas' and jour <= auj;
  update commandes c set jour = coalesce(p.jour, auj + 1)
    from produits p, vacanciers v
   where c.camping_id = cid and p.id = c.produit_id and v.id = c.vacancier_id and v.user_id is null
     and c.jour <> coalesce(p.jour, auj + 1);
end $$;
revoke execute on function public.rafraichir_demo_commandes() from public, anon, authenticated;
select cron.schedule('rafraichir-demo-commandes', '5 3 * * *', 'select public.rafraichir_demo_commandes()');
