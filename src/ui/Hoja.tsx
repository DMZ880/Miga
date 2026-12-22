import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { textos } from '../i18n/es.ts'
import { registrarAtras } from './atras.ts'
import { BotonIcono } from './Boton.tsx'

export interface PropsHoja {
  titulo: string
  /** Escape, «atrás» de Android, tocar fuera o el botón de cerrar. */
  onCerrar: () => void
  /** Botones fijos abajo: siguen visibles al desplazar el contenido. */
  pie?: ReactNode
  children: ReactNode
}

/**
 * Hoja que sube desde abajo por encima de la pantalla: menús, elegir cuándo y confirmaciones.
 * Se monta para abrirla y se desmonta para cerrarla. Es un <dialog> modal, como el menú
 * lateral: atrapa el foco, deja el resto inerte y al cerrarse lo devuelve a donde estaba.
 * El foco empieza en el elemento con `data-foco-inicial` o, si no hay, en el título.
 */
export function Hoja({ titulo, onCerrar, pie, children }: PropsHoja) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()
  const cerrar = useEffectEvent(onCerrar)

  // De diseño (layout) para cerrar el <dialog> antes de quitarlo: así devuelve el foco
  useLayoutEffect(() => {
    const d = dialogo.current
    if (!d) return
    d.showModal()
    const inicial = d.querySelector<HTMLElement>('[data-foco-inicial]')
    ;(inicial ?? d.querySelector<HTMLElement>('.hoja__titulo'))?.focus()
    return () => {
      d.close()
    }
  }, [])

  useEffect(
    () =>
      registrarAtras(() => {
        cerrar()
      }),
    [],
  )

  return (
    <dialog
      ref={dialogo}
      className="hoja"
      aria-labelledby={idTitulo}
      onCancel={(evento) => {
        evento.preventDefault()
        onCerrar()
      }}
      onClose={(evento) => {
        // El navegador puede cerrarlo por su cuenta (Escape repetido): el estado se entera
        const d = evento.currentTarget
        if (d.isConnected && !d.open) onCerrar()
      }}
      onClick={(evento) => {
        // El panel ocupa todo el <dialog>: si el destino es el propio <dialog>, es el velo
        if (evento.target === evento.currentTarget) onCerrar()
      }}
    >
      <div className="hoja__panel">
        <div className="hoja__cabecera">
          <h2 id={idTitulo} className="hoja__titulo titular texto-titulo-3" tabIndex={-1}>
            {titulo}
          </h2>
          <BotonIcono icono="cerrar" aria-label={textos.comun.cerrar} onClick={onCerrar} />
        </div>
        <div className="hoja__contenido">{children}</div>
        {pie && <div className="hoja__pie">{pie}</div>}
      </div>
    </dialog>
  )
}
