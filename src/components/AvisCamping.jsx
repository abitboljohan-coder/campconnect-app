import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { t, locale } from '../i18n'
import { Carte, Texte, espace, graisse } from '../design'

/** Messages du gérant à tout le camping, visibles 24 h en haut de l'accueil. */
export default function AvisCamping({ camping }) {
  const [avis, setAvis] = useState([])

  useEffect(() => {
    let actif = true
    async function charger() {
      const { data, error } = await supabase.from('avis_camping')
        .select('id, texte, created_at')
        .eq('camping_id', camping.id)
        .gte('created_at', new Date(Date.now() - 86_400_000).toISOString())
        .order('created_at', { ascending: false }).limit(3)
      if (actif && !error) setAvis(data || [])
    }
    // Au retour dans l'app aussi : c'est ainsi qu'on arrive d'une notification.
    const auRetour = () => { if (document.visibilityState === 'visible') charger() }
    charger()
    document.addEventListener('visibilitychange', auRetour)
    return () => { actif = false; document.removeEventListener('visibilitychange', auRetour) }
  }, [camping.id])

  return avis.map(a => (
    <Carte key={a.id} hauteur="posee" padding={`12px ${espace.lg}px`} style={{
      margin: `${espace.md}px ${espace.lg}px 0`, borderLeft: '4px solid var(--cc-accent)',
    }}>
      <Texte variante="micro" as="div">
        📢 {t('avis.titre')} · {new Date(a.created_at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}
      </Texte>
      <Texte variante="corps" as="p" style={{ margin: '3px 0 0', fontWeight: graisse.fort, overflowWrap: 'anywhere' }}>
        {a.texte}
      </Texte>
    </Carte>
  ))
}
