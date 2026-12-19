/** Luminancia relativa de un color #RRGGBB según WCAG 2.x. */
export function luminancia(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) {
    throw new RangeError(`Color no válido: ${hex}`)
  }
  const [r, g, b] = m.slice(1).map((par) => {
    const v = parseInt(par, 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Relación de contraste WCAG entre dos colores (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number]
  return (claro + 0.05) / (oscuro + 0.05)
}

/** Mínimos de WCAG AA: texto normal y elementos gráficos o texto grande. */
export const MINIMO_TEXTO = 4.5
export const MINIMO_GRAFICO = 3
