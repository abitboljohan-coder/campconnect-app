# Univers « Carnet de route » (4 décembre 2026)

Moteur de la vidéo « Les nouveautés 1.2 » : de vrais plans de camping plein cadre
(rushes de la Vidéothèque), étiquettes en papier kraft et ruban adhésif, tampons d'encre à
pictogramme, loupe « étiquette » sur la vraie carte de la visite guidée, transition « feuille
kraft déchirée », carte postale en fin de film. Autre univers que `nuit/film.html`.

Chaîne (rien de ceci n'entre dans git : fonds, captures et MP4 restent dans le dossier de travail) :

1. `node ../nuit/capture.cjs plan.json` (démo `vite --mode demo`, `?visite=1`) filme les visites ;
2. extraire les rushes en images 1080x1920 dans `<travail>/bg/<nom>/0001.jpg…` ;
3. `python3 build.py <travail>` copie `film.html`, écrit `timeline.js` (légendes, tampons, plans) ;
4. `node render.cjs <travail> sortie.mp4 [t1,t2…]` rend (ou des images fixes pour contrôle).

Polices attendues dans `<travail>/fonts/` : Fraunces 800/900, Caveat 700, Special Elite
(paquets npm `@fontsource/*`, licence OFL). Logos : `studio-video/app/assets/`.
