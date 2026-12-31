import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as EventoRaton,
  type PointerEvent as EventoPuntero,
} from 'react'
import { movimiento } from '../diseno/tokens.ts'
import type { Ventana } from '../seguimiento/progreso.ts'
import {
  conMuestra,
  duracionRestante,
  tipoDeGesto,
  velocidadAlSoltar,
  type Muestra,
} from './arrastre.ts'
import {
  altoIntermedio,
  colocarPaginas,
  desplazamientoAlArrastrar,
  lejosDelBorde,
  mismaPista,
  pasoAlSoltar,
  type Pagina,
} from './deslizar.ts'

export interface OpcionesDeslizar {
  ventana: Ventana
  /** Si ya están los datos del periodo actual: hasta entonces se sigue viendo el que sale. */
  lista: boolean
  /** Pide el periodo anterior (-1) o el siguiente (1) al soltar el dedo. */
  onDesplazar: (desplazamiento: -1 | 1) => void
}

export interface Deslizamiento {
  actual: string
  paginas: Pagina[]
  registrar: (elemento: HTMLDivElement | null) => (() => void) | undefined
  alApoyar: (evento: EventoPuntero) => void
  alPulsar: (evento: EventoRaton) => void
}

const transformacion = (desplazamiento: number) => `translateX(${String(desplazamiento * 100)}%)`

const railDe = (pista: HTMLElement) => pista.firstElementChild as HTMLElement
const paginasDe = (pista: HTMLElement) => [...railDe(pista).children] as HTMLElement[]
const paginaDe = (pista: HTMLElement, clave: string) =>
  paginasDe(pista).find((pagina) => pagina.dataset.clave === clave)

const px = (medida: number) => `${String(medida)}px`

const mover = (pista: HTMLElement, desplazamiento: number) => {
  railDe(pista).style.transform = transformacion(desplazamiento)
}
const fijarAlto = (pista: HTMLElement, alto: number) => {
  pista.style.height = px(alto)
}
/** Quita todo lo que se le haya puesto a mano: vuelven a mandar los estilos. */
const soltar = (pista: HTMLElement) => {
  pista.style.height = ''
  delete pista.dataset.deslizando
  railDe(pista).style.transform = ''
  for (const pagina of paginasDe(pista)) pagina.style.opacity = ''
}

const clavesDe = ({ anterior, actual, siguiente }: Ventana) =>
  [anterior, actual, siguiente].filter((clave) => clave !== undefined)

/**
 * Mueve a la vez las pistas de una pantalla (el nombre del periodo y su contenido) al cambiar
 * de semana o de mes, con los botones o con el dedo.
 *
 * El periodo cambia al momento; lo que se anima es solo lo que falta por recorrer hasta él.
 * Por eso pulsar varias veces seguidas no se atasca: cada pulsación suma una página a ese
 * recorrido, desde donde se vea en ese instante. Lo que se mueve va por fuera de React.
 */
export function useDeslizar({ ventana, lista, onDesplazar }: OpcionesDeslizar): Deslizamiento {
  const { actual, siguiente } = ventana
  const claves = clavesDe(ventana)
  // Páginas que ya no son vecinas pero que pueden seguir a la vista hasta que acabe la animación
  const [estado, setEstado] = useState({ actual, claves, enVuelo: [] as string[] })
  let enVuelo = estado.enVuelo
  if (estado.actual !== actual) {
    enVuelo = mismaPista(estado.actual, actual)
      ? [...estado.enVuelo, ...estado.claves].filter((clave) => mismaPista(clave, actual))
      : [estado.actual]
    setEstado({ actual, claves, enVuelo })
  }
  const paginas = colocarPaginas([...enVuelo, ...claves], actual)

  const pistas = useRef(new Set<HTMLElement>())
  const animaciones = useRef<Animation[]>([])
  const gesto = useRef<AbortController | null>(null)
  /** Tras deslizar, el clic que manda el navegador al soltar no cuenta. */
  const ignorarClic = useRef(false)
  const colocada = useRef(actual)

  const registrar = useCallback((elemento: HTMLDivElement | null) => {
    if (!elemento) return undefined
    const todas = pistas.current
    todas.add(elemento)
    return () => {
      todas.delete(elemento)
    }
  }, [])

  /** Desplazamiento que se ve ahora mismo, también a mitad de una animación. */
  const desplazamientoVisible = () => {
    const [pista] = pistas.current
    if (!pista || pista.clientWidth === 0) return 0
    return new DOMMatrix(getComputedStyle(railDe(pista)).transform).m41 / pista.clientWidth
  }

  const pararAnimaciones = () => {
    for (const animacion of animaciones.current) animacion.cancel()
    animaciones.current = []
  }

  /** Todo en su sitio y sin medidas fijas: la página actual vuelve a mandar en el alto. */
  const reposar = () => {
    pararAnimaciones()
    pistas.current.forEach(soltar)
    setEstado((previo) => (previo.enVuelo.length > 0 ? { ...previo, enVuelo: [] } : previo))
  }

  /** Tras cambiar de periodo, deja todo como se veía justo antes del cambio. */
  const conservarVista = (previa: string) => {
    const seguida = mismaPista(previa, actual)
    const posicionPrevia = paginas.find((p) => p.clave === previa)?.posicion ?? 0
    const desplazamiento = desplazamientoVisible() - (seguida ? posicionPrevia : 0)
    const vistas = [...pistas.current].map((pista) => {
      const sale = paginaDe(pista, previa)
      const entra = paginaDe(pista, actual)
      return {
        pista,
        sale,
        entra,
        alto: pista.style.height === '' ? sale?.offsetHeight : pista.offsetHeight,
        opacidadSale: sale ? getComputedStyle(sale).opacity : '1',
        // Si ya se estaba fundiendo (se vuelve atrás a medias), sigue desde donde iba
        opacidadEntra: entra && entra.style.opacity !== '' ? getComputedStyle(entra).opacity : '0',
      }
    })
    pararAnimaciones()
    for (const { pista, sale, entra, alto, opacidadSale, opacidadEntra } of vistas) {
      mover(pista, desplazamiento)
      if (alto !== undefined) fijarAlto(pista, alto)
      if (!seguida) {
        if (sale) sale.style.opacity = opacidadSale
        if (entra) entra.style.opacity = opacidadEntra
      } else {
        for (const pagina of paginasDe(pista)) pagina.style.opacity = ''
      }
    }
  }

  /** Lleva la página actual a su sitio desde donde se vea. */
  const asentar = () => {
    const desde = desplazamientoVisible()
    const medidas = [...pistas.current].map((pista) => ({
      pista,
      fijada: pista.style.height !== '',
      alto: pista.offsetHeight,
      altoFinal: paginaDe(pista, actual)?.offsetHeight ?? pista.offsetHeight,
      fundidos: paginasDe(pista)
        .filter((pagina) => pagina.style.opacity !== '')
        .map((pagina) => ({ pagina, opacidad: Number(getComputedStyle(pagina).opacity) })),
    }))
    const hayAlgo = desde !== 0 || medidas.some((m) => m.fijada)
    if (!hayAlgo || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reposar()
      return
    }
    pararAnimaciones()
    const hayFundido = medidas.some((m) => m.fundidos.length > 0)
    const opciones = {
      // Con varias páginas por recorrer tarda lo mismo que con una: va más deprisa
      duration: duracionRestante(hayFundido ? 1 : Math.min(1, Math.abs(desde)), 0, movimiento),
      easing: movimiento.curva,
    }
    for (const { pista, alto, altoFinal, fundidos } of medidas) {
      mover(pista, 0)
      fijarAlto(pista, altoFinal)
      animaciones.current.push(
        railDe(pista).animate(
          [{ transform: transformacion(desde) }, { transform: transformacion(0) }],
          opciones,
        ),
        pista.animate([{ height: px(alto) }, { height: px(altoFinal) }], opciones),
      )
      for (const { pagina, opacidad } of fundidos) {
        const final = pagina.dataset.clave === actual ? 1 : 0
        pagina.style.opacity = String(final)
        animaciones.current.push(
          pagina.animate([{ opacity: opacidad }, { opacity: final }], opciones),
        )
      }
    }
    const primera = animaciones.current[0]
    if (primera) primera.onfinish = reposar
  }

  const alCambiarPeriodo = useEffectEvent((previa: string) => {
    gesto.current?.abort()
    conservarVista(previa)
  })
  const alEstarLista = useEffectEvent(asentar)
  useLayoutEffect(() => {
    const previa = colocada.current
    colocada.current = actual
    if (previa !== actual) alCambiarPeriodo(previa)
    if (lista) alEstarLista()
  }, [actual, lista])

  useEffect(
    () => () => {
      gesto.current?.abort()
    },
    [],
  )

  /** Pone las pistas donde está el dedo. */
  const seguirDedo = (desplazamiento: number) => {
    const vecina = paginas.find((p) => p.posicion === (desplazamiento > 0 ? -1 : 1))
    for (const pista of pistas.current) {
      const altoActual = paginaDe(pista, actual)?.offsetHeight ?? 0
      const altoVecina = (vecina && paginaDe(pista, vecina.clave)?.offsetHeight) ?? altoActual
      // El contenido deja sitio para la más alta (crece por abajo, donde no hay nada); si hay
      // algo debajo que se movería, el alto cambia poco a poco con el dedo
      const alto =
        pista.dataset.alto === 'gradual'
          ? altoIntermedio(altoActual, altoVecina, desplazamiento)
          : Math.max(altoActual, altoVecina)
      fijarAlto(pista, alto)
      mover(pista, desplazamiento)
    }
  }

  const alApoyar = (evento: EventoPuntero) => {
    ignorarClic.current = false
    if (!evento.isPrimary || evento.button !== 0) return
    if (evento.pointerType === 'touch' && !lejosDelBorde(evento.clientX, window.innerWidth)) return
    gesto.current?.abort()
    const control = new AbortController()
    gesto.current = control
    const { pointerId, clientX, clientY } = evento
    const haySiguiente = siguiente !== undefined
    let arrastre: { x: number; inicial: number; ancho: number } | undefined
    let desplazamiento = 0
    let muestras: Muestra[] = [{ x: clientX, t: evento.timeStamp }]

    const alMover = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return
      muestras = conMuestra(muestras, { x: e.clientX, t: e.timeStamp })
      if (!arrastre) {
        const tipo = tipoDeGesto(e.clientX - clientX, e.clientY - clientY)
        if (tipo === 'vertical') control.abort()
        if (tipo !== 'horizontal') return
        desplazamiento = desplazamientoVisible()
        pararAnimaciones()
        // El contenido, que es lo más ancho, va a la par que el dedo; el nombre lo acompaña
        const ancho = Math.max(0, ...[...pistas.current].map((pista) => pista.clientWidth))
        // Se cuenta desde aquí para que no haya un salto al empezar
        arrastre = { x: e.clientX, inicial: desplazamiento, ancho }
        for (const p of pistas.current) p.dataset.deslizando = ''
        seguirDedo(desplazamiento)
        return
      }
      const { x, inicial, ancho } = arrastre
      desplazamiento = desplazamientoAlArrastrar({
        inicial,
        dx: e.clientX - x,
        ancho,
        haySiguiente,
      })
      seguirDedo(desplazamiento)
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
      const paso =
        e.type === 'pointercancel'
          ? 0
          : pasoAlSoltar({ desplazamiento, velocidad: velocidadAlSoltar(muestras), haySiguiente })
      if (paso === 0) asentar()
      else onDesplazar(paso)
    }

    const { signal } = control
    window.addEventListener('pointermove', alMover, { signal })
    window.addEventListener('pointerup', alSoltar, { signal })
    window.addEventListener('pointercancel', alSoltar, { signal })
  }

  const alPulsar = (evento: EventoRaton) => {
    if (!ignorarClic.current) return
    evento.stopPropagation()
    evento.preventDefault()
  }

  return { actual, paginas, registrar, alApoyar, alPulsar }
}
