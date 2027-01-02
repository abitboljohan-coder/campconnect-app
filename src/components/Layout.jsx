import { useState, useEffect } from 'react'
import { Outlet, NavLink, useLocation, useNavigate, Link } from 'react-router-dom'
import { t, useLangue } from '../i18n'
import Icon from './Icon'
import SwipeBack from './SwipeBack'
import { toucher } from '../haptique'
import VisiteGuidee from './VisiteGuidee'
import { ETAPES, visiteDejaVue } from '../lib/visite'
import { enVente, lireProduits } from '../lib/commandes'
import { Icone } from '../design'

const NAV = [
  { to: '/', key: 'nav.accueil', icon: 'accueil' },
  { to: '/groupes', key: 'nav.groupes', icon: 'groupes' },
  { to: '/map', key: 'nav.carte', icon: 'carte' },
  { to: '/agenda', key: 'nav.agenda', icon: 'agenda' },
  { to: '/infos', key: 'nav.infos', icon: 'infos' },
]

export default function Layout({ camping }) {
  useLangue()
  const couleur = camping?.couleur_principale || '#639922'
  const location = useLocation()
  const hideNav = location.pathname.startsWith('/chat/')
  const isMap   = location.pathname === '/map'
  const navigate = useNavigate()
  // Annonces, Signaler, Profil : hors des onglets, rien n'indiquait comment
  // revenir, sauf un glissement depuis le bord que personne ne devine.
  const pageSecondaire = !NAV.some(item => item.to === location.pathname)
  // Arrivé directement sur la page (lien, notification) : pas d'historique
  // dans l'application, on revient à l'accueil plutôt que d'en sortir.
  const retour = () => location.key === 'default' ? navigate('/') : navigate(-1)

  // Pain et repas : le panier reste en haut de chaque page, seulement si le
  // camping vend quelque chose. Relu à chaque retour sur l'accueil.
  const [produits, setProduits] = useState(null)
  const surAccueil = location.pathname === '/'
  useEffect(() => {
    if (!camping?.id) return
    let actif = true
    lireProduits(camping.id).then(({ data }) => { if (actif && data) setProduits(data) })
    return () => { actif = false }
  }, [camping?.id, surAccueil])
  const vente = enVente(produits)
  const surCommandes = location.pathname === '/commandes'

  // Visite guidée : au premier lancement, ou relancée depuis le Profil.
  const [etapeVisite, setEtapeVisite] = useState(() => visiteDejaVue() ? null : 0)
  useEffect(() => {
    if (location.state?.visite) setEtapeVisite(0) // eslint-disable-line react-hooks/set-state-in-effect
  }, [location.state])
  const cibleVisite = etapeVisite === null ? null : ETAPES[etapeVisite].to

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#faf7f0', overflow: 'hidden' }}>
      {/* Header clair estival */}
      {!hideNav && !isMap && (
        <header style={{
          background: 'rgba(250,247,240,0.92)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: '12px 18px',
          paddingTop: 'calc(12px + var(--cc-safe-top))',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          position: 'sticky',
          top: 0,
          zIndex: 100,
          borderBottom: '1px solid rgba(0,0,0,0.05)',
        }}>
        {/* Le bandeau garde toute la largeur — sa bordure doit traverser
            l'écran — mais son contenu suit la colonne, sinon le nom du camping
            se retrouve seul à l'extrême gauche d'une tablette. */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          width: '100%', maxWidth: 'var(--cc-colonne)', margin: '0 auto',
        }}>
          {pageSecondaire
            ? <button onClick={retour} aria-label={t('commun.retour')} style={{
                width: 44, height: 44, margin: '-5px 0 -5px -10px', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 34, lineHeight: 1, color: couleur, paddingBottom: 4,
              }}>‹</button>
            : camping?.logo_url
            ? <img src={camping.logo_url} alt="" style={{ height: 34, width: 34, borderRadius: 10, objectFit: 'cover' }} />
            : <div style={{
                width: 34, height: 34, borderRadius: 10, background: `${couleur}22`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              }}>⛺</div>
          }
          {/* Deux lignes au plus : un nom de camping long prenait trois
              lignes et le quart de l'écran d'un petit téléphone. */}
          <div style={{
            fontWeight: 800,
            fontSize: 17,
            color: '#1a1a1a',
            lineHeight: 1.2,
            letterSpacing: '-0.3px',
            flex: 1, minWidth: 0,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {camping?.nom || 'CampConnect'}
          </div>
          {/* Pas sur l'accueil : la carte « Pain et repas » y est déjà. */}
          {vente && !surAccueil && (
            <Link to="/commandes" aria-label={t('cmd.titre')} aria-current={surCommandes ? 'page' : undefined} onClick={toucher} style={{
              flexShrink: 0, width: 44, height: 44, borderRadius: '50%',
              background: surCommandes ? '#8a4b08' : '#ffedc9', color: surCommandes ? '#fff' : '#8a4b08',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}><Icone nom="panier" taille={22} /></Link>
          )}
          <Link to="/profil" aria-label={t('nav.profil')} style={{
            marginLeft: 'auto', textDecoration: 'none', flexShrink: 0,
            width: 40, height: 40, borderRadius: '50%',
            boxShadow: cibleVisite === '/profil' ? `0 0 0 4px ${couleur}66` : 'none',
            background: `${couleur}18`, border: `2px solid ${couleur}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
          }}>👤</Link>
        </div>
        </header>
      )}

      {/* Contenu */}
      {/* Pas de -webkit-overflow-scrolling ici : sur iOS cette propriété crée un
          contexte d'empilement, ce qui enfermerait le z-index des modales
          ouvertes depuis les pages — la barre de navigation, pourtant à un
          z-index inférieur mais rendue en dehors, passerait devant elles.
          L'inertie de défilement est native depuis iOS 13, la propriété n'a
          plus d'utilité. */}
      <main style={{
        flex: 1,
        minHeight: 0,
        overflowY: isMap ? 'hidden' : 'auto',
        overscrollBehavior: 'contain',
        // 64 de barre + 12 de marge basse + 20 de respiration
        paddingBottom: hideNav || isMap ? 0 : 'calc(96px + var(--cc-safe-bottom))',
        position: 'relative',
      }}>
        {/* Sur une tablette, une interface pensée pour le téléphone s'étire :
            les cartes traversent 800 px, les lignes de texte deviennent
            illisibles et l'écran paraît vide. Le contenu est donc borné et
            centré — une colonne assumée plutôt qu'un agrandissement. La carte
            fait exception : elle doit occuper tout l'espace disponible. */}
        <div style={isMap ? undefined : { width: '100%', maxWidth: 'var(--cc-colonne)', margin: '0 auto' }}>
          <SwipeBack>
            {/* La clé sur le chemin remonte le composant à chaque changement
                d'onglet : c'est ce remontage qui rejoue l'animation d'entrée.
                Sans elle, React réutiliserait le nœud et rien ne bougerait. */}
            <div key={location.pathname} className="cc-ecran">
              <Outlet context={{ vente }} />
            </div>
          </SwipeBack>
        </div>
      </main>

      {/* Bottom nav flottante */}
      {!hideNav && (
        <nav style={{
          position: 'fixed',
          bottom: 'calc(12px + var(--cc-safe-bottom))',
          left: 12,
          right: 12,
          maxWidth: 'var(--cc-colonne)',
          margin: '0 auto',
          background: 'rgba(255,255,255,0.94)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderRadius: 24,
          display: 'flex',
          height: 64,
          zIndex: 100,
          boxShadow: '0 8px 30px rgba(0,0,0,0.14)',
          border: '1px solid rgba(0,0,0,0.05)',
        }}>
          {NAV.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={toucher}
              style={({ isActive }) => ({
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                color: isActive ? couleur : '#9ca3af',
                fontSize: 10.5,
                fontWeight: isActive ? 800 : 500,
                gap: 3,
                transition: 'all 0.15s',
                position: 'relative',
              })}
            >
              {({ isActive }) => (
                <>
                  <span style={{
                    width: 40, height: 30, borderRadius: 12,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isActive ? `${couleur}1d` : 'transparent',
                    transition: 'background 0.15s',
                    boxShadow: cibleVisite === item.to && etapeVisite > 0 && etapeVisite < ETAPES.length - 1 ? `0 0 0 3px ${couleur}66` : 'none',
                  }}>
                    <Icon nom={item.icon} actif={isActive} />
                  </span>
                  {t(item.key)}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}

      {etapeVisite !== null && (
        <VisiteGuidee etape={etapeVisite} setEtape={setEtapeVisite} couleur={couleur} />
      )}
    </div>
  )
}
