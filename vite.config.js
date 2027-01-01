import { defineConfig } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Les notifications push ne sont activées QUE si Firebase est configuré.
// Sans google-services.json (Android) / GoogleService-Info.plist (iOS), appeler
// PushNotifications.register() plante l'app au niveau natif :
//   « Default FirebaseApp is not initialized in this process »
// Ce drapeau est calculé au build : dès que tu déposes le fichier Firebase et
// relances `npm run build:mobile`, les push s'activent toutes seules.
// Firebase n'est requis que sur Android : c'est là que l'absence de
// google-services.json fait planter l'application au premier register(). Sur
// iOS, le greffon parle directement à APNs et n'a jamais besoin de Firebase.
const FIREBASE_ANDROID_PRET =
  fs.existsSync(path.resolve(__dirname, 'android/app/google-services.json'))

// En mode "demo", on remplace le client Supabase par un mock à données réalistes
// pour capturer les vrais composants de l'app sans backend (screenshots du site).
function mockSupabasePlugin() {
  const mock = path.resolve(__dirname, 'src/demo/mockSupabase.js')
  return {
    name: 'mock-supabase',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer || importer.includes('/demo/')) return null
      if (source.endsWith('/supabase') || source.endsWith('/supabase.js')) return mock
      return null
    },
  }
}

// Le site de la direction ne se construit que pour le web (Vercel) : il n'a rien
// à faire dans l'app iPhone et Android. En local : DIRECTION=1 npx vite build.
const AVEC_DIRECTION = !!(process.env.VERCEL || process.env.VERCEL_GIT_COMMIT_REF || process.env.DIRECTION)

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'demo' ? [mockSupabasePlugin()] : [])],
  build: {
    rollupOptions: {
      input: AVEC_DIRECTION
        ? { index: path.resolve(__dirname, 'index.html'), direction: path.resolve(__dirname, 'direction.html') }
        : path.resolve(__dirname, 'index.html'),
    },
  },
  // Les tests portent sur la logique métier — modération, lisibilité de la
  // carte — qui touche au stockage du navigateur. jsdom fournit localStorage
  // sans qu'il faille le simuler à la main dans chaque fichier.
  test: { environment: 'jsdom' },
  define: {
    __FIREBASE_ANDROID_PRET__: JSON.stringify(FIREBASE_ANDROID_PRET),
    // Identité du build, affichée en bas du profil. Sans elle, impossible de
    // savoir, téléphone en main, quelle version on teste : un build TestFlight
    // venu d'une autre branche que main a déjà été pris pour la nouvelle
    // version. Variables fournies par Xcode Cloud (CI_*) ou par Vercel.
    __BUILD_INFO__: JSON.stringify({
      numero: process.env.CI_BUILD_NUMBER || '',
      branche: process.env.CI_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || '',
      commit: (process.env.CI_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7),
    }),
  },
}))
