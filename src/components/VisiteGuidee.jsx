import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { toucher } from '../haptique'
import { ETAPES, marquerVue } from '../lib/visite'

// Visite guidée au premier lancement : la carte du bas présente chaque onglet
// pendant que l'écran correspondant s'affiche derrière, et l'onglet concerné
// s'allume dans la barre (Layout lit `ETAPES[etape].to`).
// Vue une fois par appareil ; « Revoir la visite » dans le Profil la relance.

export default function VisiteGuidee({ etape, setEtape, couleur }) {
  const navigate = useNavigate()
  const e = ETAPES[etape]
  const derniere = etape === ETAPES.length - 1

  useEffect(() => { navigate(e.to) }, [etape]) // eslint-disable-line react-hooks/exhaustive-deps

  function fermer() {
    marquerVue()
    setEtape(null)
    navigate('/')
  }
  function suivant() {
    toucher()
    if (derniere) fermer()
    else setEtape(etape + 1)
  }

  return (
    <div role="dialog" aria-live="polite" aria-label={t('visite.titre_aria')} style={{
      position: 'fixed', left: 12, right: 12,
      // Sur Groupes, la carte monte au-dessus du bouton « + » dont elle parle.
      bottom: e.to === '/groupes' ? 'calc(156px + var(--cc-safe-bottom))' : 'calc(88px + var(--cc-safe-bottom))',
      maxWidth: 'var(--cc-colonne)', margin: '0 auto',
      background: '#fff', borderRadius: 22, padding: '18px 18px 14px',
      boxShadow: '0 12px 40px rgba(0,0,0,0.22)', border: `2px solid ${couleur}55`,
      zIndex: 150, animation: 'cc-visite-entree 0.25s ease-out',
    }}>
      <style>{'@keyframes cc-visite-entree{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}'}</style>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span aria-hidden="true" style={{ fontSize: 30, lineHeight: 1 }}>{e.emoji}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 17, color: '#1a1a1a' }}>{t(`visite.${e.cle}_titre`)}</div>
          <div style={{ fontSize: 15, lineHeight: 1.45, color: '#4b5563', marginTop: 4 }}>{t(`visite.${e.cle}_texte`)}</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
        <div aria-hidden="true" style={{ display: 'flex', gap: 5, flex: 1 }}>
          {ETAPES.map((_, i) => (
            <span key={i} style={{
              width: i === etape ? 16 : 6, height: 6, borderRadius: 3,
              background: i <= etape ? couleur : '#e5e7eb', transition: 'all 0.2s',
            }} />
          ))}
        </div>
        {!derniere && (
          <button onClick={fermer} style={{
            background: 'none', border: 'none', color: '#6b7280', fontSize: 14,
            padding: '10px 6px', cursor: 'pointer',
          }}>{t('visite.passer')}</button>
        )}
        <button onClick={suivant} style={{
          background: couleur, color: '#fff', border: 'none', borderRadius: 14,
          padding: '11px 18px', fontSize: 15, fontWeight: 700, cursor: 'pointer',
        }}>
          {etape === 0 ? t('visite.commencer') : derniere ? t('visite.terminer') : t('visite.suivant')}
        </button>
      </div>
    </div>
  )
}
