# Prospection : brouillons Infomaniak

Les deux scripts créent des **brouillons** dans la boîte contact@campconnect.fr par le
scénario Make 9909743. Ils n'envoient rien : Johan relit et envoie lui-même.

- `brouillons_du_jour.py MMJJ AAAA-MM-JJ` : premier mail des campings ajoutés le matin
  (fiches exportées du fichier de prospects dans `crm-MMJJ/prospects/`).
- `relances_du_jour.py AAAA-MM-JJ <prospects> <relances> [5] [--essai]` : relance J+4
  (« en une phrase ») puis mail de clôture J+15, 5 par jour au maximum. L'état est gardé
  dans la collection `relances` du fichier de prospects. `--essai` affiche sans rien créer.

La clé et l'URL du webhook ne sont **jamais** dans le dépôt : elles sont lues dans
`cle-brouillon.txt` et `hook-brouillon.txt` à côté du script (ou dans les fichiers
désignés par `CLE_BROUILLON_FICHIER` et `HOOK_BROUILLON_FICHIER`). Si elles sont perdues,
les reprendre dans le scénario Make 9909743 (filtre du module 2 et adresse du webhook).

## Lire la boîte contact@campconnect.fr (depuis le 22/12/2026)

`releve_boite.py AAAA-MM-JJ [jours]` lit la boîte par le scénario Make 9909743, sans PC ni navigateur. Rien n'est
marqué comme lu, rien n'est envoyé. Il écrit `boite/envoyes.json`, obligatoire avant `relances_du_jour.py` : une
relance ne part que si le mail précédent figure vraiment dans « Envoyés ».

- Clé de lecture : `cle-lecture.txt`, hors dépôt (filtre du module « Lire la boîte » du scénario).
- Brouillon avec pièce jointe : ajouter les champs `pj_nom` et `pj` (fichier en base64) à l'appel habituel.
- Corbeille : `action=corbeille` + `id`, uniquement pour un brouillon (récupérable dans la corbeille).
- L'envoi n'est pas branché : il faudrait une connexion SMTP dans Make et l'accord de Johan.

## Envoyer les brouillons (accord de Johan du 22/12/2026)

`envoyer_du_jour.py AAAA-MM-JJ <prospects> [nombre] [--affiches] [--essai]` envoie des brouillons existants par le même
scénario Make (route « Brouillon à envoyer », clé d'envoi séparée, fichier `cle-envoi.txt` hors dépôt). Le mail part de
contact@campconnect.fr, va dans « Envoyés », et le brouillon passe à la corbeille.

- Seulement les premiers mails, à partir du 5/01/2027, en semaine, 15 par jour au plus. Remplacé depuis le 25/12/2026 par `envoyer_relances.py --premiers` (4 fois moins cher en opérations Make), sauf pour les mails avec affiche.
- Écartés : refus et STOP, camping qui a déjà écrit, adresse déjà contactée, brouillons « Re: » de Johan, vœux périmés.
- Relances, « Je clos le sujet » et réponses restent en brouillon : l'accord ne les couvre pas.
- `--affiches` : seulement les textes validés par Johan (collection « envois_2027_01_05 » du CRM, copiée dans `envois-0105/`). Texte différent ou absent : rien ne part, le camping est listé dans « MANQUANTS ».
- Le site « www.campconnect.fr » est ajouté sous le téléphone à l'envoi (champ `site=oui`, module 10 du scénario Make), sauf pour les mails avec affiche.
- Lancer `releve_boite.py` le matin même, puis `--essai` avant chaque envoi réel. Pour tout arrêter : « stop les envois ».

## Relances envoyées (accord de Johan du 23/12/2026)

`envoyer_relances.py AAAA-MM-JJ <dossier prospects> [nombre] [--essai]` envoie UNE relance (4 jours ou plus après le premier mail) aux campings sans réponse, à partir du 11/01/2027. Un seul appel Make par lot : 2 opérations + 1 par mail (route « Lot de relances »). 25 mails par appel au plus. Lancer `releve_boite.py` le matin même, avant.

## Volume (accord de Johan du 25/12/2026 : « je veux envoyer le plus possible »)

`envoyer_relances.py … --premiers` envoie les premiers mails en lot depuis les fiches du CRM : même texte que les brouillons
(180 sur 180 comparés identiques le 25/12/2026). Repreneurs d'abord, puis petits campings. Montée : 10 par jour (6–8/01), 15 (11–15/01),
20 (18–22/01), 25 dès le 25/01, relances comprises. Freins : plus de 2 échecs de remise, un rejet pour spam, test du lundi dans les
spams, ou moins de 150 opérations Make → aucun envoi. Les brouillons d'origine restent dans « Brouillons » : ne pas les envoyer à la main.

`releve_boite.py AAAA-MM-JJ --alerte` : lecture rapide de la boîte de réception (4 opérations), l'après-midi et le soir.

## Repreneurs (chaque lundi)

`repreneurs.py AAAA-MM-JJ [jours] [liste.csv]` lit les ventes de campings au BODACC et retrouve site et emplacements dans la liste officielle
(https://data.classement.atout-france.fr/static/exportHebergementsClasses/hebergements_classes.csv, à copier dans `atout/h.csv`).
Trier à la main : garages, chaînes, communes et simples changements de société. Email lu sur le site du camping, jamais deviné.

## Kit du oui

`affiche.py` : affiche A4 au nom du camping. Marche à suivre complète : `docs/KIT_OUI.md`.

## Offices de tourisme et syndicats (accord du 25/12/2026)

`envoyer_partenaires.py AAAA-MM-JJ <dossier> [--essai]` : 10 mails de présentation au plus, à partir du 5/01/2027, textes lus dans la collection privée « partenaires » du fichier de prospects. Aucune relance ni réponse sans nouvel accord.

Le tri de la réserve (sites lus le 25/12/2026) est dans la collection privée « tri_reserve » : `pret` = une soirée vérifiée sur leur site, fiche encore à écrire.
