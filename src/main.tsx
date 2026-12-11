import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { installDevKeys } from './dev/devKeys'
import './index.css'
import { installAutosave } from './game/save'
import { installSoundHooks } from './audio/hooks'
import { installGameEvents } from './game/events'

if (import.meta.env.DEV) installDevKeys()
installAutosave()
installSoundHooks()
installGameEvents()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
