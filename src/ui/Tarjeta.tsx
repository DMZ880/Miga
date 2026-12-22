import type { HTMLAttributes, ReactNode } from 'react'

export interface PropsTarjeta extends HTMLAttributes<HTMLElement> {
  /** `section` si agrupa contenido con nombre propio (lleva aria-label o un título). */
  como?: 'div' | 'section'
  children: ReactNode
}

/** Superficie con borde de 1 px y radio 8. Solo queda en Resultado: lo nuevo va en `Seccion`. */
export function Tarjeta({ como: Etiqueta = 'div', className, children, ...resto }: PropsTarjeta) {
  return (
    <Etiqueta className={['tarjeta', className ?? ''].join(' ').trim()} {...resto}>
      {children}
    </Etiqueta>
  )
}
