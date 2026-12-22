#!/usr/bin/env bash
# Installe le serveur vidéo CampConnect sur une machine Oracle Cloud « Always Free »
# (Ubuntu 24.04, processeur Ampere ARM). À lancer une seule fois, en tant qu'utilisateur ubuntu :
#   bash installation.sh
# Le script peut être relancé sans risque.
set -euo pipefail

DOSSIER=/opt/campconnect
DEPOT=git@github.com:abitboljohan-coder/campconnect-app.git
BRANCHE=claude/mobile-android-ios-dev-d02bgd

echo "== 1/6 Paquets système"
sudo apt-get update -y
sudo apt-get install -y git curl ffmpeg fontconfig python3-venv python3-pip rclone \
  libnss3 libatk-bridge2.0-0 libcups2 libxkbcommon0 libgbm1 libasound2t64 \
  libpango-1.0-0 libcairo2 libxcomposite1 libxdamage1 libxrandr2 libdrm2 libxshmfence1

echo "== 2/6 Node.js 22"
if ! node -v 2>/dev/null | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "== 3/6 Clé d'accès au dépôt (lecture seule)"
if [ ! -f ~/.ssh/campconnect ]; then
  mkdir -p ~/.ssh && ssh-keygen -t ed25519 -N "" -f ~/.ssh/campconnect -C "serveur-video-campconnect"
  printf 'Host github.com\n  IdentityFile ~/.ssh/campconnect\n  StrictHostKeyChecking accept-new\n' >> ~/.ssh/config
fi
if ! ssh -T git@github.com 2>&1 | grep -q "successfully authenticated"; then
  echo
  echo "Ajoute cette clé dans GitHub > campconnect-app > Settings > Deploy keys > Add deploy key"
  echo "(titre : serveur vidéo, NE PAS cocher « Allow write access ») :"
  echo
  cat ~/.ssh/campconnect.pub
  echo
  echo "Puis relance : bash installation.sh"
  exit 0
fi

echo "== 4/6 Studio vidéo"
sudo mkdir -p "$DOSSIER" && sudo chown "$USER" "$DOSSIER"
if [ ! -d "$DOSSIER/depot/.git" ]; then
  git clone --depth 1 --filter=blob:none --sparse --branch "$BRANCHE" "$DEPOT" "$DOSSIER/depot"
  git -C "$DOSSIER/depot" sparse-checkout set outils/studio-remotion outils/serveur-oracle
else
  git -C "$DOSSIER/depot" pull --ff-only
fi
(cd "$DOSSIER/depot/outils/studio-remotion" && npm ci --no-audit --no-fund)

echo "== 5/6 Voix off (Piper)"
python3 -m venv "$DOSSIER/venv"
"$DOSSIER/venv/bin/pip" install -q piper-tts numpy

echo "== 6/6 Tâche de chaque nuit (3 h 17, heure de Paris)"
sudo timedatectl set-timezone Europe/Paris || true
LIGNE="17 3 * * * bash $DOSSIER/depot/outils/serveur-oracle/videos-du-jour.sh >> $DOSSIER/journal.txt 2>&1"
( crontab -l 2>/dev/null | grep -v videos-du-jour.sh; echo "$LIGNE" ) | crontab -

echo
echo "Installation terminée."
if ! rclone listremotes | grep -q '^drive:'; then
  echo "Dernière étape : relie Google Drive (voir le guide, étape 5) avec : rclone config"
fi
echo "Essai immédiat : bash $DOSSIER/depot/outils/serveur-oracle/videos-du-jour.sh"
