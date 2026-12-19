import {
  TEXTO_MAX,
  TEXTO_MIN,
  type CodigoError,
  type RespuestaAnalisis,
  type RespuestaError,
  type UsoDiario,
} from './analisis/contrato.ts'
import { sumarNutrientes } from './analisis/validacion.ts'
import { TokenNoValidoError, tokenDeCabecera, type UsuarioFirebase } from './auth/firebase.ts'
import { cabecerasCors, estadoOrigen } from './cors.ts'
import { IASaturadaError, type ProveedorIA } from './ia/proveedor.ts'
import { diaEnZona, type LimiteDiario } from './limite/limite-diario.ts'

/** Todo lo que el manejador necesita del exterior; en los tests se sustituye por dobles. */
export interface Dependencias {
  verificarToken(token: string): Promise<UsuarioFirebase>
  limite: LimiteDiario
  ia: ProveedorIA
  origenesPermitidos: readonly string[]
  zonaHoraria: string
  ahora?: () => Date
  registrarError?: (mensaje: string, error: unknown) => void
}

const ESTADO_HTTP: Record<CodigoError, number> = {
  no_encontrado: 404,
  metodo_no_permitido: 405,
  origen_no_permitido: 403,
  no_autorizado: 401,
  peticion_no_valida: 400,
  limite_diario: 429,
  ia_saturada: 503,
  ia_no_disponible: 502,
  error_interno: 500,
}

/** Tamaño máximo del cuerpo: el texto ocupa como mucho TEXTO_MAX caracteres. */
const MAX_BYTES_CUERPO = 8 * 1024

function json(cuerpo: unknown, estado: number, cabeceras: Record<string, string>): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...cabeceras,
    },
  })
}

function error(codigo: CodigoError, cabeceras: Record<string, string>, uso?: UsoDiario): Response {
  const cuerpo: RespuestaError = { error: { codigo }, ...(uso ? { uso } : {}) }
  const extra: Record<string, string> =
    codigo === 'metodo_no_permitido' ? { allow: 'POST, OPTIONS' } : {}
  return json(cuerpo, ESTADO_HTTP[codigo], { ...cabeceras, ...extra })
}

/** Lee `{ "texto": "..." }` y devuelve el texto limpio, o `null` si no es válido. */
async function leerTexto(peticion: Request): Promise<string | null> {
  if (!(peticion.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
    return null
  }
  const longitud = Number(peticion.headers.get('content-length') ?? '0')
  if (longitud > MAX_BYTES_CUERPO) return null
  const crudo = await peticion.text()
  if (new TextEncoder().encode(crudo).length > MAX_BYTES_CUERPO) return null
  let cuerpo: unknown
  try {
    cuerpo = JSON.parse(crudo)
  } catch {
    return null
  }
  if (typeof cuerpo !== 'object' || cuerpo === null || !('texto' in cuerpo)) return null
  const { texto } = cuerpo
  if (typeof texto !== 'string') return null
  const limpio = texto.replace(/\s+/g, ' ').trim()
  return limpio.length >= TEXTO_MIN && limpio.length <= TEXTO_MAX ? limpio : null
}

export function crearManejador(deps: Dependencias): (peticion: Request) => Promise<Response> {
  const ahora = deps.ahora ?? (() => new Date())
  const registrarError =
    deps.registrarError ??
    ((mensaje: string, causa: unknown) => {
      console.error(mensaje, causa)
    })

  async function analizar(peticion: Request, cors: Record<string, string>): Promise<Response> {
    let usuario: UsuarioFirebase
    try {
      usuario = await deps.verificarToken(tokenDeCabecera(peticion.headers.get('authorization')))
    } catch (causa) {
      if (causa instanceof TokenNoValidoError) return error('no_autorizado', cors)
      throw causa
    }

    const texto = await leerTexto(peticion)
    if (texto === null) return error('peticion_no_valida', cors)

    const dia = diaEnZona(ahora(), deps.zonaHoraria)
    const consumo = await deps.limite.consumir(usuario.uid, dia)
    if (!consumo.permitido) return error('limite_diario', cors, consumo.uso)

    try {
      const analisis = await deps.ia.analizarTexto(texto)
      const respuesta: RespuestaAnalisis = {
        analisis,
        total: sumarNutrientes(analisis.alimentos),
        uso: consumo.uso,
      }
      return json(respuesta, 200, cors)
    } catch (causa) {
      // Sin análisis no se cobra el uso
      try {
        await deps.limite.devolver(usuario.uid, dia)
      } catch (errorDevolver) {
        registrarError('No se pudo devolver el uso diario', errorDevolver)
      }
      registrarError('Fallo del proveedor de IA', causa)
      return error(causa instanceof IASaturadaError ? 'ia_saturada' : 'ia_no_disponible', cors)
    }
  }

  return async (peticion) => {
    const url = new URL(peticion.url)
    const origen = peticion.headers.get('origin')
    const estado = estadoOrigen(origen, deps.origenesPermitidos)
    const cors = estado === 'permitido' && origen !== null ? cabecerasCors(origen) : {}

    if (url.pathname === '/salud' && peticion.method === 'GET') {
      return json({ ok: true }, 200, cors)
    }
    if (url.pathname !== '/analizar') return error('no_encontrado', cors)
    if (estado === 'prohibido') return error('origen_no_permitido', {})
    if (peticion.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (peticion.method !== 'POST') return error('metodo_no_permitido', cors)

    try {
      return await analizar(peticion, cors)
    } catch (causa) {
      registrarError('Error inesperado', causa)
      return error('error_interno', cors)
    }
  }
}
