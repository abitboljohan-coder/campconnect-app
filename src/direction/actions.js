import { supabase } from '../supabase'
import { toast } from '../toast'
import { traduireErreur } from '../admin/lib/erreurs'

/** Les refus écrits pour être lus (raise exception) passent tels quels. */
const lisible = e => (e?.code === 'P0001' ? e.message : traduireErreur(e))

/** Appelle une fonction de la base. Rend { ok, data } et annonce tout échec. */
export async function appeler(nom, args) {
  const { data, error } = await supabase.rpc(nom, args)
  if (error) toast(lisible(error), 'erreur')
  else if (data?.ok === false) toast(data.erreur, 'erreur')
  return { ok: !error && data?.ok !== false, data }
}

/** Comptes gérants : passe par la fonction direction-comptes, qui seule a la clé de service. */
export async function gererCompte(action, email, campingId) {
  const { data, error } = await supabase.functions.invoke('direction-comptes', { body: { action, email, camping_id: campingId } })
  const ok = !error && data?.ok
  if (!ok) toast(data?.erreur || 'Échec. Vérifie la connexion et réessaie.', 'erreur')
  return { ok, motDePasse: data?.motDePasse }
}

export async function copier(texte) {
  try {
    await navigator.clipboard.writeText(texte)
    toast('Copié', 'succes')
  } catch {
    toast('Copie impossible : sélectionne le texte à la main.', 'erreur')
  }
}
