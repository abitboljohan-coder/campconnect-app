import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from '../../toast'
import { Champ, Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { bouton, couleurCampingParDefaut, jetons } from '../../admin/theme'
import { useDirection } from '../contexte'
import { appeler } from '../actions'
import { Choix, Interrupteur } from '../Elements'
import { FORMULES, STATUTS, slugify } from '../regles'

export default function Nouveau() {
  const { campings, recharger } = useDirection()
  const naviguer = useNavigate()
  const principal = campings.find(c => c.auto_nuit)
  const [forme, setForme] = useState({
    nom: '', slug: '', couleur: couleurCampingParDefaut, statut: 'apercu', formule: 'base', modele: principal?.id || '', demo: true,
  })
  const [envoi, setEnvoi] = useState(false)
  const poser = champ => e => setForme(f => ({ ...f, [champ]: e.target.value }))
  const slug = forme.slug || slugify(forme.nom)
  const demo = forme.demo && !!forme.modele

  async function creer(e) {
    e.preventDefault()
    if (envoi) return
    setEnvoi(true)
    const { ok, data } = await appeler('direction_creer', { p: { ...forme, slug, demo, modele: forme.modele || null } })
    if (ok) {
      await recharger()
      toast('Camping créé', 'succes')
      naviguer(`/campings/${data.slug}`)
    }
    setEnvoi(false)
  }

  return (
    <Pile espace="xl">
      <Link to="/campings" style={{ color: jetons.marqueTexte, fontSize: 15, minHeight: 32 }}>‹ Campings</Link>
      <EnTete titre="Nouveau camping" sous="Il est prêt tout de suite. Logo, carte et infos se règlent ensuite." />
      <Bloc>
        <form onSubmit={creer}>
          <Pile espace="lg">
            <Champ libelle="Nom" required minLength={2} maxLength={80} value={forme.nom} onChange={poser('nom')} placeholder="Camping Le Valenty" />
            <Champ libelle="Adresse dans l’app" value={slug} onChange={poser('slug')} maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" required
                   autoCapitalize="none" autoCorrect="off" aide={`app.campconnect.fr/?camping=${slug || '…'} · ne se change plus ensuite`} />
            <Champ libelle="Couleur" type="color" value={forme.couleur} onChange={poser('couleur')} style={{ padding: 4, width: 88 }} />
            <Choix libelle="Où en est-il ?" value={forme.statut} onChange={poser('statut')} options={Object.entries(STATUTS).filter(([id]) => id !== 'arrete')} />
            <Choix libelle="Formule" value={forme.formule} onChange={poser('formule')} options={Object.entries(FORMULES)} />
            <Choix libelle="Partir des infos de" value={forme.modele} onChange={poser('modele')}
                   options={[['', 'Rien : camping vide'], ...campings.map(c => [c.id, c.nom])]} />
            {forme.modele && (
              <Interrupteur actif={forme.demo} titre="Remplir comme une démo" onChange={v => setForme(f => ({ ...f, demo: v }))}
                            detail="Copie les personnages, groupes et animations. À couper pour un vrai camping." />
            )}
            <button type="submit" disabled={envoi} style={bouton.principal}>{envoi ? 'Création…' : 'Créer le camping'}</button>
          </Pile>
        </form>
      </Bloc>
    </Pile>
  )
}
