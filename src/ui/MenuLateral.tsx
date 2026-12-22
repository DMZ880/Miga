import { useEffect, useRef, useState } from 'react'
import type { NombreIcono } from '../diseno/iconos.ts'
import { textos } from '../i18n/es.ts'
import { registrarAtras } from './atras.ts'
import { BotonIcono } from './Boton.tsx'
import { Icono } from './Icono.tsx'

const SECCIONES = ['hoy', 'historial', 'progreso', 'favoritos', 'recetas', 'perfil'] as const
export type Seccion = (typeof SECCIONES)[number]

const ICONOS = {
  hoy: 'hoy',
  historial: 'historial',
  progreso: 'progreso',
  favoritos: 'favoritos',
  recetas: 'recetas',
  perfil: 'perfil',
} as const satisfies Record<Seccion, NombreIcono>

export interface PropsMenuLateral {
  /** Sección en la que se está; sin ella (pantallas secundarias) no se marca ninguna. */
  activa?: Seccion | undefined
  onIr: (seccion: Seccion) => void
}

/**
 * Botón de menú (arriba a la derecha) y panel que se despliega desde la derecha por
 * encima de la pantalla, sin moverla. Es un <dialog> modal: atrapa el foco, deja el resto
 * inerte, se cierra con Escape, con el botón «atrás» de Android o tocando fuera, y al
 * cerrarse devuelve el foco al botón.
 */
export function MenuLateral({ activa, onIr }: PropsMenuLateral) {
  const t = textos.navegacion
  const [abierto, setAbierto] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierto && !d.open) {
      d.showModal()
      // El foco empieza en la sección actual (o en la primera si no hay ninguna)
      const actual = d.querySelector<HTMLElement>('[aria-current="page"]')
      ;(actual ?? d.querySelector<HTMLElement>('.menu-lateral__opcion'))?.focus()
    }
    if (!abierto && d.open) d.close()
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    return registrarAtras(() => {
      setAbierto(false)
    })
  }, [abierto])

  const ir = (seccion: Seccion) => {
    dialogo.current?.close()
    setAbierto(false)
    if (seccion !== activa) onIr(seccion)
  }

  return (
    <>
      <BotonIcono
        icono="menu"
        variante="tarjeta"
        className="menu-lateral__abrir"
        aria-label={t.abrir}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          setAbierto(true)
        }}
      />
      <dialog
        ref={dialogo}
        className="menu-lateral"
        aria-label={t.menu}
        onClose={() => {
          setAbierto(false)
        }}
        onClick={(evento) => {
          // El panel ocupa todo el <dialog>: un toque con el propio <dialog> como destino
          // es un toque en el fondo oscurecido
          if (evento.target === evento.currentTarget) setAbierto(false)
        }}
      >
        <div className="menu-lateral__panel">
          <div className="menu-lateral__cabecera">
            <span className="menu-lateral__marca" lang="es">
              {textos.app.nombre}
            </span>
            <BotonIcono
              icono="cerrar"
              variante="tarjeta"
              aria-label={t.cerrar}
              onClick={() => {
                setAbierto(false)
              }}
            />
          </div>
          <nav aria-label={t.etiqueta}>
            <ul className="menu-lateral__lista">
              {SECCIONES.map((seccion) => (
                <li
                  key={seccion}
                  className={seccion === 'perfil' ? 'menu-lateral__separado' : undefined}
                >
                  <button
                    type="button"
                    className="menu-lateral__opcion"
                    aria-current={seccion === activa ? 'page' : undefined}
                    onClick={() => {
                      ir(seccion)
                    }}
                  >
                    <Icono nombre={ICONOS[seccion]} tamano={22} />
                    {t[seccion]}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  )
}
