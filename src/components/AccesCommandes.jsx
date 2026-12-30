import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { lireProduits, maintenantParis } from '../lib/commandes'
import { Carte, Texte, espace, graisse } from '../design'

/** Entrée « Pain et repas » de l'accueil, seulement si le camping en propose. */
export default function AccesCommandes({ camping }) {
  const [visible, setVisible] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let actif = true
    lireProduits(camping.id).then(({ data }) => {
      const { jour } = maintenantParis()
      if (actif) setVisible((data || []).some(p => p.actif && (p.type === 'pain' || p.jour > jour)))
    })
    return () => { actif = false }
  }, [camping.id])

  if (!visible) return null
  return (
    <div style={{ margin: `${espace.sm}px ${espace.lg}px 0` }}>
      <Carte as="button" cliquable padding={`12px ${espace.lg}px`} onClick={() => navigate('/commandes')} style={{
        width: '100%', minHeight: 56, display: 'flex', alignItems: 'center', gap: espace.md,
        textAlign: 'left', fontFamily: 'inherit',
      }}>
        <span aria-hidden="true" style={{ fontSize: 24 }}>🥐</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <Texte variante="corps" as="span" style={{ display: 'block', fontWeight: graisse.fort }}>{t('cmd.titre')}</Texte>
          <Texte variante="micro" as="span">{t('cmd.acces')}</Texte>
        </span>
        <span aria-hidden="true" style={{ fontSize: 20 }}>›</span>
      </Carte>
    </div>
  )
}
