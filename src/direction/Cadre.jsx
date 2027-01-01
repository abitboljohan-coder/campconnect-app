import { NavLink, Outlet } from 'react-router-dom'
import { Icone, graisse } from '../design'
import { useEtroit } from '../admin/lib/useEtroit'
import { barre, jetons } from '../admin/theme'
import { useDirection } from './contexte'

const MENU = [
  { to: '/', icone: 'accueil', nom: 'Accueil', end: true },
  { to: '/campings', icone: 'tente', nom: 'Campings' },
  { to: '/comptes', icone: 'personnes', nom: 'Comptes' },
  { to: '/demandes', icone: 'agenda', nom: 'Demandes' },
  { to: '/moi', icone: 'curseurs', nom: 'Moi' },
]

/** Menu à gauche sur ordinateur, en bas sur téléphone. */
export default function Cadre() {
  const etroit = useEtroit()
  const { session } = useDirection()
  return (
    <div style={{ minHeight: '100dvh', flexShrink: 0, background: jetons.fond, color: jetons.texte }}>
      <nav aria-label="Direction" className="cc-sombre" style={{
        position: 'fixed', zIndex: 100, background: barre.fond, display: 'flex',
        ...(etroit
          ? { left: 0, right: 0, bottom: 0, paddingBottom: 'var(--cc-safe-bottom, 0px)' }
          : { left: 0, top: 0, bottom: 0, width: 220, flexDirection: 'column', gap: 2, padding: 12 }),
      }}>
        {!etroit && (
          <div style={{ padding: '12px 12px 20px' }}>
            <div style={{ color: barre.texteActif, fontWeight: graisse.titre, fontSize: 17 }}>CampConnect</div>
            <div style={{ color: barre.texte, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis' }}>{session.user.email}</div>
          </div>
        )}
        {MENU.map(m => (
          <NavLink key={m.to} to={m.to} end={m.end} style={({ isActive }) => ({
            display: 'flex', alignItems: 'center', textDecoration: 'none', minHeight: etroit ? 56 : 44,
            color: isActive ? barre.texteActif : barre.texte, fontWeight: isActive ? graisse.fort : graisse.normal,
            ...(etroit
              ? { flex: 1, minWidth: 0, flexDirection: 'column', justifyContent: 'center', gap: 3, fontSize: 11 }
              : { gap: 10, padding: '0 12px', borderRadius: 10, fontSize: 15, background: isActive ? barre.actif : 'transparent' }),
          })}>
            <Icone nom={m.icone} taille={etroit ? 22 : 18} />
            {m.nom}
          </NavLink>
        ))}
      </nav>
      <main style={{
        marginLeft: etroit ? 0 : 220,
        padding: etroit ? 'calc(20px + env(safe-area-inset-top, 0px)) 16px calc(88px + var(--cc-safe-bottom, 0px))' : '36px 40px 56px',
      }}>
        <div style={{ maxWidth: 980, margin: '0 auto' }}><Outlet /></div>
      </main>
    </div>
  )
}
