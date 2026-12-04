// Étapes et mémoire de la visite guidée gérant (composant : components/VisiteGerant.jsx).

export const ETAPES_GERANT = [
  { to: '/admin/overview', emoji: '👋', titre: 'Bienvenue dans votre espace gérant',
    texte: 'En deux minutes, faisons le tour de tout ce que vous pouvez faire pour vos vacanciers.' },
  { to: '/admin/overview', emoji: '🏠', titre: 'Accueil',
    texte: 'Votre camping aujourd’hui : ce qui attend votre décision, les chiffres du jour, les départs, les dernières inscriptions et les groupes créés par les vacanciers.' },
  { to: '/admin/animations', emoji: '📅', titre: 'Animations',
    texte: 'Publiez votre programme : titre, lieu, horaire, nombre de places. Les vacanciers s’inscrivent d’un appui. Une animation qui revient chaque semaine se duplique en un appui.' },
  { to: '/admin/signalements', emoji: '🚩', titre: 'Alertes',
    texte: 'Les contenus signalés par vos vacanciers arrivent ici. C’est vous qui décidez de la suite.' },
  { to: '/admin/moderation', emoji: '🛡️', titre: 'Modération',
    texte: 'Gardez un œil sur les groupes et les messages : supprimez un contenu ou bannissez son auteur si besoin.' },
  { to: '/admin/carte', emoji: '🗺️', titre: 'Carte',
    texte: 'Tracez le contour du camping et placez vos lieux (piscine, accueil, sanitaires…) : vos vacanciers les retrouvent sur leur carte.' },
  { to: '/admin/apparence', emoji: '🎨', titre: 'Apparence',
    texte: 'Votre logo et vos couleurs : l’app de vos vacanciers est à l’image de votre camping.' },
  { to: '/admin/infos', emoji: 'ℹ️', titre: 'Infos pratiques',
    texte: 'Le livret d’accueil numérique : horaires, numéros utiles, tout ce que vos vacanciers vous demandent d’habitude à l’accueil.' },
  { to: '/admin/stats', emoji: '📊', titre: 'Statistiques',
    texte: 'Suivez l’activité de votre camping depuis le début de la saison.' },
  { to: '/admin/parametres', emoji: '⚙️', titre: 'Paramètres',
    texte: 'Le nom du camping, le QR code à afficher à l’accueil pour que vos vacanciers rejoignent l’app, et l’export de vos données.' },
  { to: '/admin/overview', emoji: '🎉', titre: 'Vous êtes prêt',
    texte: 'Premier pas conseillé : publier une animation. Vous pourrez revoir cette visite depuis Paramètres.' },
]

export const CLE_VISITE_GERANT = 'visiteGerantVue'

// Le stockage peut manquer (navigation privée) : la visite s'affiche alors
// à chaque fois plutôt que de planter.
export function visiteGerantVue() {
  try { return localStorage.getItem(CLE_VISITE_GERANT) === '1' } catch { return false }
}
