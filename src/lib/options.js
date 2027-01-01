/**
 * Options d'un camping : créneaux, services, arrivée, avis de fin de séjour.
 *
 * Éteintes par défaut, allumées camping par camping depuis la direction
 * (table options_camping). La base refait tous les contrôles dans ses
 * fonctions (scripts/sql/2027-01-01_options.sql).
 */
import { supabase } from '../supabase'
import { ajouterJours, maintenantParis } from './commandes'

export const OPTIONS = ['creneaux', 'services', 'arrivee', 'avis']
const JOURS_RESERVABLES = 7

/** { creneaux, services, arrivee, avis } ; tout à faux si le camping n'a rien. */
export async function lireOptions(campingId) {
  const { data, error } = await supabase.from('options_camping')
    .select('creneaux, services, arrivee, avis').eq('camping_id', campingId).maybeSingle()
  return { data: Object.fromEntries(OPTIONS.map(o => [o, !!data?.[o]])), error }
}

/** L'avis se demande à partir de la veille du départ. */
export const avisOuvert = (depart, jour = maintenantParis().jour) => !!depart && jour >= ajouterJours(depart, -1)

const enMinutes = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const enHeure = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Jours réservables : d'aujourd'hui à J+6, sans dépasser le départ. */
export const joursReservables = (depart, jour = maintenantParis().jour) =>
  Array.from({ length: JOURS_RESERVABLES }, (_, i) => ajouterJours(jour, i)).filter(j => !depart || j <= depart)

/** Créneaux d'un lieu ce jour-là : [{ heure, fin, etat: 'libre' | 'pris' | 'moi' }], sans ceux déjà passés. */
export function creneauxDuJour(lieu, jour, pris, maintenant = maintenantParis()) {
  const creneaux = []
  for (let m = enMinutes(lieu.ouvre); m + lieu.duree <= enMinutes(lieu.ferme); m += lieu.duree) {
    const heure = enHeure(m)
    if (jour === maintenant.jour && heure <= maintenant.heure) continue
    // Chevauchement et non égalité : le gérant a pu changer la durée depuis.
    const qui = pris.find(r => r.jour === jour && enMinutes(r.heure) < m + lieu.duree && enMinutes(r.fin) > m)
    creneaux.push({ heure, fin: enHeure(m + lieu.duree), etat: !qui ? 'libre' : qui.a_moi ? 'moi' : 'pris' })
  }
  return creneaux
}

export const moyenne = avis => (avis.length ? avis.reduce((s, a) => s + a.note, 0) / avis.length : null)
