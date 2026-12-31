import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Bricolage con los ejes de peso y de tamaño óptico (más abierta y legible en letra pequeña)
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import { App } from './App.tsx'
import { aplicarTema, leerTema } from './diseno/tema.ts'
import './diseno/tokens.css'
import './index.css'
import './ui/ui.css'
import './pantallas/pantallas.css'

const raiz = document.getElementById('root')
if (!raiz) {
  throw new Error('No se encontró el elemento #root')
}

// Antes de pintar nada, para que no se vea un instante el otro tema
aplicarTema(leerTema())

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
