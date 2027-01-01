-- Direction (1/01/2027) : le compte de CampConnect gère tous les campings depuis
-- app.campconnect.fr/direction.
--
-- CE QUE ÇA OUVRE : is_gerant() répond oui à ce compte pour chaque camping. Il
-- lit et modifie donc tout ce qu'un gérant lit et modifie chez lui. Deux verrous :
-- être dans la table fondateurs, que l'app ne peut ni lire ni écrire, et s'être
-- connecté avec le code à 6 chiffres (session « aal2 »). Le mot de passe seul ne
-- suffit pas.

create table public.fondateurs (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.fondateurs enable row level security;
revoke all on public.fondateurs from anon, authenticated;

create function public.est_fondateur() returns boolean
language sql stable security definer set search_path to '' as $$
  select coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
     and exists (select 1 from public.fondateurs where user_id = (select auth.uid()))
$$;
revoke execute on function public.est_fondateur() from public, anon;
grant execute on function public.est_fondateur() to authenticated;

-- Pour l'écran de connexion : 'oui', 'code' (il manque le code) ou 'non'.
create function public.direction_acces() returns text
language sql stable security definer set search_path to '' as $$
  select case when not exists (select 1 from public.fondateurs where user_id = (select auth.uid())) then 'non'
              when public.est_fondateur() then 'oui' else 'code' end
$$;
revoke execute on function public.direction_acces() from public, anon;
grant execute on function public.direction_acces() to authenticated;

create or replace function public.is_gerant(cid uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from gerants
    where user_id = (select auth.uid()) and camping_id = cid
  ) or est_fondateur();
$$;

-- Plans et photos : même ouverture, dans ce seul dossier de fichiers.
create policy "direction camping-assets" on storage.objects for all to authenticated
  using (bucket_id = 'camping-assets' and public.est_fondateur())
  with check (bucket_id = 'camping-assets' and public.est_fondateur());

-- Demandes reçues par le site. Personne d'autre ne les lit.
grant select, delete on public.candidatures to authenticated;
create policy cand_direction_select on public.candidatures for select to authenticated using (public.est_fondateur());
create policy cand_direction_delete on public.candidatures for delete to authenticated using (public.est_fondateur());

create function public._exiger_fondateur() returns void
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not est_fondateur() then raise exception 'Réservé à la direction' using errcode = '42501'; end if;
end $$;
revoke execute on function public._exiger_fondateur() from public, anon, authenticated;

create function public.direction_campings() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare auj date := (now() at time zone 'Europe/Paris')::date;
begin
  perform _exiger_fondateur();
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.nom), '[]') from (
    select c.id, c.slug, c.nom, c.couleur_principale, c.logo_url, c.created_at,
      coalesce(s.statut, 'demo') statut, coalesce(s.formule, 'base') formule, coalesce(s.note, '') note,
      jsonb_build_object('creneaux', coalesce(o.creneaux, false), 'services', coalesce(o.services, false),
        'arrivee', coalesce(o.arrivee, false), 'avis', coalesce(o.avis, false)) options,
      coalesce(c.carte_config -> 'acces_libre' = 'true', false) acces_libre,
      coalesce(c.carte_config -> 'masque_liste' = 'true', false) masque_liste,
      coalesce(jsonb_array_length(case when jsonb_typeof(c.carte_config -> 'pins') = 'array' then c.carte_config -> 'pins' end), 0) pins,
      coalesce(jsonb_array_length(case when jsonb_typeof(c.infos) = 'array' then c.infos end), 0) infos,
      exists (select 1 from demo_prospects d where d.camping_id = c.id) auto,
      exists (select 1 from demo_ancre d where d.camping_id = c.id) auto_nuit,
      (select coalesce(jsonb_agg(jsonb_build_object('user_id', g.user_id, 'email', coalesce(u.email, g.email),
          'vu', u.last_sign_in_at) order by g.created_at), '[]')
         from gerants g left join auth.users u on u.id = g.user_id where g.camping_id = c.id) gerants,
      (select count(*) from vacanciers v where v.camping_id = c.id and v.user_id is not null) vrais,
      (select count(*) from vacanciers v where v.camping_id = c.id and v.user_id is null) faux,
      (select max(v.created_at) from vacanciers v where v.camping_id = c.id and v.user_id is not null) dernier,
      (select count(*) from push_tokens p where p.camping_id = c.id) telephones,
      (select coalesce(jsonb_agg(jsonb_build_object('heure', g.heure, 'created_at', g.created_at)), '[]')
         from groupes g where g.camping_id = c.id and g.actif) groupes,
      (select count(*) from animations a where a.camping_id = c.id and a.publiee is not false
          and coalesce(a.fin, a.debut) > now()) animations,
      (select count(*) from signalements g where g.camping_id = c.id and g.statut = 'nouveau') signalements,
      (select count(*) from demandes_services d where d.camping_id = c.id and d.statut = 'attente') demandes,
      (select count(*) from produits p where p.camping_id = c.id and p.actif and (p.type = 'pain' or p.jour > auj)) produits,
      (select coalesce(sum(m.quantite), 0) from commandes m where m.camping_id = c.id and m.jour > auj) commandes,
      (select coalesce(sum(m.quantite * m.prix_centimes), 0) from commandes m where m.camping_id = c.id and not m.payee) a_encaisser,
      (select round(avg(a.note), 1) from avis_sejour a where a.camping_id = c.id) note_moyenne
    from campings c
    left join suivi_campings s on s.camping_id = c.id
    left join options_camping o on o.camping_id = c.id) x);
end $$;

-- p : seulement ce qui change, parmi statut, formule, note, creneaux, services,
-- arrivee, avis, acces_libre, masque_liste, auto.
create function public.direction_regler(p_camping uuid, p jsonb) returns void
language plpgsql security definer set search_path to 'public' as $$
declare cle text;
begin
  perform _exiger_fondateur();
  if not exists (select 1 from campings where id = p_camping) then raise exception 'Camping introuvable'; end if;
  insert into suivi_campings (camping_id) values (p_camping) on conflict do nothing;
  update suivi_campings set statut = coalesce(p ->> 'statut', statut), formule = coalesce(p ->> 'formule', formule),
    note = coalesce(p ->> 'note', note), maj = now() where camping_id = p_camping;
  insert into options_camping (camping_id) values (p_camping) on conflict do nothing;
  update options_camping set creneaux = coalesce((p ->> 'creneaux')::boolean, creneaux),
    services = coalesce((p ->> 'services')::boolean, services),
    arrivee = coalesce((p ->> 'arrivee')::boolean, arrivee),
    avis = coalesce((p ->> 'avis')::boolean, avis) where camping_id = p_camping;
  foreach cle in array array['acces_libre', 'masque_liste'] loop
    if p ? cle then
      update campings set carte_config = coalesce(carte_config, '{}') || jsonb_build_object(cle, (p ->> cle)::boolean)
       where id = p_camping;
    end if;
  end loop;
  if (p ->> 'auto')::boolean then insert into demo_prospects values (p_camping) on conflict do nothing;
  elsif p ? 'auto' then delete from demo_prospects where camping_id = p_camping; end if;
end $$;

-- p : nom, slug, couleur, statut, formule, modele (camping dont on recopie les
-- infos pratiques et, avec demo = true, les faux vacanciers, groupes, messages
-- et animations).
create function public.direction_creer(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  n uuid;
  m uuid := (p ->> 'modele')::uuid;
  nom_ text := btrim(p ->> 'nom');
  slug_ text := p ->> 'slug';
  couleur_ text := p ->> 'couleur';
  avec_demo boolean := coalesce((p ->> 'demo')::boolean, false);
  noms jsonb := '{}';   -- ancien id → nouvel id
  r record;
  i uuid;
begin
  perform _exiger_fondateur();
  if coalesce(char_length(nom_), 0) not between 2 and 80 then return jsonb_build_object('ok', false, 'erreur', 'Nom trop court ou trop long.'); end if;
  if slug_ is null or slug_ !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(slug_) > 40 then
    return jsonb_build_object('ok', false, 'erreur', 'Adresse : lettres sans accent, chiffres et tirets.'); end if;
  if couleur_ !~ '^#[0-9a-fA-F]{6}$' then return jsonb_build_object('ok', false, 'erreur', 'Couleur invalide.'); end if;
  if exists (select 1 from campings where slug = slug_) then
    return jsonb_build_object('ok', false, 'erreur', 'Cette adresse est déjà prise.'); end if;

  insert into campings (nom, slug, couleur_principale, infos, carte_config)
  values (nom_, slug_, couleur_, (select infos from campings where id = m),
          jsonb_build_object('acces_libre', avec_demo, 'masque_liste', true))
  returning id into n;
  insert into suivi_campings (camping_id, statut, formule)
  values (n, coalesce(p ->> 'statut', 'apercu'), coalesce(p ->> 'formule', 'base'));
  insert into options_camping (camping_id) values (n);

  if avec_demo and m is not null then
    for r in select * from vacanciers where camping_id = m and user_id is null loop
      insert into vacanciers (camping_id, device_id, pseudo, avatar_emoji, emplacement, tranche_age, avec, interests, date_depart)
      values (n, 'demo-' || gen_random_uuid(), r.pseudo, r.avatar_emoji, r.emplacement, r.tranche_age, r.avec, r.interests, r.date_depart)
      returning id into i;
      noms := noms || jsonb_build_object(r.id::text, i);
    end loop;
    for r in select g.* from groupes g left join vacanciers v on v.id = g.createur_id
              where g.camping_id = m and g.actif and v.user_id is null loop
      insert into groupes (created_at, camping_id, titre, emoji, lieu, heure, actif, createur_id, max_membres)
      values (r.created_at, n, r.titre, r.emoji, r.lieu, r.heure, true, (noms ->> r.createur_id::text)::uuid, r.max_membres)
      returning id into i;
      insert into membres_groupes (groupe_id, vacancier_id)
      select i, (noms ->> b.vacancier_id::text)::uuid from membres_groupes b
       where b.groupe_id = r.id and noms ? b.vacancier_id::text;
      insert into messages (created_at, groupe_id, auteur_id, contenu)
      select b.created_at, i, (noms ->> b.auteur_id::text)::uuid, b.contenu from messages b
       where b.groupe_id = r.id and noms ? b.auteur_id::text;
    end loop;
    insert into animations (camping_id, titre, emoji, description, lieu, debut, fin, places_max, publiee)
    select n, titre, emoji, description, lieu, debut, fin, places_max, publiee from animations where camping_id = m;
    insert into demo_prospects values (n);
    perform rafraichir_demos_prospects();
  end if;
  return jsonb_build_object('ok', true, 'id', n, 'slug', slug_);
end $$;

-- Un vrai camping commence : les personnages partent, avec leurs groupes.
create function public.direction_vider_demo(p_camping uuid) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare g integer; v integer;
begin
  perform _exiger_fondateur();
  if exists (select 1 from demo_ancre where camping_id = p_camping) then raise exception 'Ce camping est la démo principale.'; end if;
  delete from demo_prospects where camping_id = p_camping;
  delete from groupes x where x.camping_id = p_camping
    and not exists (select 1 from vacanciers c where c.id = x.createur_id and c.user_id is not null);
  get diagnostics g = row_count;
  delete from vacanciers where camping_id = p_camping and user_id is null;
  get diagnostics v = row_count;
  return jsonb_build_object('groupes', g, 'vacanciers', v);
end $$;

-- Deux gestes : d'abord le statut « Arrêté », puis l'adresse retapée.
create function public.direction_supprimer(p_camping uuid, p_slug text) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  perform _exiger_fondateur();
  if exists (select 1 from demo_ancre where camping_id = p_camping) then raise exception 'Ce camping est la démo principale.'; end if;
  delete from campings c using suivi_campings s
   where c.id = p_camping and s.camping_id = c.id and s.statut = 'arrete' and c.slug = p_slug;
  if not found then raise exception 'Mettre d’abord le camping en « Arrêté », puis retaper son adresse.'; end if;
end $$;

-- Comptes créés depuis l'app sans camping au bout : des gérants à rappeler.
create function public.direction_comptes_sans_camping() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
begin
  perform _exiger_fondateur();
  return (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'cree', u.created_at,
      'confirme', u.email_confirmed_at is not null, 'camping', u.raw_user_meta_data ->> 'nom_camping') order by u.created_at desc), '[]')
    from auth.users u where u.email is not null
      and not exists (select 1 from gerants g where g.user_id = u.id)
      and not exists (select 1 from fondateurs f where f.user_id = u.id));
end $$;

-- Réservée à la fonction direction-comptes (clé de service), jamais à l'app.
create function public.direction_trouver_compte(p_email text) returns jsonb
language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', u.id,
      'camping_id', (select g.camping_id from gerants g where g.user_id = u.id),
      'fondateur', exists (select 1 from fondateurs f where f.user_id = u.id))
    from auth.users u where lower(u.email) = lower(p_email) limit 1
$$;
revoke execute on function public.direction_trouver_compte(text) from public, anon, authenticated;
grant execute on function public.direction_trouver_compte(text) to service_role;

revoke execute on function public.direction_campings(), public.direction_regler(uuid, jsonb), public.direction_creer(jsonb),
  public.direction_vider_demo(uuid), public.direction_supprimer(uuid, text), public.direction_comptes_sans_camping() from public, anon;
grant execute on function public.direction_campings(), public.direction_regler(uuid, jsonb), public.direction_creer(jsonb),
  public.direction_vider_demo(uuid), public.direction_supprimer(uuid, text), public.direction_comptes_sans_camping() to authenticated;
