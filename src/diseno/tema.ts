import { SystemBars, SystemBarsStyle } from '@capacitor/core'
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

export function aplicarBarras(preferencia: PreferenciaTema): void {
  void SystemBars.setStyle({ style: estiloBarras(preferencia) }).catch(() => undefined)
}

/** Pone el tema en <html> (tokens.css hace el resto) y en las barras del sistema. */
export function aplicarTema(preferencia: PreferenciaTema): void {
  if (preferencia === 'sistema') delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = preferencia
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
