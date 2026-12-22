import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'

// La démo s'ouvre en un geste ; un vrai camping garde son contrôle de présence
// et son formulaire. Aucun raccourci ne doit passer de l'un à l'autre.

const { rpc, campings, profils } = vi.hoisted(() => ({ rpc: vi.fn(), campings: {}, profils: { suite: [] } }))
vi.mock('../supabase', () => {
  const requete = () => {
    let slug = null
    const q = {
      select: () => q, order: () => q, or: () => q,
      eq: (_c, v) => { slug = v; return q },
      limit: () => Promise.resolve({ data: [] }),
      maybeSingle: () => Promise.resolve({ data: campings[slug] || null }),
    }
    return q
  }
  return {
    supabase: { from: requete, rpc, auth: { getUser: async () => ({ data: { user: null } }) } },
    ensureAnonSession: async () => ({}),
  }
})
import Onboarding from './Onboarding'
import { setLangue } from '../i18n'

const demo = { id: 'd', slug: 'les-flots-bleus', nom: 'Démo', carte_config: { acces_libre: true } }
const vrai = { id: 'v', slug: 'les-pins', nom: 'Les Pins', carte_config: { center: { lat: 1, lng: 1 } } }
const apercu = { id: 'a', slug: 'apercu', nom: 'Aperçu', carte_config: { acces_libre: true } }

async function monter(initialCamping) {
  const onDone = vi.fn()
  const hote = document.body.appendChild(document.createElement('div'))
  await act(async () => { createRoot(hote).render(<Onboarding initialCamping={initialCamping} onDone={onDone} />) })
  const toucher = async (texte) => {
    const b = [...hote.querySelectorAll('button')].find(x => x.textContent.includes(texte))
    await act(async () => { b.click() })
  }
  return { hote, onDone, toucher }
}
const inscriptions = () => rpc.mock.calls.filter(([nom]) => nom === 'rejoindre_camping').map(([, a]) => a)

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  setLangue('fr')
  document.body.innerHTML = ''
  campings['les-flots-bleus'] = demo
  profils.suite = [null, { id: 'p', pseudo: 'Visiteur' }]
  rpc.mockReset()
  rpc.mockImplementation(async (nom) => nom === 'mon_profil'
    ? { data: profils.suite.length > 1 ? profils.suite.shift() : profils.suite[0], error: null }
    : { data: { ok: true }, error: null })
})

describe('entrée dans la démo', () => {
  it('s’ouvre d’un seul geste depuis la recherche, conditions affichées', async () => {
    const { hote, onDone, toucher } = await monter(null)
    expect(hote.textContent).toContain('Tolérance zéro')
    expect(hote.innerHTML).toContain('cgu.html')
    await toucher('Découvrir la démo')
    expect(onDone).toHaveBeenCalledWith(demo, { id: 'p', pseudo: 'Visiteur' })
    expect(inscriptions()).toHaveLength(1)
    expect(inscriptions()[0]).toMatchObject({ p_slug: 'les-flots-bleus', p_profil: { pseudo: 'Visiteur', cgu: true } })
  })

  it('n’affiche pas de formulaire quand on arrive par le lien de la démo', async () => {
    const { hote, onDone, toucher } = await monter(demo)
    expect(hote.querySelector('form')).toBeNull()
    expect(inscriptions()).toHaveLength(0)
    await toucher('Entrer dans la démo')
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('garde le pseudo et l’avatar de qui revient', async () => {
    profils.suite = [{ id: 'p', pseudo: 'Julie', avatar_emoji: '🦊' }]
    const { toucher } = await monter(demo)
    await toucher('Entrer dans la démo')
    expect(inscriptions()[0].p_profil).toMatchObject({ pseudo: 'Julie', avatar_emoji: '🦊' })
  })

  it('le dit et laisse réessayer quand le serveur ne répond pas', async () => {
    campings['les-flots-bleus'] = null
    const { hote, onDone, toucher } = await monter(null)
    await toucher('Découvrir la démo')
    expect(onDone).not.toHaveBeenCalled()
    expect(hote.querySelector('[role=alert]')).not.toBeNull()
    campings['les-flots-bleus'] = demo
    await toucher('Découvrir la démo')
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('les autres campings', () => {
  it('gardent la vérification de présence', async () => {
    const { hote } = await monter(vrai)
    expect(hote.textContent).not.toContain('Entrer dans la démo')
    expect(inscriptions()).toHaveLength(0)
  })
  it('gardent le formulaire, même en accès libre', async () => {
    const { hote } = await monter(apercu)
    expect(hote.querySelector('form')).not.toBeNull()
  })
})
