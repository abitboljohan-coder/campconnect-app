import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { t, locale } from '../i18n'
import { ajouterJours, libelleJour, lireCommandes, maintenantParis } from '../lib/commandes'
import { Icone, Texte, couleur, espace, graisse, ombre, rayon } from '../design'

const BRUN = '#8a4b08'

/** Entrée « Pain et repas » de l'accueil, seulement si le camping en propose
 *  (Layout l'a déjà lu). Une fois la commande passée, elle la rappelle. */
export default function AccesCommandes({ vacancier }) {
  const { vente } = useOutletContext() || {}
  const [prochaines, setProchaines] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    if (!vente) return
    let actif = true
    lireCommandes(q => q.eq('vacancier_id', vacancier.id)).then(({ data }) => {
      if (!actif || !data) return
      const { jour } = maintenantParis()
      const aVenir = data.filter(c => c.vacancier_id === vacancier.id && c.jour >= jour)
      const premier = aVenir.map(c => c.jour).sort()[0]
      setProchaines(aVenir.filter(c => c.jour === premier))
    })
    return () => { actif = false }
  }, [vente, vacancier.id])

  if (!vente) return null
  const commande = prochaines.length > 0
  const quand = commande && (prochaines[0].jour === ajouterJours(maintenantParis().jour, 1)
    ? t('cmd.demain') : libelleJour(prochaines[0].jour, locale()))
  return (
    <button type="button" onClick={() => navigate('/commandes')} style={{
      display: 'flex', alignItems: 'center', gap: espace.md, width: `calc(100% - ${espace.lg * 2}px)`, minHeight: 92,
      margin: `${espace.md}px ${espace.lg}px 0`, padding: `${espace.md}px ${espace.lg}px`, textAlign: 'left', fontFamily: 'inherit',
      border: 'none', borderRadius: rayon.xl, cursor: 'pointer', boxShadow: ombre.levee,
      background: 'linear-gradient(135deg, #fff3d6 0%, #ffdb9c 100%)',
    }}>
      <span aria-hidden="true" style={{ fontSize: 46, lineHeight: 1, flexShrink: 0 }}>🥐</span>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Texte as="span" style={{ display: 'block', fontSize: 18, fontWeight: graisse.affiche, color: couleur.texte, lineHeight: 1.25 }}>{t('cmd.titre')}</Texte>
        {commande ? (
          <>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: couleur.succes, fontSize: 13.5, fontWeight: graisse.titre, marginTop: 2 }}>
              <Icone nom="coche" taille={16} epaisseur={2.6} />{t('cmd.confirmee')}
            </span>
            <Texte as="span" style={{ display: 'block', fontSize: 13.5, lineHeight: 1.35 }}>
              {quand} : {prochaines.map(c => `${c.quantite} × ${c.nom}`).join(', ')}
            </Texte>
          </>
        ) : <Texte as="span" style={{ display: 'block', fontSize: 13.5, lineHeight: 1.35, marginTop: 2 }}>{t('cmd.acces')}</Texte>}
      </span>
      <span style={{ flexShrink: 0, padding: '11px 15px', borderRadius: rayon.rond, background: BRUN, color: '#fff', fontSize: 14, fontWeight: graisse.titre }}>
        {t(commande ? 'cmd.voir' : 'cmd.commander')}
      </span>
    </button>
  )
}
