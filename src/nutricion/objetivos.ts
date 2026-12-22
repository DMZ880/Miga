// Perfil y objetivos: perder, mantener o ganar peso, kcal y macros diarios.
// Base científica, fuentes y decisiones: docs/calculos.md (sección «Decisiones adoptadas»).

export const OBJETIVOS = ['perder', 'mantener', 'ganar'] as const
export type Objetivo = (typeof OBJETIVOS)[number]

export interface Limite {
  min: number
  max: number
  /** Lo que suma o resta cada toque del paso a paso. */
  paso: number
}

/** Límites del ajuste manual. La sugerencia tiene además su propio suelo por sexo. */
export const LIMITE_KCAL: Limite = { min: 1200, max: 4500, paso: 50 }
export const LIMITE_PROTEINA: Limite = { min: 40, max: 300, paso: 5 }

export const SEXOS = ['mujer', 'hombre'] as const
export type Sexo = (typeof SEXOS)[number]

/**
 * Suelo de la sugerencia (AHA/ACC/TOS 2013): por debajo no se sugiere nada y se recomienda
 * consultar a un profesional, en vez de recortar al mínimo.
 */
export const KCAL_MINIMA = { mujer: 1200, hombre: 1500 } as const satisfies Record<Sexo, number>
export const KCAL_MAXIMA = 4500

export const ACTIVIDADES = ['sedentaria', 'ligera', 'moderada', 'alta', 'muyAlta'] as const
export type Actividad = (typeof ACTIVIDADES)[number]

/**
 * Nivel de actividad física (PAL) de FAO/OMS/UNU 2004: bandas sedentaria o ligera (1,40–1,69),
 * activa (1,70–1,99) y vigorosa (2,00–2,40). Se toma el extremo bajo de cada tramo porque
 * Mifflin estima el gasto en reposo, algo por encima del basal con el que se definió el PAL.
 */
export const FACTOR_ACTIVIDAD = {
  sedentaria: 1.4,
  ligera: 1.55,
  moderada: 1.7,
  alta: 1.85,
  muyAlta: 2,
} as const satisfies Record<Actividad, number>

/** Déficit para perder: un 15 % del gasto, nunca más de 500 kcal al día. */
export const DEFICIT = { proporcion: 0.15, maximo: 500 } as const
/** Superávit para ganar (Helms 2023), solo si se entrena fuerza. */
export const SUPERAVIT = 0.05

/** Gramos de proteína por kilo y día (EFSA, ISSN, Kokura 2024). */
export const PROTEINA_POR_KILO = {
  perder: 1.4,
  mantener: 1,
  mantenerConFuerza: 1.6,
  ganar: 1.6,
} as const

/** Desde este IMC la proteína se calcula con el peso ajustado. */
export const IMC_OBESIDAD = 30
export const IMC_BAJO_PESO = 18.5
export const EDAD_MINIMA = 18
export const EDAD_AVISO = 65

/** Situaciones en las que no se calcula ningún objetivo: lo debe pautar un profesional. */
export const SITUACIONES = ['embarazo', 'tca', 'renal'] as const
export type Situacion = (typeof SITUACIONES)[number]

/** Datos corporales para calcular el objetivo. Solo salen del móvil con la copia en la nube. */
export interface DatosCorporales {
  sexo: Sexo
  edad: number
  pesoKg: number
  alturaCm: number
  actividad: Actividad
  /** Entrena fuerza al menos dos días por semana. */
  fuerza: boolean
}

/** Los datos tal y como se guardan: puede faltar cualquiera. Solo se calcula con todos. */
export type DatosPerfil = Partial<DatosCorporales>

export const CAMPOS_NUMERICOS = ['edad', 'pesoKg', 'alturaCm'] as const
export type CampoNumerico = (typeof CAMPOS_NUMERICOS)[number]
/** Datos sin los que no se puede calcular nada. */
export type CampoNecesario = 'sexo' | CampoNumerico | 'actividad'

export const RANGO_DATOS = {
  edad: { min: 14, max: 100 },
  pesoKg: { min: 30, max: 300 },
  alturaCm: { min: 120, max: 230 },
} as const satisfies Record<CampoNumerico, { min: number; max: number }>

export const LONGITUD_APODO = 20

export interface Perfil {
  objetivo: Objetivo
  /** Cómo saluda la app. */
  apodo?: string
  datos?: DatosPerfil
  situaciones?: readonly Situacion[]
  /** Metas diarias. Solo existen cuando se ha podido calcular una sugerencia. */
  kcalObjetivo?: number
  proteinaObjetivo?: number
}

/** Limita un valor al rango y lo redondea al múltiplo del paso más cercano. */
export function ajustarAlLimite(valor: number, { min, max, paso }: Limite): number {
  if (!Number.isFinite(valor)) return min
  const redondeado = Math.round(valor / paso) * paso
  return Math.min(max, Math.max(min, redondeado))
}

/** Datos necesarios que no están o no valen (fuera de rango), en el orden del formulario. */
export function datosQueFaltan(datos: DatosPerfil = {}): CampoNecesario[] {
  const faltan: CampoNecesario[] = CAMPOS_NUMERICOS.filter((campo) => {
    const valor = datos[campo]
    const { min, max } = RANGO_DATOS[campo]
    return !(valor !== undefined && valor >= min && valor <= max)
  })
  if (!datos.sexo) faltan.unshift('sexo')
  if (!datos.actividad) faltan.push('actividad')
  return faltan
}

export function datosValidos(datos: DatosPerfil | undefined): datos is DatosCorporales {
  return datos !== undefined && datosQueFaltan(datos).length === 0
}

export function imc({ pesoKg, alturaCm }: Pick<DatosCorporales, 'pesoKg' | 'alturaCm'>): number {
  const metros = alturaCm / 100
  return pesoKg / (metros * metros)
}

/**
 * Peso con el que se calcula la proteína. Con obesidad se usa el peso ajustado: el de
 * referencia (IMC 25) más un 33 % del exceso (ESPEN/UEG 2022).
 */
export function pesoParaProteina(datos: Pick<DatosCorporales, 'pesoKg' | 'alturaCm'>): number {
  if (imc(datos) < IMC_OBESIDAD) return datos.pesoKg
  const metros = datos.alturaCm / 100
  const referencia = 25 * metros * metros
  return referencia + 0.33 * (datos.pesoKg - referencia)
}

/** Gasto en reposo (kcal/día) con la ecuación de Mifflin-St Jeor. */
export function metabolismoBasal({ sexo, edad, pesoKg, alturaCm }: DatosCorporales): number {
  return 10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'hombre' ? 5 : -161)
}

export function gastoDiario(datos: DatosCorporales): number {
  return metabolismoBasal(datos) * FACTOR_ACTIVIDAD[datos.actividad]
}

/** Por qué no se sugiere ningún objetivo. */
export type MotivoSinObjetivo = 'faltanDatos' | 'situacion' | 'menor' | 'bajoPeso' | 'fueraDeRango'

/** Avisos que acompañan a una sugerencia. */
export type AvisoObjetivo = 'mayor' | 'pesoAjustado' | 'ganarSinFuerza'

export type Sugerencia =
  | { tipo: 'calculada'; kcal: number; proteina: number; avisos: readonly AvisoObjetivo[] }
  | { tipo: 'ninguna'; motivo: MotivoSinObjetivo }

/** Kcal y proteína diarias sugeridas, o el motivo por el que no se sugiere nada. */
export function sugerir(
  objetivo: Objetivo,
  datos: DatosPerfil | undefined,
  situaciones: readonly Situacion[] = [],
): Sugerencia {
  // Lo primero: con una situación especial no se piden datos que no se van a usar
  if (situaciones.length > 0) return { tipo: 'ninguna', motivo: 'situacion' }
  if (!datosValidos(datos)) return { tipo: 'ninguna', motivo: 'faltanDatos' }
  if (datos.edad < EDAD_MINIMA) return { tipo: 'ninguna', motivo: 'menor' }
  if (imc(datos) < IMC_BAJO_PESO) return { tipo: 'ninguna', motivo: 'bajoPeso' }

  const avisos: AvisoObjetivo[] = []
  const gasto = gastoDiario(datos)
  let kcal = gasto
  if (objetivo === 'perder') kcal = gasto - Math.min(gasto * DEFICIT.proporcion, DEFICIT.maximo)
  if (objetivo === 'ganar') {
    if (datos.fuerza) kcal = gasto * (1 + SUPERAVIT)
    else avisos.push('ganarSinFuerza')
  }
  if (kcal < KCAL_MINIMA[datos.sexo] || kcal > KCAL_MAXIMA) {
    return { tipo: 'ninguna', motivo: 'fueraDeRango' }
  }

  const coeficiente =
    objetivo === 'mantener'
      ? datos.fuerza
        ? PROTEINA_POR_KILO.mantenerConFuerza
        : PROTEINA_POR_KILO.mantener
      : PROTEINA_POR_KILO[objetivo]
  if (imc(datos) >= IMC_OBESIDAD) avisos.push('pesoAjustado')
  if (datos.edad >= EDAD_AVISO) avisos.push('mayor')

  return {
    tipo: 'calculada',
    kcal: ajustarAlLimite(kcal, { ...LIMITE_KCAL, min: KCAL_MINIMA[datos.sexo] }),
    proteina: ajustarAlLimite(coeficiente * pesoParaProteina(datos), LIMITE_PROTEINA),
    avisos,
  }
}

export function perfilInicial(): Perfil {
  return { objetivo: 'mantener' }
}

/**
 * Datos corporales leídos del almacén o de la copia, uno a uno: que falte uno (o esté fuera
 * de rango) no descarta los demás. Solo se quita lo que no tiene el tipo esperado.
 */
function normalizarDatos(datos: unknown): DatosPerfil | undefined {
  if (typeof datos !== 'object' || datos === null) return undefined
  const leidos = datos as Partial<Record<keyof DatosCorporales, unknown>>
  const sexo = SEXOS.find((s) => s === leidos.sexo)
  const actividad = ACTIVIDADES.find((a) => a === leidos.actividad)
  const normales: DatosPerfil = {
    ...(sexo ? { sexo } : {}),
    ...(actividad ? { actividad } : {}),
    fuerza: leidos.fuerza === true,
  }
  for (const campo of CAMPOS_NUMERICOS) {
    const valor = leidos[campo]
    if (typeof valor === 'number' && Number.isFinite(valor)) normales[campo] = valor
  }
  return normales
}

/**
 * Pone al día un perfil guardado o recuperado de la copia: los de versiones anteriores no
 * tienen `fuerza`, y un perfil sin datos suficientes (o con alguna situación especial) se
 * queda sin objetivo, pero conserva los datos que tenga.
 */
export function normalizarPerfil(perfil: Perfil): Perfil {
  const { kcalObjetivo, proteinaObjetivo, objetivo } = perfil
  const apodo = typeof perfil.apodo === 'string' ? perfil.apodo.trim().slice(0, LONGITUD_APODO) : ''
  const datos = normalizarDatos(perfil.datos)
  const situaciones = Array.isArray(perfil.situaciones)
    ? SITUACIONES.filter((s) => perfil.situaciones?.includes(s))
    : []
  const base: Perfil = {
    objetivo,
    ...(apodo ? { apodo } : {}),
    ...(datos ? { datos } : {}),
    ...(situaciones.length > 0 ? { situaciones } : {}),
  }
  const sugerencia = sugerir(objetivo, datos, situaciones)
  if (sugerencia.tipo === 'ninguna') return base
  return {
    ...base,
    kcalObjetivo: kcalObjetivo ?? sugerencia.kcal,
    proteinaObjetivo: proteinaObjetivo ?? sugerencia.proteina,
  }
}

export interface ObjetivosMacros {
  proteinas: number
  carbohidratos: number
  grasas: number
}

export interface Metas extends ObjetivosMacros {
  kcal: number
  fibra: number
}

/** Parte de las kcal que se reserva a las grasas (EFSA: 20–35 %). */
export const PROPORCION_GRASAS = 0.3
/** Fibra diaria de referencia (EFSA). */
export const FIBRA_DIARIA = 25

/**
 * Metas del día, o `undefined` si el perfil no tiene objetivo. La proteína la fija el perfil,
 * las grasas son el 30 % de las kcal y los carbohidratos, lo que queda.
 */
export function metasDe(perfil: Perfil): Metas | undefined {
  const { kcalObjetivo: kcal, proteinaObjetivo: proteinas } = perfil
  if (kcal === undefined || proteinas === undefined) return undefined
  const grasas = Math.round((kcal * PROPORCION_GRASAS) / 9)
  const restantes = kcal - proteinas * 4 - grasas * 9
  return {
    kcal,
    proteinas,
    carbohidratos: Math.max(0, Math.round(restantes / 4)),
    grasas,
    fibra: FIBRA_DIARIA,
  }
}
