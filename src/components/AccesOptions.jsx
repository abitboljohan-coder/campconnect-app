import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { t } from '../i18n'
import { OPTIONS, avisOuvert, lireOptions } from '../lib/options'
import { Carte, Texte, espace, graisse } from '../design'

const EMOJIS = { creneaux: '🎾', services: '🛎️', arrivee: '🚗', avis: '⭐' }

/** Entrées des options allumées pour ce camping. Rien ne s'affiche s'il n'en a aucune. */
export default function AccesOptions({ camping, vacancier }) {
  const [options, setOptions] = useState({})
  const navigate = useNavigate()

  useEffect(() => {
    let actif = true
    lireOptions(camping.id).then(({ data }) => { if (actif) setOptions(data) })
    return () => { actif = false }
  }, [camping.id])

  const visibles = OPTIONS.filter(o => options[o] && (o !== 'avis' || avisOuvert(vacancier?.date_depart)))
  if (!visibles.length) return null
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: visibles.length > 1 ? '1fr 1fr' : '1fr',
      gap: espace.sm, margin: `${espace.sm}px ${espace.lg}px 0`,
    }}>
      {visibles.map((o, i) => (
        <Carte key={o} as="button" cliquable padding={espace.md} onClick={() => navigate(`/${o}`)} style={{
          // Nombre impair : la dernière prend toute la largeur.
          gridColumn: i === visibles.length - 1 && i % 2 === 0 ? '1 / -1' : undefined,
          minWidth: 0, minHeight: 56, display: 'flex', alignItems: 'center', gap: espace.sm, textAlign: 'left', fontFamily: 'inherit',
        }}>
          <span aria-hidden="true" style={{ fontSize: 22 }}>{EMOJIS[o]}</span>
          <span style={{ minWidth: 0 }}>
            <Texte variante="corps" as="span" style={{ display: 'block', fontWeight: graisse.fort, lineHeight: 1.25 }}>{t(`opt.${o}`)}</Texte>
            <Texte variante="micro" as="span">{t(`opt.${o}_acces`)}</Texte>
          </span>
        </Carte>
      ))}
    </div>
  )
}
