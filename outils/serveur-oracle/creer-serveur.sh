#!/usr/bin/env bash
# Crée tout seul le serveur vidéo CampConnect, depuis Oracle Cloud Shell (déjà connecté au compte).
# Usage, une seule ligne à coller dans Cloud Shell :
#   curl -fsSL https://raw.githubusercontent.com/abitboljohan-coder/campconnect-app/claude/mobile-android-ios-dev-d02bgd/outils/serveur-oracle/creer-serveur.sh | bash -s <canal ntfy>
# Uniquement des ressources « Always Free ». Peut être relancé sans risque : il réutilise ce qui existe.
set -uo pipefail
SUJET="${1:?Donne le nom du canal ntfy après bash -s}"
C="${OCI_TENANCY:?Lance ce script dans Oracle Cloud Shell}"
NOM=campconnect-video
echo "== Serveur CampConnect : création (région ${OCI_REGION:-?})"
curl -s -d "Création de la machine Oracle lancée." "https://ntfy.sh/$SUJET" > /dev/null

q() { oci "$@" 2>/dev/null; }

# 1. Une machine du même nom existe déjà ?
EXISTE=$(q compute instance list -c "$C" --display-name "$NOM" --query "data[?\"lifecycle-state\"!='TERMINATED'] | [0].id" --raw-output)
if [ -n "$EXISTE" ] && [ "$EXISTE" != "null" ]; then
  echo "La machine $NOM existe déjà : rien à créer."; exit 0
fi

# 2. Réseau : VCN + passerelle internet + route + sous-réseau public
VCN=$(q network vcn list -c "$C" --display-name campconnect-vcn --query "data[0].id" --raw-output)
if [ -z "$VCN" ] || [ "$VCN" = "null" ]; then
  echo "-- Réseau"
  VCN=$(oci network vcn create -c "$C" --cidr-blocks '["10.0.0.0/16"]' --display-name campconnect-vcn --dns-label campconnect --wait-for-state AVAILABLE --query data.id --raw-output)
fi
IGW=$(q network internet-gateway list -c "$C" --vcn-id "$VCN" --query "data[0].id" --raw-output)
if [ -z "$IGW" ] || [ "$IGW" = "null" ]; then
  IGW=$(oci network internet-gateway create -c "$C" --vcn-id "$VCN" --is-enabled true --display-name campconnect-igw --wait-for-state AVAILABLE --query data.id --raw-output)
fi
RT=$(oci network vcn get --vcn-id "$VCN" --query 'data."default-route-table-id"' --raw-output)
oci network route-table update --rt-id "$RT" --force \
  --route-rules "[{\"destination\":\"0.0.0.0/0\",\"destinationType\":\"CIDR_BLOCK\",\"networkEntityId\":\"$IGW\"}]" > /dev/null
SUB=$(q network subnet list -c "$C" --vcn-id "$VCN" --display-name campconnect-public --query "data[0].id" --raw-output)
if [ -z "$SUB" ] || [ "$SUB" = "null" ]; then
  SUB=$(oci network subnet create -c "$C" --vcn-id "$VCN" --cidr-block 10.0.0.0/24 --display-name campconnect-public --dns-label public --wait-for-state AVAILABLE --query data.id --raw-output)
fi

# 3. Image Ubuntu 24.04 ARM (pas « Minimal »)
IMG=$(oci compute image list -c "$C" --operating-system "Canonical Ubuntu" --operating-system-version "24.04" \
  --shape VM.Standard.A1.Flex --sort-by TIMECREATED --sort-order DESC \
  --query "data[?!contains(\"display-name\", 'Minimal')] | [0].id" --raw-output)
[ -n "$IMG" ] && [ "$IMG" != "null" ] || { echo "Image Ubuntu 24.04 ARM introuvable."; exit 1; }

# 4. Script d'installation automatique au premier démarrage
UD=$(mktemp)
cat > "$UD" <<EOF
#!/bin/bash
export SUJET=$SUJET
curl -fsSL https://raw.githubusercontent.com/abitboljohan-coder/campconnect-app/claude/mobile-android-ios-dev-d02bgd/outils/serveur-oracle/cloud-init.sh | bash
EOF

# 5. La machine : 4 cœurs / 24 Go, sinon 2 / 12 ; on réessaie si Oracle manque de place.
ADS=$(oci iam availability-domain list -c "$C" --query "data[].name" --raw-output | tr -d '[]", ' | grep -v '^$')
for ESSAI in $(seq 1 20); do
  for CONF in '{"ocpus":4,"memoryInGBs":24}' '{"ocpus":2,"memoryInGBs":12}'; do
    for AD in $ADS; do
      echo "-- Essai $ESSAI : $AD, $CONF"
      SORTIE=$(oci compute instance launch -c "$C" --availability-domain "$AD" --display-name "$NOM" \
        --shape VM.Standard.A1.Flex --shape-config "$CONF" --image-id "$IMG" --subnet-id "$SUB" \
        --assign-public-ip true --user-data-file "$UD" --wait-for-state RUNNING \
        --query 'data.id' --raw-output 2>&1)
      if echo "$SORTIE" | grep -q '^ocid1.instance'; then
        ID=$(echo "$SORTIE" | grep '^ocid1.instance' | tail -1)
        IP=$(oci compute instance list-vnics --instance-id "$ID" --query 'data[0]."public-ip"' --raw-output)
        echo; echo "Machine créée ($CONF), adresse $IP."
        echo "L'installation se fait toute seule : message « Serveur prêt » sur ntfy dans 15 à 20 minutes."
        curl -s -d "Machine Oracle créée ($IP). Installation en cours, environ 15 min." "https://ntfy.sh/$SUJET" > /dev/null
        exit 0
      fi
      MSG=$(echo "$SORTIE" | grep -o '"message": "[^"]*"' | head -1)
      echo "${MSG:-$(echo "$SORTIE" | tail -2)}"
    done
  done
  echo "Oracle n'a pas de place libre pour l'instant : nouvel essai dans 2 minutes."
  curl -s -d "Essai $ESSAI/20 : ${MSG:-pas de place chez Oracle}. Nouvel essai dans 2 min." "https://ntfy.sh/$SUJET" > /dev/null
  sleep 120
done
echo "Toujours pas de place après 20 essais. Relance la même ligne plus tard."
curl -s -d "Pas de place chez Oracle après 20 essais. Relance la commande plus tard." "https://ntfy.sh/$SUJET" > /dev/null
exit 1
