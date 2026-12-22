# Studio vidéo « gérants » : brief de Johan (22/12/2026)

Quand Johan dit « fais une vidéo » : livrer directement un MP4 (1080x1920, 30 i/s, **12 à 15 s**, avec le son), une légende et 5 hashtags. Choisir le concept seul, sans question. Dire s'il faut cocher « Contenu généré par IA ».

Cible : gérants de camping. Ton : drôle, humain, jamais corporate.

## Ce qui marche (nos chiffres TikTok et Instagram, relevés du 25/10 au 13/12/2026)
- On nous regarde **2 à 3,5 s**, et moins de 1 % vont au bout : viser 12 à 15 s, une seule idée, un seul gag.
- Meilleures vues : histoires et situations avec personnages (« Julien rencontre Thomas » 1 050, « tu connais personne » 804, « votre affiche de 9 h » 784, GTA 703).
- L'humour retient plus longtemps (3,5 s contre 2,1 s).
- Moins bien : listes et numéros (5 types de vacanciers, swipe : environ 300). Éviter la structure « 4 points ».
- Première image : la situation en grand et le texte complet, sans logo ni titre animé.
- La chute avant la moitié ; l'app en un seul plan ; la question finale reprend le gag.
- 28 % des vues récentes viennent de la recherche (« camping 2027 », « camping idee 2027 ») : mettre « camping 2027 » dans la légende.
- Mesurer chaque dimanche (temps moyen, % vus en entier) et corriger cette liste. Petits volumes : ce sont des pistes, pas des preuves.

## Variété
Changer à chaque fois le format, le décor et le type d'accroche. Imaginer 5 concepts, garder la meilleure accroche, tenir compte de la saison et des tendances.

**Déjà faits, à ne pas refaire :** trouve le gérant, tu préfères, histoire de Léo, 5 types de vacanciers, swipe ton camping, ce qui nous manque, red/green flags, jeu vidéo, GTA, lettre au Père Noël, gérant en hiver, 1997 vs 2027, horoscope 2027 (22/12/2026), **documentaire animalier « fait le mort » (22/12/2026)**, le n°5 de la famille, sonnettes d'accueil, bonnes résolutions, et les 5 histoires muettes du 22/12/2026 : papa seul à la plage (« Encore 5 minutes »), ballon envoyé « Exprès », dispute des piquets, les deux chaises de Mamie, « Quatre bonjours ».

**Histoires muettes (12 s, sans piste audio, coupes sur 120 BPM) :** une histoire = un fichier dans `histoires/` (liste de plans `[début, dessin(t, version)]`), à déclarer dans `histoires/page.jsx`. Contrôle : `node histoires/rendre.mjs <id> planche.jpg 0,1.4,0b` (`b` = accroche B). Rendu A + B + miniature : `node histoires/rendre.mjs <id> <dossier>`.

**Leçon du 22/12/2026 (Johan) :** les 5 histoires muettes sont jugées « pas top » : même dessin plat, même rythme sage. Ce qu'il préfère : la vidéo GTA 6. Donc partir d'un univers connu de tous (jeu, film, télé), en changer à chaque vidéo, image spectaculaire, blague dès la 1re seconde. Ne pas refaire de dessin plat par défaut.

**Boss du camping (3D, 20 s, son original) :** `boss/` : `monde.js` (décor, personnages et feu en Three.js), `film.js` (plans), `son.py` (bande-son), `node boss/rendre.mjs planche.jpg 0,1.4,…` puis `python3 boss/son.py son.wav && node boss/rendre.mjs film.mp4 son.wav` (environ 4 min). Toujours une vraie fin : la 1re version, coupée sur « Boss suivant », a été jugée « pas finie ». Univers original : aucun logo, nom ni personnage de jeu existant.

**Pistes :** faux JT, bande-annonce, enquête policière, notes vocales, météo, télé-achat, tuto absurde, tribunal, POV.

## Structure
- 0-2 s : accroche lisible sans le son, complète dès la première image
- un changement visuel toutes les 2-3 s ; une raison de rester (chute ou révélation)
- l'app arrive comme la solution, pas comme une pub
- fin : « Gratuit toute la saison 2027 pour les 5 premiers campings » + contact@campconnect.fr + une question qui fait commenter

## Design
Vert forêt #23423A, crème #F4EFE6, saumon #E8604F, lime #C6F36B, turquoise #5EE7C7. Titres Plus Jakarta Sans ExtraBold (`TITRE`), textes DM Sans (`TEXTE`). Textes gros et courts, loin des bords. Illustrations : dessin animé réaliste.
L'app : UNIQUEMENT les vraies captures de `public/gerants/`, jamais un faux écran. Le texte doit correspondre à la capture.

## Fonctions à montrer (aucune autre)
Agenda avec inscription en 1 geste, groupes et chat, carte « Où aller ? », infos pratiques, profil et centres d'intérêt.

## Interdits
Laisser croire que CampConnect a des clients ; faux avis, chiffres, logos ou témoignages ; promesse de chiffre d'affaires, de fidélisation ou de satisfaction ; musique protégée ; QR code.

## Fabriquer une vidéo
1. `gerants/<nom>.json` : phrases de la voix et bruitages (modèle court : `safari.json`).
2. `python3 gerants/son.py <nom>` : voix, musique et bruitages originaux à -14 LUFS, plus les temps dans `src/gerants/<nom>.temps.json`. Les images se calent dessus.
3. `src/gerants/<Nom>.jsx` : les scènes, avec `dessin.jsx` (Perso, Tete, Tente, Caravane, Pin…) et `commun.jsx` (Titre, Telephone, Loupe, Fin…). L'enregistrer dans `src/index.jsx` (id = nom avec une majuscule). Varier aussi la musique dans `son.py`.
4. `node gerants/rendre.mjs <Nom> planche.jpg 0,60,150,…` : regarder les images clés ; corriger tout texte coupé, superposé, visage caché ou geste ambigu.
5. `node gerants/rendre.mjs <Nom> <dossier>` : le MP4. Vérifier avec ffprobe.
6. Ajouter le concept à « Déjà faits ».

Aperçu en direct : `npm run studio`.
