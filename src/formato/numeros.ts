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
const fechaConAnio = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const diaSemana = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' })
const diaMes = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' })
const mes = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' })
const lista = new Intl.ListFormat(LOCALE, { type: 'conjunction' })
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

/** «edad, peso y altura». */
export function formatoLista(elementos: readonly string[]): string {
  return lista.format(elementos)
}

/** «Sábado, 19 de diciembre». */
export function formatoFechaLarga(fecha: Date): string {
  return mayuscula(fechaLarga.format(fecha))
}

/** «Viernes, 19 de diciembre de 2025». */
export function formatoFechaConAnio(fecha: Date): string {
  return mayuscula(fechaConAnio.format(fecha))
}

/** «14:05». */
export function formatoHora(fecha: Date): string {
  return hora.format(fecha)
}

/** «jueves 17» (en minúsculas, para componer frases). */
export function formatoDiaSemana(fecha: Date): string {
  return `${diaSemana.format(fecha)} ${String(fecha.getDate())}`
}

/** «20 de diciembre». */
export function formatoDiaMes(fecha: Date): string {
  return diaMes.format(fecha)
}

/** «diciembre de 2026». */
export function formatoMes(fecha: Date): string {
  return mes.format(fecha)
}

/** Primera letra en mayúscula: «Jueves 17». */
export function mayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase(LOCALE) + texto.slice(1)
}
