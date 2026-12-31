import type { ReactNode } from 'react'
import type { Deslizamiento } from './useDeslizar.ts'

export interface PropsPista {
  deslizamiento: Deslizamiento
  /** Pinta la página de una clave. */
  pintar: (clave: string) => ReactNode
  className?: string
  /** Si debajo hay algo que se movería al cambiar de alto. */
  conContenidoDebajo?: boolean
  /** Solo decorativa: lo que dice ya se lee en otro sitio. */
  oculta?: boolean
}

/**
 * Ventana por la que pasan las páginas de cada periodo. La actual ocupa su sitio normal; las
 * vecinas esperan a los lados, sin foco ni lectores de pantalla.
 */
export function Pista({
  deslizamiento,
  pintar,
  className,
  conContenidoDebajo = false,
  oculta = false,
}: PropsPista) {
  const { actual, paginas, registrar, alApoyar, alPulsar } = deslizamiento
  return (
    <div
      ref={registrar}
      className={['pista', className ?? ''].join(' ').trim()}
      data-alto={conContenidoDebajo ? 'gradual' : undefined}
      aria-hidden={oculta || undefined}
      onPointerDown={alApoyar}
      onClickCapture={alPulsar}
    >
      <div className="pista__rail">
        {paginas.map(({ clave, posicion }) => {
          const esActual = clave === actual
          return (
            <div
              key={clave}
              data-clave={clave}
              className={esActual ? 'pista__pagina' : 'pista__pagina pista__pagina--vecina'}
              style={esActual ? undefined : { left: `${String(posicion * 100)}%` }}
              inert={!esActual}
            >
              {pintar(clave)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
