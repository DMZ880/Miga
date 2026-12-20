// Perfil y objetivos: perder, mantener o ganar peso, kcal y proteína diarias.

export const OBJETIVOS = ['perder', 'mantener', 'ganar'] as const
export type Objetivo = (typeof OBJETIVOS)[number]

/** Sugerencia de kcal cuando no se conocen el peso, la altura ni la actividad. */
export const KCAL_BASE = { perder: 1800, mantener: 2100, ganar: 2400 } as const satisfies Record<
  Objetivo,
  number
>

/** Proteína por defecto si no se conoce el peso. */
export const PROTEINA_BASE = 140

export interface Limite {
  min: number
  max: number
  /** Lo que suma o resta cada toque del paso a paso. */
  paso: number
}

export const LIMITE_KCAL: Limite = { min: 1200, max: 4500, paso: 50 }
export const LIMITE_PROTEINA: Limite = { min: 40, max: 300, paso: 5 }

export const SEXOS = ['mujer', 'hombre'] as const
export type Sexo = (typeof SEXOS)[number]

export const ACTIVIDADES = ['sedentaria', 'ligera', 'moderada', 'alta', 'muyAlta'] as const
export type Actividad = (typeof ACTIVIDADES)[number]

/** Multiplicador del metabolismo basal según la actividad física diaria. */
export const FACTOR_ACTIVIDAD = {
  sedentaria: 1.2,
  ligera: 1.375,
  moderada: 1.55,
  alta: 1.725,
  muyAlta: 1.9,
} as const satisfies Record<Actividad, number>

/** Ajuste del gasto diario según el objetivo (déficit o superávit moderados). */
export const AJUSTE_OBJETIVO = { perder: 0.85, mantener: 1, ganar: 1.1 } as const satisfies Record<
  Objetivo,
  number
>

/** Gramos de proteína por kilo de peso según el objetivo (entre 1,6 y 2). */
export const PROTEINA_POR_KILO = { perder: 2, mantener: 1.6, ganar: 1.8 } as const satisfies Record<
  Objetivo,
  number
>

/** Datos opcionales para afinar la sugerencia de kcal. Se quedan en el móvil. */
export interface DatosCorporales {
  sexo: Sexo
  edad: number
  pesoKg: number
  alturaCm: number
  actividad: Actividad
}

export const RANGO_DATOS = {
  edad: { min: 14, max: 100 },
  pesoKg: { min: 30, max: 300 },
  alturaCm: { min: 120, max: 230 },
} as const

export interface Perfil {
  objetivo: Objetivo
  kcalObjetivo: number
  proteinaObjetivo: number
  datos?: DatosCorporales
}

/** Limita un valor al rango y lo redondea al múltiplo del paso más cercano. */
export function ajustarAlLimite(valor: number, { min, max, paso }: Limite): number {
  if (!Number.isFinite(valor)) return min
  const redondeado = Math.round(valor / paso) * paso
  return Math.min(max, Math.max(min, redondeado))
}

export function datosValidos(datos: DatosCorporales | undefined): datos is DatosCorporales {
  if (!datos) return false
  return (Object.keys(RANGO_DATOS) as (keyof typeof RANGO_DATOS)[]).every((campo) => {
    const valor = datos[campo]
    const { min, max } = RANGO_DATOS[campo]
    return Number.isFinite(valor) && valor >= min && valor <= max
  })
}

/** Metabolismo basal (kcal/día) con la ecuación de Mifflin-St Jeor. */
export function metabolismoBasal({ sexo, edad, pesoKg, alturaCm }: DatosCorporales): number {
  return 10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'hombre' ? 5 : -161)
}

/** Kcal diarias sugeridas: con datos corporales, el gasto estimado ajustado al objetivo. */
export function sugerirKcal(objetivo: Objetivo, datos?: DatosCorporales): number {
  if (!datosValidos(datos)) return KCAL_BASE[objetivo]
  const gasto = metabolismoBasal(datos) * FACTOR_ACTIVIDAD[datos.actividad]
  return ajustarAlLimite(gasto * AJUSTE_OBJETIVO[objetivo], LIMITE_KCAL)
}

/** Proteína diaria sugerida en gramos. */
export function sugerirProteina(objetivo: Objetivo, datos?: DatosCorporales): number {
  if (!datosValidos(datos)) return PROTEINA_BASE
  return ajustarAlLimite(datos.pesoKg * PROTEINA_POR_KILO[objetivo], LIMITE_PROTEINA)
}

export function perfilInicial(): Perfil {
  return {
    objetivo: 'mantener',
    kcalObjetivo: KCAL_BASE.mantener,
    proteinaObjetivo: PROTEINA_BASE,
  }
}

export interface ObjetivosMacros {
  proteinas: number
  carbohidratos: number
  grasas: number
}

/** Parte de las kcal que se reserva a las grasas para sus barras en «Hoy». */
export const PROPORCION_GRASAS = 0.3

/**
 * Gramos objetivo de cada macro: la proteína la elige la persona, las grasas son el 30 %
 * de las kcal y los carbohidratos, lo que queda.
 */
export function objetivosMacros({ kcalObjetivo, proteinaObjetivo }: Perfil): ObjetivosMacros {
  const grasas = Math.round((kcalObjetivo * PROPORCION_GRASAS) / 9)
  const restantes = kcalObjetivo - proteinaObjetivo * 4 - grasas * 9
  return {
    proteinas: proteinaObjetivo,
    carbohidratos: Math.max(0, Math.round(restantes / 4)),
    grasas,
  }
}
