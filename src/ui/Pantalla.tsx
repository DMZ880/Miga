import type { ReactNode } from 'react'

export interface PropsPantalla {
  cabecera?: ReactNode
  /** Botones fijos abajo (siguen visibles al desplazar el contenido). */
  pie?: ReactNode
  /** Barra inferior de navegación, debajo del pie. */
  navegacion?: ReactNode
  /** Aviso emergente: se coloca justo encima del pie y de la barra inferior. */
  aviso?: ReactNode
  children: ReactNode
  /** La cámara es siempre oscura. */
  oscura?: boolean
  className?: string
  /** Etiqueta de la región principal si la pantalla no tiene h1 visible. */
  etiqueta?: string
}

/** Estructura común: respeta las zonas seguras (muesca y barra de gestos) y deja el pie fijo. */
export function Pantalla({
  cabecera,
  pie,
  navegacion,
  aviso,
  children,
  oscura,
  className,
  etiqueta,
}: PropsPantalla) {
  return (
    <div
      className={['pantalla', oscura ? 'pantalla--oscura' : '', className ?? ''].join(' ').trim()}
    >
      {cabecera}
      <main className="pantalla__contenido" {...(etiqueta ? { 'aria-label': etiqueta } : {})}>
        {children}
      </main>
      {[pie, navegacion, aviso].some(Boolean) && (
        <div className="pantalla__abajo">
          {aviso}
          {pie && <div className="pantalla__pie">{pie}</div>}
          {navegacion}
        </div>
      )}
    </div>
  )
}
