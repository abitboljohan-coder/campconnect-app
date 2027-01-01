import { Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { Vide } from '../../admin/components/Lignes'
import { libellePrix } from '../../lib/commandes'
import { useDirection } from '../contexte'
import { Chiffres, LigneAction, Statut } from '../Elements'
import { aVerifier } from '../regles'

const somme = (liste, champ) => liste.reduce((s, c) => s + Number(c[champ]), 0)

export default function Accueil() {
  const { campings, comptes, demandes, ouvrir } = useDirection()
  const actifs = campings.filter(c => c.statut !== 'arrete')
  const nombre = statut => campings.filter(c => c.statut === statut).length
  // Les vrais campings d'abord : un client qui attend passe avant une démo incomplète.
  const rang = { client: 0, essai: 1, apercu: 2, demo: 3 }
  const aFaire = actifs.map(c => ({ c, points: aVerifier(c) })).filter(x => x.points.length)
    .sort((a, b) => rang[a.c.statut] - rang[b.c.statut] || a.c.nom.localeCompare(b.c.nom, 'fr'))

  return (
    <Pile espace="xl">
      <EnTete titre="Accueil" sous="Tous tes campings d’un coup d’œil." />
      <Chiffres valeurs={[
        [nombre('client'), 'clients'], [nombre('essai'), 'en essai'], [nombre('apercu'), 'aperçus'],
        [somme(actifs, 'vrais'), 'vrais vacanciers'], [somme(actifs, 'telephones'), 'téléphones à prévenir'],
        [somme(actifs, 'commandes'), 'articles commandés'], [libellePrix(somme(actifs, 'a_encaisser')), 'à encaisser par les campings'],
      ]} />
      {aFaire.length === 0 && <Vide>Rien à faire : tout est en ordre.</Vide>}
      {aFaire.map(({ c, points }) => (
        <Bloc key={c.id}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ flex: 1, fontSize: 17, minWidth: 0 }}>{c.nom}</h2><Statut statut={c.statut} />
          </div>
          <div>{points.map(p => (
            <LigneAction key={p.texte} titre={p.texte} {...(p.vers ? { onClick: () => ouvrir(c.slug, p.vers) } : { vers: `/campings/${c.slug}` })} />
          ))}</div>
        </Bloc>
      ))}
      <Bloc titre="Gens qui t’ont contacté">
        <div>
          <LigneAction vers="/demandes" titre="Demandes du formulaire" sous={`${demandes.length} reçue${demandes.length > 1 ? 's' : ''}`} />
          <LigneAction vers="/comptes" titre="Inscrits sans camping" sous={`${comptes.length} compte${comptes.length > 1 ? 's' : ''} : à rappeler`} />
        </div>
      </Bloc>
    </Pile>
  )
}
