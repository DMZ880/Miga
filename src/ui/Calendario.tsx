import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { claveDia } from '../datos/fechas.ts'
import { formatoFechaLarga } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { fechaDeClave, moverEnCalendario, semanasDelMes } from '../seguimiento/dias.ts'
import { nombreMes } from '../seguimiento/presentacion.ts'
import { BotonIcono } from './Boton.tsx'

const t = textos.cuando

export interface PropsCalendario {
  /** Día elegido (`AAAA-MM-DD`). */
  seleccionado: string
  /** Último día que se puede elegir. */
  maximo: string
  onElegir: (dia: string) => void
}

const mesDe = (dia: string) => dia.slice(0, 7)

/**
 * Calendario de un mes con el diseño de Miga. Con el teclado, las flechas mueven por días y
 * semanas y «Re Pág» y «Av Pág» por meses; Intro o espacio eligen.
 */
export function Calendario({ seleccionado, maximo, onElegir }: PropsCalendario) {
  /** Día al que se llega con el tabulador; su mes es el que se ve. */
  const [foco, setFoco] = useState(seleccionado)
  const rejilla = useRef<HTMLDivElement>(null)
  const enfocar = useRef(false)

  useEffect(() => {
    if (!enfocar.current) return
    enfocar.current = false
    rejilla.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  }, [foco])

  const alPulsarTecla = (evento: KeyboardEvent<HTMLDivElement>) => {
    const destino = moverEnCalendario(evento.key, foco)
    if (destino === undefined) return
    evento.preventDefault()
    enfocar.current = true
    setFoco(destino > maximo ? maximo : destino)
  }

  const cambiarMes = (tecla: 'PageUp' | 'PageDown') => {
    const destino = moverEnCalendario(tecla, foco) ?? foco
    setFoco(destino > maximo ? maximo : destino)
  }

  const nombre = nombreMes(fechaDeClave(foco))
  return (
    <div className="calendario" role="group" aria-label={t.calendario}>
      <div className="calendario__cabecera">
        <BotonIcono
          icono="volver"
          aria-label={t.mesAnterior}
          onClick={() => {
            cambiarMes('PageUp')
          }}
        />
        <span className="calendario__mes" aria-live="polite">
          {nombre}
        </span>
        <BotonIcono
          icono="avanzar"
          aria-label={t.mesSiguiente}
          disabled={mesDe(foco) >= mesDe(maximo)}
          onClick={() => {
            cambiarMes('PageDown')
          }}
        />
      </div>
      <div className="calendario__semana" aria-hidden="true">
        {textos.progreso.inicialesDias.map((inicial) => (
          <span key={inicial}>{inicial}</span>
        ))}
      </div>
      <div
        ref={rejilla}
        role="group"
        aria-label={nombre}
        className="calendario__dias"
        onKeyDown={alPulsarTecla}
      >
        {semanasDelMes(foco)
          .flat()
          .map((dia, posicion) =>
            dia === null ? (
              <span key={`hueco-${String(posicion)}`} />
            ) : (
              <button
                key={dia}
                type="button"
                className="calendario__dia cifras"
                aria-label={formatoFechaLarga(fechaDeClave(dia))}
                aria-pressed={dia === seleccionado}
                aria-current={dia === claveDia(new Date()) ? 'date' : undefined}
                tabIndex={dia === foco ? 0 : -1}
                disabled={dia > maximo}
                onClick={() => {
                  setFoco(dia)
                  onElegir(dia)
                }}
              >
                {fechaDeClave(dia).getDate()}
              </button>
            ),
          )}
      </div>
    </div>
  )
}
