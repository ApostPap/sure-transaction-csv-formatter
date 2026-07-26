import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts: the privacy claim ("nothing leaves this device") must
// survive a network-tab check, so no third-party font CDN.
import '@fontsource/fira-sans/400.css'
import '@fontsource/fira-sans/500.css'
import '@fontsource/fira-sans/600.css'
import '@fontsource/fira-sans/700.css'
import '@fontsource/fira-sans-condensed/600.css'
import '@fontsource/fira-sans-condensed/700.css'
import '@fontsource/fira-mono/400.css'
import '@fontsource/fira-mono/500.css'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
