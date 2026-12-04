import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { jetons } from '../theme'
import { ETAPES_GERANT, CLE_VISITE_GERANT } from '../lib/visiteGerant'

// Visite guidée de l'espace gérant, au premier passage : une carte présente
// chaque écran pendant qu'il s'affiche dessous. Vue une fois par appareil ;
// « Revoir la visite guidée » dans Paramètres la relance. L'administration est
// en français seulement, comme le reste de l'espace gérant.

export default function VisiteGerant({ etape, setEtape, etroit }) {
  const navigate = useNavigate()
  const e = ETAPES_GERANT[etape]
  const derniere = etape === ETAPES_GERANT.length - 1

  useEffect(() => { navigate(e.to) }, [etape]) // eslint-disable-line react-hooks/exhaustive-deps

  function fermer() {
    try { localStorage.setItem(CLE_VISITE_GERANT, '1') } catch { /* rien */ }
    setEtape(null)
    navigate('/admin/overview')
  }

  return (
    <div role="dialog" aria-live="polite" aria-label="Visite guidée de l’espace gérant" style={{
      position: 'fixed', zIndex: 200,
      // Téléphone : au-dessus de la barre du bas. Ordinateur : en bas à droite.
      ...(etroit
        ? { left: 12, right: 12, bottom: 'calc(76px + var(--cc-safe-bottom, 0px))' }
        : { right: 32, bottom: 32, width: 400 }),
      background: '#fff', borderRadius: 18, padding: '18px 18px 14px',
      boxShadow: '0 14px 44px rgba(15,23,42,0.28)', border: `1.5px solid ${jetons.bordure || '#e5e7eb'}`,
    }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span aria-hidden="true" style={{ fontSize: 28, lineHeight: 1 }}>{e.emoji}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: '#111827' }}>{e.titre}</div>
          <div style={{ fontSize: 15, lineHeight: 1.45, color: '#4b5563', marginTop: 4 }}>{e.texte}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
        <span style={{ flex: 1, fontSize: 13, color: '#6b7280' }}>{etape + 1} / {ETAPES_GERANT.length}</span>
        {!derniere && (
          <button onClick={fermer} style={{
            background: 'none', border: 'none', color: '#6b7280', fontSize: 14, padding: '10px 6px', cursor: 'pointer',
          }}>Passer</button>
        )}
        <button onClick={() => (derniere ? fermer() : setEtape(etape + 1))} style={{
          background: '#1f2937', color: '#fff', border: 'none', borderRadius: 12,
          padding: '11px 18px', fontSize: 15, fontWeight: 700, cursor: 'pointer',
        }}>
          {etape === 0 ? 'C’est parti' : derniere ? 'Terminer' : 'Suivant'}
        </button>
      </div>
    </div>
  )
}
