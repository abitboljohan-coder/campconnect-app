import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { traduireErreur } from '../admin/lib/erreurs'
import { Alerte } from '../admin/components/Bloc'
import { barre, bouton, jetons } from '../admin/theme'
import { Champ, Pile } from '../design'
import { copier } from './actions'
import ChangerMotDePasse from './ChangerMotDePasse'

// Lien expiré ou déjà utilisé : Supabase le signale dans l'adresse. Lu au chargement, avant qu'elle soit nettoyée.
const LIEN_REFUSE = /error_code=|error=/.test(window.location.hash + window.location.search)

/** Email et mot de passe, puis code à 6 chiffres. La base refuse tout sans le code. */
export default function Connexion({ session, acces, onCode, nouveauMdp, onMdp }) {
  return (
    <div className="cc-sombre" style={{ minHeight: '100dvh', background: barre.fond, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <div style={{ width: '100%', maxWidth: 400, background: jetons.surface, borderRadius: 18, padding: 24, color: jetons.texte }}>
        <Pile espace="lg">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src="/logo-mark.png" alt="" width={36} height={38} style={{ objectFit: 'contain' }} />
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>CampConnect · Direction</h1>
          </div>
          {nouveauMdp ? <><p>Choisis ton nouveau mot de passe.</p><ChangerMotDePasse onFait={onMdp} /></> : !session ? <MotDePasse /> : acces === 'code' ? <Code onCode={onCode} /> : (
            <>
              <Alerte type="erreur">Le compte {session.user.email} n’a pas accès à la direction.</Alerte>
              <button type="button" style={bouton.secondaire} onClick={() => supabase.auth.signOut({ scope: 'local' })}>Changer de compte</button>
            </>
          )}
        </Pile>
      </div>
    </div>
  )
}

function MotDePasse() {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState(LIEN_REFUSE ? 'Ce lien a expiré ou a déjà servi. Demandes-en un nouveau ci-dessous.' : '')
  const [info, setInfo] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function entrer(e) {
    e.preventDefault()
    setErreur(''); setInfo(''); setEnvoi(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: motDePasse })
    setEnvoi(false)
    if (error) setErreur(traduireErreur(error, 'Connexion impossible. Réessaie.'))
  }

  async function oublie() {
    setErreur(''); setInfo('')
    if (!email.trim()) { setErreur('Écris d’abord ton email.'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/direction` })
    if (error) setErreur(traduireErreur(error))
    else setInfo('Si ce compte existe, un email vient de partir. Ouvre son lien sur cet appareil et choisis un nouveau mot de passe.')
  }

  return (
    <form onSubmit={entrer}>
      <Pile espace="md">
        <Champ libelle="Email" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
        <Champ libelle="Mot de passe" type="password" required autoComplete="current-password" value={motDePasse} onChange={e => setMotDePasse(e.target.value)} />
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        {info && <Alerte>{info}</Alerte>}
        <button type="submit" disabled={envoi} style={bouton.principal}>{envoi ? 'Connexion…' : 'Continuer'}</button>
        <button type="button" onClick={oublie} style={{ ...bouton.secondaire, border: 'none' }}>Oublié ? Changer mon mot de passe</button>
      </Pile>
    </form>
  )
}

function Code({ onCode }) {
  const [facteur, setFacteur] = useState(undefined)   // undefined : on cherche ; null : à créer
  const [nouveau, setNouveau] = useState(null)        // { id, qr_code, secret, uri } pendant la création
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    let actif = true
    supabase.auth.mfa.listFactors().then(({ data, error }) => {
      if (!actif) return
      if (error) setErreur(traduireErreur(error))
      setFacteur(data?.totp?.[0] || null)   // « totp » ne contient que les facteurs validés
    })
    return () => { actif = false }
  }, [])

  async function creer() {
    setErreur(''); setEnvoi(true)
    // Une création abandonnée en route bloquerait la suivante.
    const { data: liste } = await supabase.auth.mfa.listFactors()
    for (const f of liste?.all || []) if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id })
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'CampConnect', friendlyName: 'Direction' })
    setEnvoi(false)
    if (error) setErreur(traduireErreur(error, 'Impossible de préparer le code. Réessaie.'))
    else setNouveau({ id: data.id, ...data.totp })
  }

  async function valider(e) {
    e.preventDefault()
    setErreur(''); setEnvoi(true)
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: facteur?.id || nouveau.id, code: code.replace(/\s/g, '') })
    setEnvoi(false)
    if (error) { setErreur('Code refusé. Prends le code affiché maintenant.'); return }
    onCode()
  }

  const sortir = <button type="button" onClick={() => supabase.auth.signOut({ scope: 'local' })} style={{ ...bouton.secondaire, border: 'none' }}>Changer de compte</button>
  if (facteur === undefined) return <p>Chargement…</p>
  if (!facteur && !nouveau) {
    return (
      <Pile espace="md">
        <p>Dernière étape, une seule fois : relier ton téléphone. Il te donnera un code à 6 chiffres à chaque connexion.</p>
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <button type="button" disabled={envoi} onClick={creer} style={bouton.principal}>Relier mon téléphone</button>
        {sortir}
      </Pile>
    )
  }
  return (
    <form onSubmit={valider}>
      <Pile espace="md">
        {nouveau && (
          <>
            <p><strong>Sur ton iPhone :</strong> touche ce bouton et choisis « Mots de passe ».</p>
            <a href={nouveau.uri} style={bouton.secondaire}>Ajouter à Mots de passe</a>
            <p>Sur ordinateur : scanne ce carré avec l’appareil photo du téléphone.</p>
            <img src={nouveau.qr_code} alt="QR code à scanner" width={180} height={180} style={{ alignSelf: 'center', background: '#fff' }} />
            <button type="button" onClick={() => copier(nouveau.secret)} style={{ ...bouton.secondaire, border: 'none' }}>Copier la clé à la place</button>
          </>
        )}
        <Champ libelle="Code à 6 chiffres" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" required autoFocus={!nouveau}
               value={code} onChange={e => setCode(e.target.value)} style={{ fontSize: 22, letterSpacing: 4, textAlign: 'center' }} />
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <button type="submit" disabled={envoi} style={bouton.principal}>{envoi ? 'Vérification…' : 'Entrer'}</button>
        {sortir}
      </Pile>
    </form>
  )
}
