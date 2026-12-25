import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { SetupNotice } from './components/SetupNotice'
import { AuthProvider } from './lib/auth'
import { startLanguage } from './lib/language'
import { skyAt } from './lib/sky'
import { isConfigured } from './lib/supabase'
import './index.css'

const setLight = () => { document.documentElement.dataset.sky = skyAt(new Date()) }
setLight()
setInterval(setLight, 60_000)

await startLanguage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isConfigured ? (
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    ) : (
      <SetupNotice />
    )}
  </StrictMode>,
)
