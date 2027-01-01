# CampConnect - Documentation produit

## Vision

CampConnect est une application mobile qui recrée le lien entre vacanciers dans les campings.

Objectif :

Permettre à des vacanciers qui ne se connaissent pas encore de se rencontrer facilement grâce à des outils simples :

- groupes spontanés
- animations
- géolocalisation
- messagerie en temps réel

---

## URLs

Application :

https://app.campconnect.fr

Site vitrine :

https://www.campconnect.fr

Supabase :

https://tswpintevokeasteyjno.supabase.co

---

# Fonctionnement général

Une seule application sert tous les campings.

Chaque camping dispose :

- d'un logo
- de couleurs personnalisées
- de son plan
- de ses animations
- de ses groupes
- de ses vacanciers
- de son espace administrateur

L'identification d'un camping repose sur un slug unique.

---

# Fonctionnalités vacanciers

## Carte GPS interactive

Carte satellite avec :

- plan du camping
- position utilisateur
- points d'intérêt
- groupes actifs
- animations

---

## Groupes spontanés

Exemples :

- randonnée
- pétanque
- barbecue
- apéro
- plage
- sport

Les vacanciers peuvent :

- créer un groupe
- rejoindre un groupe
- quitter un groupe

---

## Chat temps réel

Chaque groupe possède son propre chat.

Technologie :

Supabase Realtime.

---

## Animations

Les vacanciers peuvent :

- consulter les animations
- voir le nombre de participants
- s'inscrire
- se désinscrire

---

## Livret d'accueil numérique

Contenu configurable :

- horaires
- wifi
- règlement
- snack
- laverie
- poubelles
- animaux
- urgences

---

## Profil vacancier

Informations :

- pseudo
- avatar emoji
- emplacement
- tranche d'âge
- avec qui voyage-t-il
- centres d'intérêt

Aucune adresse email requise.

---

## Contrôle d'accès

Accès possible via :

### QR Code

QR remis par la réception.

### GPS

Utilisateur situé à moins de 800 mètres du camping.

### Code horaire

Code de 4 chiffres renouvelé toutes les heures.

---

# Interface gérant

Accessible via :

/admin

---

## Dashboard

Affiche :

- vacanciers inscrits
- groupes actifs
- inscriptions du jour
- taux de participation
- activité récente
- code horaire

---

## Prévenir tous les vacanciers

Depuis l'accueil gérant : un message de 200 caractères, envoyé en notification
aux vacanciers présents et affiché 24 h sur leur accueil. 5 messages par 24 h.
Table `avis_camping` (`scripts/sql/2026-12-30_avis_camping.sql`).

---

## Animations

Gestion complète :

- création
- modification
- publication
- suppression
- capacités
- inscriptions

---

## Carte

Fonctionnalités :

- upload plan
- placement points d'intérêt
- édition de la carte

---

## Apparence

Configuration :

- logo
- nom
- couleur principale
- couleur secondaire

Les changements sont visibles immédiatement.

---

## Statistiques

Suivi :

- vacanciers par jour
- groupes créés
- inscriptions
- tranches d'âge
- centres d'intérêt

---

## Paramètres

Gestion :

- identifiants gérant
- QR code
- réinitialisation des données saisonnières

---

# Tarifs

## Découverte

490 €/an

Jusqu'à 50 emplacements.

---

## Essentiel

790 €/an

Jusqu'à 200 emplacements.

---

## Premium

1290 €/an

Plus de 200 emplacements.

---

# Offre pilote

Saison 2027 :

3 à 5 campings sélectionnés gratuitement.

Objectif :

Validation terrain et collecte de retours utilisateurs.

---

# Stack technique

Frontend :

- React 19
- Vite
- React Router v7

Backend :

- Supabase PostgreSQL
- Supabase Realtime

Cartographie :

- Leaflet
- ESRI
- Nominatim

Emails :

- Resend

API :

- Vercel Functions

Analytics :

- Google Analytics

---

# Schéma de données

campings

- id
- nom
- slug
- couleur_principale
- couleur_secondaire
- logo_url
- plan_url
- carte_config
- infos

vacanciers

- id
- camping_id
- pseudo
- avatar_emoji
- emplacement
- tranche_age
- avec
- interests
- device_id

animations

- id
- camping_id
- titre
- emoji
- lieu
- debut
- places_max
- publiee
- description

groupes

- id
- camping_id
- titre
- emoji
- lieu
- heure
- actif

membres_groupes

- groupe_id
- vacancier_id

messages

- id
- groupe_id
- vacancier_id
- contenu
- created_at

inscriptions

- animation_id
- vacancier_id

gerants

- id
- camping_id
- email

candidatures

- id
- created_at
- nom
- email
- camping
- emplacements
- message

---

# Contraintes importantes

- Mobile first obligatoire
- Architecture multi-camping obligatoire
- Supabase = source de vérité
- Temps de chargement minimal
- UX simple avant toute autre considération
- Réutiliser les composants existants lorsque possible

---

# Roadmap

Priorités actuelles :

- onboarding gérant self-service
- push notifications
- export CSV
- sécurisation RLS
- amélioration des statistiques
- pilote 2026
## Commande de pain et réservation de repas

Demandé par un gérant le 30/12/2026. Le vacancier commande avant l'heure
limite de la veille (heure de Paris) ; le gérant voit le total à préparer, le
total par famille, et marque « Encaissé ». Aucun paiement dans l'app. L'entrée
n'apparaît sur l'accueil que si le camping propose au moins un produit.
Tables `produits` et `commandes`, écriture vacancier par `commander()` seulement
(`scripts/sql/2026-12-30_commandes.sql`, appliqué le 30/12/2026).
Jours sans pain (`reglages_commandes`) et places par repas (`produits.places`,
contrôlées sous verrou) : `scripts/sql/2026-12-30_commandes_places.sql`.

## Formules et options (1/01/2027)

Formules : la base (animations, groupes, carte, messages) ou la base + les commandes
de pain et de repas. Prix à décider par Johan. La formule est un repère : ce qui
affiche « Pain et repas » reste un produit actif.

Quatre options, **éteintes partout** tant que Johan ne les allume pas pour un camping
(table `options_camping`, `src/lib/options.js`) : réserver un créneau, demander un
service, préparer l'arrivée, avis de fin de séjour. Le vacancier les voit sur son
accueil, le gérant dans « Services ». Toutes les écritures des vacanciers passent par
des fonctions de la base (`scripts/sql/2027-01-01_options.sql`). Pour les voir sans
rien allumer : démo simulée, `/demo.html?options=1`. Pas encore construit : état des lieux.

## Direction : gérer tous les campings (1/01/2027)

`app.campconnect.fr/direction`, code dans `src/direction/`. Réservé aux comptes de la
table `fondateurs`, avec mot de passe **et** code à 6 chiffres : sans le code, la base
refuse tout (`est_fondateur()` exige `aal2`). On y crée un camping, son compte gérant,
on règle statut, formule, options et accès, et on ouvre l'espace gérant complet de
chaque camping (mêmes écrans, `src/admin/routes.jsx`).

- Base : `scripts/sql/2027-01-01_direction.sql`. `is_gerant()` répond aussi oui à la
  direction : une nouvelle politique qui passe par `is_gerant` la couvre d'office.
- Comptes gérants : Edge Function `direction-comptes`. Aucun email ne part, le mot de
  passe provisoire s'affiche une seule fois.
- Construit seulement sur Vercel (`vite.config.js`) : absent de l'app iPhone et Android.
- Téléphone perdu : supprimer le facteur du compte dans `auth.mfa_factors`, puis le
  relier à la prochaine connexion.
