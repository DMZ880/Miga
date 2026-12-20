import { useEffect, useEffectEvent } from 'react'
import { Icono } from './Icono.tsx'

export interface PropsAvisoEmergente {
  mensaje: string
  accion?: { texto: string; onPulsar: () => void }
  /** Se llama al pasar `duracionMs` o al pulsar la acción. */
  onCerrar: () => void
  duracionMs?: number
  /** `hecho` para confirmar algo; `info` si algo no ha salido bien. */
  icono?: 'hecho' | 'info'
}

/** Aviso que aparece abajo unos segundos («Guardado en Comida · Deshacer»). */
export function AvisoEmergente({
  mensaje,
  accion,
  onCerrar,
  duracionMs = 6000,
  icono = 'hecho',
}: PropsAvisoEmergente) {
  // El temporizador no se reinicia aunque la pantalla de debajo se vuelva a pintar
  const cerrar = useEffectEvent(onCerrar)
  useEffect(() => {
    const temporizador = setTimeout(() => {
      cerrar()
    }, duracionMs)
    return () => {
      clearTimeout(temporizador)
    }
  }, [duracionMs])

  return (
    <div role="status" className="aviso-emergente">
      <span className="aviso-emergente__mensaje">
        <Icono nombre={icono} tamano={20} trazo={2} />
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
