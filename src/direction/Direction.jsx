import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { toast } from '../toast'
import { traduireErreur } from '../admin/lib/erreurs'
import AdminLayout from '../admin/AdminLayout'
import { routesGerant } from '../admin/routes'
import { barre } from '../admin/theme'
import ErreurReseau from '../components/ErreurReseau'
import Connexion from './Connexion'
import Cadre from './Cadre'
import { DirectionContexte } from './contexte'
import Accueil from './pages/Accueil'
import Campings from './pages/Campings'
import Fiche from './pages/Fiche'
import Nouveau from './pages/Nouveau'
import Comptes from './pages/Comptes'
import Demandes from './pages/Demandes'
import Moi from './pages/Moi'

const CLE_RECUPERATION = 'direction-nouveau-mdp'   // arrivé par le lien « mot de passe oublié »
const CLE_OUVERT = 'direction-camping'   // camping ouvert en gérant, gardé au rechargement

export default function Direction() {
  // undefined : on ne sait pas encore ; null : personne.
  const [session, setSession] = useState(undefined)
  const [acces, setAcces] = useState(null)   // 'oui' | 'code' | 'non'
  // Gardé au rechargement : sur iPhone, on sort de la page pour aller chercher le code.
  const [recuperation, setRecuperation] = useState(() => sessionStorage.getItem(CLE_RECUPERATION) === '1')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evenement, s) => {
      if (evenement === 'PASSWORD_RECOVERY') { sessionStorage.setItem(CLE_RECUPERATION, '1'); setRecuperation(true) }
      setSession(s)
      if (!s) setAcces(null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const verifier = useCallback(async () => {
    const { data, error } = await supabase.rpc('direction_acces')
    if (error) { toast(traduireErreur(error, 'Connexion impossible. Réessaie.'), 'erreur'); setAcces('panne'); return }
    setAcces(data)
  }, [])
  const uid = session?.user?.id
  useEffect(() => { if (uid) verifier() }, [uid, verifier]) // eslint-disable-line react-hooks/set-state-in-effect

  if (session === undefined || (session && !acces)) return <Ecran>Chargement…</Ecran>
  if (acces === 'panne') return <ErreurReseau onReessayer={verifier} />
  // Sans téléphone relié, le mot de passe se change tout de suite. Avec, la base
  // exige d'abord le code : un email volé ne suffit donc pas à entrer.
  const relie = session?.user?.factors?.some(f => f.status === 'verified')
  const nouveauMdp = !!session && recuperation && acces !== 'non' && (acces === 'oui' || !relie)
  if (acces !== 'oui' || nouveauMdp) {
    return <Connexion session={session} acces={acces} onCode={verifier} nouveauMdp={nouveauMdp}
                      onMdp={() => { sessionStorage.removeItem(CLE_RECUPERATION); setRecuperation(false) }} />
  }
  return <Espace session={session} />
}

const Ecran = ({ children }) => (
  <div style={{ minHeight: '100dvh', background: barre.fond, color: barre.texte, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
)

/** Tout le site, une fois entré. Une seule lecture alimente les écrans. */
function Espace({ session }) {
  const [donnees, setDonnees] = useState(null)
  const [echec, setEchec] = useState(false)
  const [ouvert, setOuvert] = useState(null)   // ligne « campings » du camping ouvert en gérant
  const naviguer = useNavigate()
  const { pathname } = useLocation()

  const recharger = useCallback(async () => {
    const [campings, comptes, demandes] = await Promise.all([
      supabase.rpc('direction_campings'),
      supabase.rpc('direction_comptes_sans_camping'),
      supabase.from('candidatures').select('id, created_at, nom, email, camping, emplacements, message').order('created_at', { ascending: false }),
    ])
    const erreur = campings.error || comptes.error || demandes.error
    setEchec(!!erreur)
    if (!erreur) setDonnees({ campings: campings.data, comptes: comptes.data, demandes: demandes.data })
  }, [])

  // C'est #root qui défile (index.css) : sans cela, une page s'ouvre au milieu.
  useEffect(() => { document.getElementById('root')?.scrollTo(0, 0) }, [pathname])

  // Relu en entrant, en revenant d'un espace gérant et au retour sur l'onglet.
  const enGerant = pathname.startsWith('/admin')
  useEffect(() => {
    if (enGerant) return
    const auRetour = () => { if (document.visibilityState === 'visible') recharger() }
    recharger() // eslint-disable-line react-hooks/set-state-in-effect
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [recharger, enGerant])

  const ouvrir = useCallback(async (slug, ecran = 'overview') => {
    const { data, error } = await supabase.from('campings').select('*').eq('slug', slug).maybeSingle()
    if (error || !data) { toast(traduireErreur(error, 'Camping introuvable.'), 'erreur'); naviguer('/campings'); return }
    sessionStorage.setItem(CLE_OUVERT, slug)
    setOuvert(data)
    naviguer(`/admin/${ecran}`)
  }, [naviguer])

  // Page rechargée dans un espace gérant : rouvrir le même camping, au même écran.
  const reprise = enGerant && !ouvert ? sessionStorage.getItem(CLE_OUVERT) : null
  useEffect(() => {
    if (reprise) ouvrir(reprise, pathname.replace(/^\/admin\/?/, '') || 'overview') // eslint-disable-line react-hooks/set-state-in-effect
  }, [reprise]) // eslint-disable-line react-hooks/exhaustive-deps
  if (reprise) return <Ecran>Chargement…</Ecran>

  if (enGerant && ouvert) {
    return (
      <Routes>
        {/* key : changer de camping remonte tous les écrans, aucune donnée de l'autre ne reste. */}
        <Route element={<AdminLayout key={ouvert.id} direction camping={ouvert} gerant={{ email: session.user.email }}
                                     onLogout={() => naviguer(`/campings/${ouvert.slug}`)} />}>
          {routesGerant({ camping: ouvert, setCamping: setOuvert })}
          <Route path="*" element={<Navigate to="/admin/overview" replace />} />
        </Route>
      </Routes>
    )
  }

  if (echec && !donnees) return <ErreurReseau onReessayer={recharger} />
  if (!donnees) return <Ecran>Chargement…</Ecran>
  return (
    <DirectionContexte value={{ ...donnees, recharger, ouvrir, session }}>
      <Routes>
        <Route element={<Cadre />}>
          <Route path="/" element={<Accueil />} />
          <Route path="/campings" element={<Campings />} />
          <Route path="/campings/:slug" element={<Fiche />} />
          <Route path="/nouveau" element={<Nouveau />} />
          <Route path="/comptes" element={<Comptes />} />
          <Route path="/demandes" element={<Demandes />} />
          <Route path="/moi" element={<Moi />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DirectionContexte>
  )
}
