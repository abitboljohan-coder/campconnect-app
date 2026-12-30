import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from '../supabase'
import AdminLogin from './AdminLogin'
import AdminLayout from './AdminLayout'
import Overview from './pages/Overview'
import Apparence from './pages/Apparence'
import Animations from './pages/Animations'
import CommandesAdmin from './pages/Commandes'
import Carte from './pages/Carte'
import Stats from './pages/Stats'
import Moderation from './pages/Moderation'
import Signalements from './pages/Signalements'
import Parametres from './pages/Parametres'
import InfosAdmin from './pages/Infos'
import { barre, variablesAdmin } from './theme'
import { retirerSplash } from '../splash'

function slugify(nom) {
  return nom.toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export default function AdminApp() {
  const [session, setSession] = useState(null)
  const [gerant, setGerant]   = useState(null)
  const [camping, setCamping] = useState(null)
  const [loading, setLoading] = useState(true)
  const [erreurCreation, setErreurCreation] = useState('')

  // Le calque de démarrage d'index.html couvre les deux applications. Sans ce
  // retrait, l'administration se chargeait normalement mais restait cachée
  // dessous, avec une barre de progression qui tournait sans fin.
  useEffect(() => {
    if (!loading) retirerSplash()
  }, [loading])

  // Les boutons et champs partagés lisent leur couleur dans les propriétés CSS
  // de la racine, réglées pour l'app vacancier. L'admin pose les siennes le
  // temps d'être affichée, et rend les précédentes en partant.
  useEffect(() => {
    const racine = document.documentElement
    const avant = Object.keys(variablesAdmin).map(k => [k, racine.style.getPropertyValue(k)])
    for (const [k, v] of Object.entries(variablesAdmin)) racine.style.setProperty(k, v)
    return () => {
      for (const [k, v] of avant) {
        if (v) racine.style.setProperty(k, v)
        else racine.style.removeProperty(k)
      }
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (s) {
        setSession(s)
        loadGerant(s)
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (!s) { setGerant(null); setCamping(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function loadGerant(s) {
    const { data: ger } = await supabase
      .from('gerants')
      .select('*, campings(*)')
      .eq('user_id', s.user.id)
      .maybeSingle()

    if (ger) {
      setGerant(ger)
      setCamping(ger.campings)
      setLoading(false)
      return
    }

    // Pas encore de gérant : créer le camping mémorisé au signup (1re connexion confirmée).
    // Le nom est relu dans le compte s'il n'est pas sur cet appareil : le
    // gérant a pu s'inscrire sur son téléphone et se connecter ailleurs.
    const pending = localStorage.getItem('pendingCamping') || s.user.user_metadata?.nom_camping
    if (pending) {
      const res = await createCamping(s, pending)
      if (res) {
        setGerant(res.gerant)
        setCamping(res.gerant.campings)
        localStorage.removeItem('pendingCamping')
      } else {
        // Échec muet auparavant : le gérant revenait à la connexion sans savoir pourquoi.
        setErreurCreation("Votre espace camping n'a pas pu être créé. Vérifiez la connexion, puis reconnectez-vous pour réessayer.")
      }
    }
    setLoading(false)
  }

  async function createCamping(s, nom) {
    let slug = slugify(nom)
    const { data: exists } = await supabase.from('campings').select('id').eq('slug', slug).maybeSingle()
    if (exists) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`

    const { data: camping, error: e1 } = await supabase.from('campings')
      .insert({ nom: nom.trim(), slug }).select().single()
    if (e1) return null

    const { data: gerant, error: e2 } = await supabase.from('gerants')
      .insert({ user_id: s.user.id, camping_id: camping.id, email: s.user.email })
      .select('*, campings(*)').single()
    if (e2) return null

    return { gerant }
  }

  async function logout() {
    await supabase.auth.signOut()
    setGerant(null)
    setCamping(null)
  }

  if (loading) return (
    <div style={{
      minHeight: '100dvh', background: barre.fond,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ color: barre.texte, fontSize: 16 }}>Chargement…</div>
    </div>
  )

  return (
    <BrowserRouter>
      <Routes>
        {!session || !gerant ? (
          <Route path="*" element={
            <AdminLogin erreurInitiale={erreurCreation}
              onLogin={(s) => { setSession(s); setErreurCreation(''); setLoading(true); loadGerant(s) }} />
          } />
        ) : (
          <Route element={<AdminLayout gerant={gerant} camping={camping} onLogout={logout} />}>
            <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
            <Route path="/admin/overview" element={<Overview camping={camping} />} />
            <Route path="/admin/apparence" element={
              <Apparence camping={camping} setCamping={setCamping} />
            } />
            <Route path="/admin/animations" element={<Animations camping={camping} />} />
            <Route path="/admin/commandes" element={<CommandesAdmin camping={camping} />} />
            <Route path="/admin/carte" element={<Carte camping={camping} setCamping={setCamping} />} />
            <Route path="/admin/infos" element={<InfosAdmin camping={camping} setCamping={setCamping} />} />
            <Route path="/admin/stats" element={<Stats camping={camping} />} />
            <Route path="/admin/signalements" element={<Signalements camping={camping} />} />
            <Route path="/admin/moderation" element={<Moderation camping={camping} />} />
            <Route path="/admin/parametres" element={
              <Parametres camping={camping} session={session} setCamping={setCamping} />
            } />
            <Route path="*" element={<Navigate to="/admin/overview" replace />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  )
}
