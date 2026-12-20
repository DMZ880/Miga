import { useEffect } from 'react'
import { Icono } from './Icono.tsx'

export interface PropsAvisoEmergente {
  mensaje: string
  accion?: { texto: string; onPulsar: () => void }
  /** Se llama al pasar `duracionMs` o al pulsar la acción. */
  onCerrar: () => void
  duracionMs?: number
}

/** Aviso que aparece abajo unos segundos («Guardado en Comida · Deshacer»). */
export function AvisoEmergente({
  mensaje,
  accion,
  onCerrar,
  duracionMs = 6000,
}: PropsAvisoEmergente) {
  useEffect(() => {
    const temporizador = setTimeout(onCerrar, duracionMs)
    return () => {
      clearTimeout(temporizador)
    }
  }, [onCerrar, duracionMs])

  return (
    <div role="status" className="aviso-emergente">
      <span className="aviso-emergente__mensaje">
        <Icono nombre="hecho" tamano={20} trazo={2} />
        {mensaje}
      </span>
      {accion && (
        <button
          type="button"
          className="aviso-emergente__accion"
          onClick={() => {
            accion.onPulsar()
            onCerrar()
          }}
        >
          {accion.texto}
        </button>
      )}
    </div>
  )
}
