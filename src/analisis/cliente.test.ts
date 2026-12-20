import { describe, expect, it, vi } from 'vitest'
import type { RespuestaAnalisis } from '../../worker/src/analisis/contrato.ts'
import { analizar, consultarUso, type OpcionesCliente } from './cliente.ts'

const analizarTexto = (texto: string, o: OpcionesCliente) => analizar({ texto }, o)

const DATOS: RespuestaAnalisis = {
  analisis: { plato: '', alimentos: [], confianza: 'baja' },
  total: { kcal: 0, proteinas: 0, carbohidratos: 0, grasas: 0, fibra: 0, azucares: 0 },
  uso: { usados: 1, limite: 20, restantes: 19 },
}

function opciones(...respuestas: (Response | Error)[]) {
  const fetch = vi.fn<typeof globalThis.fetch>()
  for (const r of respuestas) {
    fetch.mockImplementationOnce(() =>
      r instanceof Error ? Promise.reject(r) : Promise.resolve(r),
    )
  }
  const obtenerToken = vi.fn<OpcionesCliente['obtenerToken']>((forzar) =>
    Promise.resolve(forzar ? 'nuevo' : 'viejo'),
  )
  return { urlWorker: 'https://worker.example', obtenerToken, fetch }
}

describe('analizarTexto', () => {
  it('envía el texto con el token y devuelve los datos', async () => {
    const o = opciones(Response.json(DATOS))

    await expect(analizarTexto('pan', o)).resolves.toEqual({ ok: true, datos: DATOS })

    const [url, init] = o.fetch.mock.calls[0] ?? []
    expect(url).toBe('https://worker.example/analizar')
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer viejo')
    expect(init?.body).toBe('{"texto":"pan"}')
  })

  it('ante un 401 reintenta una vez con un token renovado', async () => {
    const o = opciones(
      Response.json({ error: { codigo: 'no_autorizado' } }, { status: 401 }),
      Response.json(DATOS),
    )

    await expect(analizarTexto('pan', o)).resolves.toEqual({ ok: true, datos: DATOS })
    expect(o.obtenerToken).toHaveBeenLastCalledWith(true)
    expect(o.fetch).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['limite_diario', 429, 'limite_diario'],
    ['ia_saturada', 503, 'ia_saturada'],
    ['error_interno', 500, 'desconocido'],
    ['codigo_inventado', 500, 'respuesta_no_valida'],
  ])('traduce el error %s del Worker', async (codigo, estado, esperado) => {
    const o = opciones(Response.json({ error: { codigo } }, { status: estado }))
    await expect(analizarTexto('pan', o)).resolves.toEqual({ ok: false, error: esperado })
  })

  it('distingue un fallo de red de un fallo de sesión', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    await expect(analizarTexto('pan', opciones(new TypeError('offline')))).resolves.toEqual({
      ok: false,
      error: 'red',
    })

    const sinSesion = opciones()
    sinSesion.obtenerToken.mockRejectedValue(new Error('auth/network-request-failed'))
    await expect(analizarTexto('pan', sinSesion)).resolves.toEqual({ ok: false, error: 'sesion' })
    expect(sinSesion.fetch).not.toHaveBeenCalled()
  })

  it('rechaza respuestas que no son JSON o no tienen la forma esperada', async () => {
    await expect(analizarTexto('pan', opciones(new Response('<html>')))).resolves.toEqual({
      ok: false,
      error: 'respuesta_no_valida',
    })
    await expect(analizarTexto('pan', opciones(Response.json({ hola: 1 })))).resolves.toEqual({
      ok: false,
      error: 'respuesta_no_valida',
    })
  })

  it('envía la foto como { imagen }', async () => {
    const o = opciones(Response.json(DATOS))
    const imagen = { tipo: 'image/jpeg', datos: '/9j/4AAQ' } as const

    await expect(analizar({ imagen }, o)).resolves.toEqual({ ok: true, datos: DATOS })
    expect(JSON.parse(o.fetch.mock.calls[0]?.[1]?.body as string)).toEqual({ imagen })
  })

  it('con un Worker antiguo sin plato, lo forma con los alimentos', async () => {
    const alimento = {
      nombre: 'Pan',
      cantidad: '1 rebanada',
      gramos: 40,
      kcal: 100,
      proteinas: 3,
      carbohidratos: 20,
      grasas: 1,
      fibra: 1,
      azucares: 1,
    }
    const antiguo = { ...DATOS, analisis: { alimentos: [alimento], confianza: 'alta' } }

    const resultado = await analizarTexto('pan', opciones(Response.json(antiguo)))

    expect(resultado.ok && resultado.datos.analisis.plato).toBe('Pan')
  })

  it('al cancelar o pasar el tiempo máximo devuelve un fallo de red sin registrarlo', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_url, init) =>
        new Promise((_resolver, rechazar) => {
          const abortar = () => {
            rechazar(new DOMException('abortado', 'AbortError'))
          }
          if (init?.signal?.aborted) abortar()
          init?.signal?.addEventListener('abort', abortar)
        }),
    )
    const base = { urlWorker: 'https://w', obtenerToken: () => Promise.resolve('t'), fetch }

    const control = new AbortController()
    const cancelado = analizarTexto('pan', { ...base, signal: control.signal })
    control.abort()
    await expect(cancelado).resolves.toEqual({ ok: false, error: 'red' })

    await expect(analizarTexto('pan', { ...base, tiempoMaximoMs: 5 })).resolves.toEqual({
      ok: false,
      error: 'red',
    })
    expect(error).not.toHaveBeenCalled()
  })
})

describe('consultarUso', () => {
  const USO = { usados: 3, limite: 20, restantes: 17 }

  it('pide GET /uso con el token y devuelve el uso', async () => {
    const o = opciones(Response.json({ uso: USO }))

    await expect(consultarUso(o)).resolves.toEqual(USO)

    const [url, init] = o.fetch.mock.calls[0] ?? []
    expect(url).toBe('https://worker.example/uso')
    expect(init?.method).toBeUndefined()
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer viejo')
  })

  it('ante un 401 reintenta una vez con un token renovado', async () => {
    const o = opciones(
      Response.json({ error: { codigo: 'no_autorizado' } }, { status: 401 }),
      Response.json({ uso: USO }),
    )

    await expect(consultarUso(o)).resolves.toEqual(USO)
    expect(o.obtenerToken).toHaveBeenLastCalledWith(true)
  })

  it('sin conexión, con un Worker antiguo o con una respuesta rara devuelve null', async () => {
    await expect(consultarUso(opciones(new TypeError('sin red')))).resolves.toBeNull()
    const antiguo = Response.json({ error: { codigo: 'no_encontrado' } }, { status: 404 })
    await expect(consultarUso(opciones(antiguo))).resolves.toBeNull()
    await expect(
      consultarUso(opciones(Response.json({ uso: { usados: 'x' } }))),
    ).resolves.toBeNull()
  })
})
