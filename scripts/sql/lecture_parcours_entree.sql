-- LECTURE SEULE. Où s'arrêtent les visiteurs, semaine par semaine, sur 60 jours.
-- Aucun traceur dans l'app (les fiches des stores déclarent « aucune donnée d'analyse ») : tout se déduit de
-- l'existant. ouvertures = première ouverture sur un appareil ; entres = profil créé (démo ou camping) ;
-- actifs = a rejoint un groupe. Robots et tests automatiques écartés d'après le navigateur annoncé.
with u as (
  select u.id, u.created_at,
         (select s.user_agent from auth.sessions s where s.user_id = u.id order by s.created_at limit 1) as ua
  from auth.users u
  where u.is_anonymous and u.created_at > now() - interval '60 days'
), c as (
  select u.*, case
    when ua is null then 'inconnu'
    when ua ~* 'bot|spider|crawl|headless|webindexer|sdk_gphone|X11; Linux' then 'robot'
    when ua like '%; wv)%' then 'app Android'
    when ua ~ 'iPhone|iPad' and ua !~ 'Safari' then 'app iPhone'
    else 'web' end as origine
  from u
)
select to_char(date_trunc('week', c.created_at), 'YYYY-MM-DD') as semaine, origine,
       count(*) as ouvertures,
       count(*) filter (where exists (select 1 from public.vacanciers v where v.user_id = c.id)) as entres,
       count(*) filter (where exists (
         select 1 from public.vacanciers v join public.membres_groupes m on m.vacancier_id = v.id
         where v.user_id = c.id)) as actifs
from c where origine <> 'robot'
group by 1, 2 order by 1 desc, 2;
