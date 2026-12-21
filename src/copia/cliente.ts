import type { InfoCopia } from '../../worker/src/analisis/contrato.ts'
import type { DatosCopia } from './datos.ts'

export type ErrorCopia = 'red' | 'sesion' | 'cuenta' | 'grande' | 'servidor'

export type Resultado<T> = { ok: true; valor: T } | { ok: false; error: ErrorCopia }

/** Copia bajada: los datos aún sin comprobar (los comprueba `leerCopia`). */
export interface CopiaBajada extends InfoCopia {
  datos: unknown
}

export interface OpcionesCopia {
  urlWorker: string
  obtenerToken: (forzar?: boolean) => Promise<string>
  fetch?: typeof fetch
  tiempoMaximoMs?: number
}

const TIEMPO_MAXIMO_MS = 30_000

class ErrorSesion extends Error {
  override name = 'ErrorSesion'
}

function errorDeEstado(estado: number): ErrorCopia {
  if (estado === 401) return 'sesion'
  if (estado === 403) return 'cuenta'
  if (estado === 413) return 'grande'
  return 'servidor'
}

/** Petición autenticada a /copia que reintenta una vez con un token nuevo. Nunca lanza. */
async function pedir(
  metodo: 'GET' | 'PUT' | 'DELETE',
  {
    urlWorker,
    obtenerToken,
    fetch: f = globalThis.fetch.bind(globalThis),
    tiempoMaximoMs = TIEMPO_MAXIMO_MS,
  }: OpcionesCopia,
  cuerpo?: string,
): Promise<Resultado<unknown>> {
  const control = new AbortController()
  const temporizador = setTimeout(() => {
    control.abort()
  }, tiempoMaximoMs)
  const enviar = async (forzar: boolean) => {
    let token: string
    try {
      token = await obtenerToken(forzar)
    } catch (error) {
      throw new ErrorSesion('Sin ID token', { cause: error })
    }
    return f(`${urlWorker}/copia`, {
      method: metodo,
      headers: {
        authorization: `Bearer ${token}`,
        ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(cuerpo === undefined ? {} : { body: cuerpo }),
      signal: control.signal,
    })
  }
  try {
    let respuesta = await enviar(false)
    if (respuesta.status === 401) respuesta = await enviar(true)
    if (!respuesta.ok) return { ok: false, error: errorDeEstado(respuesta.status) }
    return { ok: true, valor: await respuesta.json() }
  } catch (error) {
    if (!control.signal.aborted && !(error instanceof ErrorSesion)) console.error(error)
    return { ok: false, error: error instanceof ErrorSesion ? 'sesion' : 'red' }
  } finally {
    clearTimeout(temporizador)
  }
}

export async function subirCopia(
  datos: DatosCopia,
  opciones: OpcionesCopia,
): Promise<Resultado<InfoCopia>> {
  const r = await pedir('PUT', opciones, JSON.stringify(datos))
  if (!r.ok) return r
  const { valor } = r
  return typeof valor === 'object' &&
    valor !== null &&
    'actualizada' in valor &&
    typeof valor.actualizada === 'string'
    ? {
        ok: true,
        valor: {
          actualizada: valor.actualizada,
          bytes: 'bytes' in valor ? Number(valor.bytes) : 0,
        },
      }
    : { ok: false, error: 'servidor' }
}

/** La copia de la cuenta, o `null` si no tiene. */
export async function bajarCopia(opciones: OpcionesCopia): Promise<Resultado<CopiaBajada | null>> {
  const r = await pedir('GET', opciones)
  if (!r.ok) return r
  const { valor } = r
  if (typeof valor !== 'object' || valor === null || !('copia' in valor))
    return { ok: false, error: 'servidor' }
  const { copia } = valor
  if (copia === null) return { ok: true, valor: null }
  if (
    typeof copia !== 'object' ||
    !('datos' in copia) ||
    !('actualizada' in copia) ||
    typeof copia.actualizada !== 'string'
  ) {
    return { ok: false, error: 'servidor' }
  }
  return {
    ok: true,
    valor: {
      datos: copia.datos,
      actualizada: copia.actualizada,
      bytes: 'bytes' in copia ? Number(copia.bytes) : 0,
    },
  }
}

export async function borrarCopia(opciones: OpcionesCopia): Promise<Resultado<null>> {
  const r = await pedir('DELETE', opciones)
  return r.ok ? { ok: true, valor: null } : r
}
