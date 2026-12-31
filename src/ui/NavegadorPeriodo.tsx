import { nombrePeriodo } from '../seguimiento/presentacion.ts'
import { BotonIcono } from './Boton.tsx'
import { Pista } from './Pista.tsx'
import type { Deslizamiento } from './useDeslizar.ts'

export interface PropsNavegadorPeriodo {
  deslizamiento: Deslizamiento
  etiquetaAnterior: string
  etiquetaSiguiente: string
  haySiguiente: boolean
  onDesplazar: (desplazamiento: -1 | 1) => void
}

/** «← Semana del 14 al 20 de diciembre →»: los botones no se mueven, el nombre se desliza. */
export function NavegadorPeriodo({
  deslizamiento,
  etiquetaAnterior,
  etiquetaSiguiente,
  haySiguiente,
  onDesplazar,
}: PropsNavegadorPeriodo) {
  return (
    <div className="navegador-periodo">
      <BotonIcono
        icono="volver"
        aria-label={etiquetaAnterior}
        onClick={() => {
          onDesplazar(-1)
        }}
      />
      {/* Mientras se desliza hay varios nombres a la vista: se lee y se anuncia solo este */}
      <span className="solo-lectores" aria-live="polite">
        {nombrePeriodo(deslizamiento.actual)}
      </span>
      <Pista
        deslizamiento={deslizamiento}
        className="navegador-periodo__nombre"
        conContenidoDebajo
        oculta
        pintar={nombrePeriodo}
      />
      <BotonIcono
        icono="avanzar"
        aria-label={etiquetaSiguiente}
        aria-disabled={!haySiguiente}
        onClick={() => {
          if (haySiguiente) onDesplazar(1)
        }}
      />
    </div>
  )
}
