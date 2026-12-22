#!/bin/bash
# Serveur vidéo CampConnect, installation 100 % automatique au premier démarrage.
# À coller dans Oracle Cloud, à la création de la machine : « Show advanced options » >
# « Management » > « Paste cloud-init script ». Rien à taper ensuite.
# La ligne SUJET est le canal ntfy privé où arrivent les vidéos (à garder pour soi).
SUJET="${SUJET:-A_REMPLACER}"

set -uo pipefail
exec > /var/log/campconnect-installation.log 2>&1
DOSSIER=/opt/campconnect
U=ubuntu
dire() { curl -s -H "Title: Serveur CampConnect" -d "$1" "https://ntfy.sh/$SUJET" > /dev/null || true; }

dire "Installation du serveur commencée (environ 15 min)."
timedatectl set-timezone Europe/Paris || true
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git curl ffmpeg fontconfig python3-venv python3-pip \
  libnss3 libatk-bridge2.0-0 libcups2 libxkbcommon0 libgbm1 libasound2t64 \
  libpango-1.0-0 libcairo2 libxcomposite1 libxdamage1 libxrandr2 libdrm2 libxshmfence1
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

mkdir -p "$DOSSIER" && chown "$U" "$DOSSIER"
echo "SUJET=$SUJET" > "$DOSSIER/config" && chmod 600 "$DOSSIER/config" && chown "$U" "$DOSSIER/config"
sudo -u "$U" git clone --depth 1 --filter=blob:none --sparse --branch claude/mobile-android-ios-dev-d02bgd \
  https://github.com/abitboljohan-coder/campconnect-app.git "$DOSSIER/depot"
sudo -u "$U" git -C "$DOSSIER/depot" sparse-checkout set outils/studio-remotion outils/serveur-oracle
sudo -u "$U" bash -c "cd $DOSSIER/depot/outils/studio-remotion && npm ci --no-audit --no-fund"
sudo -u "$U" python3 -m venv "$DOSSIER/venv"
sudo -u "$U" "$DOSSIER/venv/bin/pip" install -q piper-tts numpy

# Chaque nuit à 3 h 17 (Paris) : 2 pubs envoyées sur le téléphone.
echo "17 3 * * * bash $DOSSIER/depot/outils/serveur-oracle/videos-du-jour.sh >> $DOSSIER/journal.txt 2>&1" | sudo -u "$U" crontab -

if [ -d "$DOSSIER/depot/outils/studio-remotion/node_modules" ]; then
  dire "Serveur prêt. Première fabrication de vidéos en cours, puis chaque nuit à 3 h 17."
  sudo -u "$U" bash "$DOSSIER/depot/outils/serveur-oracle/videos-du-jour.sh" >> "$DOSSIER/journal.txt" 2>&1
else
  dire "Installation échouée. Envoie à Claude le contenu de /var/log/campconnect-installation.log."
fi
