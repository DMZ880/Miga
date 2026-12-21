import {
  CODIGOS_ERROR,
  type CodigoError,
  type PeticionAnalisis,
  type RespuestaAnalisis,
  type UsoDiario,
} from '../../worker/src/analisis/contrato.ts'

/** Códigos que el análisis no devuelve nunca o que la app no distingue. */
type CodigoSoloServidor =
  | 'no_encontrado'
  | 'metodo_no_permitido'
  | 'error_interno'
  | 'cuenta_necesaria'
  | 'copia_demasiado_grande'

/** Errores que ve la app: los del Worker más los de la conexión. */
export type CodigoErrorCliente =
  | Exclude<CodigoError, CodigoSoloServidor>
  | 'sesion'
  | 'red'
  | 'respuesta_no_valida'
  | 'desconocido'

export type ResultadoAnalisis =
  { ok: true; datos: RespuestaAnalisis } | { ok: false; error: CodigoErrorCliente }

export interface OpcionesCliente {
  urlWorker: string
  obtenerToken: (forzar?: boolean) => Promise<string>
  fetch?: typeof fetch
  /** Para cancelar el análisis (botón «Cancelar»). */
  signal?: AbortSignal
  /** Tiempo máximo de espera; pasado, se trata como fallo de red. */
  tiempoMaximoMs?: number
}

/** Una foto tarda más que un texto en subir y en analizarse. */
const TIEMPO_MAXIMO_MS = 45_000

function codigoDe(cuerpo: unknown): CodigoError | undefined {
  if (typeof cuerpo !== 'object' || cuerpo === null || !('error' in cuerpo)) return undefined
  const { error } = cuerpo
  if (typeof error !== 'object' || error === null || !('codigo' in error)) return undefined
  const { codigo } = error
  return CODIGOS_ERROR.find((c) => c === codigo)
}

function aCodigoCliente(codigo: CodigoError | undefined): CodigoErrorCliente {
  switch (codigo) {
    case undefined:
      return 'respuesta_no_valida'
    case 'no_encontrado':
    case 'metodo_no_permitido':
    case 'error_interno':
    case 'cuenta_necesaria':
    case 'copia_demasiado_grande':
      return 'desconocido'
    default:
      return codigo
  }
}

function esRespuestaAnalisis(cuerpo: unknown): cuerpo is RespuestaAnalisis {
  if (
    typeof cuerpo !== 'object' ||
    cuerpo === null ||
    !('analisis' in cuerpo) ||
    !('total' in cuerpo) ||
    !('uso' in cuerpo)
  ) {
    return false
  }
  const { analisis } = cuerpo
  return (
    typeof analisis === 'object' &&
    analisis !== null &&
    'alimentos' in analisis &&
    Array.isArray(analisis.alimentos)
  )
}

/** Un Worker anterior a la Fase 2 no manda `plato`: se forma con los alimentos. */
function conPlato(datos: RespuestaAnalisis): RespuestaAnalisis {
  const { analisis } = datos
  if (typeof (analisis.plato as unknown) === 'string') return datos
  const plato = analisis.alimentos
    .slice(0, 2)
    .map((a) => a.nombre)
    .join(' y ')
  return { ...datos, analisis: { ...analisis, plato } }
}

/** Une la señal de cancelar con un tiempo máximo (sin AbortSignal.any, que falta en WebViews viejos). */
function senalConTiempo(senal: AbortSignal | undefined, ms: number) {
  const control = new AbortController()
  const abortar = () => {
    control.abort()
  }
  const temporizador = setTimeout(abortar, ms)
  if (senal?.aborted) control.abort()
  senal?.addEventListener('abort', abortar, { once: true })
  return {
    signal: control.signal,
    liberar: () => {
      clearTimeout(temporizador)
      senal?.removeEventListener('abort', abortar)
    },
  }
}

class ErrorSesion extends Error {
  override name = 'ErrorSesion'
}

/** Pide al Worker el análisis de una descripción o de una foto. Nunca lanza: devuelve el error. */
export async function analizar(
  peticion: PeticionAnalisis,
  {
    urlWorker,
    obtenerToken,
    fetch: f = globalThis.fetch.bind(globalThis),
    signal,
    tiempoMaximoMs = TIEMPO_MAXIMO_MS,
  }: OpcionesCliente,
): Promise<ResultadoAnalisis> {
  const cuerpo = JSON.stringify(peticion)
  const tiempo = senalConTiempo(signal, tiempoMaximoMs)
  const enviar = async (forzarToken: boolean) => {
    let token: string
    try {
      token = await obtenerToken(forzarToken)
    } catch (error) {
      throw new ErrorSesion('No se pudo obtener el ID token', { cause: error })
    }
    return f(`${urlWorker}/analizar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: cuerpo,
      signal: tiempo.signal,
    })
  }

  try {
    let respuesta: Response
    try {
      respuesta = await enviar(false)
      // Un token recién caducado se arregla pidiendo uno nuevo una vez
      if (respuesta.status === 401) respuesta = await enviar(true)
    } catch (error) {
      if (!tiempo.signal.aborted) console.error(error)
      return { ok: false, error: error instanceof ErrorSesion ? 'sesion' : 'red' }
    }

    let datos: unknown
    try {
      datos = await respuesta.json()
    } catch {
      return { ok: false, error: tiempo.signal.aborted ? 'red' : 'respuesta_no_valida' }
    }
    if (respuesta.ok) {
      return esRespuestaAnalisis(datos)
        ? { ok: true, datos: conPlato(datos) }
        : { ok: false, error: 'respuesta_no_valida' }
    }
    return { ok: false, error: aCodigoCliente(codigoDe(datos)) }
  } finally {
    tiempo.liberar()
  }
}

/** Tiempo máximo para consultar el uso: es un dato secundario y no debe hacer esperar. */
const TIEMPO_MAXIMO_USO_MS = 10_000

function esUsoDiario(valor: unknown): valor is UsoDiario {
  if (typeof valor !== 'object' || valor === null) return false
  const { usados, limite, restantes } = valor as Record<string, unknown>
  return [usados, limite, restantes].every((n) => typeof n === 'number' && Number.isFinite(n))
}

/**
 * Pregunta al Worker cuántos análisis quedan hoy, sin gastar ninguno (GET /uso).
 * Devuelve `null` si no se puede saber (sin conexión, Worker anterior a la Fase 4…).
 */
export async function consultarUso({
  urlWorker,
  obtenerToken,
  fetch: f = globalThis.fetch.bind(globalThis),
  tiempoMaximoMs = TIEMPO_MAXIMO_USO_MS,
}: Omit<OpcionesCliente, 'signal'>): Promise<UsoDiario | null> {
  const tiempo = senalConTiempo(undefined, tiempoMaximoMs)
  const enviar = async (forzarToken: boolean) =>
    f(`${urlWorker}/uso`, {
      headers: { authorization: `Bearer ${await obtenerToken(forzarToken)}` },
      signal: tiempo.signal,
    })
  try {
    let respuesta = await enviar(false)
    if (respuesta.status === 401) respuesta = await enviar(true)
    if (!respuesta.ok) return null
    const datos: unknown = await respuesta.json()
    const uso = typeof datos === 'object' && datos !== null && 'uso' in datos ? datos.uso : null
    return esUsoDiario(uso) ? uso : null
  } catch {
    return null
  } finally {
    tiempo.liberar()
  }
}
