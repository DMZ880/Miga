import { registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core'
import type { NombreTema } from './tokens.ts'

/** `sistema` sigue el modo claro u oscuro del móvil; los otros dos lo fuerzan. */
export const PREFERENCIAS_TEMA = ['sistema', 'claro', 'oscuro'] as const
export type PreferenciaTema = 'sistema' | NombreTema

// En localStorage y no en la base de datos: se lee sin esperar, antes del primer pintado, y
// es cosa de este móvil (no va en la copia en la nube).
const CLAVE = 'miga-tema'

export function leerTema(): PreferenciaTema {
  try {
    const guardado = localStorage.getItem(CLAVE)
    return PREFERENCIAS_TEMA.find((p) => p === guardado) ?? 'sistema'
  } catch {
    return 'sistema'
  }
}

// Fondo de la ventana de Android, que asoma tras las barras. Lado nativo: TemaPlugin.java.
const ventana = registerPlugin<{
  elegir(opciones: { modo: PreferenciaTema }): Promise<void>
  oscurecer(): Promise<void>
}>('Tema')

/** Iconos de la barra de estado y de navegación de Android acordes con el tema elegido. */
export function estiloBarras(preferencia: PreferenciaTema): SystemBarsStyle {
  switch (preferencia) {
    case 'claro':
      return SystemBarsStyle.Light
    case 'oscuro':
      return SystemBarsStyle.Dark
    case 'sistema':
      return SystemBarsStyle.Default
  }
}

function aplicarBarras(preferencia: PreferenciaTema): void {
  void SystemBars.setStyle({ style: estiloBarras(preferencia) }).catch(() => undefined)
}

/**
 * Barras oscuras mientras se ve la cámara, que lo es también en modo claro. No cambia el modo
 * de la app. Devuelve cómo dejarlas como estaban.
 */
export function oscurecerBarras(): () => void {
  aplicarBarras('oscuro')
  // Después de los iconos: al cambiarlos, Capacitor repone el fondo de la ventana
  void ventana.oscurecer().catch(() => undefined)
  return () => {
    aplicarBarras(leerTema())
  }
}

/** Pone el tema en <html> (tokens.css hace el resto) y en las barras del sistema. */
export function aplicarTema(preferencia: PreferenciaTema): void {
  if (preferencia === 'sistema') delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = preferencia
  void ventana.elegir({ modo: preferencia }).catch(() => undefined)
  aplicarBarras(preferencia)
}

export function cambiarTema(preferencia: PreferenciaTema): void {
  aplicarTema(preferencia)
  try {
    localStorage.setItem(CLAVE, preferencia)
  } catch {
    // Sin almacenamiento, el cambio dura hasta cerrar la app
  }
}
