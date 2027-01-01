import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy, useEffect, useState } from 'react'
import { supabase, ensureAnonSession } from './supabase'
import { isNative } from './native'
import { registerPush, unregisterPush } from './push'
import { lireMonProfil } from './lib/vacanciers'
import { usePresence } from './usePresence'

import Onboarding from './pages/Onboarding'
import Accueil from './pages/Accueil'
import Groupes from './pages/Groupes'
import Chat from './pages/Chat'
import Agenda from './pages/Agenda'
import Profil from './pages/Profil'
import Map from './pages/Map'
import Infos from './pages/Infos'
import Signaler from './pages/Signaler'
import Annonces from './pages/Annonces'
import Commandes from './pages/Commandes'
import Layout from './components/Layout'
import { OPTIONS } from './lib/options'
import { t, useLangue } from './i18n'
import { appliquerTheme } from './design'
import { retirerSplash } from './splash'

// Éteintes dans la plupart des campings : chargées seulement si on les ouvre.
const Options = lazy(() => import('./pages/Options'))

// Génère un identifiant unique et permanent pour cet appareil
function getDeviceId() {
  let id = localStorage.getItem('deviceId')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('deviceId', id)
  }
  return id
}

function getCampingSlug() {
  const pathMatch = window.location.pathname.match(/^\/join\/([^/?#]+)/)
  const isDev = !isNative && (window.location.hostname === 'localhost' || window.location.hostname.startsWith('192.168.'))
  return pathMatch?.[1]
    || new URLSearchParams(window.location.search).get('camping')
    || localStorage.getItem('campingSlug')
    || (isDev ? 'demo' : null)
}

function App() {
  useLangue()
  const [camping, setCamping] = useState(null)
  const [vacancier, setVacancier] = useState(null)
  const [finSejour, setFinSejour] = useState(null) // vacancier dont le séjour est terminé
  const [loading, setLoading] = useState(true)
  // Présence « en ligne » tenue ici, au niveau de l'app : le vacancier compte
  // comme en ligne sur tous les écrans, pas seulement quand l'Accueil est affiché.
  const enLigne = usePresence(vacancier ? camping?.id : null, vacancier?.id)

  const sejourTermine = v => v?.date_depart && v.date_depart < new Date().toISOString().slice(0, 10)

  // Retrait du calque de démarrage dès que l'application a quelque chose à
  // afficher. La mécanique vit dans src/splash.js : elle ne doit dépendre
  // d'aucune des deux applications, sans quoi celle qui l'oublie reste
  // invisible sous le voile.
  useEffect(() => {
    if (!loading) retirerSplash()
  }, [loading])

  useEffect(() => {
    getDeviceId() // garantit un device_id en localStorage (info gérant)
    const slug = getCampingSlug()

    async function init() {
      try {
        // Le chargement est borné dans le temps. Une exception ne suffit pas à
        // s'en protéger : sur un réseau très dégradé — ce qui est la norme dans
        // un camping — les appels réseau n'échouent pas, ils attendent. Sans
        // cette borne, l'écran de démarrage restait affiché indéfiniment.
        // Si la session finit par arriver après coup, elle s'applique quand
        // même : l'application se répare d'elle-même.
        await Promise.race([
          chargerSession(),
          new Promise((_, rejeter) =>
            setTimeout(() => rejeter(new Error('délai de démarrage dépassé')), 7000)),
        ])
      } catch (e) {
        console.error('Initialisation échouée :', e)
      } finally {
        setLoading(false)
      }
    }

    async function chargerSession() {
      // Identité anonyme vérifiable → cloisonnement RLS par camping
      await ensureAnonSession()
      const { data: { user } } = await supabase.auth.getUser()
      const uid = user?.id

      if (!slug) return

      // 1. Charger le camping
      const { data: campingData } = await supabase
        .from('campings').select('*').eq('slug', slug).single()

      if (!campingData) return

      setCamping(campingData)
      localStorage.setItem('campingSlug', campingData.slug)

      // 2. Récupérer le vacancier par son identité auth (accès cloisonné au camping)
      let v = null
      if (uid) {
        const { data } = await lireMonProfil(campingData.id)
        v = data
      }

      if (v) {
        if (sejourTermine(v)) {
          localStorage.removeItem('vacancier')
          setFinSejour(v)
        } else {
          setVacancier(v)
          localStorage.setItem('vacancier', JSON.stringify(v))
        }
      }

    }

    init()

    // Rafraîchir camping sur focus (mises à jour admin en temps réel)
    const onFocus = () => {
      const s = localStorage.getItem('campingSlug')
      if (s) supabase.from('campings').select('*').eq('slug', s).single()
        .then(({ data }) => { if (data) setCamping(data) })
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  // La couleur du camping devient une propriété personnalisée, lue par le CSS et
  // par les composants du système de conception. C'est ce qui remplace le
  // passage de la couleur de composant en composant : un écran n'a plus à
  // connaître le camping pour s'afficher à ses couleurs.
  useEffect(() => { appliquerTheme(camping) }, [camping])

  // Notifications push : enregistrer l'appareil dès que le vacancier est identifié.
  // Suivre les identifiants, pas les objets : une simple modification du profil
  // ou un rafraîchissement du camping ne doit pas réenregistrer l'appareil.
  useEffect(() => {
    if (camping && vacancier) registerPush({ camping, vacancier })
  }, [camping?.id, vacancier?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Rien n'est rendu pendant le chargement : le calque de démarrage d'index.html
  // est encore à l'écran et sera retiré en fondu ci-dessus. Rendre ici un second
  // écran d'attente ferait clignoter l'application à son propre démarrage.
  if (loading) return null

  if (finSejour) return (
    <FinSejour
      vacancier={finSejour}
      camping={camping}
      onRestart={() => setFinSejour(null)}
    />
  )

  return (
    <BrowserRouter>
      <Routes>
        {!camping || !vacancier ? (
          <Route path="*" element={
            <Onboarding
              initialCamping={camping}
              onDone={(c, v) => {
                setCamping(c)
                setVacancier(v)
                localStorage.setItem('campingSlug', c.slug)
                localStorage.setItem('vacancier', JSON.stringify(v))
              }}
            />
          } />
        ) : (
          <Route element={<Layout camping={camping} />}>
            <Route path="/" element={<Accueil camping={camping} vacancier={vacancier} enLigne={enLigne} />} />
            <Route path="/groupes" element={<Groupes camping={camping} vacancier={vacancier} />} />
            <Route path="/chat/:groupeId" element={<Chat camping={camping} vacancier={vacancier} />} />
            <Route path="/map" element={<Map camping={camping} vacancier={vacancier} />} />
            <Route path="/agenda" element={<Agenda camping={camping} vacancier={vacancier} />} />
            <Route path="/infos" element={<Infos camping={camping} />} />
            <Route path="/signaler" element={<Signaler camping={camping} vacancier={vacancier} />} />
            <Route path="/commandes" element={<Commandes camping={camping} vacancier={vacancier} />} />
            {OPTIONS.map(nom => (
              <Route key={nom} path={`/${nom}`} element={
                <Suspense fallback={null}><Options key={nom} nom={nom} camping={camping} vacancier={vacancier} /></Suspense>
              } />
            ))}
            <Route path="/annonces" element={<Annonces camping={camping} vacancier={vacancier} />} />
            <Route path="/profil" element={
              <Profil camping={camping} vacancier={vacancier} onUpdate={setVacancier} onLogout={() => {
                unregisterPush()
                localStorage.removeItem('vacancier')
                localStorage.removeItem('campingSlug')
                setVacancier(null)
                setCamping(null)
              }} />
            } />
            <Route path="*" element={<Navigate to="/" />} />
          </Route>
        )}
      </Routes>
    </BrowserRouter>
  )
}

function FinSejour({ vacancier, camping, onRestart }) {
  useLangue()
  return (
    <div style={{
      minHeight: '100dvh', background: 'linear-gradient(160deg, #0d1f0d 0%, #1b4332 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '24px 20px', textAlign: 'center', fontFamily: 'sans-serif',
    }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>👋</div>
      <h1 style={{ color: '#fff', fontSize: 24, fontWeight: 700, margin: 0 }}>
        {t('fin.bon_retour', { pseudo: vacancier.pseudo })}
      </h1>
      <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: 12, fontSize: 15, maxWidth: 320, lineHeight: 1.6 }}>
        {t('fin.termine', { camping: camping ? `${camping.nom} ` : '' })}
      </p>
      <button
        onClick={onRestart}
        style={{
          marginTop: 28, padding: '14px 28px', borderRadius: 12, border: 'none',
          background: '#639922', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer',
        }}
      >
        {t('fin.de_retour')}
      </button>
    </div>
  )
}

export default App
