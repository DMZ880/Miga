// Formato de números y fechas de la interfaz, siempre en español de España.
// es-ES no agrupa los números de cuatro cifras: 1240, pero 12.400.

const LOCALE = 'es-ES'

const entero = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })
const unDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })
const porcentaje = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 })
const fechaLarga = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const hora = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' })

/** Kilocalorías: siempre enteras. */
export function formatoKcal(kcal: number): string {
  return entero.format(Math.round(kcal))
}

/** Gramos: un decimal por debajo de 10 g (0,5 g de fibra) y enteros a partir de ahí. */
export function formatoGramos(gramos: number): string {
  return gramos < 10 ? unDecimal.format(gramos) : entero.format(Math.round(gramos))
}

/** Un número entero cualquiera (contadores, gramos de un paso a paso). */
export function formatoEntero(valor: number): string {
  return entero.format(Math.round(valor))
}

/** Proporción (0,41) como porcentaje con espacio: «41 %». */
export function formatoPorcentaje(proporcion: number): string {
  return porcentaje.format(proporcion)
}

/** «Sábado, 19 de diciembre». */
export function formatoFechaLarga(fecha: Date): string {
  const texto = fechaLarga.format(fecha)
  return texto.charAt(0).toLocaleUpperCase(LOCALE) + texto.slice(1)
}

/** «14:05». */
export function formatoHora(fecha: Date): string {
  return hora.format(fecha)
}
