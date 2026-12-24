import type { Alimento } from './contrato.ts'
import { kcalDesdeMacros } from './energia.ts'

/** Diferencia admitida entre las kcal y las que salen de los macros: redondeos y tablas. */
const MARGEN_KCAL = 30
const MARGEN_RELATIVO = 0.25
/** Kcal por gramo que puede aportar el alcohol de un destilado (7 kcal/g de alcohol). */
const KCAL_ALCOHOL_POR_GRAMO = 3
/** Una bebida alcohólica casi no lleva proteína ni grasa. */
const MAX_PROTEINA_Y_GRASA_BEBIDA = 0.01

/** El alcohol no figura entre los macros: explica que falten kcal en una bebida. */
function puedeSerAlcohol({ gramos, proteinas, grasas }: Alimento, exceso: number): boolean {
  return (
    proteinas + grasas <= gramos * MAX_PROTEINA_Y_GRASA_BEBIDA &&
    exceso <= gramos * KCAL_ALCOHOL_POR_GRAMO
  )
}

function kcalCuadran(alimento: Alimento): boolean {
  const { kcal, proteinas, carbohidratos, grasas, fibra } = alimento
  const maximo = kcalDesdeMacros(alimento)
  // Según la tabla, la fibra va dentro de los carbohidratos (y casi no aporta) o aparte
  const minimo = kcalDesdeMacros({
    proteinas,
    grasas,
    carbohidratos: Math.max(0, carbohidratos - fibra),
  })
  const margen = (valor: number) => Math.max(MARGEN_KCAL, valor * MARGEN_RELATIVO)
  if (kcal < minimo - margen(minimo)) return false
  return kcal <= maximo + margen(maximo) || puedeSerAlcohol(alimento, kcal - maximo)
}

/** Los gramos de macros caben en el peso del alimento y los azúcares, en los carbohidratos. */
function pesosPosibles(alimento: Alimento): boolean {
  const { gramos, kcal, proteinas, carbohidratos, grasas, azucares } = alimento
  if (gramos === 0 && kcal > 5) return false
  return (
    proteinas + carbohidratos + grasas <= gramos * 1.05 + 1 && azucares <= carbohidratos * 1.05 + 1
  )
}

/**
 * Contrasta entre sí las cifras que da la IA para un alimento. Si las kcal no salen de sus
 * macros, se recalculan con ellos; lo que no se puede arreglar se deja igual. En los dos
 * casos el alimento queda marcado con `revisar`.
 */
export function comprobarCoherencia(alimento: Alimento): Alimento {
  const cuadran = kcalCuadran(alimento)
  if (cuadran && pesosPosibles(alimento)) return alimento
  const segunMacros = kcalDesdeMacros(alimento)
  // Sin macros no hay con qué recalcular: poner 0 kcal sería peor
  const kcal = cuadran || segunMacros === 0 ? alimento.kcal : segunMacros
  return { ...alimento, kcal, revisar: true }
}
