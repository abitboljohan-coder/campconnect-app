#!/usr/bin/env bash
# Chaque nuit : met le studio à jour, fabrique 2 pubs (vacanciers + gérants)
# et les copie dans le dossier Drive « CampConnect · Vidéos prêtes à publier ».
# Ne publie rien sur les réseaux.
set -uo pipefail

DOSSIER=/opt/campconnect
STUDIO=$DOSSIER/depot/outils/studio-remotion
SORTIE=$DOSSIER/videos/$(date +%F)
DRIVE_DOSSIER="CampConnect · Vidéos prêtes à publier"
export PATH="$DOSSIER/venv/bin:$PATH"
[ -f "$DOSSIER/config" ] && . "$DOSSIER/config"   # SUJET : canal ntfy du téléphone

echo "== $(date) : début"
git -C "$DOSSIER/depot" pull --ff-only -q && (cd "$STUDIO" && npm ci --no-audit --no-fund --silent)

# Jour pair : modèle classique ; jour impair : avant / après.
if [ $(( 10#$(date +%d) % 2 )) -eq 0 ]; then MODELE=classique; else MODELE=avant; fi
mkdir -p "$SORTIE"
for CIBLE in vac ger; do
  (cd "$STUDIO" && node render.mjs "$CIBLE" "$MODELE" "$SORTIE") || (cd "$STUDIO" && node render.mjs "$CIBLE" "$MODELE" "$SORTIE") || echo "échec : $CIBLE"
done

# Contrôle minimal : vidéo 1080x1920 de 10 à 30 s, sinon elle n'est pas envoyée.
for F in "$SORTIE"/*.mp4; do
  [ -e "$F" ] || continue
  W=$(ffprobe -v error -select_streams v:0 -show_entries stream=width -of default=nw=1:nk=1 "$F" | head -1)
  H=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of default=nw=1:nk=1 "$F" | head -1)
  D=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$F" | cut -d. -f1)
  INFO="${W}x${H}, ${D} s"
  if [ "$W" != 1080 ] || [ "$H" != 1920 ] || [ "${D:-0}" -lt 10 ] || [ "${D:-0}" -gt 30 ]; then
    echo "vidéo écartée : $F ($INFO)"; mkdir -p "$SORTIE/ecartees"; mv "$F" "${F%.mp4}.txt" "$SORTIE/ecartees/" 2>/dev/null
  fi
done

ENVOYEES=0
# Sur le téléphone (appli ntfy) : la légende puis la vidéo, à enregistrer dans Photos.
if [ -n "${SUJET:-}" ]; then
  for F in "$SORTIE"/*.mp4; do
    [ -e "$F" ] || continue
    T="${F%.mp4}.txt"; NOM=$(basename "$F")
    case "$NOM" in *gerants*) QUI="Gérants" ;; *) QUI="Vacanciers" ;; esac
    enc() { python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$1"; }
    [ -f "$T" ] && curl -s -X POST --data-binary @"$T" "https://ntfy.sh/$SUJET?title=$(enc "Légende $QUI à copier")" > /dev/null
    curl -sf -T "$F" -H "Filename: $NOM" "https://ntfy.sh/$SUJET?title=$(enc "Nouvelle pub $QUI")" > /dev/null && ENVOYEES=$((ENVOYEES+1))
  done
  echo "$ENVOYEES vidéo(s) envoyée(s) sur le téléphone"
fi
# Et dans Google Drive, si rclone a été relié (facultatif).
if command -v rclone > /dev/null && rclone listremotes | grep -q '^drive:'; then
  rclone copy "$SORTIE" "drive:$DRIVE_DOSSIER" --include "*.mp4" --include "*.txt" && echo "copié dans Drive"
fi

# On garde 14 jours de vidéos sur le serveur.
find "$DOSSIER/videos" -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +
echo "== $(date) : fin"
