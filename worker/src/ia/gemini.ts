import type { Analisis, ImagenComida } from '../analisis/contrato.ts'
import { AnalisisNoValidoError, ESQUEMA_ANALISIS, validarAnalisis } from '../analisis/validacion.ts'
import {
  IANoDisponibleError,
  IASaturadaError,
  INSTRUCCIONES_NUTRICION,
  peticionFoto,
  type ProveedorIA,
} from './proveedor.ts'

/** Interactions API, versión estable. https://ai.google.dev/api/interactions-api */
export const URL_INTERACCIONES = 'https://generativelanguage.googleapis.com/v1/interactions'

export interface OpcionesGemini {
  claveApi: string
  modelo: string
  /** Inyectable en los tests. */
  fetch?: typeof fetch
  /** Tiempo máximo de espera de la respuesta, en milisegundos. */
  tiempoMaximoMs?: number
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

/** Junta el texto de los pasos `model_output` de una interacción. */
export function textoDeInteraccion(interaccion: unknown): string {
  if (!esObjeto(interaccion)) {
    throw new IANoDisponibleError('Respuesta de Gemini sin formato de objeto')
  }
  if (interaccion.status !== 'completed') {
    throw new IANoDisponibleError(
      `Interacción de Gemini no completada: ${String(interaccion.status)}`,
    )
  }
  const pasos = Array.isArray(interaccion.steps) ? interaccion.steps : []
  const textos: string[] = []
  for (const paso of pasos) {
    if (!esObjeto(paso) || paso.type !== 'model_output' || !Array.isArray(paso.content)) continue
    for (const contenido of paso.content) {
      if (esObjeto(contenido) && contenido.type === 'text' && typeof contenido.text === 'string') {
        textos.push(contenido.text)
      }
    }
  }
  if (textos.length === 0) {
    throw new IANoDisponibleError('Gemini no ha devuelto texto')
  }
  return textos.join('')
}

/** Proveedor de IA con Google Gemini, llamado por REST (sin SDK, para no pesar en el Worker). */
export class ProveedorGemini implements ProveedorIA {
  private readonly claveApi: string
  private readonly modelo: string
  private readonly fetch: typeof fetch
  private readonly tiempoMaximoMs: number

  constructor({ claveApi, modelo, fetch: f, tiempoMaximoMs = 25_000 }: OpcionesGemini) {
    if (!claveApi) throw new Error('Falta la clave de la API de Gemini')
    if (!modelo) throw new Error('Falta el modelo de Gemini')
    this.claveApi = claveApi
    this.modelo = modelo
    this.fetch = f ?? globalThis.fetch.bind(globalThis)
    this.tiempoMaximoMs = tiempoMaximoMs
  }

  analizarTexto(descripcion: string): Promise<Analisis> {
    return this.interactuar(descripcion)
  }

  analizarImagen({ tipo, datos }: ImagenComida, nota?: string): Promise<Analisis> {
    return this.interactuar([
      { type: 'text', text: peticionFoto(nota) },
      { type: 'image', mime_type: tipo, data: datos },
    ])
  }

  /** `input` de la Interactions API: un texto o una lista de partes (texto e imagen). */
  private async interactuar(input: string | readonly Record<string, string>[]): Promise<Analisis> {
    let respuesta: Response
    try {
      respuesta = await this.fetch(URL_INTERACCIONES, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.claveApi },
        body: JSON.stringify({
          model: this.modelo,
          system_instruction: INSTRUCCIONES_NUTRICION,
          input,
          generation_config: { thinking_level: 'minimal', max_output_tokens: 4096 },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: ESQUEMA_ANALISIS,
          },
          // Datos de salud: que Google no guarde la interacción para recuperarla después
          store: false,
        }),
        signal: AbortSignal.timeout(this.tiempoMaximoMs),
      })
    } catch (error) {
      throw new IANoDisponibleError('No se pudo contactar con Gemini', { cause: error })
    }

    if (respuesta.status === 429 || respuesta.status === 503) {
      throw new IASaturadaError(`Gemini respondió ${String(respuesta.status)}`)
    }
    if (!respuesta.ok) {
      // El cuerpo de error de Google no lleva datos del usuario: ayuda a depurar en los logs
      const detalle = (await respuesta.text()).slice(0, 500)
      throw new IANoDisponibleError(`Gemini respondió ${String(respuesta.status)}: ${detalle}`)
    }

    let json: unknown
    try {
      json = JSON.parse(textoDeInteraccion(await respuesta.json()))
    } catch (error) {
      if (error instanceof IANoDisponibleError) throw error
      throw new IANoDisponibleError('Gemini no ha devuelto JSON', { cause: error })
    }
    try {
      return validarAnalisis(json)
    } catch (error) {
      if (error instanceof AnalisisNoValidoError) {
        throw new IANoDisponibleError(`Respuesta de Gemini fuera de contrato: ${error.message}`, {
          cause: error,
        })
      }
      throw error
    }
  }
}
