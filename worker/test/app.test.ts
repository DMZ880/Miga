import { describe, expect, it, vi } from 'vitest'
import {
  IMAGEN_MAX_BYTES,
  NOTA_MAX,
  type Analisis,
  type RespuestaAnalisis,
  type RespuestaError,
} from '../src/analisis/contrato.ts'
import { crearManejador, type Dependencias } from '../src/app.ts'
import { TokenNoValidoError } from '../src/auth/firebase.ts'
import { IANoDisponibleError, IASaturadaError, type ProveedorIA } from '../src/ia/proveedor.ts'
import { CopiaNube } from '../src/copia/copia-nube.ts'
import { LimiteDiario } from '../src/limite/limite-diario.ts'
import { D1EnMemoria } from './d1-node.ts'

const APP = 'https://localhost'
const URL_ANALIZAR = 'https://miga-api.ejemplo.workers.dev/analizar'
const URL_USO = 'https://miga-api.ejemplo.workers.dev/uso'
const ANALISIS: Analisis = {
  plato: 'Manzana',
  alimentos: [
    {
      nombre: 'Manzana',
      cantidad: '1 mediana',
      gramos: 180,
      kcal: 94,
      proteinas: 0.5,
      carbohidratos: 25,
      grasas: 0.3,
      fibra: 4.3,
      azucares: 18.7,
    },
  ],
  confianza: 'alta',
}

function montar(cambios: Partial<Dependencias> & { limiteDiario?: number } = {}) {
  const { limiteDiario = 2, ...resto } = cambios
  const ia = {
    analizarTexto: vi.fn<ProveedorIA['analizarTexto']>(() => Promise.resolve(ANALISIS)),
    analizarImagen: vi.fn<ProveedorIA['analizarImagen']>(() => Promise.resolve(ANALISIS)),
  }
  const bd = D1EnMemoria.conMigraciones()
  const limite = new LimiteDiario(bd, limiteDiario)
  const copia = new CopiaNube(bd, 10)
  const deps: Dependencias = {
    verificarToken: (token) =>
      token === 'token-bueno'
        ? Promise.resolve({ uid: 'ana', proveedor: 'anonymous' })
        : token === 'token-google'
          ? Promise.resolve({ uid: 'ana', proveedor: 'google.com' })
          : token === 'token-google-luis'
            ? Promise.resolve({ uid: 'luis', proveedor: 'google.com' })
            : Promise.reject(new TokenNoValidoError('malo')),
    limite,
    copia,
    ia,
    origenesPermitidos: [APP, 'http://localhost:5173'],
    zonaHoraria: 'Europe/Madrid',
    ahora: () => new Date('2026-12-19T12:00:00Z'),
    registrarError: vi.fn(),
    ...resto,
  }
  return { manejar: crearManejador(deps), ia, limite, deps }
}

function peticion(
  cuerpo: unknown = { texto: 'una manzana' },
  { token = 'token-bueno', origen = APP, metodo = 'POST', url = URL_ANALIZAR } = {},
): Request {
  const cabeceras = new Headers({ 'content-type': 'application/json' })
  if (token) cabeceras.set('authorization', `Bearer ${token}`)
  if (origen) cabeceras.set('origin', origen)
  return new Request(url, {
    method: metodo,
    headers: cabeceras,
    ...(metodo === 'POST' ? { body: JSON.stringify(cuerpo) } : {}),
  })
}

async function codigo(respuesta: Response): Promise<string> {
  return ((await respuesta.json()) as RespuestaError).error.codigo
}

describe('POST /analizar', () => {
  it('analiza el texto, suma el total y devuelve el uso', async () => {
    const { manejar, ia } = montar()

    const respuesta = await manejar(peticion({ texto: '  una   manzana ' }))

    expect(respuesta.status).toBe(200)
    expect(respuesta.headers.get('access-control-allow-origin')).toBe(APP)
    const cuerpo = (await respuesta.json()) as RespuestaAnalisis
    expect(cuerpo.analisis).toEqual(ANALISIS)
    expect(cuerpo.total.kcal).toBe(94)
    expect(cuerpo.uso).toEqual({ usados: 1, limite: 2, restantes: 1 })
    expect(ia.analizarTexto).toHaveBeenCalledWith('una manzana')
  })

  it('sin token válido responde 401 y no llama a la IA', async () => {
    const { manejar, ia } = montar()

    for (const token of ['', 'token-malo']) {
      const respuesta = await manejar(peticion(undefined, { token }))
      expect(respuesta.status).toBe(401)
      expect(await codigo(respuesta)).toBe('no_autorizado')
    }
    expect(ia.analizarTexto).not.toHaveBeenCalled()
  })

  it('al pasar el límite diario responde 429 con el uso y no llama a la IA', async () => {
    const { manejar, ia } = montar({ limiteDiario: 1 })

    expect((await manejar(peticion())).status).toBe(200)
    const respuesta = await manejar(peticion())

    expect(respuesta.status).toBe(429)
    expect(await respuesta.json()).toEqual({
      error: { codigo: 'limite_diario' },
      uso: { usados: 1, limite: 1, restantes: 0 },
    })
    expect(ia.analizarTexto).toHaveBeenCalledOnce()
  })

  it.each([
    ['sin texto', {}],
    ['texto vacío', { texto: '   ' }],
    ['texto que no es string', { texto: 42 }],
    ['texto demasiado largo', { texto: 'a'.repeat(501) }],
    ['cuerpo que no es objeto', 'manzana'],
  ])('rechaza con 400 una petición %s sin gastar uso', async (_caso, cuerpo) => {
    const { manejar, limite } = montar()

    const respuesta = await manejar(peticion(cuerpo))

    expect(respuesta.status).toBe(400)
    expect(await codigo(respuesta)).toBe('peticion_no_valida')
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(0)
  })

  it('rechaza un cuerpo que no es JSON', async () => {
    const { manejar } = montar()
    const respuesta = await manejar(
      new Request(URL_ANALIZAR, {
        method: 'POST',
        headers: { authorization: 'Bearer token-bueno', 'content-type': 'text/plain' },
        body: 'una manzana',
      }),
    )
    expect(respuesta.status).toBe(400)
  })

  it.each([
    ['saturada', (): Error => new IASaturadaError('429'), 503, 'ia_saturada'],
    ['caída', (): Error => new IANoDisponibleError('roto'), 502, 'ia_no_disponible'],
  ])('si la IA está %s devuelve el uso consumido', async (_caso, fallo, estado, cod) => {
    const ia = {
      analizarTexto: vi.fn(() => Promise.reject(fallo())),
      analizarImagen: vi.fn(() => Promise.reject(fallo())),
    }
    const { manejar, limite, deps } = montar({ ia })

    const respuesta = await manejar(peticion())

    expect(respuesta.status).toBe(estado)
    expect(await codigo(respuesta)).toBe(cod)
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(0)
    expect(deps.registrarError).toHaveBeenCalled()
  })
})

/** Base64 de unos bytes con la firma de cada formato. */
function base64(bytes: number[], relleno = 32): string {
  return btoa(String.fromCharCode(...bytes, ...Array.from({ length: relleno }, () => 0)))
}
const JPEG = base64([0xff, 0xd8, 0xff, 0xe0])
const PNG = base64([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const ascii = (texto: string) => Array.from(new TextEncoder().encode(texto))
const WEBP = base64([...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP')])

describe('POST /analizar con foto', () => {
  it.each([
    ['image/jpeg', JPEG],
    ['image/png', PNG],
    ['image/webp', WEBP],
  ])('analiza una foto %s y gasta un uso', async (tipo, datos) => {
    const { manejar, ia, limite } = montar()

    const respuesta = await manejar(peticion({ imagen: { tipo, datos } }))

    expect(respuesta.status).toBe(200)
    expect(((await respuesta.json()) as RespuestaAnalisis).analisis.plato).toBe('Manzana')
    expect(ia.analizarImagen).toHaveBeenCalledWith({ tipo, datos }, undefined)
    expect(ia.analizarTexto).not.toHaveBeenCalled()
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(1)
  })

  it.each([
    ['sin datos', { tipo: 'image/jpeg' }],
    ['formato no admitido', { tipo: 'image/gif', datos: JPEG }],
    ['datos que no son base64', { tipo: 'image/jpeg', datos: '###no-es-base64###' }],
    ['firma que no es de JPEG', { tipo: 'image/jpeg', datos: PNG }],
    ['datos demasiado cortos', { tipo: 'image/jpeg', datos: 'AAAA' }],
    ['imagen que no es objeto', 'foto.jpg'],
  ])('rechaza con 400 una foto %s sin gastar uso', async (_caso, imagen) => {
    const { manejar, ia, limite } = montar()

    const respuesta = await manejar(peticion({ imagen }))

    expect(respuesta.status).toBe(400)
    expect(await codigo(respuesta)).toBe('peticion_no_valida')
    expect(ia.analizarImagen).not.toHaveBeenCalled()
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(0)
  })

  it.each([
    ['limpia', '  con   mucho aceite ', 'con mucho aceite'],
    ['en blanco, como si no hubiera', '   ', undefined],
  ])('pasa a la IA la nota %s', async (_caso, nota, esperada) => {
    const { manejar, ia } = montar()
    const imagen = { tipo: 'image/jpeg', datos: JPEG }

    expect((await manejar(peticion({ imagen, nota }))).status).toBe(200)

    expect(ia.analizarImagen).toHaveBeenCalledWith(imagen, esperada)
  })

  it.each([
    ['demasiado larga', 'a'.repeat(NOTA_MAX + 1)],
    ['que no es texto', 42],
  ])('rechaza con 400 una nota %s sin gastar uso', async (_caso, nota) => {
    const { manejar, ia, limite } = montar()

    const respuesta = await manejar(peticion({ imagen: { tipo: 'image/jpeg', datos: JPEG }, nota }))

    expect(respuesta.status).toBe(400)
    expect(ia.analizarImagen).not.toHaveBeenCalled()
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(0)
  })

  it('rechaza una foto de más de IMAGEN_MAX_BYTES', async () => {
    const { manejar, ia } = montar()
    const enorme = JPEG.slice(0, 8) + 'A'.repeat(Math.ceil((IMAGEN_MAX_BYTES * 4) / 3) + 8)
    const datos = enorme.slice(0, enorme.length - (enorme.length % 4))

    const respuesta = await manejar(peticion({ imagen: { tipo: 'image/jpeg', datos } }))

    expect(respuesta.status).toBe(400)
    expect(ia.analizarImagen).not.toHaveBeenCalled()
  })
})

describe('GET /uso', () => {
  it('devuelve los análisis de hoy sin gastar ninguno', async () => {
    const { manejar } = montar({ limiteDiario: 3 })
    await manejar(peticion())

    for (let i = 0; i < 2; i += 1) {
      const respuesta = await manejar(peticion(undefined, { metodo: 'GET', url: URL_USO }))
      expect(respuesta.status).toBe(200)
      expect(respuesta.headers.get('access-control-allow-origin')).toBe(APP)
      expect(await respuesta.json()).toEqual({ uso: { usados: 1, limite: 3, restantes: 2 } })
    }
  })

  it('un usuario sin análisis tiene todo el cupo', async () => {
    const { manejar } = montar({ limiteDiario: 5 })

    const respuesta = await manejar(peticion(undefined, { metodo: 'GET', url: URL_USO }))

    expect(await respuesta.json()).toEqual({ uso: { usados: 0, limite: 5, restantes: 5 } })
  })

  it('sin token válido responde 401', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(
      peticion(undefined, { metodo: 'GET', url: URL_USO, token: 'malo' }),
    )

    expect(respuesta.status).toBe(401)
    expect(await codigo(respuesta)).toBe('no_autorizado')
  })
})

describe('CORS y rutas', () => {
  it('responde al preflight del origen de la app', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(peticion(undefined, { metodo: 'OPTIONS' }))

    expect(respuesta.status).toBe(204)
    expect(respuesta.headers.get('access-control-allow-origin')).toBe(APP)
    expect(respuesta.headers.get('access-control-allow-headers')).toContain('authorization')
    expect(respuesta.headers.get('vary')).toBe('Origin')
  })

  it('rechaza con 403 otros orígenes, también en el preflight', async () => {
    const { manejar, ia } = montar()

    for (const metodo of ['OPTIONS', 'POST']) {
      const respuesta = await manejar(
        peticion(undefined, { metodo, origen: 'https://malo.example' }),
      )
      expect(respuesta.status).toBe(403)
      expect(respuesta.headers.get('access-control-allow-origin')).toBeNull()
    }
    expect(ia.analizarTexto).not.toHaveBeenCalled()
  })

  it('acepta peticiones sin Origin (no vienen de un navegador) sin cabeceras CORS', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(peticion(undefined, { origen: '' }))

    expect(respuesta.status).toBe(200)
    expect(respuesta.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('otros métodos dan 405 y otras rutas 404', async () => {
    const { manejar } = montar()

    const get = await manejar(peticion(undefined, { metodo: 'GET' }))
    expect(get.status).toBe(405)
    expect(get.headers.get('allow')).toBe('POST, OPTIONS')
    const post = await manejar(peticion(undefined, { url: URL_USO }))
    expect(post.status).toBe(405)
    expect(post.headers.get('allow')).toBe('GET, OPTIONS')
    const otra = await manejar(peticion(undefined, { url: 'https://x.workers.dev/otra' }))
    expect(otra.status).toBe(404)
  })

  it('GET /salud responde sin autenticación', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(new Request('https://x.workers.dev/salud'))

    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toEqual({ ok: true })
  })

  it('un error inesperado da 500 sin detalles', async () => {
    const { manejar } = montar({ verificarToken: () => Promise.reject(new Error('JWKS caído')) })

    const respuesta = await manejar(peticion())

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({ error: { codigo: 'error_interno' } })
  })
})

describe('/copia', () => {
  const URL_COPIA = 'https://miga-api.ejemplo.workers.dev/copia'
  const DATOS = {
    version: 1,
    comidas: [{ id: 'a', plato: 'Tortilla de patatas 🥔' }],
    extra: 'x'.repeat(40),
  }

  function pedir(
    metodo: string,
    { cuerpo, token = 'token-google' }: { cuerpo?: string; token?: string } = {},
  ) {
    const cabeceras = new Headers({ origin: APP, authorization: `Bearer ${token}` })
    if (cuerpo !== undefined) cabeceras.set('content-type', 'application/json')
    return new Request(URL_COPIA, {
      method: metodo,
      headers: cabeceras,
      ...(cuerpo !== undefined ? { body: cuerpo } : {}),
    })
  }

  it('sin copia, GET devuelve null', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(pedir('GET'))

    expect(respuesta.status).toBe(200)
    expect(await respuesta.json()).toEqual({ copia: null })
  })

  it('guarda la copia en varias partes y la devuelve igual', async () => {
    const { manejar } = montar()
    const cuerpo = JSON.stringify(DATOS)

    const guardada = await manejar(pedir('PUT', { cuerpo }))
    expect(guardada.status).toBe(200)
    const info = (await guardada.json()) as { actualizada: string; bytes: number }
    expect(info.actualizada).toBe('2026-12-19T12:00:00.000Z')
    expect(info.bytes).toBe(new TextEncoder().encode(cuerpo).length)

    const leida = await manejar(pedir('GET'))
    expect(leida.headers.get('access-control-allow-origin')).toBe(APP)
    expect(await leida.json()).toEqual({ copia: { ...info, datos: DATOS } })
  })

  it('una copia nueva sustituye a la anterior, también si tiene menos partes', async () => {
    const { manejar } = montar()
    await manejar(pedir('PUT', { cuerpo: JSON.stringify(DATOS) }))

    await manejar(pedir('PUT', { cuerpo: '{"version":2}' }))

    const leida = (await (await manejar(pedir('GET'))).json()) as { copia: { datos: unknown } }
    expect(leida.copia.datos).toEqual({ version: 2 })
  })

  it('cada cuenta ve solo su copia', async () => {
    const { manejar } = montar()
    await manejar(pedir('PUT', { cuerpo: JSON.stringify(DATOS) }))

    const deLuis = await manejar(pedir('GET', { token: 'token-google-luis' }))

    expect(await deLuis.json()).toEqual({ copia: null })
  })

  it('DELETE borra la copia', async () => {
    const { manejar } = montar()
    await manejar(pedir('PUT', { cuerpo: JSON.stringify(DATOS) }))

    expect((await manejar(pedir('DELETE'))).status).toBe(200)

    expect(await (await manejar(pedir('GET'))).json()).toEqual({ copia: null })
  })

  it('una sesión anónima no tiene copia (403) y sin token es 401', async () => {
    const { manejar } = montar()

    const anonima = await manejar(pedir('PUT', { cuerpo: '{"version":1}', token: 'token-bueno' }))
    expect(anonima.status).toBe(403)
    expect(await codigo(anonima)).toBe('cuenta_necesaria')
    expect((await manejar(pedir('GET', { token: 'malo' }))).status).toBe(401)
  })

  it('rechaza cuerpos que no son un objeto con version', async () => {
    const { manejar } = montar()

    for (const cuerpo of [
      'no es json',
      '[1,2]',
      '{"comidas":[]}',
      '{"version":"1"}',
      '{"version":0}',
    ]) {
      const respuesta = await manejar(pedir('PUT', { cuerpo }))
      expect(respuesta.status).toBe(400)
    }
    expect(await (await manejar(pedir('GET'))).json()).toEqual({ copia: null })
  })

  it('rechaza una copia demasiado grande con 413', async () => {
    const { manejar } = montar()
    const cuerpo = JSON.stringify({ version: 1, relleno: 'x'.repeat(8 * 1024 * 1024) })

    const respuesta = await manejar(pedir('PUT', { cuerpo }))

    expect(respuesta.status).toBe(413)
    expect(await codigo(respuesta)).toBe('copia_demasiado_grande')
  })

  it('otros métodos dan 405', async () => {
    const { manejar } = montar()

    const respuesta = await manejar(pedir('POST', { cuerpo: '{"version":1}' }))

    expect(respuesta.status).toBe(405)
    expect(respuesta.headers.get('allow')).toBe('GET, PUT, DELETE, OPTIONS')
  })
})
