import {
  CODIGOS_ERROR,
  type CodigoError,
  type RespuestaAnalisis,
} from '../../worker/src/analisis/contrato.ts'

/** Errores que ve la app: los del Worker más los de la conexión. */
export type CodigoErrorCliente =
  | Exclude<CodigoError, 'no_encontrado' | 'metodo_no_permitido' | 'error_interno'>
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
}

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
      return 'desconocido'
    default:
      return codigo
  }
}

function esRespuestaAnalisis(cuerpo: unknown): cuerpo is RespuestaAnalisis {
  return (
    typeof cuerpo === 'object' &&
    cuerpo !== null &&
    'analisis' in cuerpo &&
    'total' in cuerpo &&
    'uso' in cuerpo
  )
}

class ErrorSesion extends Error {
  override name = 'ErrorSesion'
}

/** Pide al Worker el análisis de una descripción escrita. Nunca lanza: devuelve el error. */
export async function analizarTexto(
  texto: string,
  { urlWorker, obtenerToken, fetch: f = globalThis.fetch.bind(globalThis) }: OpcionesCliente,
): Promise<ResultadoAnalisis> {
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
      body: JSON.stringify({ texto }),
    })
  }

  let respuesta: Response
  try {
    respuesta = await enviar(false)
    // Un token recién caducado se arregla pidiendo uno nuevo una vez
    if (respuesta.status === 401) respuesta = await enviar(true)
  } catch (error) {
    console.error(error)
    return { ok: false, error: error instanceof ErrorSesion ? 'sesion' : 'red' }
  }

  let cuerpo: unknown
  try {
    cuerpo = await respuesta.json()
  } catch {
    return { ok: false, error: 'respuesta_no_valida' }
  }
  if (respuesta.ok) {
    return esRespuestaAnalisis(cuerpo)
      ? { ok: true, datos: cuerpo }
      : { ok: false, error: 'respuesta_no_valida' }
  }
  return { ok: false, error: aCodigoCliente(codigoDe(cuerpo)) }
}
