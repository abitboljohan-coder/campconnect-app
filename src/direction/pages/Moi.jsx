import { useState } from 'react'
import { supabase } from '../../supabase'
import { toast } from '../../toast'
import { traduireErreur } from '../../admin/lib/erreurs'
import { Champ, Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { bouton } from '../../admin/theme'
import { useDirection } from '../contexte'

export default function Moi() {
  const { session } = useDirection()
  const [motDePasse, setMotDePasse] = useState('')
  const [envoi, setEnvoi] = useState(false)
  async function changer(e) {
    e.preventDefault()
    setEnvoi(true)
    const { error } = await supabase.auth.updateUser({ password: motDePasse })
    setEnvoi(false)
    toast(error ? traduireErreur(error) : 'Mot de passe changé', error ? 'erreur' : 'succes')
    if (!error) setMotDePasse('')
  }
  return (
    <Pile espace="xl">
      <EnTete titre="Moi" sous={session.user.email} />
      <Bloc titre="Mot de passe">
        <form onSubmit={changer}>
          <Pile espace="md">
            <Champ libelle="Nouveau mot de passe" type="password" autoComplete="new-password" required minLength={12} value={motDePasse}
                   onChange={e => setMotDePasse(e.target.value)} aide="12 caractères au moins : ce compte ouvre tous les campings." />
            <button type="submit" disabled={envoi} style={{ ...bouton.principal, alignSelf: 'flex-start' }}>Changer</button>
          </Pile>
        </form>
      </Bloc>
      <button type="button" style={{ ...bouton.secondaire, alignSelf: 'flex-start' }} onClick={() => supabase.auth.signOut({ scope: 'local' })}>Se déconnecter</button>
    </Pile>
  )
}
