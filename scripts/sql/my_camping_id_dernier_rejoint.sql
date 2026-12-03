-- my_camping_id() : le camping rejoint EN DERNIER, pas le profil créé en dernier (30/11/2026).
-- Un compte présent dans plusieurs campings (démos) rejoignait un camping où il avait déjà
-- un profil : rejoindre_camping met à jour la ligne (cgu_acceptees_at = now()) sans en créer,
-- donc my_camping_id restait sur l'ancien camping et les RLS masquaient groupes, messages…
-- L'app affichait « Aucun groupe pour ce camping ». Toujours un seul camping lisible : aucun
-- accès en plus, seul le choix du camping courant suit la dernière action de l'utilisateur.
CREATE OR REPLACE FUNCTION public.my_camping_id()
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select camping_id from vacanciers where user_id = (select auth.uid())
   order by coalesce(cgu_acceptees_at, created_at) desc, created_at desc, id desc limit 1
$function$;
