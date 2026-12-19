import { describe, expect, it, vi } from 'vitest'
import type { Analisis, RespuestaAnalisis, RespuestaError } from '../src/analisis/contrato.ts'
import { crearManejador, type Dependencias } from '../src/app.ts'
import { TokenNoValidoError } from '../src/auth/firebase.ts'
import { IANoDisponibleError, IASaturadaError, type ProveedorIA } from '../src/ia/proveedor.ts'
import { LimiteDiario } from '../src/limite/limite-diario.ts'
import { D1EnMemoria } from './d1-node.ts'

const APP = 'https://localhost'
const URL_ANALIZAR = 'https://miga-api.ejemplo.workers.dev/analizar'
const ANALISIS: Analisis = {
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
  const ia = { analizarTexto: vi.fn<ProveedorIA['analizarTexto']>(() => Promise.resolve(ANALISIS)) }
  const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), limiteDiario)
  const deps: Dependencias = {
    verificarToken: (token) =>
      token === 'token-bueno'
        ? Promise.resolve({ uid: 'ana', proveedor: 'anonymous' })
        : Promise.reject(new TokenNoValidoError('malo')),
    limite,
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
    const ia = { analizarTexto: vi.fn(() => Promise.reject(fallo())) }
    const { manejar, limite, deps } = montar({ ia })

    const respuesta = await manejar(peticion())

    expect(respuesta.status).toBe(estado)
    expect(await codigo(respuesta)).toBe(cod)
    expect((await limite.consultar('ana', '2026-12-19')).usados).toBe(0)
    expect(deps.registrarError).toHaveBeenCalled()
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

    expect((await manejar(peticion(undefined, { metodo: 'GET' }))).status).toBe(405)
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
