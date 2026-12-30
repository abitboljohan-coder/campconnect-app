import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { toast } from '../toast'
import { t, locale, useLangue } from '../i18n'
import {
  ajouterJours, lireProduits, lireCommandes, joursPain, estOuvert, libelleJour, libellePrix, maintenantParis, montant, lireJoursSansPain, lirePlaces, QUANTITE_MAX,
} from '../lib/commandes'
import ErreurReseau from '../components/ErreurReseau'
import { Bouton, Carte, Pile, Puce, Texte, Vide, couleur, espace, graisse, rayon } from '../design'

const cleDe = (produitId, jour) => `${produitId}|${jour}`
const ERREURS = ['trop_tard', 'depart', 'payee', 'produit', 'banni', 'complet', 'sans_pain']

export default function Commandes({ camping, vacancier }) {
  useLangue()
  const [produits, setProduits] = useState(null)
  const [commandes, setCommandes] = useState([])
  const [panier, setPanier] = useState({})   // seulement ce qui a changé : { cle: quantite }
  const [sansPain, setSansPain] = useState([])
  const [places, setPlaces] = useState({})   // repas limités : places encore libres
  const [echec, setEchec] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [jour, setJour] = useState(null)

  const charger = useCallback(async () => {
    const [p, c, s, r] = await Promise.all([
      lireProduits(camping.id),
      lireCommandes(q => q.eq('vacancier_id', vacancier.id)),
      lireJoursSansPain(camping.id),
      lirePlaces(camping.id),
    ])
    if (p.error || c.error || s.error || r.error) { setEchec(true); return }
    setEchec(false)
    setSansPain(s.data)
    setPlaces(r.data)
    setProduits(p.data.filter(x => x.actif))
    setCommandes(c.data.filter(x => x.vacancier_id === vacancier.id))
  }, [camping.id, vacancier.id])

  useEffect(() => { charger() }, [charger]) // eslint-disable-line react-hooks/set-state-in-effect

  if (echec) return <ErreurReseau onReessayer={charger} />
  if (!produits) return <Texte variante="doux" style={{ padding: espace.xl, textAlign: 'center' }}>{t('commun.chargement')}</Texte>

  const lang = locale()
  const maintenant = maintenantParis()
  const jours = joursPain(vacancier.date_depart, maintenant, sansPain)
  const jourPain = jours.includes(jour) ? jour : jours[0]
  const pains = produits.filter(p => p.type === 'pain')
  const repas = produits.filter(p => p.type === 'repas' && p.jour > maintenant.jour
      && (!vacancier.date_depart || p.jour <= vacancier.date_depart))
    .sort((a, b) => a.jour.localeCompare(b.jour))

  const existante = (p, j) => commandes.find(c => c.produit_id === p.id && c.jour === j)
  // Mes propres places déjà réservées comptent dans ce que je peux garder.
  const maximum = (p, j) => (p.places == null ? QUANTITE_MAX
    : Math.min(QUANTITE_MAX, (existante(p, j)?.quantite ?? 0) + (places[p.id] ?? 0)))
  const quantite = (p, j) => panier[cleDe(p.id, j)] ?? existante(p, j)?.quantite ?? 0
  function changer(p, j, q) {
    const cle = cleDe(p.id, j)
    setPanier(prev => {
      const suite = { ...prev, [cle]: q }
      if (q === (existante(p, j)?.quantite ?? 0)) delete suite[cle]
      return suite
    })
  }

  const modifs = Object.entries(panier).map(([cle, q]) => {
    const [produit_id, j] = cle.split('|')
    return { produit_id, jour: j, quantite: q }
  })
  // Ce que la famille devra, une fois ces changements validés.
  const du = montant([
    ...commandes.filter(c => !c.payee && !(cleDe(c.produit_id, c.jour) in panier)),
    ...modifs.map(m => ({ ...m, prix_centimes: produits.find(p => p.id === m.produit_id)?.prix_centimes || 0 })),
  ])
  const enregistrees = commandes.filter(c => !c.payee)
    .sort((a, b) => a.jour.localeCompare(b.jour) || a.nom.localeCompare(b.nom))

  async function valider() {
    if (envoi) return
    setEnvoi(true)
    const { data, error } = await supabase.rpc('commander', { p_lignes: modifs })
    setEnvoi(false)
    if (error || !data?.ok) {
      toast(ERREURS.includes(data?.erreur) ? t(`cmd.err_${data.erreur}`) : t('commun.erreur'), 'erreur')
      // Heure passée ou produit retiré : l'écran doit remontrer la vérité.
      if (data?.erreur) { setPanier({}); charger() }
      return
    }
    setPanier({})
    await charger()
    toast(t('cmd.ok'), 'succes')
  }

  const ligne = (p, j) => (
    <LigneProduit key={p.id + j} produit={p} lang={lang} quantite={quantite(p, j)}
                  ouvert={estOuvert(p, j, maintenant) && !existante(p, j)?.payee}
                  payee={existante(p, j)?.payee}
                  maximum={maximum(p, j)} restantes={p.places == null ? null : places[p.id] ?? 0}
                  sous={p.type === 'repas' ? libelleJour(j, lang) : null}
                  onChange={q => changer(p, j, q)} />
  )

  return (
    <Pile espace="xl" style={{ padding: espace.lg, maxWidth: 520, margin: '0 auto' }}>
      <Pile espace="xs">
        <Texte variante="titre">{t('cmd.titre')}</Texte>
        <Texte variante="doux">{t('cmd.sous')}</Texte>
      </Pile>

      {pains.length > 0 && (
        <Pile espace="md">
          <Texte variante="sousTitre" as="h2">{t('cmd.pain')}</Texte>
          {jours.length === 0
            ? <Texte variante="doux">{t('cmd.aucun_jour')}</Texte>
            : <>
                <div style={{ display: 'flex', gap: espace.sm, overflowX: 'auto', margin: `0 -${espace.lg}px`, padding: `2px ${espace.lg}px` }}>
                  {jours.map(j => (
                    <Puce key={j} actif={j === jourPain} taille="sm" onClick={() => setJour(j)} style={{ flexShrink: 0 }}>
                      {j === ajouterJours(maintenant.jour, 1) ? t('cmd.demain') : libelleJour(j, lang, 'short')}
                    </Puce>
                  ))}
                </div>
                <Pile espace="sm">{pains.map(p => ligne(p, jourPain))}</Pile>
              </>}
        </Pile>
      )}

      {repas.length > 0 && (
        <Pile espace="md">
          <Texte variante="sousTitre" as="h2">{t('cmd.repas')}</Texte>
          <Pile espace="sm">{repas.map(p => ligne(p, p.jour))}</Pile>
        </Pile>
      )}

      {pains.length + repas.length === 0 && <Vide emoji="🥐" texte={t('cmd.vide')} />}

      {enregistrees.length > 0 && (
        <Carte>
          <Texte variante="sousTitre" as="h2" style={{ marginTop: 0 }}>{t('cmd.mes')}</Texte>
          {enregistrees.map(c => (
            <div key={c.id} style={{ display: 'flex', gap: espace.md, padding: '8px 0', borderBottom: `1px solid ${couleur.bordure}` }}>
              <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                <Texte variante="corps" as="span" style={{ display: 'block' }}>{c.quantite} × {c.nom}</Texte>
                <Texte variante="micro" as="span">{libelleJour(c.jour, lang)}</Texte>
              </span>
              <Texte variante="corps" as="span">{libellePrix(c.quantite * c.prix_centimes, lang)}</Texte>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: espace.md, paddingTop: espace.md }}>
            <Texte variante="corps" as="span" style={{ fontWeight: graisse.titre }}>{t('cmd.a_payer')}</Texte>
            <Texte variante="corps" as="span" style={{ fontWeight: graisse.titre }}>{libellePrix(montant(enregistrees), lang)}</Texte>
          </div>
        </Carte>
      )}

      {modifs.length > 0 && (
        <div style={{ position: 'sticky', bottom: espace.sm, zIndex: 5 }}>
          <Bouton taille="lg" pleineLargeur charge={envoi} onClick={valider} style={{ boxShadow: '0 6px 20px rgba(0,0,0,0.18)' }}>
            {t('cmd.valider')} · {t('cmd.total', { prix: libellePrix(du, lang) })}
          </Bouton>
        </div>
      )}
    </Pile>
  )
}

function LigneProduit({ produit, quantite, maximum, restantes, ouvert, payee, sous, lang, onChange }) {
  return (
    <Carte padding={espace.md} style={{ display: 'flex', alignItems: 'center', gap: espace.md }}>
      <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Texte variante="corps" as="div" style={{ fontWeight: graisse.fort }}>{produit.nom}</Texte>
        {sous && <Texte variante="micro" as="div">{sous}</Texte>}
        {produit.detail && <Texte variante="micro" as="div">{produit.detail}</Texte>}
        {ouvert && restantes !== null && (
          <Texte variante="micro" as="div" style={{ fontWeight: graisse.fort, color: restantes ? undefined : couleur.danger }}>
            {restantes ? t('cmd.places', { n: restantes }) : t('commun.complet')}
          </Texte>
        )}
        <Texte variante="micro" as="div">
          {libellePrix(produit.prix_centimes, lang)} · {payee ? t('cmd.payee')
            : ouvert ? t('cmd.avant', { heure: produit.heure_limite.slice(0, 5) }) : t('cmd.ferme')}
        </Texte>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        <Pas signe="−" libelle={t('cmd.moins', { nom: produit.nom })} disabled={!ouvert || quantite <= 0} onClick={() => onChange(quantite - 1)} />
        <span aria-live="polite" style={{ minWidth: 30, textAlign: 'center', fontSize: 17, fontWeight: graisse.titre, color: couleur.texte }}>{quantite}</span>
        <Pas signe="+" libelle={t('cmd.plus', { nom: produit.nom })} disabled={!ouvert || quantite >= maximum} onClick={() => onChange(quantite + 1)} />
      </div>
    </Carte>
  )
}

function Pas({ signe, libelle, ...reste }) {
  return (
    <button type="button" aria-label={libelle} {...reste} style={{
      width: 44, height: 44, borderRadius: rayon.rond, border: `1px solid ${couleur.bordure}`,
      background: couleur.fond, color: couleur.texte, fontSize: 22, lineHeight: 1, fontFamily: 'inherit',
      cursor: reste.disabled ? 'default' : 'pointer', opacity: reste.disabled ? 0.35 : 1,
    }}>{signe}</button>
  )
}
