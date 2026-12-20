import type { ReactNode } from 'react'
import type { NombreIcono } from '../diseno/iconos.ts'
import { BotonIcono } from './Boton.tsx'

export interface PropsCabecera {
  onVolver?: () => void
  etiquetaVolver?: string
  iconoVolver?: NombreIcono
  /** Título centrado (opcional). */
  centro?: ReactNode
  derecha?: ReactNode
}

/** Barra superior de 56 px con «volver» a la izquierda. */
export function Cabecera({
  onVolver,
  etiquetaVolver = 'Volver',
  iconoVolver = 'volver',
  centro,
  derecha,
}: PropsCabecera) {
  return (
    <header className="cabecera">
      <div className="cabecera__lado">
        {onVolver && (
          <BotonIcono icono={iconoVolver} aria-label={etiquetaVolver} onClick={onVolver} />
        )}
      </div>
      <div className="cabecera__centro">{centro}</div>
      <div className="cabecera__lado cabecera__lado--derecho">{derecha}</div>
    </header>
  )
}
