import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '../index.css'
import ErrorBoundary from '../components/ErrorBoundary.jsx'
import { ToastHost } from '../components/Toast.jsx'
import { variablesAdmin } from '../admin/theme'
import Direction from './Direction'

/**
 * Site de la direction : app.campconnect.fr/direction.
 *
 * Page à part (direction.html), construite seulement pour le web : elle n'entre
 * pas dans l'app iPhone et Android (voir vite.config.js). Les droits ne
 * viennent pas d'ici mais de la base : table fondateurs et code à 6 chiffres
 * (scripts/sql/2027-01-01_direction.sql).
 */
for (const [k, v] of Object.entries(variablesAdmin)) document.documentElement.style.setProperty(k, v)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename="/direction">
        <Direction />
      </BrowserRouter>
      <ToastHost />
    </ErrorBoundary>
  </StrictMode>,
)
