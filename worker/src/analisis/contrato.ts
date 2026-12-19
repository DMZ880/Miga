// Contrato del análisis entre el Worker y la app.
// Este archivo no depende de ningún runtime: la app importa solo sus tipos.

export const NIVELES_CONFIANZA = ['alta', 'media', 'baja'] as const
export type Confianza = (typeof NIVELES_CONFIANZA)[number]

/** Energía y nutrientes. kcal en kilocalorías; el resto en gramos. */
export interface Nutrientes {
  kcal: number
  proteinas: number
  carbohidratos: number
  grasas: number
  fibra: number
  azucares: number
}

export interface Alimento extends Nutrientes {
  /** Nombre del alimento, en el idioma de la descripción. */
  nombre: string
  /** Cantidad aproximada en texto libre ("1 plato", "150 g"). */
  cantidad: string
  /** Peso estimado en gramos. */
  gramos: number
}

/** Lo que devuelve el proveedor de IA, ya validado. */
export interface Analisis {
  alimentos: Alimento[]
  /** Fiabilidad de la estimación en conjunto. */
  confianza: Confianza
}

/** Respuesta correcta de POST /analizar. */
export interface RespuestaAnalisis {
  analisis: Analisis
  /** Suma de los alimentos, calculada por el Worker (no por la IA). */
  total: Nutrientes
  uso: UsoDiario
}

export interface UsoDiario {
  usados: number
  limite: number
  restantes: number
}

export const CODIGOS_ERROR = [
  'no_encontrado',
  'metodo_no_permitido',
  'origen_no_permitido',
  'no_autorizado',
  'peticion_no_valida',
  'limite_diario',
  'ia_saturada',
  'ia_no_disponible',
  'error_interno',
] as const
export type CodigoError = (typeof CODIGOS_ERROR)[number]

/** Cuerpo de cualquier respuesta de error del Worker. */
export interface RespuestaError {
  error: { codigo: CodigoError }
  /** Solo con `limite_diario`. */
  uso?: UsoDiario
}

/** Límites de la descripción escrita que acepta POST /analizar. */
export const TEXTO_MIN = 2
export const TEXTO_MAX = 500
