# Studio vidéo « gérants » : brief de Johan (22/12/2026)

Quand Johan dit « fais une vidéo » : livrer directement un MP4 (1080x1920, 30 i/s, 20 à 26 s, avec le son), une légende et 5 hashtags. Choisir le concept seul, sans question. Dire s'il faut cocher « Contenu généré par IA ».

Cible : gérants de camping. Ton : drôle, humain, jamais corporate.

## Variété
Changer à chaque fois le format, le décor et le type d'accroche. Imaginer 5 concepts, garder la meilleure accroche, tenir compte de la saison et des tendances.

**Déjà faits, à ne pas refaire :** trouve le gérant, tu préfères, histoire de Léo, 5 types de vacanciers, swipe ton camping, ce qui nous manque, red/green flags, jeu vidéo, GTA, lettre au Père Noël, gérant en hiver, 1997 vs 2027, **horoscope 2027 (22/12/2026)**.

**Pistes :** faux JT, documentaire animalier, bande-annonce, enquête policière, notes vocales, météo, télé-achat, tuto absurde, tribunal, POV.

## Structure
- 0-2 s : accroche lisible sans le son, complète dès la première image
- un changement visuel toutes les 2-3 s ; une raison de rester (compteur 1/4, chute, révélation)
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
1. `gerants/<nom>.json` : phrases de la voix et bruitages (modèle : `horoscope.json`).
2. `python3 gerants/son.py <nom>` : voix, musique et bruitages originaux à -14 LUFS, plus les temps dans `src/gerants/<nom>.temps.json`. Les images se calent dessus.
3. `src/gerants/<Nom>.jsx` : les scènes, avec `dessin.jsx` (Perso, Tete, Tente, Caravane, Pin…) et `commun.jsx` (Titre, Telephone, Loupe, Fin…). L'enregistrer dans `src/index.jsx` (id = nom avec une majuscule). Varier aussi la musique dans `son.py`.
4. `node gerants/rendre.mjs <Nom> planche.jpg 0,60,150,…` : regarder les images clés ; corriger tout texte coupé, superposé, visage caché ou geste ambigu.
5. `node gerants/rendre.mjs <Nom> <dossier>` : le MP4. Vérifier avec ffprobe.
6. Ajouter le concept à « Déjà faits ».

Aperçu en direct : `npm run studio`.
