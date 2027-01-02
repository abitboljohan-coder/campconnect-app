/**
 * Commande de pain et réservation de repas.
 *
 * Les prix sont en centimes et les jours en AAAA-MM-JJ. La base refait tous ces
 * contrôles dans commander() (scripts/sql/2026-12-30_commandes.sql) : ici, ils
 * ne servent qu'à ne pas proposer ce qui serait refusé.
 */
import { supabase } from '../supabase'

export const QUANTITE_MAX = 50
const JOURS_PROPOSES = 7

/** Date et heure au camping : { jour: '2027-07-14', heure: '19:42' }. */
export function maintenantParis(d = new Date()) {
  const [jour, heure] = d.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).split(' ')
  return { jour, heure: heure.slice(0, 5) }
}

export function ajouterJours(jour, n) {
  const d = new Date(`${jour}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** « mercredi 14 juillet » */
export const libelleJour = (jour, langue = 'fr-FR', format = 'long') =>
  new Date(`${jour}T12:00:00Z`).toLocaleDateString(langue,
    { weekday: format, day: 'numeric', month: format, timeZone: 'UTC' })

export const libellePrix = (centimes, langue = 'fr-FR') =>
  (centimes / 100).toLocaleString(langue, { style: 'currency', currency: 'EUR' })

/** « 1,20 » → 120. null si ce n'est pas un prix entre 0 et 1 000 €. */
export function lirePrix(texte) {
  const s = String(texte ?? '').replace(/[\s€]/g, '').replace(',', '.')
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null
  const c = Math.round(Number(s) * 100)
  return c <= 100000 ? c : null
}

/** 1 = lundi … 7 = dimanche, comme dans la base. */
export const jourSemaine = jour => new Date(`${jour}T12:00:00Z`).getUTCDay() || 7

/** Jours où commander du pain : de demain à J+7, sans dépasser le départ ni tomber un jour sans pain. */
export function joursPain(depart, maintenant = maintenantParis(), sansPain = []) {
  return Array.from({ length: JOURS_PROPOSES }, (_, i) => ajouterJours(maintenant.jour, i + 1))
    .filter(j => (!depart || j <= depart) && !sansPain.includes(jourSemaine(j)))
}

/** Encore commandable pour ce jour ? La limite est la veille, à heure_limite. */
export function estOuvert(produit, jour, maintenant = maintenantParis()) {
  const demain = ajouterJours(maintenant.jour, 1)
  if (jour < demain) return false
  return jour > demain || maintenant.heure < produit.heure_limite.slice(0, 5)
}

// L'image d'un produit se devine à son nom : le gérant n'a aucune photo à fournir.
// Du plus précis au plus général, le premier qui correspond gagne.
const IMAGES = [
  [/chocolat|chocolatine/, '🍫'], [/croissant|viennois/, '🥐'], [/brioche|campagne|complet|cereales|pain de mie/, '🍞'],
  [/baguette|pain|ficelle|flute/, '🥖'], [/crepe|pancake|galette/, '🥞'], [/gaufre/, '🧇'], [/tarte|gateau|flan/, '🍰'],
  [/chausson/, '🍏'], [/paella|couscous|tajine|cassoulet|aligot/, '🥘'], [/pizza/, '🍕'], [/burger/, '🍔'],
  [/moule|huitre|fruits? de mer/, '🦪'], [/poisson|fish/, '🐟'], [/barbecue|bbq|grillade|cochon|viande|plancha/, '🍖'],
  [/poulet/, '🍗'], [/raclette|fromage|fondue|tartiflette/, '🧀'], [/pates|spaghetti|bolognaise/, '🍝'], [/salade/, '🥗'], [/glace/, '🍨'],
]
export function imageProduit({ nom, type }) {
  const n = (nom || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return IMAGES.find(([mot]) => mot.test(n))?.[1] || (type === 'repas' ? '🍽️' : '🥖')
}

/** Ce camping a-t-il quelque chose à vendre aujourd'hui ? */
export const enVente = (produits, { jour } = maintenantParis()) =>
  (produits || []).some(p => p.actif && (p.type === 'pain' || p.jour > jour))

export const montant = lignes => lignes.reduce((s, l) => s + l.quantite * l.prix_centimes, 0)

/** Ce qu'il faut préparer : [{ nom, quantite }], par nom. */
export function totauxParProduit(lignes) {
  const totaux = new Map()
  for (const l of lignes) totaux.set(l.nom, (totaux.get(l.nom) || 0) + l.quantite)
  return [...totaux].map(([nom, quantite]) => ({ nom, quantite }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
}

/** Une entrée par famille, rangée par emplacement (2 avant 10). */
export function parFamille(lignes) {
  const familles = new Map()
  for (const l of lignes) {
    // Profil supprimé sans avoir payé : le nom et l'emplacement recopiés restent.
    const cle = l.vacancier_id || `${l.pseudo}|${l.emplacement}`
    if (!familles.has(cle)) familles.set(cle, { cle, pseudo: l.pseudo, emplacement: l.emplacement, lignes: [] })
    familles.get(cle).lignes.push(l)
  }
  return [...familles.values()]
    .map(f => ({ ...f, total: montant(f.lignes) }))
    .sort((a, b) => (a.emplacement || '~').localeCompare(b.emplacement || '~', 'fr', { numeric: true })
      || (a.pseudo || '').localeCompare(b.pseudo || '', 'fr'))
}

const CHAMPS = 'id, vacancier_id, produit_id, jour, quantite, nom, prix_centimes, pseudo, emplacement, payee'
const PAGE = 1000   // la base ne rend jamais plus de 1 000 lignes à la fois

/** Toutes les commandes qui répondent au filtre, page par page. */
export async function lireCommandes(filtrer) {
  const tout = []
  for (let debut = 0; ; debut += PAGE) {
    const { data, error } = await filtrer(supabase.from('commandes').select(CHAMPS))
      .order('id').range(debut, debut + PAGE - 1)
    if (error) return { data: null, error }
    tout.push(...data)
    if (data.length < PAGE) return { data: tout, error: null }
  }
}

export const lireProduits = campingId => supabase.from('produits')
  .select('id, type, nom, detail, prix_centimes, heure_limite, jour, actif, places')
  .eq('camping_id', campingId).order('nom')

/** Jours de la semaine sans pain : [1, 7] pour lundi et dimanche. */
export async function lireJoursSansPain(campingId) {
  const { data, error } = await supabase.from('reglages_commandes')
    .select('jours_sans_pain').eq('camping_id', campingId).maybeSingle()
  return { data: data?.jours_sans_pain || [], error }
}

/** Places encore libres des repas limités : { [produit_id]: nombre }. */
export async function lirePlaces(campingId) {
  const { data, error } = await supabase.rpc('places_restantes', { p_camping_id: campingId })
  return { data: Object.fromEntries((data || []).map(p => [p.produit_id, p.restantes])), error }
}
