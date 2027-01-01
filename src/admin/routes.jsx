import { Navigate, Route } from 'react-router-dom'
import Overview from './pages/Overview'
import Apparence from './pages/Apparence'
import Animations from './pages/Animations'
import CommandesAdmin from './pages/Commandes'
import Carte from './pages/Carte'
import Stats from './pages/Stats'
import Moderation from './pages/Moderation'
import Signalements from './pages/Signalements'
import Parametres from './pages/Parametres'
import InfosAdmin from './pages/Infos'
import OptionsAdmin from './pages/Options'

/**
 * Écrans de l'espace gérant pour un camping.
 *
 * Partagés par l'app du gérant (AdminApp) et par la direction (src/direction),
 * qui les ouvre pour n'importe quel camping. Sans « session », les réglages du
 * compte (email, mot de passe) ne s'affichent pas.
 */
export const routesGerant = ({ camping, setCamping, session }) => (
  <>
    <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
    <Route path="/admin/overview" element={<Overview camping={camping} />} />
    <Route path="/admin/apparence" element={<Apparence camping={camping} setCamping={setCamping} />} />
    <Route path="/admin/animations" element={<Animations camping={camping} />} />
    <Route path="/admin/commandes" element={<CommandesAdmin camping={camping} />} />
    <Route path="/admin/options" element={<OptionsAdmin camping={camping} />} />
    <Route path="/admin/carte" element={<Carte camping={camping} setCamping={setCamping} />} />
    <Route path="/admin/infos" element={<InfosAdmin camping={camping} setCamping={setCamping} />} />
    <Route path="/admin/stats" element={<Stats camping={camping} />} />
    <Route path="/admin/signalements" element={<Signalements camping={camping} />} />
    <Route path="/admin/moderation" element={<Moderation camping={camping} />} />
    <Route path="/admin/parametres" element={<Parametres camping={camping} session={session} setCamping={setCamping} />} />
  </>
)
