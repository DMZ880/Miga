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
  /** `linea`: sin cajas, la elegida lleva debajo un filo de corteza (docs/diseno.md). */
  variante?: 'caja' | 'linea'
  className?: string
}

/** Opciones excluyentes: la elegida va con borde primario de 2 px o, en `linea`, subrayada. */
export function Selector<T extends string>({
  opciones,
  seleccionado,
  onCambiar,
  etiqueta,
  variante = 'caja',
  className,
}: PropsSelector<T>) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className={['selector', variante === 'linea' ? 'selector--linea' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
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
