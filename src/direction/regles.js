/** Règles du tableau de bord, hors des écrans pour se tester seules. */
import { estActuel } from '../lib/groupes'

export const STATUTS = { demo: 'Démo', apercu: 'Aperçu', essai: 'Essai', client: 'Client', arrete: 'Arrêté' }
export const FORMULES = { base: 'La base', commandes: 'Base + commandes' }
export const OPTIONS = {
  creneaux: { nom: 'Réserver un créneau', detail: 'Tennis, salle, machine à laver : le vacancier choisit son heure.' },
  services: { nom: 'Demander un service', detail: 'Départ tardif, gaz, lit bébé : le gérant répond oui ou non.' },
  arrivee: { nom: 'Préparer l’arrivée', detail: 'Le vacancier donne son heure d’arrivée, l’accueil a la liste du jour.' },
  avis: { nom: 'Avis de fin de séjour', detail: 'Une note la veille du départ, lue par le gérant seul.' },
}

export const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`
export const groupesVisibles = c => c.groupes.filter(g => estActuel(g)).length

export function slugify(nom) {
  return nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '')
}

/** Ce qui demande une action : [{ texte, vers }]. « vers » : écran du gérant. */
export function aVerifier(c) {
  if (c.statut === 'arrete') return []
  const reel = c.statut === 'essai' || c.statut === 'client'
  const points = []
  const point = (si, texte, vers) => { if (si) points.push({ texte, vers }) }
  point(c.signalements, pluriel(c.signalements, 'signalement à lire', 'signalements à lire'), 'signalements')
  point(c.demandes, pluriel(c.demandes, 'demande de service sans réponse', 'demandes de service sans réponse'), 'options')
  point(!reel && c.faux && !groupesVisibles(c), 'Aucun groupe visible : l’accueil de l’app paraît vide')
  point(!c.animations, 'Aucune animation à venir', 'animations')
  point(!c.infos, 'Aucune info pratique', 'infos')
  point(!c.pins, 'Carte vide', 'carte')
  point(c.formule === 'commandes' && !c.produits, 'Formule avec commandes, mais rien en vente', 'commandes')
  point(c.formule === 'base' && c.produits, 'Des produits sont en vente alors que la formule est « La base »', 'commandes')
  point(!c.gerants.length, 'Aucun compte gérant')
  point(reel && c.faux, `${pluriel(c.faux, 'personnage de démo', 'personnages de démo')} à retirer`)
  point(reel && c.auto, 'La démo automatique déplace encore les animations')
  point(reel && c.acces_libre, 'Entrée libre : n’importe qui peut rejoindre sans QR code')
  return points
}
