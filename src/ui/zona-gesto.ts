import { Capacitor, registerPlugin } from '@capacitor/core'

// En Android, deslizar desde el borde derecho es el gesto «atrás». Para que arrastrar la
// pestaña del menú no lo dispare, se le pide al sistema que respete solo su rectángulo; en
// el resto del borde «atrás» sigue igual. Lado nativo: ZonaGestoPlugin.java.

interface PluginZonaGesto {
  /** Rectángulo en px de CSS, medido desde la esquina de la pantalla. */
  reservar(zona: { x: number; y: number; ancho: number; alto: number }): Promise<void>
  liberar(): Promise<void>
}

const plugin = registerPlugin<PluginZonaGesto>('ZonaGesto')

/** Margen tras el último movimiento antes de volver a medir. */
const ESPERA_MS = 100

/**
 * Reserva la zona de `elemento` y la mantiene al día si se desplaza la pantalla o cambia su
 * tamaño. Devuelve la función que la libera. En el navegador no hace nada.
 */
export function reservarZonaGesto(elemento: HTMLElement): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined

  let espera: ReturnType<typeof setTimeout> | undefined
  const medir = () => {
    const { x, y, width, height, bottom } = elemento.getBoundingClientRect()
    const pedido =
      bottom > 0 ? plugin.reservar({ x, y, ancho: width, alto: height }) : plugin.liberar()
    // Sin la reserva la pestaña se sigue pudiendo tocar: no hay nada que avisar
    pedido.catch(console.error)
  }
  const medirLuego = () => {
    clearTimeout(espera)
    espera = setTimeout(medir, ESPERA_MS)
  }

  medir()
  // El contenido también cambia de alto cuando llegan los márgenes de la barra de estado
  const observador = new ResizeObserver(medirLuego)
  observador.observe(document.body)
  window.addEventListener('scroll', medirLuego, { passive: true })
  window.addEventListener('resize', medirLuego)
  return () => {
    clearTimeout(espera)
    observador.disconnect()
    window.removeEventListener('scroll', medirLuego)
    window.removeEventListener('resize', medirLuego)
    plugin.liberar().catch(console.error)
  }
}
