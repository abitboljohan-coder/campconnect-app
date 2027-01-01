import { supabase } from '../../supabase'
import { toast } from '../../toast'
import { Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { Ligne, Vide } from '../../admin/components/Lignes'
import { bouton } from '../../admin/theme'
import { useDirection } from '../contexte'
import { copier } from '../actions'

export default function Demandes() {
  const { demandes, recharger } = useDirection()
  async function supprimer(d) {
    if (!confirm(`Supprimer la demande de ${d.camping || d.nom || d.email} ?`)) return
    const { data, error } = await supabase.from('candidatures').delete().eq('id', d.id).select('id')
    const fait = !error && data?.length > 0
    toast(fait ? 'Supprimée' : 'Suppression impossible', fait ? 'succes' : 'erreur')
    recharger()
  }
  return (
    <Pile espace="xl">
      <EnTete titre="Demandes" sous="Envoyées par le formulaire du site." />
      {demandes.length === 0 ? <Vide>Aucune demande.</Vide> : (
        <Bloc><div>{demandes.map(d => (
          <Ligne key={d.id} gauche={d.camping || d.nom || 'Sans nom'} droite={new Date(d.created_at).toLocaleDateString('fr-FR')}
                 sous={[d.camping && d.nom, d.email, d.emplacements && `${d.emplacements} emplacements`, d.message].filter(Boolean).join(' · ')}>
            {d.email && <button type="button" style={bouton.secondaire} onClick={() => copier(d.email)}>Copier l’email</button>}
            <button type="button" style={bouton.danger} onClick={() => supprimer(d)}>Supprimer</button>
          </Ligne>
        ))}</div></Bloc>
      )}
    </Pile>
  )
}
