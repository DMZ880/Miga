// Seguimiento por días: semanas del historial, agrupación de comidas y resumen de cada día.
import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { totales } from '../nutricion/correccion.ts'

/** Margen alrededor del objetivo de kcal en el que un día cuenta como «objetivo cumplido». */
export const MARGEN_CUMPLIDO = 0.05

/** Fecha local (a mediodía, para esquivar cambios de hora) de una clave `AAAA-MM-DD`. */
export function fechaDeClave(clave: string): Date {
  const [anio, mes, dia] = clave.split('-').map(Number)
  return new Date(anio ?? 1970, (mes ?? 1) - 1, dia ?? 1, 12)
}

export function sumarDias(fecha: Date, dias: number): Date {
  const nueva = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias, 12)
  return nueva
}

/** Lunes de la semana de una fecha (las semanas empiezan en lunes). */
export function lunesDe(fecha: Date): Date {
  const desdeLunes = (fecha.getDay() + 6) % 7
  return sumarDias(fecha, -desdeLunes)
}

/**
 * Días de la semana que empieza en `lunes` que ya han llegado (hasta `hoy` incluido),
 * del más reciente al más antiguo, como claves `AAAA-MM-DD`.
 */
export function diasDeSemana(lunes: Date, hoy: Date): string[] {
  const limite = claveDia(hoy)
  const dias: string[] = []
  for (let i = 6; i >= 0; i -= 1) {
    const clave = claveDia(sumarDias(lunes, i))
    if (clave <= limite) dias.push(clave)
  }
  return dias
}

/**
 * Semanas (de lunes a domingo) del mes de un día, para dibujar un calendario: claves
 * `AAAA-MM-DD`, con `null` en los huecos de los meses vecinos.
 */
export function semanasDelMes(dia: string): (string | null)[][] {
  const mes = dia.slice(0, 7)
  const semanas: (string | null)[][] = []
  for (
    let lunes = lunesDe(fechaDeClave(`${mes}-01`));
    claveDia(lunes).slice(0, 7) <= mes;
    lunes = sumarDias(lunes, 7)
  ) {
    const claves = Array.from({ length: 7 }, (_, i) => claveDia(sumarDias(lunes, i)))
    semanas.push(claves.map((clave) => (clave.startsWith(mes) ? clave : null)))
  }
  return semanas
}

/** Día al que lleva una tecla en el calendario, o `undefined` si la tecla no mueve. */
export function moverEnCalendario(tecla: string, dia: string): string | undefined {
  const fecha = fechaDeClave(dia)
  const porMeses = (meses: number) => {
    // Del 31 de marzo a febrero se queda en el último día, no salta a marzo otra vez
    const ultimo = new Date(fecha.getFullYear(), fecha.getMonth() + meses + 1, 0).getDate()
    const numero = Math.min(fecha.getDate(), ultimo)
    return claveDia(new Date(fecha.getFullYear(), fecha.getMonth() + meses, numero, 12))
  }
  switch (tecla) {
    case 'ArrowLeft':
      return claveDia(sumarDias(fecha, -1))
    case 'ArrowRight':
      return claveDia(sumarDias(fecha, 1))
    case 'ArrowUp':
      return claveDia(sumarDias(fecha, -7))
    case 'ArrowDown':
      return claveDia(sumarDias(fecha, 7))
    case 'PageUp':
      return porMeses(-1)
    case 'PageDown':
      return porMeses(1)
    default:
      return undefined
  }
}

/** Comidas agrupadas por día; dentro de cada día, de la más antigua a la más reciente. */
export function agruparPorDia(comidas: readonly Comida[]): Map<string, Comida[]> {
  const grupos = new Map<string, Comida[]>()
  for (const comida of comidas) {
    const grupo = grupos.get(comida.dia)
    if (grupo) grupo.push(comida)
    else grupos.set(comida.dia, [comida])
  }
  for (const grupo of grupos.values()) grupo.sort((a, b) => a.creada.localeCompare(b.creada))
  return grupos
}

/** Total de un día: la misma suma que muestra «Hoy». */
export function totalDelDia(comidas: readonly Comida[]): Nutrientes {
  return totales(comidas.map((comida) => comida.total))
}

export type EstadoDia =
  | { tipo: 'vacio' }
  /** Con comidas, pero sin objetivo con el que compararlas. */
  | { tipo: 'sinObjetivo' }
  /** Hoy, aún por debajo del objetivo. */
  | { tipo: 'quedan'; kcal: number }
  | { tipo: 'cumplido' }
  | { tipo: 'debajo'; kcal: number }
  | { tipo: 'encima'; kcal: number }

export interface ResumenDia {
  total: Nutrientes
  comidas: number
  estado: EstadoDia
}

/**
 * Resumen de un día frente al objetivo de kcal. Hoy se cuentan las kcal que quedan;
 * un día pasado está «cumplido» si quedó a menos de un 5 % del objetivo.
 */
export function resumenDia(
  comidas: readonly Comida[],
  kcalObjetivo: number | undefined,
  esHoy: boolean,
): ResumenDia {
  const total = totalDelDia(comidas)
  if (comidas.length === 0) return { total, comidas: 0, estado: { tipo: 'vacio' } }
  if (kcalObjetivo === undefined) {
    return { total, comidas: comidas.length, estado: { tipo: 'sinObjetivo' } }
  }
  const diferencia = kcalObjetivo - total.kcal
  let estado: EstadoDia
  if (esHoy && diferencia >= 0) estado = { tipo: 'quedan', kcal: diferencia }
  else if (!esHoy && Math.abs(diferencia) <= kcalObjetivo * MARGEN_CUMPLIDO)
    estado = { tipo: 'cumplido' }
  else if (diferencia > 0) estado = { tipo: 'debajo', kcal: diferencia }
  else estado = { tipo: 'encima', kcal: -diferencia }
  return { total, comidas: comidas.length, estado }
}
