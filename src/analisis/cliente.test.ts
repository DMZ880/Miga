import { describe, expect, it, vi } from 'vitest'
import type { RespuestaAnalisis } from '../../worker/src/analisis/contrato.ts'
import { analizarTexto, type OpcionesCliente } from './cliente.ts'

const DATOS: RespuestaAnalisis = {
  analisis: { alimentos: [], confianza: 'baja' },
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
})
