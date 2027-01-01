// Comptes gérants, gérés depuis app.campconnect.fr/direction.
//
// Créer un compte ou changer un mot de passe demande la clé de service : elle
// reste ici. Avant tout, la base vérifie que l'appelant est bien la direction,
// connecté avec son code à 6 chiffres (est_fondateur). Aucun email n'est envoyé :
// le mot de passe provisoire s'affiche une fois, à transmettre au gérant.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const URL_ = Deno.env.get('SUPABASE_URL')!
const ORIGINES = ['https://app.campconnect.fr']

// Sans 0/O, 1/l/I : il se dicte au téléphone.
function motDePasse() {
  const lettres = 'abcdefghjkmnpqrstuvwxyz23456789'
  const tirage = crypto.getRandomValues(new Uint32Array(12))
  return [...tirage].map(n => lettres[n % lettres.length]).join('').replace(/(.{4})(?=.)/g, '$1-')
}

Deno.serve(async (req) => {
  const origine = req.headers.get('origin') ?? ''
  const entetes = {
    'Access-Control-Allow-Origin': ORIGINES.includes(origine) ? origine : ORIGINES[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  const rendre = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status, headers: entetes })
  const refuser = (erreur: string) => rendre({ ok: false, erreur })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: entetes })

  try {
    const moi = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
      auth: { persistSession: false },
    })
    const { data: permis } = await moi.rpc('est_fondateur')
    if (permis !== true) return rendre({ ok: false, erreur: 'Réservé à la direction.' }, 403)

    const { action, email, camping_id } = await req.json()
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return refuser('Email invalide.')
    const admin = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
    const { data: compte, error: e0 } = await admin.rpc('direction_trouver_compte', { p_email: email })
    if (e0) throw e0

    if (action === 'attribuer') {
      if (compte?.camping_id) return refuser('Ce compte gère déjà un camping : un email par camping.')
      const provisoire = motDePasse()
      let id = compte?.id
      if (!id) {
        const { data, error } = await admin.auth.admin.createUser({ email, password: provisoire, email_confirm: true })
        if (error) throw error
        id = data.user.id
      }
      const { error } = await admin.from('gerants').insert({ user_id: id, camping_id, email })
      if (error) {
        // Pas de compte orphelin si le rattachement échoue.
        if (!compte?.id) await admin.auth.admin.deleteUser(id)
        throw error
      }
      // Compte déjà existant : il garde son mot de passe.
      return rendre({ ok: true, motDePasse: compte?.id ? null : provisoire })
    }

    if (!compte?.camping_id) return refuser('Aucun camping n’est rattaché à ce compte.')
    if (action === 'mot_de_passe') {
      if (compte.fondateur) return refuser('Le mot de passe de la direction ne se change pas ici.')
      const provisoire = motDePasse()
      const { error } = await admin.auth.admin.updateUserById(compte.id, { password: provisoire, email_confirm: true })
      if (error) throw error
      return rendre({ ok: true, motDePasse: provisoire })
    }
    if (action === 'retirer') {
      const { error } = await admin.from('gerants').delete().eq('user_id', compte.id).eq('camping_id', camping_id)
      if (error) throw error
      return rendre({ ok: true })
    }
    return refuser('Action inconnue.')
  } catch (e) {
    console.error('direction-comptes', e)
    return rendre({ ok: false, erreur: 'Échec. Réessaie dans un instant.' }, 500)
  }
})
