import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/soft.css'
import '@fontsource-variable/inter/wght.css'
import { App } from './App.tsx'
import './diseno/tokens.css'
import './index.css'
import './ui/ui.css'
import './pantallas/pantallas.css'

const raiz = document.getElementById('root')
if (!raiz) {
  throw new Error('No se encontró el elemento #root')
}

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
