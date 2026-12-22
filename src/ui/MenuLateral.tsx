import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent as EventoPuntero,
} from 'react'
import type { NombreIcono } from '../diseno/iconos.ts'
import { movimiento } from '../diseno/tokens.ts'
import { textos } from '../i18n/es.ts'
import {
  aperturaAlArrastrar,
  conMuestra,
  duracionRestante,
  quedaAbierto,
  tipoDeGesto,
  velocidadAlSoltar,
  type Muestra,
} from './arrastre.ts'
import { registrarAtras } from './atras.ts'
import { BotonIcono } from './Boton.tsx'
import { Icono } from './Icono.tsx'
import { reservarZonaGesto } from './zona-gesto.ts'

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
  /** Sección en la que se está; sin ella no se marca ninguna. */
  activa?: Seccion | undefined
  /** Si la pantalla actual lleva la pestaña (las secundarias tienen «volver»). */
  conPestana: boolean
  onIr: (seccion: Seccion) => void
}

const transformacion = (apertura: number) => `translateX(${String((1 - apertura) * 100)}%)`

/**
 * Pestaña pegada al borde derecho y panel que sale con ella por encima de la pantalla, sin
 * moverla. Se abre tocándola o arrastrándola hacia la izquierda y se cierra arrastrando
 * hacia la derecha, tocando fuera, con Escape, «atrás» o el botón de cerrar.
 *
 * Va una sola vez en la app, fuera de las pantallas: así, al elegir una sección, la pantalla
 * cambia debajo mientras el panel termina de cerrarse. El <dialog> modal ocupa toda la
 * pantalla y es transparente; el velo y el panel van dentro para poder moverlos con el dedo.
 */
export function MenuLateral({ activa, conPestana, onIr }: PropsMenuLateral) {
  const t = textos.navegacion
  // La intención: mientras se cierra ya es false, aunque el <dialog> siga a la vista
  const [abierto, setAbierto] = useState(false)
  const pestana = useRef<HTMLButtonElement>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  const velo = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const animaciones = useRef<Animation[]>([])
  const gesto = useRef<AbortController | null>(null)
  /** Tras arrastrar, el clic que manda el navegador al soltar no cuenta. */
  const ignorarClic = useRef(false)

  /** Apertura que se ve ahora mismo, también a mitad de una animación. */
  const aperturaActual = () => {
    const p = panel.current
    if (!p || !dialogo.current?.open) return 0
    const { left, width } = p.getBoundingClientRect()
    if (width === 0) return 0
    return Math.min(1, Math.max(0, (dialogo.current.clientWidth - left) / width))
  }

  const colocar = (apertura: number) => {
    for (const animacion of animaciones.current) animacion.cancel()
    animaciones.current = []
    if (panel.current) panel.current.style.transform = transformacion(apertura)
    if (velo.current) velo.current.style.opacity = String(apertura)
  }

  const llevarA = (destino: 0 | 1, alAcabar?: () => void) => {
    const desde = aperturaActual()
    colocar(destino)
    const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!panel.current || !velo.current || sinMovimiento || desde === destino) {
      alAcabar?.()
      return
    }
    const opciones = {
      duration: duracionRestante(desde, destino, movimiento),
      easing: movimiento.curva,
    }
    const delPanel = panel.current.animate(
      [{ transform: transformacion(desde) }, { transform: transformacion(destino) }],
      opciones,
    )
    const delVelo = velo.current.animate([{ opacity: desde }, { opacity: destino }], opciones)
    animaciones.current = [delPanel, delVelo]
    if (alAcabar) delPanel.onfinish = alAcabar
  }

  /** Pone el <dialog> en pantalla, aún cerrado del todo, con el foco en la sección actual. */
  const mostrar = () => {
    const d = dialogo.current
    if (!d || d.open) return
    colocar(0)
    // La lengüeta del panel sale justo de donde está la pestaña
    const arriba = pestana.current?.getBoundingClientRect().top ?? 0
    d.style.setProperty('--pestana-arriba', `${String(arriba)}px`)
    d.showModal()
    const actual = d.querySelector<HTMLElement>('[aria-current="page"]')
    ;(actual ?? d.querySelector<HTMLElement>('.menu-lateral__opcion'))?.focus()
  }

  const abrir = () => {
    gesto.current?.abort()
    mostrar()
    setAbierto(true)
    llevarA(1)
  }

  const cerrar = () => {
    gesto.current?.abort()
    setAbierto(false)
    llevarA(0, () => {
      dialogo.current?.close()
      pestana.current?.focus({ preventScroll: true })
    })
  }

  const ir = (seccion: Seccion) => {
    if (!abierto) return
    cerrar()
    if (seccion !== activa) onIr(seccion)
  }

  const alApoyar = (evento: EventoPuntero) => {
    ignorarClic.current = false
    if (!evento.isPrimary || evento.button !== 0) return
    gesto.current?.abort()
    const control = new AbortController()
    gesto.current = control
    const { pointerId, clientX, clientY } = evento
    const estabaAbierto = abierto
    let arrastre: { x: number; apertura: number; ancho: number } | undefined
    let muestras: Muestra[] = [{ x: clientX, t: evento.timeStamp }]

    const alMover = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      muestras = conMuestra(muestras, { x: e.clientX, t: e.timeStamp })
      if (!arrastre) {
        const tipo = tipoDeGesto(e.clientX - clientX, e.clientY - clientY)
        if (tipo === 'vertical') control.abort()
        if (tipo !== 'horizontal') return
        mostrar()
        setAbierto(true)
        const apertura = aperturaActual()
        colocar(apertura)
        // Se cuenta desde aquí para que el panel no dé un salto al empezar
        arrastre = { x: e.clientX, apertura, ancho: panel.current?.offsetWidth ?? 0 }
        return
      }
      colocar(aperturaAlArrastrar(arrastre.apertura, e.clientX - arrastre.x, arrastre.ancho))
    }

    const alSoltar = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      // Dónde se suelta también cuenta: con el móvil a tirones faltan los últimos movimientos
      if (e.type === 'pointerup') alMover(e)
      control.abort()
      if (!arrastre) return
      ignorarClic.current = true
      setTimeout(() => {
        ignorarClic.current = false
      })
      // Si el sistema se queda con el gesto, todo vuelve a como estaba
      const seAbre =
        e.type === 'pointercancel'
          ? estabaAbierto
          : quedaAbierto({
              estabaAbierto,
              apertura: aperturaActual(),
              velocidad: velocidadAlSoltar(muestras),
            })
      if (seAbre) abrir()
      else cerrar()
    }

    // En window: al abrirse el <dialog> la pestaña queda inerte a mitad del gesto
    const { signal } = control
    window.addEventListener('pointermove', alMover, { signal })
    window.addEventListener('pointerup', alSoltar, { signal })
    window.addEventListener('pointercancel', alSoltar, { signal })
  }

  const cerrarConAtras = useEffectEvent(cerrar)
  useEffect(() => {
    if (!abierto) return
    return registrarAtras(() => {
      cerrarConAtras()
    })
  }, [abierto])

  // Con el menú abierto no se reserva nada: «atrás» desde el borde lo cierra
  useEffect(() => {
    if (!conPestana || abierto || !pestana.current) return
    return reservarZonaGesto(pestana.current)
  }, [conPestana, abierto, activa])

  useEffect(
    () => () => {
      gesto.current?.abort()
    },
    [],
  )

  return (
    <>
      {conPestana && (
        <button
          ref={pestana}
          type="button"
          className="pestana-menu"
          aria-label={t.abrir}
          aria-haspopup="dialog"
          aria-expanded={abierto}
          onPointerDown={alApoyar}
          onClick={() => {
            if (!ignorarClic.current) abrir()
          }}
        >
          <Lengueta />
        </button>
      )}
      <dialog
        ref={dialogo}
        className="menu-lateral"
        aria-label={t.menu}
        onPointerDown={alApoyar}
        onClickCapture={(evento) => {
          if (ignorarClic.current) evento.stopPropagation()
        }}
        onKeyDown={(evento) => {
          // Aquí y no solo en onCancel: el navegador puede no dejar anular un «cancel»
          if (evento.key !== 'Escape') return
          evento.preventDefault()
          cerrar()
        }}
        onCancel={(evento) => {
          evento.preventDefault()
          cerrar()
        }}
        onClose={(evento) => {
          // Si lo cierra el navegador por su cuenta, el estado se entera
          if (evento.currentTarget.open) return
          colocar(0)
          setAbierto(false)
        }}
      >
        <div ref={velo} className="menu-lateral__velo" onClick={cerrar} />
        <div ref={panel} className="menu-lateral__panel">
          <div
            className={['menu-lateral__lengueta', conPestana ? '' : 'menu-lateral__lengueta--fuera']
              .join(' ')
              .trim()}
            aria-hidden="true"
            onClick={cerrar}
          >
            <Lengueta abierta={abierto} />
          </div>
          <div className="menu-lateral__contenido">
            <div className="menu-lateral__cabecera">
              <span className="menu-lateral__marca" lang="es">
                {textos.app.nombre}
              </span>
              <BotonIcono
                icono="cerrar"
                variante="tarjeta"
                aria-label={t.cerrar}
                onClick={cerrar}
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
        </div>
      </dialog>
    </>
  )
}

/** Dibujo de la pestaña: el filo de corteza del panel, ensanchado, con dos flechas. */
function Lengueta({ abierta = false }: { abierta?: boolean }) {
  return (
    <span className={['lengueta', abierta ? 'lengueta--abierta' : ''].join(' ').trim()}>
      <Icono nombre="tirar" tamano={18} trazo={2.25} />
    </span>
  )
}
