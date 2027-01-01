import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Champ, Pile, Puce } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { Vide } from '../../admin/components/Lignes'
import { bouton } from '../../admin/theme'
import { useDirection } from '../contexte'
import { LigneAction, Statut } from '../Elements'
import { FORMULES, OPTIONS, STATUTS, aVerifier, pluriel } from '../regles'

const resume = c => {
  const points = aVerifier(c).length
  return [
    FORMULES[c.formule], ...Object.keys(OPTIONS).filter(o => c.options[o]).map(o => OPTIONS[o].nom),
    pluriel(c.vrais, 'vrai vacancier', 'vrais vacanciers'), points && pluriel(points, 'point à voir', 'points à voir'),
  ].filter(Boolean).join(' · ')
}

export default function Campings() {
  const { campings } = useDirection()
  const [cherche, setCherche] = useState('')
  const [statut, setStatut] = useState(null)
  const visibles = campings.filter(c => (!statut || c.statut === statut)
    && `${c.nom} ${c.slug} ${c.note}`.toLowerCase().includes(cherche.trim().toLowerCase()))

  return (
    <Pile espace="xl">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <EnTete titre="Campings" />
        <Link to="/nouveau" style={bouton.principal}>Nouveau camping</Link>
      </div>
      <Champ aria-label="Chercher un camping" type="search" placeholder="Chercher un camping" value={cherche} onChange={e => setCherche(e.target.value)} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Puce taille="sm" actif={!statut} onClick={() => setStatut(null)}>Tous ({campings.length})</Puce>
        {Object.entries(STATUTS).map(([id, nom]) => {
          const n = campings.filter(c => c.statut === id).length
          return n > 0 && <Puce key={id} taille="sm" actif={statut === id} onClick={() => setStatut(id)}>{nom} ({n})</Puce>
        })}
      </div>
      {visibles.length === 0 ? <Vide>Aucun camping ne correspond.</Vide> : (
        <Bloc><div>{visibles.map(c => (
          <LigneAction key={c.id} vers={`/campings/${c.slug}`} titre={c.nom} sous={resume(c)} droite={<Statut statut={c.statut} />} />
        ))}</div></Bloc>
      )}
    </Pile>
  )
}
