import { useId, type ReactNode } from 'react'

export interface PropsSeccion {
  /** Título visible y nombre de la sección. Sin él es un trozo de pantalla sin nombre propio. */
  titulo?: string
  /** `banda`: sobre harina y con filo de corteza. Una por pantalla, para lo que más importa. */
  tono?: 'fondo' | 'banda'
  className?: string
  children: ReactNode
}

/**
 * Trozo de pantalla de lado a lado, sin caja: lo separa del anterior una barra. Va dentro de
 * una `Pantalla` con la clase `pantalla--secciones`.
 */
export function Seccion({ titulo, tono = 'fondo', className, children }: PropsSeccion) {
  const id = useId()
  const clases = [tono === 'banda' ? 'banda seccion seccion--banda' : 'seccion', className ?? '']
    .join(' ')
    .trim()
  if (!titulo) return <div className={clases}>{children}</div>
  return (
    <section className={clases} aria-labelledby={id}>
      <h2 id={id} className="titular texto-titulo-3">
        {titulo}
      </h2>
      {children}
    </section>
  )
}
