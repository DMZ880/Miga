/** Gramos de cada macronutriente. */
export interface Macros {
  proteinas: number
  carbohidratos: number
  grasas: number
}

/** Kcal por gramo según los factores de Atwater. */
export const KCAL_POR_GRAMO = {
  proteinas: 4,
  carbohidratos: 4,
  grasas: 9,
} as const satisfies Macros

/**
 * Energía (kcal) que aportan unos macronutrientes, redondeada al entero.
 * Sirve para contrastar las calorías que estime la IA con sus propios macros.
 */
export function kcalDesdeMacros(macros: Macros): number {
  for (const nombre of ['proteinas', 'carbohidratos', 'grasas'] as const) {
    const gramos = macros[nombre]
    if (!Number.isFinite(gramos) || gramos < 0) {
      throw new RangeError(`Cantidad no válida de ${nombre}: ${String(gramos)}`)
    }
  }
  const kcal =
    macros.proteinas * KCAL_POR_GRAMO.proteinas +
    macros.carbohidratos * KCAL_POR_GRAMO.carbohidratos +
    macros.grasas * KCAL_POR_GRAMO.grasas
  return Math.round(kcal)
}
