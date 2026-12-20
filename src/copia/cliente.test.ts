import { describe, expect, it, vi } from 'vitest'
import { bajarCopia, borrarCopia, subirCopia, type OpcionesCopia } from './cliente.ts'
import { prepararCopia } from './datos.ts'

function opciones(...respuestas: (Response | Error)[]) {
  const fetch = vi.fn<typeof globalThis.fetch>()
  for (const r of respuestas) {
    fetch.mockImplementationOnce(() =>
      r instanceof Error ? Promise.reject(r) : Promise.resolve(r),
    )
  }
  const obtenerToken = vi.fn<OpcionesCopia['obtenerToken']>((forzar) =>
    Promise.resolve(forzar ? 'nuevo' : 'viejo'),
  )
  return { urlWorker: 'https://worker.example', obtenerToken, fetch }
}

const DATOS = prepararCopia(
  { perfil: undefined, comidas: [], favoritos: [], recientes: [] },
  new Date(0),
)

describe('cliente de la copia', () => {
  it('sube la copia con PUT y devuelve cuándo se guardó', async () => {
    const o = opciones(Response.json({ actualizada: '2026-12-20T10:00:00.000Z', bytes: 90 }))

    await expect(subirCopia(DATOS, o)).resolves.toEqual({
      ok: true,
      valor: { actualizada: '2026-12-20T10:00:00.000Z', bytes: 90 },
    })
    const [url, init] = o.fetch.mock.calls[0] ?? []
    expect(url).toBe('https://worker.example/copia')
    expect(init?.method).toBe('PUT')
    expect(JSON.parse(init?.body as string)).toEqual(DATOS)
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer viejo')
  })

  it('baja la copia o null si no hay', async () => {
    const copia = { actualizada: '2026-12-20T10:00:00.000Z', bytes: 9, datos: { version: 1 } }
    await expect(bajarCopia(opciones(Response.json({ copia })))).resolves.toEqual({
      ok: true,
      valor: copia,
    })
    await expect(bajarCopia(opciones(Response.json({ copia: null })))).resolves.toEqual({
      ok: true,
      valor: null,
    })
  })

  it('ante un 401 reintenta con un token nuevo', async () => {
    const o = opciones(new Response(null, { status: 401 }), Response.json({ ok: true }))

    await expect(borrarCopia(o)).resolves.toEqual({ ok: true, valor: null })
    expect(o.obtenerToken).toHaveBeenLastCalledWith(true)
    expect(o.fetch.mock.calls[1]?.[1]?.method).toBe('DELETE')
  })

  it('traduce los errores', async () => {
    const error = (r: Response | Error) => bajarCopia(opciones(r, r))
    await expect(error(new TypeError('sin red'))).resolves.toEqual({ ok: false, error: 'red' })
    await expect(error(new Response(null, { status: 403 }))).resolves.toEqual({
      ok: false,
      error: 'cuenta',
    })
    await expect(error(new Response(null, { status: 401 }))).resolves.toEqual({
      ok: false,
      error: 'sesion',
    })
    await expect(error(new Response(null, { status: 500 }))).resolves.toEqual({
      ok: false,
      error: 'servidor',
    })
    await expect(error(Response.json({ otra: 1 }))).resolves.toEqual({
      ok: false,
      error: 'servidor',
    })
    await expect(subirCopia(DATOS, opciones(new Response(null, { status: 413 })))).resolves.toEqual(
      { ok: false, error: 'grande' },
    )
  })
})
