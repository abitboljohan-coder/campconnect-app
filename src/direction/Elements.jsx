import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icone, graisse } from '../design'
import { bouton, jetons } from '../admin/theme'
import { copier } from './actions'
import { STATUTS } from './regles'

const TEINTES = {
  demo: ['#EEF2FF', '#3730A3'], apercu: ['#FEF3C7', '#854D0E'], essai: ['#DBEAFE', '#1E40AF'],
  client: ['#DCFCE7', '#166534'], arrete: [jetons.surfaceDouce, jetons.texteDoux],
}

export function Statut({ statut }) {
  const [fond, encre] = TEINTES[statut]
  return <span style={{ background: fond, color: encre, borderRadius: 999, padding: '3px 10px', fontSize: 12.5, fontWeight: graisse.fort, whiteSpace: 'nowrap' }}>{STATUTS[statut]}</span>
}

/** Chiffres en grille : [[valeur, libellé], …]. */
export function Chiffres({ valeurs }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(104px, 1fr))', gap: 8 }}>
      {valeurs.map(([valeur, libelle]) => (
        <div key={libelle} style={{ background: jetons.surface, border: `1px solid ${jetons.bordure}`, borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 22, fontWeight: graisse.titre, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', letterSpacing: '-0.02em' }}>{valeur}</div>
          <div style={{ fontSize: 12.5, color: jetons.texteDoux, lineHeight: 1.3 }}>{libelle}</div>
        </div>
      ))}
    </div>
  )
}

/** Ligne cliquable. « vers » : lien ; « onClick » : bouton. */
export function LigneAction({ titre, sous, droite, vers, onClick }) {
  const style = {
    display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 52, padding: '10px 0', textAlign: 'left',
    border: 'none', borderBottom: `1px solid ${jetons.bordure}`, background: 'none', color: jetons.texte, font: 'inherit', textDecoration: 'none', cursor: 'pointer',
  }
  const contenu = (
    <>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: graisse.fort }}>{titre}</span>
        {sous && <span style={{ display: 'block', fontSize: 13.5, color: jetons.texteDoux, lineHeight: 1.4 }}>{sous}</span>}
      </span>
      {droite}
      <Icone nom="chevron" taille={17} style={{ color: jetons.texteDoux, flexShrink: 0 }} />
    </>
  )
  return vers ? <Link to={vers} style={style}>{contenu}</Link> : <button type="button" onClick={onClick} style={style}>{contenu}</button>
}

/** Interrupteur : agit tout de suite. onChange(valeur) peut être asynchrone. */
export function Interrupteur({ actif, titre, detail, onChange }) {
  const [envoi, setEnvoi] = useState(false)
  return (
    <button type="button" role="switch" aria-checked={actif} disabled={envoi}
            onClick={async () => { setEnvoi(true); await onChange(!actif); setEnvoi(false) }} style={{
              display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56, padding: '10px 0', textAlign: 'left',
              border: 'none', borderBottom: `1px solid ${jetons.bordure}`, background: 'none', color: jetons.texte, font: 'inherit',
              cursor: 'pointer', opacity: envoi ? 0.5 : 1,
            }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: graisse.fort }}>{titre}</span>
        <span style={{ display: 'block', fontSize: 13.5, color: jetons.texteDoux, lineHeight: 1.4 }}>{detail}</span>
      </span>
      <span aria-hidden="true" style={{ width: 46, height: 28, borderRadius: 14, padding: 3, boxSizing: 'border-box', flexShrink: 0, background: actif ? '#15803D' : '#B9BBB6', transition: 'background 0.15s' }}>
        <span style={{ display: 'block', width: 22, height: 22, borderRadius: 11, background: '#fff', transform: actif ? 'translateX(18px)' : 'none', transition: 'transform 0.15s' }} />
      </span>
    </button>
  )
}

/** Liste déroulante : 16 px au moins, sinon l'iPhone zoome. */
export function Choix({ libelle, options, ...reste }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, fontWeight: graisse.fort }}>
      {libelle}
      <select {...reste} style={{ minHeight: 48, padding: '0 12px', borderRadius: 12, border: `1px solid ${jetons.bordure}`, background: jetons.surface, color: jetons.texte, font: 'inherit', fontSize: 16, fontWeight: 400, width: '100%' }}>
        {options.map(([valeur, nom]) => <option key={valeur} value={valeur}>{nom}</option>)}
      </select>
    </label>
  )
}

/** Identifiants à transmettre : le mot de passe ne sera plus jamais affiché. */
export function Identifiants({ email, motDePasse, onFermer }) {
  return (
    <div role="status" style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, overflowWrap: 'anywhere' }}>
      <strong>À donner au gérant maintenant. Ce mot de passe ne s’affichera plus.</strong>
      <span>Adresse : app.campconnect.fr/admin<br />Email : {email}<br />Mot de passe : <code style={{ fontSize: 17 }}>{motDePasse}</code></span>
      <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" style={bouton.principal} onClick={() => copier(`Adresse : https://app.campconnect.fr/admin\nEmail : ${email}\nMot de passe : ${motDePasse}`)}>Copier</button>
        <button type="button" style={bouton.secondaire} onClick={onFermer}>C’est noté</button>
      </span>
    </div>
  )
}
