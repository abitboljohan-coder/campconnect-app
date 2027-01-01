import { Link } from 'react-router-dom'
import { Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { Ligne, Vide } from '../../admin/components/Lignes'
import { bouton } from '../../admin/theme'
import { useDirection } from '../contexte'
import { copier } from '../actions'
import { LigneAction } from '../Elements'

const jourFr = iso => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'jamais')

export default function Comptes() {
  const { campings, comptes } = useDirection()
  const gerants = campings.flatMap(c => c.gerants.map(g => ({ ...g, c }))).sort((a, b) => (b.vu || '').localeCompare(a.vu || ''))
  return (
    <Pile espace="xl">
      <EnTete titre="Comptes" sous="Qui peut gérer un camping, et qui s’est inscrit sans aller au bout." />
      <Bloc titre={`Gérants (${gerants.length})`}>
        {gerants.length === 0 ? <Vide>Aucun gérant.</Vide> : (
          <div>{gerants.map(g => <LigneAction key={g.user_id} vers={`/campings/${g.c.slug}`} titre={g.email} sous={`${g.c.nom} · vu : ${jourFr(g.vu)}`} />)}</div>
        )}
        <p style={{ fontSize: 14 }}>Pour ajouter un gérant ou changer son mot de passe, ouvre la fiche de son <Link to="/campings" style={{ textDecoration: 'underline' }}>camping</Link>.</p>
      </Bloc>
      <Bloc titre={`Inscrits sans camping (${comptes.length})`}>
        {comptes.length === 0 ? <Vide>Personne.</Vide> : (
          <div>{comptes.map(u => (
            <Ligne key={u.email} gauche={u.camping || u.email} droite={jourFr(u.cree)}
                   sous={`${u.camping ? `${u.email} · ` : ''}${u.confirme ? 'email confirmé' : 'n’a jamais confirmé son email'}`}>
              <button type="button" style={bouton.secondaire} onClick={() => copier(u.email)}>Copier l’email</button>
            </Ligne>
          ))}</div>
        )}
      </Bloc>
    </Pile>
  )
}
