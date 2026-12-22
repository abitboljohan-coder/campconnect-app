# Serveur vidéo CampConnect sur Oracle Cloud (gratuit, 24 h/24)

Chaque nuit à 3 h 17 (heure de Paris), le serveur fabrique 2 pubs (vacanciers et gérants) et les copie
dans le dossier Drive « CampConnect · Vidéos prêtes à publier ». Il ne publie rien sur les réseaux et
ne consomme pas le forfait Claude. Durée de mise en place : environ 30 minutes, sur ordinateur.

## 1. Créer le compte Oracle Cloud (toi seul)
1. Va sur https://www.oracle.com/cloud/free/ → « Start for free ».
2. Pays : France. Région d'origine : **France Central (Paris)**. Elle ne pourra plus changer.
3. Une carte bancaire est demandée pour vérifier ton identité. Le compte « Free Tier » ne débite rien
   tant que tu ne cliques pas sur « Upgrade to Pay As You Go ». **Ne le fais pas.**

## 2. Créer la machine
1. Menu ☰ → Compute → Instances → « Create instance ».
2. Nom : `campconnect-video`.
3. Image : **Canonical Ubuntu 24.04**.
4. Shape : « Change shape » → **Ampere** → `VM.Standard.A1.Flex` → **4 OCPU, 24 Go** (gratuit à vie).
   Si Oracle répond « Out of capacity », réessaie plus tard ou prends 2 OCPU / 12 Go.
5. Clés SSH : « Generate a key pair for me » → **télécharge la clé privée** et garde-la.
6. « Create ». Note l'adresse « Public IP address ».

## 3. Se connecter à la machine
Le plus simple : sur la page de l'instance, bouton **« Cloud Shell »** (en haut à droite, icône `>_`),
puis :
```
ssh -i <clé téléchargée> ubuntu@<adresse IP>
```
(Dans Cloud Shell, envoie d'abord la clé avec le menu ⚙ → Upload, puis `chmod 600 <clé>`.)

## 4. Lancer l'installation
Sur la machine :
```
curl -fsSL -o installation.sh https://raw.githubusercontent.com/abitboljohan-coder/campconnect-app/claude/mobile-android-ios-dev-d02bgd/outils/serveur-oracle/installation.sh
bash installation.sh
```
Si le dépôt est privé, ce lien ne marche pas : copie-colle plutôt le contenu de `installation.sh`
dans un fichier avec `nano installation.sh`.

Au premier passage, le script affiche une **clé** et s'arrête :
1. GitHub → dépôt campconnect-app → Settings → Deploy keys → « Add deploy key ».
2. Titre : `serveur vidéo`. Colle la clé. **Ne coche pas** « Allow write access ».
3. Relance `bash installation.sh`. Il installe tout (5 à 10 minutes).

## 5. Relier Google Drive (toi seul)
Sur la machine : `rclone config`, puis :
- `n` (nouveau), nom : `drive`, type : `drive` ;
- client_id et client_secret : laisse vide (Entrée) ; scope : `1` (accès complet) ;
- « Use web browser to automatically authenticate? » : **n**. rclone affiche une commande
  `rclone authorize "drive" "…"` à lancer sur ton ordinateur, où rclone est installé
  (https://rclone.org/downloads/). Ton navigateur s'ouvre, tu te connectes à Google, puis tu
  recolles dans la machine le texte que rclone t'affiche ;
- « Configure this as a Shared Drive? » : `n`, puis `y` pour valider, `q` pour quitter.

Tu ne donnes jamais ce texte ni ton mot de passe à personne, Claude compris.

## 6. Essayer
```
bash /opt/campconnect/depot/outils/serveur-oracle/videos-du-jour.sh
```
Après 2 à 4 minutes, les 2 vidéos et leurs légendes sont dans le dossier Drive.
Journal des nuits : `cat /opt/campconnect/journal.txt`.

## Ensuite
- Le serveur se met à jour seul : chaque nouveau modèle de pub poussé dans le dépôt est utilisé la nuit suivante.
- Quand le serveur marche, dis-le à Claude : il coupera la tâche Claude « 2 vidéos du jour dans Drive »,
  qui ferait doublon et consomme ton forfait.
- Oracle peut récupérer une machine gratuite restée inactive plusieurs jours. Le rendu de chaque nuit
  la fait travailler, ce qui limite ce risque.
