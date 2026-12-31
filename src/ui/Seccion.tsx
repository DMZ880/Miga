import { useId, type ReactNode } from 'react'

export interface PropsSeccion {
  /** Título visible y nombre de la sección. Sin él es un trozo de pantalla sin nombre propio. */
  titulo?: string
  /** Una línea debajo del título. */
  ayuda?: string | undefined
  /** `banda`: sobre harina y con filo de corteza. Una por pantalla, para lo que más importa. */
  tono?: 'fondo' | 'banda'
  /** Mientras se lee su contenido. */
  cargando?: boolean
  className?: string
  children: ReactNode
}

/**
 * Trozo de pantalla de lado a lado, sin caja: lo separa del anterior una barra.
 */
export function Seccion({
  titulo,
  ayuda,
  tono = 'fondo',
  cargando = false,
  className,
  children,
}: PropsSeccion) {
  const id = useId()
  const clases = [tono === 'banda' ? 'banda seccion seccion--banda' : 'seccion', className ?? '']
    .join(' ')
    .trim()
  if (!titulo) return <div className={clases}>{children}</div>
  return (
    <section className={clases} aria-labelledby={id} aria-busy={cargando}>
      <div>
        <h2 id={id} className="titular texto-titulo-3">
          {titulo}
        </h2>
        {ayuda && <p className="texto-pequeno texto-secundario">{ayuda}</p>}
      </div>
      {children}
    </section>
  )
}
