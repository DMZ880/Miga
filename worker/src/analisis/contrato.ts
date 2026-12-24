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
  /** Sus cifras no cuadraban entre sí. Lo pone el Worker, no la IA, y no se guarda. */
  revisar?: true
}

/** Lo que devuelve el proveedor de IA, ya validado. */
export interface Analisis {
  /** Nombre corto del plato ("Arroz con pollo"). Vacío si no hay alimentos. */
  plato: string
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

/** Lo que devuelve PUT /copia y, junto a los datos, GET /copia. */
export interface InfoCopia {
  /** Cuándo se guardó (ISO 8601). */
  actualizada: string
  bytes: number
}

/** Respuesta de GET /copia: la copia guardada o `null` si no hay. */
export interface RespuestaCopia {
  copia: (InfoCopia & { datos: unknown }) | null
}

/** Respuesta de GET /uso: los análisis de hoy, sin gastar ninguno. */
export interface RespuestaUso {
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
  'cuenta_necesaria',
  'copia_demasiado_grande',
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

/** Formatos de foto que acepta POST /analizar (la app siempre envía JPEG). */
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'] as const
export type TipoImagen = (typeof TIPOS_IMAGEN)[number]

/** Tamaño máximo de la foto ya decodificada. La app la reduce antes a unos 200–400 KB. */
export const IMAGEN_MAX_BYTES = 1_500_000

/** Foto de la comida: bytes en base64, sin el prefijo `data:`. El Worker no la guarda. */
export interface ImagenComida {
  tipo: TipoImagen
  datos: string
}

/** Longitud máxima de la nota que puede acompañar a una foto. */
export const NOTA_MAX = 200

/** Cuerpo de POST /analizar: una descripción escrita o una foto, con una nota opcional. */
export type PeticionAnalisis = { texto: string } | { imagen: ImagenComida; nota?: string }
