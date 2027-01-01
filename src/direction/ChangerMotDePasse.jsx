import { useState } from 'react'
import { supabase } from '../supabase'
import { toast } from '../toast'
import { traduireErreur } from '../admin/lib/erreurs'
import { Alerte } from '../admin/components/Bloc'
import { bouton } from '../admin/theme'
import { Champ, Pile } from '../design'

export default function ChangerMotDePasse({ onFait }) {
  const [motDePasse, setMotDePasse] = useState('')
  const [visible, setVisible] = useState(false)
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  async function changer(e) {
    e.preventDefault()
    setErreur(''); setEnvoi(true)
    const { error } = await supabase.auth.updateUser({ password: motDePasse })
    setEnvoi(false)
    if (error) { setErreur(traduireErreur(error)); return }
    setMotDePasse('')
    toast('Mot de passe changé', 'succes')
    onFait?.()
  }
  return (
    <form onSubmit={changer}>
      <Pile espace="md">
        <Champ libelle="Nouveau mot de passe" type={visible ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" required minLength={12}
               value={motDePasse} onChange={e => setMotDePasse(e.target.value)} aide="12 caractères au moins : ce compte ouvre tous les campings." />
        {erreur && <Alerte type="erreur">{erreur}</Alerte>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="submit" disabled={envoi} style={bouton.principal}>{envoi ? 'Enregistrement…' : 'Changer mon mot de passe'}</button>
          <button type="button" style={bouton.secondaire} onClick={() => setVisible(v => !v)}>{visible ? 'Masquer' : 'Voir'}</button>
        </div>
      </Pile>
    </form>
  )
}
