import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { toast } from '../toast'
import { t, locale, useLangue } from '../i18n'
import {
  ajouterJours, lireProduits, lireCommandes, joursPain, estOuvert, imageProduit, libelleJour, libellePrix, maintenantParis, montant, lireJoursSansPain, lirePlaces, QUANTITE_MAX,
} from '../lib/commandes'
import { reussite, toucher } from '../haptique'
import ErreurReseau from '../components/ErreurReseau'
import Sheet from '../components/Sheet'
import Emoji from '../components/Emoji'
import { Bouton, Carte, Icone, Pile, Texte, Vide, couleur, espace, graisse, ombre, rayon } from '../design'

// Teintes chaudes, les mêmes pour tous les campings : elles disent « à manger »
// quelle que soit la couleur du camping. Brun sur crème : 6,5:1.
const MIEL = 'linear-gradient(145deg, #fff6e0 0%, #ffe3ae 100%)'
const BRAISE = 'linear-gradient(135deg, #ffe0b5 0%, #ffc28f 55%, #ff9f7a 100%)'
const BRUN = '#8a4b08'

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
  const [feuille, setFeuille] = useState(null)   // null | 'recap' | { lignes, total, annulation }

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
  const pains = produits.filter(p => p.type === 'pain')
  // Passé l'heure limite, demain n'est plus commandable : on ouvre le jour d'après.
  const jourPain = jours.includes(jour) ? jour
    : jours.find(j => pains.some(p => estOuvert(p, j, maintenant))) ?? jours[0]
  // Même heure limite pour tous les pains : dite une fois, pas sous chacun.
  const limites = [...new Set(pains.map(p => p.heure_limite.slice(0, 5)))]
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
  const lignesModifs = modifs.map(m => {
    const p = produits.find(x => x.id === m.produit_id)
    return { ...m, nom: p?.nom, type: p?.type, prix_centimes: p?.prix_centimes || 0 }
  }).sort((a, b) => a.jour.localeCompare(b.jour) || a.nom.localeCompare(b.nom))
  const articles = lignesModifs.reduce((n, l) => n + l.quantite, 0)
  const enregistrees = commandes.filter(c => !c.payee)
    .sort((a, b) => a.jour.localeCompare(b.jour) || a.nom.localeCompare(b.nom))

  async function valider() {
    if (envoi) return
    setEnvoi(true)
    const { data, error } = await supabase.rpc('commander', { p_lignes: modifs })
    setEnvoi(false)
    if (error || !data?.ok) {
      setFeuille(null)
      toast(ERREURS.includes(data?.erreur) ? t(`cmd.err_${data.erreur}`) : t('commun.erreur'), 'erreur')
      // Heure passée ou produit retiré : l'écran doit remontrer la vérité.
      if (data?.erreur) { setPanier({}); charger() }
      return
    }
    // La confirmation montre ce qui vient d'être accepté, pas ce que l'écran relira.
    const modifiee = lignesModifs.some(l => commandes.some(c => c.produit_id === l.produit_id && c.jour === l.jour))
    setFeuille({ lignes: lignesModifs, modifiee })
    reussite()
    setPanier({})
    charger()
  }

  function modifier(c) {
    setJour(c.jour)
    document.getElementById(`produit-${c.produit_id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const proprietes = (p, j) => ({
    produit: p, lang, quantite: quantite(p, j), payee: existante(p, j)?.payee,
    ouvert: estOuvert(p, j, maintenant) && !existante(p, j)?.payee,
    maximum: maximum(p, j), restantes: p.places == null ? null : places[p.id] ?? 0,
    onChange: q => { toucher(); changer(p, j, q) },
  })

  return (
    <Pile espace="xl" style={{ padding: espace.lg, maxWidth: 520, margin: '0 auto' }}>
      <Pile espace="xs">
        <Texte variante="titre" style={{ fontSize: 28 }}>{t('cmd.titre')}</Texte>
        <Texte style={{ fontSize: 15 }}>{t('cmd.sous')}</Texte>
      </Pile>

      {pains.length > 0 && (
        <Pile espace="md">
          <Texte variante="section" as="h2">{t('cmd.pain')}</Texte>
          {jours.length === 0
            ? <Texte style={{ fontSize: 15 }}>{t('cmd.aucun_jour')}</Texte>
            : <>
                <div role="group" aria-label={t('cmd.pour_quand')} style={{ display: 'flex', gap: espace.md, overflowX: 'auto', margin: `0 -${espace.lg}px`, padding: `4px ${espace.lg}px`, scrollbarWidth: 'none' }}>
                  {jours.map(j => (
                    <Jour key={j} jour={j} lang={lang} actif={j === jourPain} onClick={() => { toucher(); setJour(j) }}
                          demain={j === ajouterJours(maintenant.jour, 1)}
                          commande={pains.some(p => quantite(p, j) > 0)} />
                  ))}
                </div>
                {limites.length === 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: espace.sm, color: couleur.texteMoyen }}>
                    <Icone nom="horloge" taille={18} />
                    <Texte as="span">{t('cmd.limite', { heure: limites[0] })}</Texte>
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: espace.md }}>
                  {pains.map((p, i) => <Vignette key={p.id} {...proprietes(p, jourPain)} avecLimite={limites.length > 1} seule={i === pains.length - 1 && i % 2 === 0} />)}
                </div>
              </>}
        </Pile>
      )}

      {repas.length > 0 && (
        <Pile espace="md">
          <Texte variante="section" as="h2">{t('cmd.repas')}</Texte>
          {repas.map(p => <Affiche key={p.id} {...proprietes(p, p.jour)} />)}
        </Pile>
      )}

      {pains.length + repas.length === 0 && <Vide emoji="🥐" texte={t('cmd.vide')} />}

      {enregistrees.length > 0 && (
        <Carte padding={espace.lg} style={{ borderRadius: rayon.xl }}>
          <Texte variante="section" as="h2">{t('cmd.mes')}</Texte>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, color: couleur.succes, fontSize: 14, fontWeight: graisse.titre }}>
            <Icone nom="coche" taille={16} epaisseur={2.6} />{t('cmd.confirmee')}
          </span>
          {[...new Set(enregistrees.map(c => c.jour))].map(j => {
            const duJour = enregistrees.filter(c => c.jour === j)
            const aModifier = duJour.find(c => produits.some(p => p.id === c.produit_id && estOuvert(p, j, maintenant)))
            return (
              <div key={j} style={{ padding: '10px 0 14px', borderBottom: `1px solid ${couleur.bordure}` }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: espace.sm, minHeight: 44 }}>
                  <Texte as="h3" style={{ fontSize: 15, fontWeight: graisse.titre }}>{libelleJour(j, lang)}</Texte>
                  {aModifier && (
                    <Bouton variante="discret" aria-label={`${t('cmd.modifier')} : ${libelleJour(j, lang)}`} onClick={() => modifier(aModifier)}
                            style={{ padding: '0 4px', color: couleur.texteMoyen, textDecoration: 'underline', flexShrink: 0 }}>{t('cmd.modifier')}</Bouton>
                  )}
                </div>
                <Pile espace="sm">
                  {duJour.map(c => <Ligne key={c.id} sansJour lang={lang} ligne={{ ...c, type: produits.find(p => p.id === c.produit_id)?.type }} />)}
                </Pile>
              </div>
            )
          })}
          <Total libelle={t('cmd.a_payer')} prix={libellePrix(montant(enregistrees), lang)} />
        </Carte>
      )}

      {/* 0 et non 88 : la marge basse de <main> tient déjà la barre de navigation à l'écart. */}
      {modifs.length > 0 && (
        <div style={{ position: 'sticky', bottom: 0, zIndex: 5 }}>
          <Bouton pleineLargeur onClick={() => setFeuille('recap')} style={{
            minHeight: 60, borderRadius: rayon.xl, padding: `10px ${espace.lg}px`, fontSize: 17, fontWeight: graisse.titre,
            boxShadow: ombre.flottante, justifyContent: 'space-between',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: espace.md, textAlign: 'left' }}>
              <span aria-hidden="true" style={{ minWidth: 30, height: 30, borderRadius: rayon.rond, background: 'rgba(255,255,255,0.25)', display: 'grid', placeItems: 'center', fontSize: 15 }}>{articles}</span>
              {t('cmd.recap')}
            </span>
            <span aria-live="polite" style={{ whiteSpace: 'nowrap' }}>{libellePrix(montant(lignesModifs), lang)}</span>
          </Bouton>
        </div>
      )}

      {feuille === 'recap' && lignesModifs.length > 0 && (
        <Sheet onClose={() => !envoi && setFeuille(null)}>
          <Recap titre={t('cmd.recap_titre')} sous={t('cmd.recap_sous')} lignes={lignesModifs} lang={lang} />
          <Pile espace="sm" style={{ marginTop: espace.lg }}>
            <Bouton pleineLargeur charge={envoi} onClick={valider} style={GRAND}>{t(articles ? 'cmd.confirmer' : 'cmd.confirmer_annulation')}</Bouton>
            <Bouton variante="discret" pleineLargeur disabled={envoi} onClick={() => setFeuille(null)} style={{ fontSize: 15 }}>{t('cmd.continuer')}</Bouton>
          </Pile>
        </Sheet>
      )}

      {feuille?.lignes && (
        <Sheet onClose={() => setFeuille(null)}>
          <div aria-hidden="true" style={{
            width: 84, height: 84, margin: '4px auto 16px', borderRadius: rayon.rond, background: couleur.succes, color: '#fff',
            display: 'grid', placeItems: 'center', animation: 'ccCoche 0.45s cubic-bezier(0.32, 0.72, 0, 1)',
          }}><Icone nom="coche" taille={46} epaisseur={2.6} /></div>
          <Recap centre titre={t(feuille.modifiee ? 'cmd.modif_titre' : 'cmd.ok_titre')} sous={t(feuille.modifiee ? 'cmd.modif_sous' : 'cmd.ok_sous')}
                 lignes={feuille.lignes} lang={lang} />
          <Bouton pleineLargeur onClick={() => setFeuille(null)} style={{ ...GRAND, marginTop: espace.lg }}>{t('cmd.termine')}</Bouton>
        </Sheet>
      )}
    </Pile>
  )
}

const GRAND = { minHeight: 56, borderRadius: rayon.lg, fontSize: 17, fontWeight: graisse.titre }

/** Un jour, en bulle façon « story ». Le point dit qu'il y a déjà quelque chose ce jour-là. */
function Jour({ jour, lang, actif, demain, commande, onClick }) {
  const date = new Date(`${jour}T12:00:00Z`)
  return (
    <button type="button" aria-pressed={actif} aria-label={libelleJour(jour, lang)} onClick={onClick} style={{
      flexShrink: 0, minWidth: 68, padding: 0, border: 'none', background: 'none', fontFamily: 'inherit', cursor: 'pointer',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
    }}>
      <span style={{
        position: 'relative', width: 64, height: 64, borderRadius: rayon.rond, padding: 3,
        background: actif ? 'linear-gradient(45deg, #f5a623, #ee5a52 55%, #c13584)' : couleur.bordure,
      }}>
        <span style={{
          width: '100%', height: '100%', borderRadius: rayon.rond, border: '3px solid #faf7f0', boxSizing: 'border-box',
          background: actif ? '#fff' : '#fffdf8', color: couleur.texte, display: 'grid', placeItems: 'center',
          fontSize: 22, fontWeight: graisse.affiche,
        }}>{date.getUTCDate()}</span>
        {commande && (
          <span style={{
            position: 'absolute', right: -1, bottom: -1, width: 22, height: 22, borderRadius: rayon.rond, boxSizing: 'border-box',
            background: couleur.succes, color: '#fff', border: '2px solid #faf7f0', display: 'grid', placeItems: 'center',
          }}><Icone nom="coche" taille={12} epaisseur={3.4} /></span>
        )}
      </span>
      <span style={{ fontSize: 13, fontWeight: actif ? graisse.affiche : graisse.fort, color: actif ? couleur.texte : couleur.texteDoux }}>
        {demain ? t('cmd.demain') : date.toLocaleDateString(lang, { weekday: 'short', timeZone: 'UTC' })}
      </span>
    </button>
  )
}

/** Un pain : l'image d'abord, le nom et le prix, puis un seul geste. */
function Vignette({ produit, quantite, maximum, ouvert, payee, lang, onChange, avecLimite, seule }) {
  const choisi = quantite > 0
  return (
    <div id={`produit-${produit.id}`} style={{
      // Nombre impair : la dernière prend toute la largeur.
      gridColumn: seule ? '1 / -1' : undefined,
      background: couleur.surface, borderRadius: rayon.xl, overflow: 'hidden', display: 'flex', flexDirection: 'column',
      boxShadow: choisi ? `0 0 0 3px var(--cc-accent), ${ombre.levee}` : ombre.levee, transition: 'box-shadow 0.15s',
    }}>
      <div style={{ height: 112, background: MIEL, display: 'grid', placeItems: 'center' }}>
        <Emoji e={imageProduit(produit)} taille={62} style={{ opacity: ouvert ? 1 : 0.5 }} />
      </div>
      <div style={{ padding: espace.md, display: 'flex', flexDirection: 'column', gap: 2, flex: 1, overflowWrap: 'anywhere' }}>
        <Texte as="h3" style={{ fontSize: 16, fontWeight: graisse.titre, color: couleur.texte, lineHeight: 1.25 }}>{produit.nom}</Texte>
        <Texte as="div" style={{ fontSize: 16, fontWeight: graisse.affiche, color: BRUN }}>{libellePrix(produit.prix_centimes, lang)}</Texte>
        {produit.detail && <Texte as="div" style={{ fontSize: 12.5, lineHeight: 1.35, color: couleur.texteDoux }}>{produit.detail}</Texte>}
        {avecLimite && ouvert && <Texte as="div" style={{ fontSize: 12.5, lineHeight: 1.35, color: couleur.texteDoux }}>{t('cmd.limite', { heure: produit.heure_limite.slice(0, 5) })}</Texte>}
        <div style={{ marginTop: 'auto', paddingTop: espace.sm }}>
          <Choix {...{ produit, quantite, maximum, ouvert, payee, onChange }} />
        </div>
      </div>
    </div>
  )
}

/** Un repas : une grande affiche, comme une publication. */
function Affiche({ produit, quantite, maximum, restantes, ouvert, payee, lang, onChange }) {
  return (
    <div id={`produit-${produit.id}`} style={{
      background: couleur.surface, borderRadius: rayon.xl, overflow: 'hidden',
      boxShadow: quantite > 0 ? `0 0 0 3px var(--cc-accent), ${ombre.levee}` : ombre.levee, transition: 'box-shadow 0.15s',
    }}>
      <div style={{ position: 'relative', height: 170, background: BRAISE, display: 'grid', placeItems: 'center' }}>
        <Emoji e={imageProduit(produit)} taille={96} style={{ opacity: ouvert ? 1 : 0.5 }} />
        <span style={{ position: 'absolute', left: 12, top: 12, padding: '7px 13px', borderRadius: rayon.rond, background: '#fff', color: couleur.texte, fontSize: 14, fontWeight: graisse.titre }}>
          {libelleJour(produit.jour, lang)}
        </span>
      </div>
      <div style={{ padding: espace.lg, display: 'flex', flexDirection: 'column', gap: 4, overflowWrap: 'anywhere' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: espace.md }}>
          <Texte as="h3" style={{ fontSize: 19, fontWeight: graisse.affiche, color: couleur.texte, lineHeight: 1.25 }}>{produit.nom}</Texte>
          <Texte as="span" style={{ fontSize: 19, fontWeight: graisse.affiche, color: BRUN, lineHeight: 1.25, whiteSpace: 'nowrap' }}>{libellePrix(produit.prix_centimes, lang)}</Texte>
        </div>
        {produit.detail && <Texte as="div" style={{ fontSize: 15 }}>{produit.detail}</Texte>}
        {ouvert && restantes !== null && (
          <Texte as="div" style={{ fontWeight: graisse.titre, color: restantes ? couleur.succes : couleur.danger }}>
            {restantes ? t('cmd.places', { n: restantes }) : t('commun.complet')}
          </Texte>
        )}
        {ouvert && <Texte as="div" style={{ fontSize: 13, color: couleur.texteDoux }}>{t('cmd.limite', { heure: produit.heure_limite.slice(0, 5) })}</Texte>}
        <div style={{ paddingTop: espace.sm }}><Choix {...{ produit, quantite, maximum, ouvert, payee, onChange }} /></div>
      </div>
    </div>
  )
}

/** « Ajouter », puis − 1 + : tant que rien n'est choisi, un seul bouton à comprendre. */
function Choix({ produit, quantite, maximum, ouvert, payee, onChange }) {
  const { nom } = produit
  if (!ouvert) {
    return (
      <Texte as="div" style={{ minHeight: 44, display: 'grid', placeItems: 'center', textAlign: 'center', borderRadius: rayon.rond, background: couleur.surfaceDouce, fontSize: 13, fontWeight: graisse.fort, lineHeight: 1.2 }}>
        {quantite > 0 && `${quantite} · `}{payee ? t('cmd.payee') : t('cmd.ferme')}
      </Texte>
    )
  }
  if (quantite === 0) {
    return (
      <Bouton pleineLargeur disabled={maximum <= 0} aria-label={t('cmd.plus', { nom })} onClick={() => onChange(1)}
              style={{ borderRadius: rayon.rond, fontSize: 15, fontWeight: graisse.titre, padding: '0 8px' }}>
        {t('cmd.ajouter')}
      </Bouton>
    )
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: rayon.rond, background: 'var(--cc-accent-voile)' }}>
      <Pas signe="−" libelle={t('cmd.moins', { nom })} onClick={() => onChange(quantite - 1)} />
      <span aria-live="polite" style={{ fontSize: 19, fontWeight: graisse.affiche, color: couleur.texte }}>{quantite}</span>
      <Pas signe="+" libelle={t('cmd.plus', { nom })} disabled={quantite >= maximum} onClick={() => onChange(quantite + 1)} />
    </div>
  )
}

function Pas({ signe, libelle, ...reste }) {
  return (
    <button type="button" aria-label={libelle} {...reste} style={{
      width: 44, height: 44, borderRadius: rayon.rond, border: 'none', background: 'var(--cc-accent)', color: '#fff',
      fontSize: 24, fontWeight: graisse.titre, lineHeight: 1, fontFamily: 'inherit',
      cursor: reste.disabled ? 'default' : 'pointer', opacity: reste.disabled ? 0.35 : 1,
    }}>{signe}</button>
  )
}

function Recap({ titre, sous, lignes, lang, centre }) {
  const total = montant(lignes)
  return (
    <>
      <div role="status" style={{ textAlign: centre ? 'center' : undefined }}>
        <Texte variante="titre" as="h2">{titre}</Texte>
        <Texte style={{ fontSize: 15, marginTop: 2 }}>{sous}</Texte>
      </div>
      <div style={{ marginTop: espace.md }}>
        {lignes.map(l => (
          <div key={cleDe(l.produit_id, l.jour)} style={{ padding: '10px 0', borderBottom: `1px solid ${couleur.bordure}` }}>
            <Ligne ligne={l} lang={lang} />
          </div>
        ))}
      </div>
      {total > 0 && <Total libelle={t('cmd.total')} prix={libellePrix(total, lang)} />}
      {total > 0 && (
        <div style={{ marginTop: espace.md, padding: `${espace.md}px ${espace.lg}px`, borderRadius: rayon.lg, background: '#fff6e0', color: BRUN, fontSize: 15, fontWeight: graisse.fort }}>
          {t('cmd.payer_accueil')}
        </div>
      )}
    </>
  )
}

function Ligne({ ligne, lang, sansJour }) {
  const annule = ligne.quantite === 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: espace.md }}>
      <span style={{ width: 44, height: 44, flexShrink: 0, borderRadius: rayon.md, background: MIEL, display: 'grid', placeItems: 'center' }}><Emoji e={imageProduit(ligne)} taille={25} /></span>
      <span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Texte as="span" style={{ display: 'block', fontSize: 16, fontWeight: graisse.titre, color: couleur.texte, lineHeight: 1.3, textDecoration: annule ? 'line-through' : undefined }}>
          {annule ? ligne.nom : `${ligne.quantite} × ${ligne.nom}`}
        </Texte>
        {!sansJour && <Texte as="span" style={{ display: 'block', fontSize: 13.5, lineHeight: 1.35 }}>{libelleJour(ligne.jour, lang)}</Texte>}
      </span>
      <Texte as="span" style={{ fontSize: 16, fontWeight: graisse.titre, color: annule ? couleur.danger : couleur.texte, whiteSpace: 'nowrap' }}>
        {annule ? t('cmd.annule') : libellePrix(ligne.quantite * ligne.prix_centimes, lang)}
      </Texte>
    </div>
  )
}

function Total({ libelle, prix }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: espace.md, paddingTop: espace.md, fontSize: 18, fontWeight: graisse.affiche, color: couleur.texte }}>
      <span>{libelle}</span><span style={{ whiteSpace: 'nowrap' }}>{prix}</span>
    </div>
  )
}
