import type { ReactNode } from 'react'

export interface OpcionSelector<T extends string> {
  valor: T
  contenido: ReactNode
}

export interface PropsSelector<T extends string> {
  opciones: readonly OpcionSelector<T>[]
  seleccionado: T
  onCambiar: (valor: T) => void
  /** Nombre del grupo para lectores de pantalla. */
  etiqueta: string
  className?: string
}

/** Opciones excluyentes: la elegida va con fondo primario suave y borde primario de 2 px. */
export function Selector<T extends string>({
  opciones,
  seleccionado,
  onCambiar,
  etiqueta,
  className,
}: PropsSelector<T>) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className={['selector', className ?? ''].join(' ').trim()}
    >
      {opciones.map(({ valor, contenido }) => (
        <button
          key={valor}
          type="button"
          className="selector__opcion"
          aria-pressed={valor === seleccionado}
          onClick={() => {
            onCambiar(valor)
          }}
        >
          {contenido}
        </button>
      ))}
    </div>
  )
}
