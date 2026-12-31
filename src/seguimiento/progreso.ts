// Progreso por semanas y meses: kcal de cada día, medias y días en el objetivo.
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { totales } from '../nutricion/correccion.ts'
import { metasDe, type Metas, type Perfil } from '../nutricion/objetivos.ts'
import { agruparPorDia, fechaDeClave, lunesDe, MARGEN_CUMPLIDO, sumarDias } from './dias.ts'

export const PERIODOS = ['semana', 'mes'] as const
export type Periodo = (typeof PERIODOS)[number]

export interface Rango {
  /** Primer y último día (`AAAA-MM-DD`, ambos incluidos). */
  desde: string
  hasta: string
  /** Todos los días del periodo, del primero al último. */
  dias: string[]
}

/** Semana (de lunes a domingo) o mes natural que contiene `fecha`. */
export function rangoDe(periodo: Periodo, fecha: Date): Rango {
  const inicio =
    periodo === 'semana' ? lunesDe(fecha) : new Date(fecha.getFullYear(), fecha.getMonth(), 1, 12)
  const total =
    periodo === 'semana' ? 7 : new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate()
  const dias = Array.from({ length: total }, (_, i) => claveDia(sumarDias(inicio, i)))
  return { desde: dias[0] ?? claveDia(inicio), hasta: dias.at(-1) ?? claveDia(inicio), dias }
}

/** El periodo anterior (`-1`) o el siguiente (`1`) al que empieza en `desde`. */
export function desplazarPeriodo(periodo: Periodo, desde: string, desplazamiento: number): Date {
  const fecha = fechaDeClave(desde)
  return periodo === 'semana'
    ? sumarDias(fecha, desplazamiento * 7)
    : new Date(fecha.getFullYear(), fecha.getMonth() + desplazamiento, 1, 12)
}

/** Identifica un periodo: «semana:2026-12-14». Dentro del mismo tipo, el orden es el del tiempo. */
export function clavePeriodo(periodo: Periodo, inicio: string): string {
  return `${periodo}:${inicio}`
}

export function periodoDeClave(clave: string): { periodo: Periodo; rango: Rango } {
  const [tipo, inicio = ''] = clave.split(':')
  const periodo = tipo === 'mes' ? 'mes' : 'semana'
  return { periodo, rango: rangoDe(periodo, fechaDeClave(inicio)) }
}

export interface Ventana {
  anterior: string
  actual: string
  /** Sin él, el periodo que se ve es el actual: más allá no hay nada. */
  siguiente: string | undefined
}

/** Claves del periodo que se ve y de sus vecinos, a los que se puede pasar. */
export function ventanaDe(periodo: Periodo, inicio: string, hoy: Date): Ventana {
  const vecino = (desplazamiento: number) =>
    clavePeriodo(periodo, claveDia(desplazarPeriodo(periodo, inicio, desplazamiento)))
  const esActual = rangoDe(periodo, fechaDeClave(inicio)).hasta >= claveDia(hoy)
  return {
    anterior: vecino(-1),
    actual: clavePeriodo(periodo, inicio),
    siguiente: esActual ? undefined : vecino(1),
  }
}

export interface DiaProgreso {
  dia: string
  kcal: number
  proteinas: number
  comidas: number
  /** Aún no ha llegado: no se dibuja ni cuenta. */
  futuro: boolean
  /** Día ya cerrado (antes de hoy) con comidas y a menos de un 5 % del objetivo. */
  cumplido: boolean
}

export interface Progreso {
  dias: DiaProgreso[]
  /** Días con alguna comida guardada (hasta hoy). */
  diasConComidas: number
  /** Días cerrados con comidas (los que pueden contar como cumplidos). */
  diasCerrados: number
  cumplidos: number
  media: { kcal: number; proteinas: number; carbohidratos: number; grasas: number }
  /** Metas del perfil; `undefined` si no tiene objetivo. */
  objetivos: Metas | undefined
}

/**
 * Resumen de un periodo frente al objetivo. Las medias solo cuentan los días cerrados con
 * comidas: un día vacío suele ser un día sin apuntar, no un día sin comer, y hoy aún no ha
 * terminado. Si todavía no hay ningún día cerrado, se usa hoy para no enseñar ceros.
 */
export function progresoDe(
  comidas: readonly Comida[],
  rango: Rango,
  perfil: Perfil,
  hoy: Date,
): Progreso {
  const claveHoy = claveDia(hoy)
  const grupos = agruparPorDia(comidas)
  const metas = metasDe(perfil)
  const objetivo = metas?.kcal
  const conComidas: Comida[][] = []
  const cerrados: Comida[][] = []
  let diasCerrados = 0
  let cumplidos = 0

  const dias = rango.dias.map((dia): DiaProgreso => {
    const delDia = grupos.get(dia) ?? []
    const total = totales(delDia.map((c) => c.total))
    const cerrado = dia < claveHoy && delDia.length > 0
    const cumplido =
      cerrado &&
      objetivo !== undefined &&
      Math.abs(objetivo - total.kcal) <= objetivo * MARGEN_CUMPLIDO
    if (delDia.length > 0 && dia <= claveHoy) conComidas.push(delDia)
    if (cerrado) {
      diasCerrados += 1
      cerrados.push(delDia)
    }
    if (cumplido) cumplidos += 1
    return {
      dia,
      kcal: total.kcal,
      proteinas: total.proteinas,
      comidas: delDia.length,
      futuro: dia > claveHoy,
      cumplido,
    }
  })

  const base = cerrados.length > 0 ? cerrados : conComidas
  const suma = totales(base.flat().map((c) => c.total))
  const n = base.length
  const media = (valor: number) => (n > 0 ? valor / n : 0)
  return {
    dias,
    diasConComidas: conComidas.length,
    diasCerrados,
    cumplidos,
    media: {
      kcal: media(suma.kcal),
      proteinas: media(suma.proteinas),
      carbohidratos: media(suma.carbohidratos),
      grasas: media(suma.grasas),
    },
    objetivos: metas,
  }
}

/**
 * Techo del eje del gráfico: deja ver el objetivo con aire por encima y llega al día
 * más alto, redondeado a centenas de kcal para que la escala sea estable.
 */
export function techoGrafico(valores: readonly number[], objetivo = 0): number {
  const maximo = Math.max(objetivo * 1.25, ...valores, 100)
  return Math.ceil(maximo / 100) * 100
}
