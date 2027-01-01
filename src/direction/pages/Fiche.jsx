import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from '../../toast'
import { Champ, Pile } from '../../design'
import { Bloc, EnTete } from '../../admin/components/Bloc'
import { Ligne, Vide } from '../../admin/components/Lignes'
import { bouton, jetons } from '../../admin/theme'
import { libellePrix } from '../../lib/commandes'
import { useDirection } from '../contexte'
import { appeler, copier, gererCompte } from '../actions'
import { Chiffres, Choix, Identifiants, Interrupteur, LigneAction, Statut } from '../Elements'
import { FORMULES, OPTIONS, STATUTS, aVerifier, groupesVisibles } from '../regles'

const ECRANS = [
  ['overview', 'Accueil et message à tous'], ['animations', 'Animations'], ['commandes', 'Pain et repas'],
  ['carte', 'Carte'], ['infos', 'Infos pratiques'], ['apparence', 'Logo et couleurs'], ['moderation', 'Modération'],
  ['signalements', 'Signalements'], ['stats', 'Statistiques'], ['parametres', 'QR code et réglages'],
]
const jourFr = iso => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'jamais')

export default function Fiche() {
  const { slug } = useParams()
  const { campings, recharger, ouvrir } = useDirection()
  const c = campings.find(x => x.slug === slug)
  if (!c) return <Vide>Ce camping n’existe pas. <Link to="/campings" style={{ textDecoration: 'underline' }}>Retour à la liste</Link></Vide>

  async function regler(p) {
    const { ok } = await appeler('direction_regler', { p_camping: c.id, p })
    if (ok) toast('Enregistré', 'succes')
    await recharger()
  }
  const points = aVerifier(c)
  const aUneOption = Object.values(c.options).some(Boolean)

  return (
    <Pile espace="xl">
      <Link to="/campings" style={{ color: jetons.marqueTexte, fontSize: 15, minHeight: 32 }}>‹ Campings</Link>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {c.logo_url && <img src={c.logo_url} alt="" width={52} height={52} style={{ borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} />}
        <div style={{ flex: 1, minWidth: 0 }}><EnTete titre={c.nom} sous={`app.campconnect.fr/?camping=${c.slug}`} /></div>
        <Statut statut={c.statut} />
      </div>

      {points.length > 0 && (
        <Bloc titre="À voir">
          <div>{points.map(p => (p.vers
            ? <LigneAction key={p.texte} titre={p.texte} onClick={() => ouvrir(c.slug, p.vers)} />
            : <p key={p.texte} style={{ padding: '12px 0', borderBottom: `1px solid ${jetons.bordure}`, fontSize: 15, fontWeight: 600 }}>{p.texte}</p>))}</div>
        </Bloc>
      )}

      <Chiffres valeurs={[
        [c.vrais, 'vrais vacanciers'], [c.faux, 'personnages de démo'], [groupesVisibles(c), 'groupes visibles'],
        [c.animations, 'animations à venir'], [c.telephones, 'téléphones à prévenir'], [c.commandes, 'articles commandés'],
        [libellePrix(c.a_encaisser), 'à encaisser'], [c.note_moyenne ? `${String(c.note_moyenne).replace('.', ',')}/5` : '–', 'avis de séjour'],
      ]} />

      <Bloc titre="Gérer ce camping">
        <div>
          {ECRANS.map(([ecran, nom]) => <LigneAction key={ecran} titre={nom} onClick={() => ouvrir(c.slug, ecran)} />)}
          {aUneOption && <LigneAction titre="Services (options)" onClick={() => ouvrir(c.slug, 'options')} />}
        </div>
      </Bloc>

      <Bloc titre="Suivi">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <Choix libelle="Où en est-il ?" value={c.statut} onChange={e => regler({ statut: e.target.value })} options={Object.entries(STATUTS)} />
          <Choix libelle="Formule" value={c.formule} onChange={e => regler({ formule: e.target.value })} options={Object.entries(FORMULES)} />
        </div>
        <Note key={c.id} note={c.note} onSave={note => regler({ note })} />
      </Bloc>

      <Bloc titre="Options">
        <div>{Object.entries(OPTIONS).map(([id, o]) => (
          <Interrupteur key={id} actif={c.options[id]} titre={o.nom} detail={o.detail} onChange={v => regler({ [id]: v })} />
        ))}</div>
      </Bloc>

      <ComptesGerants c={c} recharger={recharger} />

      <Bloc titre="Accès et démo">
        <div>
          <Interrupteur actif={c.acces_libre} titre="Entrée libre" detail="On entre sans QR code ni code. À couper pour un vrai camping." onChange={v => regler({ acces_libre: v })} />
          <Interrupteur actif={c.masque_liste} titre="Caché de la liste" detail="N’apparaît pas quand on cherche un camping dans l’app." onChange={v => regler({ masque_liste: v })} />
          {!c.auto_nuit && <Interrupteur actif={c.auto} titre="Démo toujours à jour" detail="Chaque heure, les groupes et animations sont remis à aujourd’hui." onChange={v => regler({ auto: v })} />}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <a href={`/?camping=${c.slug}`} target="_blank" rel="noreferrer" style={bouton.secondaire}>Ouvrir côté vacancier</a>
          <button type="button" style={bouton.secondaire} onClick={() => copier(`https://app.campconnect.fr/?camping=${c.slug}`)}>Copier le lien</button>
        </div>
      </Bloc>

      {!c.auto_nuit && <Danger c={c} recharger={recharger} />}
      <p style={{ fontSize: 13, color: jetons.texteDoux }}>Créé le {jourFr(c.created_at)} · dernier vrai vacancier : {jourFr(c.dernier)}</p>
    </Pile>
  )
}

function Note({ note, onSave }) {
  const [texte, setTexte] = useState(note)
  return (
    <>
      <Champ libelle="Note pour toi" multiligne maxLength={2000} value={texte} onChange={e => setTexte(e.target.value)} placeholder="Ce qu’on s’est dit, la prochaine étape…" />
      {texte !== note && <button type="button" style={{ ...bouton.principal, alignSelf: 'flex-start' }} onClick={() => onSave(texte)}>Enregistrer la note</button>}
    </>
  )
}

function ComptesGerants({ c, recharger }) {
  const [email, setEmail] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [remis, setRemis] = useState(null)   // { email, motDePasse }

  async function agir(action, adresse, question) {
    if (envoi || (question && !confirm(question))) return
    setEnvoi(true)
    const { ok, motDePasse } = await gererCompte(action, adresse, c.id)
    setEnvoi(false)
    if (!ok) return
    if (motDePasse) setRemis({ email: adresse, motDePasse })
    else toast(action === 'retirer' ? 'Accès retiré' : 'Compte ajouté, avec son mot de passe habituel', 'succes')
    if (action === 'attribuer') setEmail('')
    recharger()
  }

  return (
    <Bloc titre="Comptes du gérant">
      {c.gerants.length === 0 && <p style={{ color: jetons.texteDoux, fontSize: 15 }}>Personne ne peut encore se connecter pour ce camping.</p>}
      {c.gerants.length > 0 && (
        <div>{c.gerants.map(g => (
          <Ligne key={g.user_id} gauche={g.email} droite="" sous={`Dernière connexion : ${jourFr(g.vu)}`}>
            <button type="button" disabled={envoi} style={bouton.secondaire}
                    onClick={() => agir('mot_de_passe', g.email, `Donner un nouveau mot de passe à ${g.email} ? L’ancien ne marchera plus.`)}>Nouveau mot de passe</button>
            <button type="button" disabled={envoi} style={bouton.danger}
                    onClick={() => agir('retirer', g.email, `Retirer l’accès de ${g.email} à ${c.nom} ? Le camping reste intact.`)}>Retirer</button>
          </Ligne>
        ))}</div>
      )}
      {remis && <Identifiants {...remis} onFermer={() => setRemis(null)} />}
      <form onSubmit={e => { e.preventDefault(); agir('attribuer', email.trim()) }}>
        <Pile espace="md">
          <Champ libelle="Ajouter un compte" type="email" required autoComplete="off" placeholder="email du gérant" value={email} onChange={e => setEmail(e.target.value)}
                 aide="Aucun email ne part : le mot de passe s’affiche ici, tu le lui donnes." />
          <button type="submit" disabled={envoi} style={{ ...bouton.principal, alignSelf: 'flex-start' }}>Créer le compte</button>
        </Pile>
      </form>
    </Bloc>
  )
}

function Danger({ c, recharger }) {
  const naviguer = useNavigate()
  async function vider() {
    if (!confirm(`Vider la démo de ${c.nom} ?\n\nLes personnages inventés et les groupes qu’ils ont créés sont supprimés. Les vrais vacanciers, les animations, la carte et les infos restent.`)) return
    const { ok } = await appeler('direction_vider_demo', { p_camping: c.id })
    if (ok) toast('Démo vidée', 'succes')
    recharger()
  }
  async function supprimer() {
    const saisi = prompt(`Supprimer ${c.nom} et TOUTES ses données, pour toujours ?\n\nPour confirmer, écris : ${c.slug}`)
    if (saisi === null) return
    const { ok } = await appeler('direction_supprimer', { p_camping: c.id, p_slug: saisi.trim() })
    if (!ok) return
    toast('Camping supprimé', 'succes')
    naviguer('/campings')
    recharger()
  }
  return (
    <Bloc titre="Zone sensible">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" disabled={!c.faux} style={c.faux ? bouton.danger : bouton.inactif} onClick={vider}>Vider la démo</button>
        {c.statut === 'arrete' && <button type="button" style={bouton.danger} onClick={supprimer}>Supprimer le camping</button>}
      </div>
      {c.statut !== 'arrete' && <p style={{ fontSize: 13.5, color: jetons.texteDoux }}>Pour supprimer un camping, passe-le d’abord en « Arrêté ».</p>}
    </Bloc>
  )
}
