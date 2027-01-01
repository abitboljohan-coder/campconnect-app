import { ajouterJours, libelleJour } from '../../lib/commandes'
import { Icone, espace, graisse } from '../../design'
import { bouton, jetons } from '../theme'

export function Ligne({ gauche, droite, sous, grand, pale, children }) {
  return (
    <div style={{ padding: `${espace.md}px 0`, borderBottom: `1px solid ${jetons.bordure}`, color: jetons.texte }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: espace.md, fontSize: grand ? 17 : 15, opacity: pale ? 0.6 : 1 }}>
        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontWeight: graisse.fort }}>{gauche}</span>
        <span style={{ fontWeight: graisse.titre, fontSize: grand ? 22 : 15, fontVariantNumeric: 'tabular-nums' }}>{droite}</span>
      </div>
      {sous && <div style={{ fontSize: 13.5, color: jetons.texteDoux, marginTop: 2, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{sous}</div>}
      {children && <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm, marginTop: espace.sm }}>{children}</div>}
    </div>
  )
}

export const Vide = ({ children }) => (
  <p style={{ margin: 0, padding: `${espace.xl}px 0`, textAlign: 'center', color: jetons.texteDoux, fontSize: 15 }}>{children}</p>
)

function Fleche({ libelle, retourne, onClick }) {
  return (
    <button type="button" aria-label={libelle} onClick={onClick} style={{ ...bouton.secondaire, width: 44, padding: 0 }}>
      <Icone nom="chevron" taille={18} style={retourne ? { transform: 'rotate(180deg)' } : undefined} />
    </button>
  )
}

/** Un jour, avec une flèche de chaque côté. */
export function ChoixJour({ jour, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: espace.sm }}>
      <Fleche libelle="Jour précédent" retourne onClick={() => onChange(ajouterJours(jour, -1))} />
      <strong style={{ flex: 1, textAlign: 'center', fontSize: 16, color: jetons.texte }}>{libelleJour(jour)}</strong>
      <Fleche libelle="Jour suivant" onClick={() => onChange(ajouterJours(jour, 1))} />
    </div>
  )
}
