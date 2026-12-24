import { comprobarCoherencia } from './coherencia.ts'
import {
  NIVELES_CONFIANZA,
  type Alimento,
  type Analisis,
  type Confianza,
  type Nutrientes,
} from './contrato.ts'

/** La respuesta de la IA no cumple el contrato. */
export class AnalisisNoValidoError extends Error {
  override name = 'AnalisisNoValidoError'
}

export const MAX_ALIMENTOS = 30
const MAX_TEXTO = 120
/** Topes de cordura por alimento: por encima, la IA se ha equivocado. */
const MAX_GRAMOS = 5000
const MAX_KCAL = 10000

const CAMPOS_NUTRIENTES = [
  'kcal',
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

/**
 * Esquema JSON (subconjunto que admite Gemini) que se pide a la IA.
 * Debe describir los mismos campos que comprueba `validarAnalisis`. Va sin `minimum` ni
 * `maxItems` a propósito: Gemini rechaza el esquema por complejo ("too many states") y esos
 * límites ya los comprueba `validarAnalisis`.
 */
export const ESQUEMA_ANALISIS = {
  type: 'object',
  properties: {
    plato: {
      type: 'string',
      description: 'Nombre corto del plato o la comida, como lo diría una persona',
    },
    alimentos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nombre: { type: 'string', description: 'Nombre del alimento' },
          cantidad: {
            type: 'string',
            description: 'Cantidad aproximada tal y como la diría una persona',
          },
          gramos: { type: 'number', description: 'Peso estimado en gramos' },
          kcal: { type: 'number', description: 'Kilocalorías' },
          proteinas: { type: 'number', description: 'Gramos de proteína' },
          carbohidratos: { type: 'number', description: 'Gramos de carbohidratos' },
          grasas: { type: 'number', description: 'Gramos de grasa' },
          fibra: { type: 'number', description: 'Gramos de fibra' },
          azucares: { type: 'number', description: 'Gramos de azúcares' },
        },
        required: ['nombre', 'cantidad', 'gramos', ...CAMPOS_NUTRIENTES],
      },
    },
    confianza: {
      type: 'string',
      enum: [...NIVELES_CONFIANZA],
      description: 'Fiabilidad de la estimación en conjunto',
    },
  },
  required: ['plato', 'alimentos', 'confianza'],
} as const

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function texto(objeto: Record<string, unknown>, campo: string, ruta: string): string {
  const valor = objeto[campo]
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new AnalisisNoValidoError(`${ruta}.${campo} debe ser un texto no vacío`)
  }
  return valor.trim().slice(0, MAX_TEXTO)
}

function cantidad(
  objeto: Record<string, unknown>,
  campo: string,
  ruta: string,
  maximo: number,
): number {
  const valor = objeto[campo]
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > maximo) {
    throw new AnalisisNoValidoError(
      `${ruta}.${campo} debe ser un número entre 0 y ${String(maximo)}`,
    )
  }
  return valor
}

/** Redondea a una cifra decimal (gramos) o al entero (kcal). */
function redondear(valor: number, decimales: 0 | 1): number {
  const factor = 10 ** decimales
  return Math.round(valor * factor) / factor
}

function validarAlimento(valor: unknown, indice: number): Alimento {
  const ruta = `alimentos[${String(indice)}]`
  if (!esObjeto(valor)) {
    throw new AnalisisNoValidoError(`${ruta} debe ser un objeto`)
  }
  const gramos = cantidad(valor, 'gramos', ruta, MAX_GRAMOS)
  const kcal = cantidad(valor, 'kcal', ruta, MAX_KCAL)
  const macro = (campo: string) => redondear(cantidad(valor, campo, ruta, MAX_GRAMOS), 1)
  return comprobarCoherencia({
    nombre: texto(valor, 'nombre', ruta),
    cantidad: texto(valor, 'cantidad', ruta),
    gramos: redondear(gramos, 0),
    kcal: redondear(kcal, 0),
    proteinas: macro('proteinas'),
    carbohidratos: macro('carbohidratos'),
    grasas: macro('grasas'),
    fibra: macro('fibra'),
    azucares: macro('azucares'),
  })
}

function esConfianza(valor: unknown): valor is Confianza {
  return NIVELES_CONFIANZA.some((nivel) => nivel === valor)
}

/** Nombre de respaldo si la IA no da el del plato: los dos primeros alimentos. */
function platoDeAlimentos(alimentos: readonly Alimento[]): string {
  return alimentos
    .slice(0, 2)
    .map((alimento) => alimento.nombre)
    .join(' y ')
    .slice(0, MAX_TEXTO)
}

/**
 * Comprueba que un valor desconocido (el JSON de la IA) cumple el contrato y lo normaliza:
 * recorta textos, redondea cifras, descarta campos de más y contrasta las cifras entre sí.
 * Si las de algún alimento no cuadran, la confianza pasa a ser baja diga lo que diga la IA.
 */
export function validarAnalisis(valor: unknown): Analisis {
  if (!esObjeto(valor)) {
    throw new AnalisisNoValidoError('La respuesta debe ser un objeto')
  }
  const { alimentos, confianza, plato } = valor
  if (!Array.isArray(alimentos)) {
    throw new AnalisisNoValidoError('alimentos debe ser una lista')
  }
  if (alimentos.length > MAX_ALIMENTOS) {
    throw new AnalisisNoValidoError(`Hay más de ${String(MAX_ALIMENTOS)} alimentos`)
  }
  if (!esConfianza(confianza)) {
    throw new AnalisisNoValidoError(`confianza debe ser ${NIVELES_CONFIANZA.join(', ')}`)
  }
  const validados = alimentos.map(validarAlimento)
  const nombre =
    validados.length === 0
      ? ''
      : typeof plato === 'string' && plato.trim() !== ''
        ? plato.trim().slice(0, MAX_TEXTO)
        : platoDeAlimentos(validados)
  const dudoso = validados.some((alimento) => alimento.revisar)
  return { plato: nombre, alimentos: validados, confianza: dudoso ? 'baja' : confianza }
}

/** Suma los nutrientes de todos los alimentos. */
export function sumarNutrientes(alimentos: readonly Alimento[]): Nutrientes {
  const total: Nutrientes = {
    kcal: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    fibra: 0,
    azucares: 0,
  }
  for (const alimento of alimentos) {
    for (const campo of CAMPOS_NUTRIENTES) {
      total[campo] += alimento[campo]
    }
  }
  for (const campo of CAMPOS_NUTRIENTES) {
    total[campo] = redondear(total[campo], campo === 'kcal' ? 0 : 1)
  }
  return total
}
