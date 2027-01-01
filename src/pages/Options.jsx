import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { toast } from '../toast'
import { t, locale, useLangue } from '../i18n'
import { creneauxDuJour, joursReservables, lireOptions } from '../lib/options'
import { libelleJour, libellePrix, maintenantParis } from '../lib/commandes'
import AccesCommandes from '../components/AccesCommandes'
import ErreurReseau from '../components/ErreurReseau'
import { Bouton, Carte, Champ, Pile, Puce, Texte, Vide, couleur, espace, graisse, rayon } from '../design'

/** Les quatre options, allumées camping par camping (voir lib/options). */
const ECRANS = { creneaux: Creneaux, services: Services, arrivee: Arrivee, avis: Avis }

export default function Options({ nom, camping, vacancier }) {
  useLangue()
  const [options, setOptions] = useState(null)
  useEffect(() => {
    let actif = true
    lireOptions(camping.id).then(({ data, error }) => { if (actif) setOptions(error ? { [nom]: true } : data) })
    return () => { actif = false }
  }, [camping.id, nom])

  if (!options) return null
  if (!options[nom]) return <Navigate to="/" replace />
  const Ecran = ECRANS[nom]
  return (
    <Pile espace="xl" style={{ padding: espace.lg, maxWidth: 520, margin: '0 auto' }}>
      <Pile espace="xs">
        <Texte variante="titre">{t(`opt.${nom}`)}</Texte>
        <Texte variante="doux">{t(`opt.${nom}_sous`)}</Texte>
      </Pile>
      <Ecran camping={camping} vacancier={vacancier} />
    </Pile>
  )
}

/** Lecture relancée au montage et à la demande : { donnees, echec, charger }. */
function useLecture(lire) {
  const [etat, setEtat] = useState({ donnees: null, echec: false })
  const charger = useCallback(async () => {
    const reponses = await lire()
    const echec = reponses.some(r => r.error)
    setEtat(prev => (echec ? { ...prev, echec } : { donnees: reponses.map(r => r.data), echec }))
  }, [lire])
  useEffect(() => { charger() }, [charger]) // eslint-disable-line react-hooks/set-state-in-effect
  return { ...etat, charger }
}

const ERREURS = ['banni', 'option', 'lieu', 'horaire', 'passe', 'depart', 'pris', 'limite', 'service', 'invalide']

/** Appelle une fonction de la base et annonce le résultat. Rend true si c'est fait. */
async function appeler(nom, args, succes) {
  const { data, error } = await supabase.rpc(nom, args)
  if (error || !data?.ok) {
    toast(ERREURS.includes(data?.erreur) ? t(`opt.err_${data.erreur}`) : t('commun.erreur'), 'erreur')
    return false
  }
  toast(succes, 'succes')
  return true
}

/** Supprime une de mes lignes. La base rend les lignes retirées : aucune = refusé. */
async function annuler(requete) {
  const { data, error } = await requete.select()
  const fait = !error && data?.length > 0
  toast(fait ? t('opt.annule') : t('commun.erreur'), fait ? 'succes' : 'erreur')
}

const Attente = () => <Texte variante="doux" style={{ textAlign: 'center' }}>{t('commun.chargement')}</Texte>
const nomJour = (jour, lang, format = 'short') =>
  (jour === maintenantParis().jour ? t('opt.aujourdhui') : libelleJour(jour, lang, format))

// ─── Réserver un créneau ────────────────────────────────────────────────────

function Creneaux({ camping, vacancier }) {
  const lang = locale()
  const lire = useCallback(() => Promise.all([
    supabase.from('lieux_reservables').select('id, nom, detail, ouvre, ferme, duree')
      .eq('camping_id', camping.id).eq('actif', true).order('nom'),
    supabase.from('reservations').select('id, lieu_id, jour, heure, fin')
      .eq('vacancier_id', vacancier.id).gte('jour', maintenantParis().jour).order('jour').order('heure'),
  ]), [camping.id, vacancier.id])
  const { donnees, echec, charger } = useLecture(lire)
  const [lieuId, setLieuId] = useState(null)

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return <Attente />
  const [lieux, miennes] = donnees
  if (!lieux.length) return <Vide emoji="🎾" texte={t('opt.creneaux_vide')} />
  const lieu = lieux.find(l => l.id === lieuId) || lieux[0]

  async function rendre(r) {
    if (!confirm(t('opt.confirmer_annuler'))) return
    await annuler(supabase.from('reservations').delete().eq('id', r.id))
    charger()
  }

  return (
    <>
      {miennes.length > 0 && (
        <Carte>
          <Texte variante="sousTitre" as="h2">{t('opt.mes_creneaux')}</Texte>
          {miennes.map(r => (
            <Rangee key={r.id} titre={lieux.find(l => l.id === r.lieu_id)?.nom || '…'}
                    sous={`${nomJour(r.jour, lang, 'long')} · ${r.heure.slice(0, 5)} – ${r.fin.slice(0, 5)}`}>
              <Bouton variante="secondaire" taille="sm" onClick={() => rendre(r)}>{t('opt.rendre')}</Bouton>
            </Rangee>
          ))}
        </Carte>
      )}
      {lieux.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
          {lieux.map(l => <Puce key={l.id} actif={l === lieu} onClick={() => setLieuId(l.id)}>{l.nom}</Puce>)}
        </div>
      )}
      <Grille key={lieu.id} lieu={lieu} vacancier={vacancier} lang={lang} version={miennes} onReserve={charger} />
    </>
  )
}

function Grille({ lieu, vacancier, lang, version, onReserve }) {
  const jours = joursReservables(vacancier.date_depart)
  const [jour, setJour] = useState(jours[0])
  const [pris, setPris] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [echec, setEchec] = useState(false)

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('creneaux_pris', { p_lieu: lieu.id })
    setEchec(!!error)
    if (!error) setPris(data || [])
  }, [lieu.id])
  // « version » : mes réservations. Quand elles changent, la grille aussi.
  useEffect(() => { charger() }, [charger, version]) // eslint-disable-line react-hooks/set-state-in-effect

  async function reserver(c) {
    if (envoi || !confirm(t('opt.confirmer_creneau', { lieu: lieu.nom, jour: nomJour(jour, lang, 'long'), heure: c.heure }))) return
    setEnvoi(true)
    await appeler('reserver', { p_lieu: lieu.id, p_jour: jour, p_heure: c.heure }, t('opt.creneau_ok'))
    setEnvoi(false)
    onReserve()
  }

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!pris || !jour) return null
  const creneaux = creneauxDuJour(lieu, jour, pris)
  return (
    <Pile espace="md">
      <Texte variante="sousTitre" as="h2">{lieu.nom}</Texte>
      {lieu.detail && <Texte variante="doux">{lieu.detail}</Texte>}
      <div style={{ display: 'flex', gap: espace.sm, overflowX: 'auto', margin: `0 -${espace.lg}px`, padding: `2px ${espace.lg}px` }}>
        {jours.map(j => (
          <Puce key={j} actif={j === jour} taille="sm" onClick={() => setJour(j)} style={{ flexShrink: 0 }}>{nomJour(j, lang)}</Puce>
        ))}
      </div>
      {creneaux.length === 0 && <Texte variante="doux">{t('opt.plus_de_creneau')}</Texte>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: espace.sm }}>
        {creneaux.map(c => (
          <button key={c.heure} type="button" disabled={c.etat !== 'libre' || envoi} onClick={() => reserver(c)} style={{
            minHeight: 56, borderRadius: rayon.md, fontFamily: 'inherit', fontSize: 16, fontWeight: graisse.fort,
            border: `1px solid ${c.etat === 'moi' ? 'var(--cc-accent)' : couleur.bordure}`,
            background: c.etat === 'moi' ? 'var(--cc-accent-voile)' : c.etat === 'libre' ? couleur.surface : couleur.fond,
            color: c.etat === 'pris' ? couleur.texteDoux : couleur.texte, cursor: c.etat === 'libre' ? 'pointer' : 'default',
          }}>
            <span style={{ textDecoration: c.etat === 'pris' ? 'line-through' : 'none' }}>{c.heure}</span>
            <span style={{ display: 'block', fontSize: 12, fontWeight: graisse.normal }}>{t(`opt.etat_${c.etat}`)}</span>
          </button>
        ))}
      </div>
    </Pile>
  )
}

// ─── Demander un service ────────────────────────────────────────────────────

function Services({ camping, vacancier }) {
  const lang = locale()
  const lire = useCallback(() => Promise.all([
    supabase.from('services_proposes').select('id, nom, detail, prix_centimes')
      .eq('camping_id', camping.id).eq('actif', true).order('nom'),
    supabase.from('demandes_services').select('id, nom, message, statut, reponse')
      .eq('vacancier_id', vacancier.id).order('created_at', { ascending: false }).limit(20),
  ]), [camping.id, vacancier.id])
  const { donnees, echec, charger } = useLecture(lire)
  const [choisi, setChoisi] = useState(null)
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return <Attente />
  const [services, demandes] = donnees

  async function envoyer(e) {
    e.preventDefault()
    if (envoi) return
    setEnvoi(true)
    const fait = await appeler('demander_service', { p_service: choisi, p_message: message }, t('opt.demande_ok'))
    setEnvoi(false)
    if (fait) { setChoisi(null); setMessage('') }
    charger()
  }

  async function retirer(d) {
    await annuler(supabase.from('demandes_services').delete().eq('id', d.id))
    charger()
  }

  return (
    <>
      {demandes.length > 0 && (
        <Carte>
          <Texte variante="sousTitre" as="h2">{t('opt.mes_demandes')}</Texte>
          {demandes.map(d => (
            <Rangee key={d.id} titre={d.nom} sous={d.message}>
              <Texte variante="micro" as="span" style={{
                fontWeight: graisse.fort, color: d.statut === 'oui' ? couleur.succes : d.statut === 'non' ? couleur.danger : undefined,
              }}>{t(`opt.statut_${d.statut}`)}</Texte>
              {d.reponse && <Texte variante="corps" as="span" style={{ flexBasis: '100%' }}>« {d.reponse} »</Texte>}
              {d.statut === 'attente' && <Bouton variante="secondaire" taille="sm" onClick={() => retirer(d)}>{t('commun.annuler')}</Bouton>}
            </Rangee>
          ))}
        </Carte>
      )}
      {services.length === 0 && <Vide emoji="🛎️" texte={t('opt.services_vide')} />}
      <Pile espace="sm">
        {services.map(s => (
          <Carte key={s.id}>
            <Rangee nu titre={s.nom} sous={[s.detail, s.prix_centimes ? libellePrix(s.prix_centimes, lang) : null].filter(Boolean).join(' · ')}>
              {choisi !== s.id && <Bouton taille="sm" onClick={() => { setChoisi(s.id); setMessage('') }}>{t('opt.demander')}</Bouton>}
            </Rangee>
            {choisi === s.id && (
              <form onSubmit={envoyer}>
                <Pile espace="md">
                  <Champ libelle={t('opt.precision')} multiligne maxLength={300} value={message} onChange={e => setMessage(e.target.value)} />
                  <div style={{ display: 'flex', gap: espace.sm }}>
                    <Bouton type="submit" charge={envoi}>{t('commun.envoyer')}</Bouton>
                    <Bouton type="button" variante="secondaire" onClick={() => setChoisi(null)}>{t('commun.annuler')}</Bouton>
                  </div>
                </Pile>
              </form>
            )}
          </Carte>
        ))}
      </Pile>
    </>
  )
}

// ─── Préparer l'arrivée ─────────────────────────────────────────────────────

function Arrivee({ camping, vacancier }) {
  const lire = useCallback(() => Promise.all([
    supabase.from('arrivees').select('jour, heure, personnes, message').eq('vacancier_id', vacancier.id).maybeSingle(),
  ]), [vacancier.id])
  const { donnees, echec, charger } = useLecture(lire)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return <Attente />
  return (
    <>
      <FormeArrivee key={JSON.stringify(donnees[0])} connue={donnees[0]} vacancier={vacancier} onChange={charger} />
      <div style={{ margin: `0 -${espace.lg}px` }}><AccesCommandes camping={camping} /></div>
    </>
  )
}

function FormeArrivee({ connue, vacancier, onChange }) {
  const aujourdhui = maintenantParis().jour
  const [forme, setForme] = useState({
    jour: connue?.jour || aujourdhui, heure: connue?.heure?.slice(0, 5) || '16:00',
    personnes: connue?.personnes ?? '', message: connue?.message || '',
  })
  const [envoi, setEnvoi] = useState(false)
  const poser = champ => e => setForme(f => ({ ...f, [champ]: e.target.value }))

  async function enregistrer(e) {
    e.preventDefault()
    if (envoi) return
    setEnvoi(true)
    const fait = await appeler('declarer_arrivee', {
      p_jour: forme.jour, p_heure: forme.heure, p_message: forme.message,
      p_personnes: forme.personnes === '' ? null : Number(forme.personnes),
    }, t('opt.arrivee_ok'))
    setEnvoi(false)
    if (fait) onChange()
  }

  async function retirer() {
    await annuler(supabase.from('arrivees').delete().eq('vacancier_id', vacancier.id))
    onChange()
  }

  return (
    <Carte>
      <form onSubmit={enregistrer}>
        <Pile espace="md">
          {connue && <Texte variante="corps" role="status" style={{ fontWeight: graisse.fort, color: couleur.succes }}>✓ {t('opt.arrivee_connue')}</Texte>}
          <Champ libelle={t('opt.arrivee_jour')} type="date" required min={aujourdhui} max={vacancier.date_depart || undefined} value={forme.jour} onChange={poser('jour')} />
          <Champ libelle={t('opt.arrivee_heure')} type="time" required value={forme.heure} onChange={poser('heure')} />
          <Champ libelle={t('opt.arrivee_personnes')} type="number" inputMode="numeric" min={1} max={30} value={forme.personnes} onChange={poser('personnes')} />
          <Champ libelle={t('opt.arrivee_message')} multiligne maxLength={300} value={forme.message} onChange={poser('message')} />
          <Bouton type="submit" taille="lg" pleineLargeur charge={envoi}>{connue ? t('commun.modifier') : t('commun.envoyer')}</Bouton>
          {connue && <Bouton type="button" variante="secondaire" pleineLargeur onClick={retirer}>{t('commun.annuler')}</Bouton>}
        </Pile>
      </form>
    </Carte>
  )
}

// ─── Avis de fin de séjour ──────────────────────────────────────────────────

function Avis({ vacancier }) {
  const lire = useCallback(() => Promise.all([
    supabase.from('avis_sejour').select('note, texte').eq('vacancier_id', vacancier.id).maybeSingle(),
  ]), [vacancier.id])
  const { donnees, echec, charger } = useLecture(lire)
  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!donnees) return <Attente />
  return <FormeAvis connu={donnees[0]} />
}

function FormeAvis({ connu }) {
  const [note, setNote] = useState(connu?.note || 0)
  const [texte, setTexte] = useState(connu?.texte || '')
  const [envoi, setEnvoi] = useState(false)
  const [merci, setMerci] = useState(false)

  async function envoyer(e) {
    e.preventDefault()
    if (envoi || !note) return
    setEnvoi(true)
    const fait = await appeler('donner_avis', { p_note: note, p_texte: texte }, t('opt.avis_ok'))
    setEnvoi(false)
    if (fait) setMerci(true)
  }

  if (merci) return <Vide emoji="⭐" titre={t('opt.avis_ok')} texte={t('opt.avis_merci')} />
  return (
    <Carte>
      <form onSubmit={envoyer}>
        <Pile espace="lg">
          <div role="group" aria-label={t('opt.avis_note')} style={{ display: 'flex', justifyContent: 'space-between' }}>
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" aria-label={`${n}/5`} aria-pressed={note === n} onClick={() => setNote(n)} style={{
                width: 52, height: 52, border: 'none', background: 'none', fontSize: 34, lineHeight: 1, cursor: 'pointer', padding: 0,
                filter: n <= note ? 'none' : 'grayscale(1)', opacity: n <= note ? 1 : 0.35,
              }}>⭐</button>
            ))}
          </div>
          <Champ libelle={t('opt.avis_texte')} multiligne maxLength={500} value={texte} onChange={e => setTexte(e.target.value)} />
          <Bouton type="submit" taille="lg" pleineLargeur charge={envoi} disabled={!note}>{t('commun.envoyer')}</Bouton>
        </Pile>
      </form>
    </Carte>
  )
}

function Rangee({ titre, sous, nu, children }) {
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: espace.md,
      padding: nu ? 0 : '10px 0', borderBottom: nu ? 'none' : `1px solid ${couleur.bordure}`,
    }}>
      <span style={{ flex: '1 1 150px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Texte variante="corps" as="span" style={{ display: 'block', fontWeight: graisse.fort }}>{titre}</Texte>
        {sous && <Texte variante="micro" as="span">{sous}</Texte>}
      </span>
      {children}
    </div>
  )
}
