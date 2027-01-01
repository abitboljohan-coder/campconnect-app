import { supabase } from '../../supabase'
import { Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { bouton } from '../../admin/theme'
import ChangerMotDePasse from '../ChangerMotDePasse'
import { useDirection } from '../contexte'

export default function Moi() {
  const { session } = useDirection()
  return (
    <Pile espace="xl">
      <EnTete titre="Moi" sous={session.user.email} />
      <Bloc titre="Mot de passe"><ChangerMotDePasse /></Bloc>
      <button type="button" style={{ ...bouton.secondaire, alignSelf: 'flex-start' }} onClick={() => supabase.auth.signOut({ scope: 'local' })}>Se déconnecter</button>
    </Pile>
  )
}
