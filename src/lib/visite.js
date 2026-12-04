// Étapes et mémoire de la visite guidée (composant : components/VisiteGuidee.jsx).

export const ETAPES = [
  { to: '/',        emoji: '👋', cle: 'bienvenue' },
  { to: '/',        emoji: '🏠', cle: 'accueil' },
  { to: '/groupes', emoji: '👥', cle: 'groupes' },
  { to: '/map',     emoji: '🗺️', cle: 'carte' },
  { to: '/agenda',  emoji: '📅', cle: 'agenda' },
  { to: '/infos',   emoji: 'ℹ️', cle: 'infos' },
  { to: '/profil',  emoji: '👤', cle: 'profil' },
  { to: '/',        emoji: '🎉', cle: 'fin' },
]

const CLE_VUE = 'visiteGuideeVue'

// Le stockage peut manquer (navigation privée) : la visite s'affiche alors à
// chaque lancement plutôt que de planter.
export function visiteDejaVue() {
  try { return localStorage.getItem(CLE_VUE) === '1' } catch { return false }
}
export function marquerVue() {
  try { localStorage.setItem(CLE_VUE, '1') } catch { /* rien */ }
}
