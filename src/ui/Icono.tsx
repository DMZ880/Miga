import { ICONOS, type NombreIcono } from '../diseno/iconos.ts'
import { iconos } from '../diseno/tokens.ts'

export interface PropsIcono {
  nombre: NombreIcono
  /** Lado en px (por defecto 24, el tamaño del token). */
  tamano?: number
  /** Trazo más grueso para iconos pequeños o sobre fondos con movimiento. */
  trazo?: number
  /** Relleno con el color del texto (estrella de favorito activa). */
  relleno?: boolean
  className?: string
}

/** Icono decorativo de trazo, en el color del texto. Si un botón solo tiene icono, el botón lleva aria-label. */
export function Icono({
  nombre,
  tamano = 24,
  trazo = iconos.trazo,
  relleno = false,
  className,
}: PropsIcono) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox={iconos.viewBox}
      fill={relleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={trazo}
      strokeLinecap={iconos.extremos}
      strokeLinejoin={iconos.uniones}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {ICONOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
