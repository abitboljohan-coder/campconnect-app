import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import { toast } from '../../toast'
import { lireOptions, moyenne } from '../../lib/options'
import { ajouterJours, libelleJour, libellePrix, lirePrix, maintenantParis } from '../../lib/commandes'
import ErreurReseau from '../../components/ErreurReseau'
import { Champ, Pile, Puce, espace } from '../../design'
import { bouton, jetons } from '../theme'
import { Bloc, EnTete } from '../components/Bloc'
import { ChoixJour, Ligne, Vide } from '../components/Lignes'
import { traduireErreur } from '../lib/erreurs'

/** Écrans des options allumées pour ce camping (voir src/lib/options.js). */
const ECRANS = [
  ['services', 'Demandes', Services],
  ['creneaux', 'Créneaux', Creneaux],
  ['arrivee', 'Arrivées', Arrivees],
  ['avis', 'Avis', Avis],
]

const DUREES = [30, 60, 90, 120]
const quiEst = x => `${x.pseudo || 'Sans nom'}${x.emplacement ? ` · Emplacement ${x.emplacement}` : ''}`
const dateFr = iso => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export default function Options({ camping }) {
  const { donnees, echec, charger } = useLecture(useCallback(() => lireOptions(camping.id), [camping.id]))
  const [choisie, setChoisie] = useState(null)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return null

  const ecrans = ECRANS.filter(([id]) => donnees[id])
  const [id, , Ecran] = ecrans.find(e => e[0] === choisie) || ecrans[0] || []
  return (
    <Pile espace="xl">
      <EnTete titre="Services" sous="Ce que vos vacanciers réservent, demandent et vous disent." />
      {ecrans.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
          {ecrans.map(([e, nom]) => <Puce key={e} actif={e === id} taille="sm" onClick={() => setChoisie(e)}>{nom}</Puce>)}
        </div>
      )}
      {Ecran ? <Ecran camping={camping} /> : <Vide>Aucune option n’est activée pour votre camping.</Vide>}
    </Pile>
  )
}

/** Lecture relancée au montage, à la demande et au retour sur l'écran. */
function useLecture(lire) {
  const [etat, setEtat] = useState({ donnees: null, echec: false })
  const charger = useCallback(async () => {
    const { data, error } = await lire()
    setEtat(prev => (error ? { ...prev, echec: true } : { donnees: data, echec: false }))
  }, [lire])
  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') charger() }
    charger() // eslint-disable-line react-hooks/set-state-in-effect
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [charger])
  return { ...etat, charger }
}

async function ecrire(requete, message) {
  const { error } = await requete
  toast(error ? traduireErreur(error) : message, error ? 'erreur' : 'succes')
  return !error
}

// ─── Demandes de service ────────────────────────────────────────────────────

function Services({ camping }) {
  const lire = useCallback(() => supabase.from('demandes_services')
    .select('id, created_at, nom, prix_centimes, message, pseudo, emplacement, statut, reponse')
    .eq('camping_id', camping.id).order('created_at', { ascending: false }).limit(200), [camping.id])
  const { donnees, echec, charger } = useLecture(lire)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return null
  const attente = donnees.filter(d => d.statut === 'attente')
  const traitees = donnees.filter(d => d.statut !== 'attente').slice(0, 30)
  return (
    <>
      <Bloc titre={`À répondre (${attente.length})`}>
        {attente.length === 0 ? <Vide>Aucune demande en attente.</Vide>
          : <div>{attente.map(d => <Demande key={d.id} d={d} onChange={charger} />)}</div>}
      </Bloc>
      <Catalogue camping={camping} table="services_proposes" titre="Services proposés" exemple="Départ tardif"
                 champs="id, nom, detail, actif, prix_centimes" formulaire={champsService} vierge={{ nom: '', detail: '', prix: '' }}
                 ouvrir={s => ({ ...s, detail: s.detail || '', prix: s.prix_centimes == null ? '' : (s.prix_centimes / 100).toFixed(2).replace('.', ',') })}
                 droite={s => (s.prix_centimes == null ? '' : libellePrix(s.prix_centimes))} sous={s => s.detail}
                 valeurs={f => {
                   if (f.prix.trim() === '') return { prix_centimes: null }
                   const prix_centimes = lirePrix(f.prix)
                   return prix_centimes === null ? 'Prix à écrire comme 25,00' : { prix_centimes }
                 }} />
      {traitees.length > 0 && (
        <Bloc titre="Déjà répondu">
          <div>{traitees.map(d => (
            <Ligne key={d.id} gauche={`${d.nom} · ${quiEst(d)}`} droite={d.statut === 'oui' ? 'Accepté' : 'Refusé'}
                   sous={[dateFr(d.created_at), d.message, d.reponse && `Réponse : ${d.reponse}`].filter(Boolean).join(' · ')} />
          ))}</div>
        </Bloc>
      )}
    </>
  )
}

function Demande({ d, onChange }) {
  const [reponse, setReponse] = useState('')
  const [envoi, setEnvoi] = useState(false)
  async function repondre(statut) {
    setEnvoi(true)
    await ecrire(supabase.from('demandes_services').update({ statut, reponse: reponse.trim() || null }).eq('id', d.id),
      'Réponse envoyée')
    setEnvoi(false)
    onChange()
  }
  return (
    <Ligne gauche={`${d.nom} · ${quiEst(d)}`} droite={d.prix_centimes ? libellePrix(d.prix_centimes) : ''}
           sous={[dateFr(d.created_at), d.message].filter(Boolean).join(' · ')}>
      <div style={{ flexBasis: '100%' }}>
        <Champ aria-label="Votre réponse" placeholder="Un mot pour le vacancier (facultatif)" maxLength={300}
               value={reponse} onChange={e => setReponse(e.target.value)} />
      </div>
      <button type="button" disabled={envoi} style={bouton.principal} onClick={() => repondre('oui')}>Accepter</button>
      <button type="button" disabled={envoi} style={bouton.secondaire} onClick={() => repondre('non')}>Refuser</button>
    </Ligne>
  )
}

const champsService = ({ forme, poser }) => (
  <Champ libelle="Prix (€, facultatif)" inputMode="decimal" value={forme.prix} onChange={poser('prix')} placeholder="25,00" />
)

// ─── Créneaux ───────────────────────────────────────────────────────────────

function Creneaux({ camping }) {
  const [jour, setJour] = useState(() => maintenantParis().jour)
  const lire = useCallback(() => supabase.from('reservations')
    .select('id, jour, heure, fin, pseudo, emplacement, lieux_reservables(nom)')
    .eq('camping_id', camping.id).eq('jour', jour).order('heure'), [camping.id, jour])
  const { donnees, echec, charger } = useLecture(lire)
  // Pendant le chargement d'un autre jour, ne pas montrer l'ancien.
  const lignes = (donnees || []).filter(r => r.jour === jour)

  async function annuler(r) {
    if (!confirm(`Annuler le créneau de ${quiEst(r)} ? Prévenez la personne : l’app ne le fait pas.`)) return
    await ecrire(supabase.from('reservations').delete().eq('id', r.id), 'Créneau annulé')
    charger()
  }

  return (
    <>
      <ChoixJour jour={jour} onChange={setJour} />
      {echec ? <ErreurReseau onReessayer={charger} /> : donnees && (lignes.length === 0
        ? <Vide>Aucune réservation ce jour-là.</Vide>
        : (
          <Bloc>
            <div>{lignes.map(r => (
              <Ligne key={r.id} gauche={`${r.heure.slice(0, 5)} – ${r.fin.slice(0, 5)} · ${r.lieux_reservables?.nom || ''}`} droite="" sous={quiEst(r)}>
                <button type="button" style={bouton.secondaire} onClick={() => annuler(r)}>Annuler</button>
              </Ligne>
            ))}</div>
          </Bloc>
        ))}
      <Catalogue camping={camping} table="lieux_reservables" titre="Lieux à réserver" exemple="Court de tennis"
                 champs="id, nom, detail, actif, ouvre, ferme, duree" formulaire={champsLieu}
                 vierge={{ nom: '', detail: '', ouvre: '09:00', ferme: '21:00', duree: 60 }}
                 ouvrir={l => ({ ...l, detail: l.detail || '', ouvre: l.ouvre.slice(0, 5), ferme: l.ferme.slice(0, 5) })}
                 droite={l => `${l.duree} min`} sous={l => [`${l.ouvre.slice(0, 5)} – ${l.ferme.slice(0, 5)}`, l.detail].filter(Boolean).join(' · ')}
                 valeurs={f => (f.ferme <= f.ouvre ? 'La fermeture doit être après l’ouverture' : { ouvre: f.ouvre, ferme: f.ferme, duree: f.duree })} />
    </>
  )
}

const champsLieu = ({ forme, poser, setForme }) => (
  <>
    <Champ libelle="Ouvre à" type="time" required value={forme.ouvre} onChange={poser('ouvre')} />
    <Champ libelle="Ferme à" type="time" required value={forme.ferme} onChange={poser('ferme')} />
    <div role="group" aria-label="Durée d’un créneau" style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
      {DUREES.map(d => <Puce key={d} taille="sm" actif={forme.duree === d} onClick={() => setForme(f => ({ ...f, duree: d }))}>{d} min</Puce>)}
    </div>
  </>
)

// ─── Arrivées ───────────────────────────────────────────────────────────────

function Arrivees({ camping }) {
  const lire = useCallback(() => supabase.from('arrivees')
    .select('vacancier_id, jour, heure, personnes, message, pseudo, emplacement')
    .eq('camping_id', camping.id).gte('jour', maintenantParis().jour).order('jour').order('heure'), [camping.id])
  const { donnees, echec, charger } = useLecture(lire)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return null
  const jours = [...new Set(donnees.map(a => a.jour))]
  const aujourdhui = maintenantParis().jour
  if (!jours.length) return <Vide>Aucune arrivée annoncée.</Vide>
  return jours.map(j => (
    <Bloc key={j} titre={j === aujourdhui ? 'Aujourd’hui' : j === ajouterJours(aujourdhui, 1) ? 'Demain' : libelleJour(j)}>
      <div>{donnees.filter(a => a.jour === j).map(a => (
        <Ligne key={a.vacancier_id} gauche={quiEst(a)} droite={a.heure.slice(0, 5)}
               sous={[a.personnes && `${a.personnes} personne${a.personnes > 1 ? 's' : ''}`, a.message].filter(Boolean).join(' · ')} />
      ))}</div>
    </Bloc>
  ))
}

// ─── Avis ───────────────────────────────────────────────────────────────────

function Avis({ camping }) {
  const lire = useCallback(() => supabase.from('avis_sejour')
    .select('id, created_at, note, texte, pseudo, emplacement')
    .eq('camping_id', camping.id).order('created_at', { ascending: false }).limit(500), [camping.id])
  const { donnees, echec, charger } = useLecture(lire)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return null
  if (!donnees.length) return <Vide>Aucun avis pour le moment. Ils se demandent la veille du départ.</Vide>
  return (
    <Bloc titre={`${moyenne(donnees).toFixed(1).replace('.', ',')} sur 5 · ${donnees.length} avis`}>
      <div>{donnees.map(a => (
        <Ligne key={a.id} gauche={a.pseudo ? quiEst(a) : 'Profil supprimé'} droite={`${a.note} / 5`}
               sous={[dateFr(a.created_at), a.texte].filter(Boolean).join(' · ')} />
      ))}</div>
    </Bloc>
  )
}

// ─── Liste à gérer : services ou lieux ──────────────────────────────────────

function Catalogue({ camping, table, titre, exemple, champs, formulaire, vierge, ouvrir, droite, sous, valeurs }) {
  const lire = useCallback(() => supabase.from(table).select(champs).eq('camping_id', camping.id).order('nom'), [table, champs, camping.id])
  const { donnees, echec, charger } = useLecture(lire)
  const [forme, setForme] = useState(null)   // null : formulaire fermé
  const [envoi, setEnvoi] = useState(false)
  const poser = champ => e => setForme(f => ({ ...f, [champ]: e.target.value }))

  async function enregistrer(e) {
    e.preventDefault()
    if (envoi) return
    const propres = valeurs(forme)
    if (typeof propres === 'string') { toast(propres, 'erreur'); return }
    const ligne = { nom: forme.nom.trim(), detail: forme.detail.trim() || null, ...propres }
    setEnvoi(true)
    const fait = await ecrire(forme.id
      ? supabase.from(table).update(ligne).eq('id', forme.id)
      : supabase.from(table).insert({ ...ligne, camping_id: camping.id }), forme.id ? 'Modifié' : 'Ajouté')
    setEnvoi(false)
    if (fait) { setForme(null); charger() }
  }

  async function basculer(x) {
    if (await ecrire(supabase.from(table).update({ actif: !x.actif }).eq('id', x.id), x.actif ? 'Retiré' : 'Remis')) charger()
  }

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return null
  return (
    <Bloc titre={titre}>
      {donnees.length === 0 && !forme && <p style={{ margin: 0, fontSize: 15, color: jetons.texteDoux }}>Rien pour l’instant. Par exemple : « {exemple} ».</p>}
      {donnees.length > 0 && (
        <div>{donnees.map(x => (
          <Ligne key={x.id} gauche={x.nom} droite={droite(x)} pale={!x.actif}
                 sous={[sous(x), !x.actif && 'masqué aux vacanciers'].filter(Boolean).join(' · ')}>
            <button type="button" style={bouton.secondaire} onClick={() => setForme(ouvrir(x))}>Modifier</button>
            <button type="button" style={bouton.secondaire} onClick={() => basculer(x)}>{x.actif ? 'Masquer' : 'Remettre'}</button>
          </Ligne>
        ))}</div>
      )}
      {forme ? (
        <form onSubmit={enregistrer}>
          <Pile espace="md">
            <Champ libelle="Nom" required maxLength={60} value={forme.nom} onChange={poser('nom')} placeholder={exemple} />
            {formulaire({ forme, poser, setForme })}
            <Champ libelle="Précision (facultatif)" maxLength={200} value={forme.detail} onChange={poser('detail')} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
              <button type="submit" disabled={envoi} style={bouton.principal}>{forme.id ? 'Enregistrer' : 'Ajouter'}</button>
              <button type="button" style={bouton.secondaire} onClick={() => setForme(null)}>Annuler</button>
            </div>
          </Pile>
        </form>
      ) : <button type="button" style={bouton.secondaire} onClick={() => setForme(vierge)}>Ajouter</button>}
    </Bloc>
  )
}
