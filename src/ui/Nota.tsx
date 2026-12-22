import type { ReactNode } from 'react'
import { Icono } from './Icono.tsx'

/** Aviso dentro de una sección: icono y texto sobre el propio fondo, sin caja. */
export function Nota({ children }: { children: ReactNode }) {
  return (
    <p role="note" className="nota texto-compacto">
      <Icono nombre="info" tamano={22} />
      <span>{children}</span>
    </p>
  )
}
