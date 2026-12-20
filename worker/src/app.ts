import {
  IMAGEN_MAX_BYTES,
  TEXTO_MAX,
  TEXTO_MIN,
  TIPOS_IMAGEN,
  type CodigoError,
  type ImagenComida,
  type RespuestaAnalisis,
  type RespuestaError,
  type RespuestaUso,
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

/** Tamaño máximo del cuerpo: una foto de IMAGEN_MAX_BYTES en base64 (4/3) y algo de margen. */
const MAX_BYTES_CUERPO = Math.ceil((IMAGEN_MAX_BYTES * 4) / 3) + 4 * 1024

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
  return json(cuerpo, ESTADO_HTTP[codigo], cabeceras)
}

/** Método de cada ruta autenticada. */
const RUTAS = { '/analizar': 'POST', '/uso': 'GET' } as const
type Ruta = keyof typeof RUTAS

function esRuta(ruta: string): ruta is Ruta {
  return Object.hasOwn(RUTAS, ruta)
}

/** Lo que se pide analizar, ya comprobado. */
export type Peticion = { tipo: 'texto'; texto: string } | { tipo: 'imagen'; imagen: ImagenComida }

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/

/** Primeros bytes de cada formato, para no mandar a la IA algo que no es una imagen. */
function coincideFirma(tipo: ImagenComida['tipo'], bytes: string): boolean {
  switch (tipo) {
    case 'image/jpeg':
      return bytes.startsWith('\xFF\xD8\xFF')
    case 'image/png':
      return bytes.startsWith('\x89PNG')
    case 'image/webp':
      return bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP'
  }
}

function leerImagen(valor: unknown): ImagenComida | null {
  if (typeof valor !== 'object' || valor === null) return null
  const { tipo, datos } = valor as Record<string, unknown>
  const formato = TIPOS_IMAGEN.find((t) => t === tipo)
  if (formato === undefined || typeof datos !== 'string') return null
  if (datos.length < 16 || datos.length % 4 !== 0 || !BASE64.test(datos)) return null
  const relleno = datos.endsWith('==') ? 2 : datos.endsWith('=') ? 1 : 0
  if ((datos.length / 4) * 3 - relleno > IMAGEN_MAX_BYTES) return null
  let cabecera: string
  try {
    cabecera = atob(datos.slice(0, 16))
  } catch {
    return null
  }
  return coincideFirma(formato, cabecera) ? { tipo: formato, datos } : null
}

function leerTexto(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const limpio = valor.replace(/\s+/g, ' ').trim()
  return limpio.length >= TEXTO_MIN && limpio.length <= TEXTO_MAX ? limpio : null
}

/**
 * Lee `{ "texto": "..." }` o `{ "imagen": { "tipo", "datos" } }` y lo devuelve limpio,
 * o `null` si no es válido. La foto solo vive en memoria durante la petición.
 */
async function leerPeticion(peticion: Request): Promise<Peticion | null> {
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
  if (typeof cuerpo !== 'object' || cuerpo === null) return null
  if ('imagen' in cuerpo) {
    const imagen = leerImagen(cuerpo.imagen)
    return imagen ? { tipo: 'imagen', imagen } : null
  }
  if ('texto' in cuerpo) {
    const texto = leerTexto(cuerpo.texto)
    return texto === null ? null : { tipo: 'texto', texto }
  }
  return null
}

export function crearManejador(deps: Dependencias): (peticion: Request) => Promise<Response> {
  const ahora = deps.ahora ?? (() => new Date())
  const registrarError =
    deps.registrarError ??
    ((mensaje: string, causa: unknown) => {
      console.error(mensaje, causa)
    })

  /** El usuario del ID token, o `null` si no es válido. */
  async function usuarioDe(peticion: Request): Promise<UsuarioFirebase | null> {
    try {
      return await deps.verificarToken(tokenDeCabecera(peticion.headers.get('authorization')))
    } catch (causa) {
      if (causa instanceof TokenNoValidoError) return null
      throw causa
    }
  }

  /** Cuántos análisis lleva hoy el usuario, sin gastar ninguno. */
  async function uso(peticion: Request, cors: Record<string, string>): Promise<Response> {
    const usuario = await usuarioDe(peticion)
    if (usuario === null) return error('no_autorizado', cors)
    const dia = diaEnZona(ahora(), deps.zonaHoraria)
    const respuesta: RespuestaUso = { uso: await deps.limite.consultar(usuario.uid, dia) }
    return json(respuesta, 200, cors)
  }

  async function analizar(peticion: Request, cors: Record<string, string>): Promise<Response> {
    const usuario = await usuarioDe(peticion)
    if (usuario === null) return error('no_autorizado', cors)

    const pedido = await leerPeticion(peticion)
    if (pedido === null) return error('peticion_no_valida', cors)

    const dia = diaEnZona(ahora(), deps.zonaHoraria)
    const consumo = await deps.limite.consumir(usuario.uid, dia)
    if (!consumo.permitido) return error('limite_diario', cors, consumo.uso)

    try {
      const analisis =
        pedido.tipo === 'texto'
          ? await deps.ia.analizarTexto(pedido.texto)
          : await deps.ia.analizarImagen(pedido.imagen)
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
    const ruta = url.pathname
    if (!esRuta(ruta)) return error('no_encontrado', cors)
    if (estado === 'prohibido') return error('origen_no_permitido', {})
    if (peticion.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (peticion.method !== RUTAS[ruta]) {
      return error('metodo_no_permitido', { ...cors, allow: `${RUTAS[ruta]}, OPTIONS` })
    }

    try {
      return ruta === '/uso' ? await uso(peticion, cors) : await analizar(peticion, cors)
    } catch (causa) {
      registrarError('Error inesperado', causa)
      return error('error_interno', cors)
    }
  }
}
