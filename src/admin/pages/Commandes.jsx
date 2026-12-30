import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../supabase'
import { toast } from '../../toast'
import {
  ajouterJours, libelleJour, libellePrix, lireCommandes, lireJoursSansPain, lirePlaces, lirePrix, lireProduits, maintenantParis, montant, parFamille, totauxParProduit,
} from '../../lib/commandes'
import ErreurReseau from '../../components/ErreurReseau'
import { Champ, Icone, Pile, Puce, espace, graisse } from '../../design'
import { bouton, jetons } from '../theme'
import { Bloc, EnTete } from '../components/Bloc'
import { traduireErreur } from '../lib/erreurs'
import { telechargerCsv } from '../lib/telecharger'

const VUES = [['jour', 'À préparer'], ['familles', 'À encaisser'], ['produits', 'Mes produits']]
const euros = c => (c / 100).toFixed(2).replace('.', ',')
const nomFamille = f => `${f.pseudo || 'Sans nom'}${f.emplacement ? ` · Emplacement ${f.emplacement}` : ''}`

export default function Commandes({ camping }) {
  const [vue, setVue] = useState('jour')
  return (
    <Pile espace="xl">
      <EnTete titre="Pain et repas" sous="Vos vacanciers commandent, vous voyez les totaux. Vous encaissez vous-même." />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
        {VUES.map(([id, nom]) => <Puce key={id} actif={vue === id} taille="sm" onClick={() => setVue(id)}>{nom}</Puce>)}
      </div>
      {vue === 'jour' && <AuJour camping={camping} />}
      {vue === 'familles' && <AEncaisser camping={camping} />}
      {vue === 'produits' && <Produits camping={camping} />}
    </Pile>
  )
}

/** Commandes répondant au filtre, relues à chaque retour sur l'écran. */
function useCommandes(filtrer) {
  const [etat, setEtat] = useState({ lignes: null, echec: false })
  const charger = useCallback(async () => {
    const { data, error } = await lireCommandes(filtrer)
    setEtat(prev => (error ? { ...prev, echec: true } : { lignes: data, echec: false }))
  }, [filtrer])
  useEffect(() => {
    const auRetour = () => { if (document.visibilityState === 'visible') charger() }
    charger() // eslint-disable-line react-hooks/set-state-in-effect
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [charger])
  return { ...etat, charger }
}

function AuJour({ camping }) {
  const [jour, setJour] = useState(() => ajouterJours(maintenantParis().jour, 1))
  const filtre = useCallback(q => q.eq('camping_id', camping.id).eq('jour', jour), [camping.id, jour])
  const { lignes: lues, echec, charger } = useCommandes(filtre)
  const lignes = useMemo(() => (lues || []).filter(l => l.jour === jour), [lues, jour])
  const totaux = totauxParProduit(lignes)
  const familles = parFamille(lignes)

  const exporter = () => telechargerCsv(`commandes-${camping.slug}-${jour}`,
    ['Emplacement', 'Nom', 'Produit', 'Quantité', 'Prix unitaire (€)', 'Total (€)', 'Encaissé'],
    [
      ...familles.flatMap(f => f.lignes.map(l => [
        l.emplacement || '', l.pseudo || '', l.nom, l.quantite, euros(l.prix_centimes), euros(l.quantite * l.prix_centimes), l.payee ? 'oui' : 'non',
      ])),
      ...totaux.map(x => ['TOTAL', '', x.nom, x.quantite, '', '', '']),
    ])

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: espace.sm }}>
        <Fleche libelle="Jour précédent" retourne onClick={() => setJour(ajouterJours(jour, -1))} />
        <strong style={{ flex: 1, textAlign: 'center', fontSize: 16, color: jetons.texte }}>{libelleJour(jour)}</strong>
        <Fleche libelle="Jour suivant" onClick={() => setJour(ajouterJours(jour, 1))} />
      </div>
      {echec ? <ErreurReseau onReessayer={charger} />
        : lues && lignes.length === 0 ? <Vide>Aucune commande pour ce jour.</Vide>
        : lues && <>
          <Bloc titre="Total à préparer">
            <div>
              {totaux.map(x => <Ligne key={x.nom} gauche={x.nom} droite={x.quantite} grand />)}
            </div>
          </Bloc>
          <Bloc titre={`Par famille (${familles.length})`}>
            <div>
              {familles.map(f => (
                <Ligne key={f.cle} gauche={nomFamille(f)} droite={libellePrix(f.total)}
                       sous={f.lignes.map(l => `${l.quantite} × ${l.nom}`).join(', ')} />
              ))}
            </div>
            <button type="button" style={bouton.secondaire} onClick={exporter}>Télécharger pour Excel</button>
          </Bloc>
        </>}
    </>
  )
}

function AEncaisser({ camping }) {
  const filtre = useCallback(q => q.eq('camping_id', camping.id).eq('payee', false), [camping.id])
  const { lignes, echec, charger } = useCommandes(filtre)
  const [encaissees, setEncaissees] = useState([])   // pour revenir sur un appui de trop
  const [enCours, setEnCours] = useState(null)
  const faites = new Set(encaissees.flatMap(f => f.lignes.map(l => l.id)))
  const familles = parFamille((lignes || []).filter(l => !l.payee && !faites.has(l.id)))

  async function marquer(f, payee) {
    if (payee && !confirm(`${nomFamille(f)} a payé ${libellePrix(f.total)} ?`)) return
    setEnCours(f.cle)
    const ids = f.lignes.map(l => l.id)
    // Par paquets : l'adresse d'une requête a une longueur limitée.
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await supabase.from('commandes').update({ payee }).in('id', ids.slice(i, i + 100))
      if (error) { setEnCours(null); toast(traduireErreur(error), 'erreur'); charger(); return }
    }
    setEnCours(null)
    setEncaissees(prev => (payee ? [f, ...prev] : prev.filter(x => x !== f)))
    toast(payee ? 'Encaissé' : 'Remis à encaisser', 'succes')
    if (!payee) charger()
  }

  const exporter = () => telechargerCsv(`a-encaisser-${camping.slug}-${maintenantParis().jour}`,
    ['Emplacement', 'Nom', 'Détail', 'Total (€)'],
    familles.map(f => [f.emplacement || '', f.pseudo || '',
      totauxParProduit(f.lignes).map(x => `${x.quantite} × ${x.nom}`).join(', '), euros(f.total)]))

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!lignes) return null
  return (
    <>
      {familles.length === 0 ? <Vide>Rien à encaisser.</Vide> : (
        <Bloc titre={`${libellePrix(montant(familles.flatMap(f => f.lignes)))} à encaisser`}>
          <div>
            {familles.map(f => (
              <Ligne key={f.cle} gauche={nomFamille(f)} droite={libellePrix(f.total)}
                     sous={totauxParProduit(f.lignes).map(x => `${x.quantite} × ${x.nom}`).join(', ')}>
                <button type="button" style={bouton.principal} disabled={enCours === f.cle} onClick={() => marquer(f, true)}>
                  Encaissé
                </button>
              </Ligne>
            ))}
          </div>
          <button type="button" style={bouton.secondaire} onClick={exporter}>Télécharger pour Excel</button>
        </Bloc>
      )}
      {encaissees.length > 0 && (
        <Bloc titre="Vient d’être encaissé">
          <div>
            {encaissees.map(f => (
              <Ligne key={f.lignes[0].id} gauche={nomFamille(f)} droite={libellePrix(f.total)}>
                <button type="button" style={bouton.secondaire} disabled={enCours === f.cle} onClick={() => marquer(f, false)}>Annuler</button>
              </Ligne>
            ))}
          </div>
        </Bloc>
      )}
    </>
  )
}

const VIERGE = { type: 'pain', nom: '', prix: '', detail: '', heure_limite: '20:00', jour: '', places: '' }
const SEMAINE = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function Produits({ camping }) {
  const [produits, setProduits] = useState(null)
  const [echec, setEchec] = useState(false)
  const [forme, setForme] = useState(VIERGE)
  const [envoi, setEnvoi] = useState(false)
  const [libres, setLibres] = useState({})
  const demain = ajouterJours(maintenantParis().jour, 1)

  const charger = useCallback(async () => {
    const [{ data, error }, places] = await Promise.all([lireProduits(camping.id), lirePlaces(camping.id)])
    setEchec(!!error)
    if (!error) setProduits(data)
    setLibres(places.data)
  }, [camping.id])
  useEffect(() => { charger() }, [charger]) // eslint-disable-line react-hooks/set-state-in-effect

  const poser = champ => e => setForme(f => ({ ...f, [champ]: e.target.value }))
  const repas = forme.type === 'repas'

  async function enregistrer(e) {
    e.preventDefault()
    if (envoi) return
    const prix_centimes = lirePrix(forme.prix)
    if (prix_centimes === null) { toast('Prix à écrire comme 1,20', 'erreur'); return }
    const places = repas && forme.places !== '' ? Number(forme.places) : null
    if (places !== null && !(Number.isInteger(places) && places >= 1 && places <= 2000)) {
      toast('Nombre de places entre 1 et 2 000', 'erreur'); return
    }
    setEnvoi(true)
    const valeurs = {
      nom: forme.nom.trim(), detail: forme.detail.trim() || null, prix_centimes,
      heure_limite: forme.heure_limite, jour: repas ? forme.jour : null, places,
    }
    const { error } = forme.id
      ? await supabase.from('produits').update(valeurs).eq('id', forme.id)
      : await supabase.from('produits').insert({ ...valeurs, type: forme.type, camping_id: camping.id })
    setEnvoi(false)
    if (error) { toast(traduireErreur(error), 'erreur'); return }
    toast(forme.id ? 'Modifié' : 'Ajouté', 'succes')
    setForme({ ...VIERGE, type: forme.type, heure_limite: forme.heure_limite })
    charger()
  }

  async function basculer(p) {
    const { error } = await supabase.from('produits').update({ actif: !p.actif }).eq('id', p.id)
    if (error) { toast(traduireErreur(error), 'erreur'); return }
    setProduits(prev => prev.map(x => (x.id === p.id ? { ...x, actif: !p.actif } : x)))
  }

  function modifier(p) {
    setForme({ ...p, prix: euros(p.prix_centimes), detail: p.detail || '', heure_limite: p.heure_limite.slice(0, 5), jour: p.jour || '', places: p.places ?? '' })
    document.getElementById('forme-produit')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  if (echec) return <ErreurReseau onReessayer={charger} />
  // Un repas passé n'a plus rien à faire ici ; ses commandes, elles, restent.
  const visibles = (produits || []).filter(p => p.type === 'pain' || p.jour >= demain)
    .sort((a, b) => a.type.localeCompare(b.type) || (a.jour || '').localeCompare(b.jour || '') || a.nom.localeCompare(b.nom, 'fr'))

  return (
    <>
      <Bloc id="forme-produit" titre={forme.id ? `Modifier « ${forme.nom || '…'} »` : 'Ajouter'}>
        <form onSubmit={enregistrer}>
          <Pile espace="md">
            {!forme.id && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
                <Puce taille="sm" actif={!repas} onClick={() => setForme(f => ({ ...f, type: 'pain' }))}>Pain, viennoiserie</Puce>
                <Puce taille="sm" actif={repas} onClick={() => setForme(f => ({ ...f, type: 'repas' }))}>Repas</Puce>
              </div>
            )}
            <Champ libelle="Nom" value={forme.nom} onChange={poser('nom')} maxLength={60} required placeholder={repas ? 'Paella géante' : 'Croissant'} />
            <Champ libelle={repas ? 'Prix par personne (€)' : 'Prix (€)'} value={forme.prix} onChange={poser('prix')} inputMode="decimal" required placeholder={repas ? '12' : '1,20'} />
            {repas && <Champ libelle="Date du repas" type="date" min={demain} value={forme.jour} onChange={poser('jour')} required />}
            {repas && <Champ libelle="Nombre de places (facultatif)" type="number" min={1} max={2000} step={1} inputMode="numeric" value={forme.places} onChange={poser('places')} aide="Vide : pas de limite." />}
            <Champ libelle="Commandes jusqu’à (la veille)" type="time" value={forme.heure_limite} onChange={poser('heure_limite')} required />
            <Champ libelle="Précision (facultatif)" value={forme.detail} onChange={poser('detail')} maxLength={200} placeholder={repas ? 'À 19 h 30, sur la terrasse' : 'À retirer dès 8 h à l’accueil'} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
              <button type="submit" disabled={envoi} style={bouton.principal}>{forme.id ? 'Enregistrer' : 'Ajouter'}</button>
              {forme.id && <button type="button" style={bouton.secondaire} onClick={() => setForme(VIERGE)}>Annuler</button>}
            </div>
          </Pile>
        </form>
      </Bloc>
      <JoursSansPain camping={camping} />
      {visibles.length > 0 && (
        <Bloc titre="Proposés aux vacanciers">
          <div>
            {visibles.map(p => (
              <Ligne key={p.id} gauche={p.nom} droite={libellePrix(p.prix_centimes)} pale={!p.actif}
                     sous={`${p.jour ? `${libelleJour(p.jour)} · ` : ''}jusqu’à ${p.heure_limite.slice(0, 5)} la veille${p.places ? ` · ${libres[p.id] ?? p.places} places libres sur ${p.places}` : ''}${p.actif ? '' : ' · retiré de la vente'}`}>
                <button type="button" style={bouton.secondaire} onClick={() => modifier(p)}>Modifier</button>
                <button type="button" style={bouton.secondaire} onClick={() => basculer(p)}>{p.actif ? 'Retirer' : 'Remettre'}</button>
              </Ligne>
            ))}
          </div>
        </Bloc>
      )}
    </>
  )
}

/** Un appui ferme le jour, un autre le rouvre : rien à enregistrer. */
function JoursSansPain({ camping }) {
  const [jours, setJours] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  useEffect(() => {
    let actif = true
    lireJoursSansPain(camping.id).then(({ data, error }) => { if (actif && !error) setJours(data) })
    return () => { actif = false }
  }, [camping.id])

  async function basculer(n) {
    const suite = jours.includes(n) ? jours.filter(x => x !== n) : [...jours, n].sort()
    setEnvoi(true)
    const { error } = await supabase.from('reglages_commandes').upsert({ camping_id: camping.id, jours_sans_pain: suite })
    setEnvoi(false)
    if (error) { toast(traduireErreur(error), 'erreur'); return }
    setJours(suite)
  }

  if (!jours) return null
  return (
    <Bloc titre="Jours sans pain">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm }}>
        {SEMAINE.map((nom, i) => (
          <Puce key={nom} taille="sm" actif={jours.includes(i + 1)} disabled={envoi} onClick={() => basculer(i + 1)}>{nom}</Puce>
        ))}
      </div>
      <p style={{ margin: 0, fontSize: 13.5, color: jetons.texteDoux, lineHeight: 1.45 }}>
        Touchez les jours où vous n’avez pas de pain. Les commandes déjà passées restent.
      </p>
    </Bloc>
  )
}

function Ligne({ gauche, droite, sous, grand, pale, children }) {
  return (
    <div style={{ padding: `${espace.md}px 0`, borderBottom: `1px solid ${jetons.bordure}`, color: jetons.texte }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: espace.md, fontSize: grand ? 17 : 15, opacity: pale ? 0.6 : 1 }}>
        <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontWeight: graisse.fort }}>{gauche}</span>
        <span style={{ fontWeight: graisse.titre, fontSize: grand ? 22 : 15, fontVariantNumeric: 'tabular-nums' }}>{droite}</span>
      </div>
      {sous && <div style={{ fontSize: 13.5, color: jetons.texteDoux, marginTop: 2, lineHeight: 1.45, overflowWrap: 'anywhere' }}>{sous}</div>}
      {children && <div style={{ display: 'flex', flexWrap: 'wrap', gap: espace.sm, marginTop: espace.sm }}>{children}</div>}
    </div>
  )
}

const Vide = ({ children }) => (
  <p style={{ margin: 0, padding: `${espace.xl}px 0`, textAlign: 'center', color: jetons.texteDoux, fontSize: 15 }}>{children}</p>
)

function Fleche({ libelle, retourne, onClick }) {
  return (
    <button type="button" aria-label={libelle} onClick={onClick} style={{ ...bouton.secondaire, width: 44, padding: 0 }}>
      <Icone nom="chevron" taille={18} style={retourne ? { transform: 'rotate(180deg)' } : undefined} />
    </button>
  )
}
