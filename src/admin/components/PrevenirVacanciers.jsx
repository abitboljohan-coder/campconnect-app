import { useEffect, useState } from 'react'
import { supabase } from '../../supabase'
import { toast } from '../../toast'
import { Pile, Icone, espace, rayon } from '../../design'
import { bouton, jetons } from '../theme'

const LONGUEUR_MAX = 200   // même borne que la base (avis_camping)
const ENTETE = 'id, texte, created_at'
const ilYA24h = () => new Date(Date.now() - 86_400_000).toISOString()

/**
 * Message du gérant à tous ses vacanciers : une notification, et un bandeau
 * de 24 h sur leur accueil pour ceux qui n'ont pas les notifications.
 */
export default function PrevenirVacanciers({ camping }) {
  const [texte, setTexte] = useState('')
  const [avis, setAvis] = useState([])
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    let actif = true
    supabase.from('avis_camping').select(ENTETE)
      .eq('camping_id', camping.id).gte('created_at', ilYA24h())
      .order('created_at', { ascending: false })
      .then(({ data }) => { if (actif) setAvis(data || []) })
    return () => { actif = false }
  }, [camping.id])

  const propre = texte.trim()

  async function envoyer(e) {
    e.preventDefault()
    if (!propre || envoi) return
    // Une notification partie ne se rattrape pas : on relit avant d'envoyer.
    if (!confirm(`Envoyer à tous vos vacanciers présents ?\n\n« ${propre} »`)) return
    setEnvoi(true)
    const { data, error } = await supabase.from('avis_camping')
      .insert({ camping_id: camping.id, texte: propre }).select(ENTETE).single()
    setEnvoi(false)
    if (error) {
      console.error('Envoi du message échoué :', error)
      toast(error.message?.includes('limite_avis')
        ? 'Vous avez déjà envoyé 5 messages en 24 heures. Réessayez plus tard.'
        : 'Message non envoyé. Vérifiez la connexion et réessayez.', 'erreur')
      return
    }
    setAvis(prev => [data, ...prev])
    setTexte('')
    toast('Message envoyé', 'succes')
  }

  async function retirer(a) {
    if (!confirm('Retirer ce message de l’accueil des vacanciers ? La notification déjà reçue, elle, ne s’efface pas.')) return
    const { data, error } = await supabase.from('avis_camping').delete().eq('id', a.id).select('id')
    if (error || !data?.length) { toast('Message non retiré. Réessayez.', 'erreur'); return }
    setAvis(prev => prev.filter(x => x.id !== a.id))
  }

  const bloque = !propre || envoi
  return (
    <div style={{ background: jetons.surface, borderRadius: rayon.lg, padding: espace.lg }}>
      <form onSubmit={envoyer}>
        <Pile espace="sm">
          <textarea
            value={texte} onChange={e => setTexte(e.target.value)}
            maxLength={LONGUEUR_MAX} rows={3} aria-label="Message à tous les vacanciers"
            placeholder="Ex. : Orage prévu, le concert de 21 h est déplacé au bar."
            style={{
              width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, resize: 'vertical',
              border: `1px solid ${jetons.bordure}`, background: jetons.fondClair, color: jetons.texte,
              fontFamily: 'inherit', fontSize: 16, lineHeight: 1.45,
            }}
          />
          <p style={{ margin: 0, fontSize: 13, color: jetons.texteDoux, lineHeight: 1.4 }}>
            Notification sur leur téléphone, et affichage 24 h sur leur accueil. {texte.length}/{LONGUEUR_MAX}
          </p>
          <button type="submit" disabled={bloque}
                  style={{ ...(bloque ? bouton.inactif : bouton.principal), width: '100%', minHeight: 48 }}>
            {envoi ? 'Envoi…' : 'Envoyer à tous'}
          </button>
        </Pile>
      </form>
      {avis.map(a => (
        <div key={a.id} style={{
          display: 'flex', alignItems: 'center', gap: espace.sm,
          marginTop: espace.md, paddingTop: espace.md, borderTop: `1px solid ${jetons.bordure}`,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, color: jetons.texte, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{a.texte}</div>
            <div style={{ fontSize: 13, color: jetons.texteDoux, marginTop: 2 }}>
              Envoyé à {new Date(a.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
          <button type="button" onClick={() => retirer(a)} aria-label="Retirer ce message" style={{
            width: 44, height: 44, flexShrink: 0, background: 'none', border: 'none', color: jetons.texteDoux,
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}>
            <Icone nom="corbeille" taille={18} />
          </button>
        </div>
      ))}
    </div>
  )
}
