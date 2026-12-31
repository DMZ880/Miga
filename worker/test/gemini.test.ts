import { describe, expect, it, vi } from 'vitest'
import { ProveedorGemini, textoDeInteraccion, URL_INTERACCIONES } from '../src/ia/gemini.ts'
import {
  IANoDisponibleError,
  IASaturadaError,
  INSTRUCCIONES_NUTRICION,
  PETICION_FOTO,
} from '../src/ia/proveedor.ts'

const ANALISIS = {
  plato: 'Tostada con tomate',
  alimentos: [
    {
      nombre: 'Tostada con tomate',
      cantidad: '1 rebanada',
      gramos: 80,
      kcal: 190,
      proteinas: 5,
      carbohidratos: 30,
      grasas: 5.5,
      fibra: 2.5,
      azucares: 3,
    },
  ],
  confianza: 'media',
}

/** Respuesta de la Interactions API con un texto de salida. */
function interaccion(texto: string, status = 'completed') {
  return {
    id: 'v1_prueba',
    status,
    steps: [
      { type: 'thought', content: [] },
      { type: 'model_output', content: [{ type: 'text', text: texto }] },
    ],
  }
}

function proveedorCon(respuesta: Response | Error) {
  const fetch = vi.fn<typeof globalThis.fetch>(() =>
    respuesta instanceof Error ? Promise.reject(respuesta) : Promise.resolve(respuesta),
  )
  return {
    fetch,
    proveedor: new ProveedorGemini({ claveApi: 'clave-falsa', modelo: 'modelo-x', fetch }),
  }
}

describe('ProveedorGemini', () => {
  it('envía el modelo, la descripción y el esquema, y devuelve el análisis validado', async () => {
    const { fetch, proveedor } = proveedorCon(Response.json(interaccion(JSON.stringify(ANALISIS))))

    await expect(proveedor.analizarTexto('una tostada con tomate')).resolves.toEqual(ANALISIS)

    expect(fetch).toHaveBeenCalledOnce()
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toBe(URL_INTERACCIONES)
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('clave-falsa')
    const cuerpo = JSON.parse(init?.body as string) as Record<string, unknown>
    expect(cuerpo).toMatchObject({
      model: 'modelo-x',
      system_instruction: INSTRUCCIONES_NUTRICION,
      input: 'una tostada con tomate',
      store: false,
      response_format: { type: 'text', mime_type: 'application/json' },
    })
  })

  it('envía la foto en base64 junto a la petición de texto', async () => {
    const { fetch, proveedor } = proveedorCon(Response.json(interaccion(JSON.stringify(ANALISIS))))

    await expect(
      proveedor.analizarImagen({ tipo: 'image/jpeg', datos: '/9j/4AAQ' }),
    ).resolves.toEqual(ANALISIS)

    const cuerpo = JSON.parse(fetch.mock.calls[0]?.[1]?.body as string) as Record<string, unknown>
    expect(cuerpo).toMatchObject({
      model: 'modelo-x',
      store: false,
      input: [
        { type: 'text', text: PETICION_FOTO },
        { type: 'image', mime_type: 'image/jpeg', data: '/9j/4AAQ' },
      ],
    })
  })

  it('añade la nota de la persona a la petición de la foto', async () => {
    const { fetch, proveedor } = proveedorCon(Response.json(interaccion(JSON.stringify(ANALISIS))))

    await proveedor.analizarImagen({ tipo: 'image/jpeg', datos: '/9j/4AAQ' }, 'con 20 g de aceite')

    const cuerpo = JSON.parse(fetch.mock.calls[0]?.[1]?.body as string) as {
      input: { text?: string }[]
    }
    expect(cuerpo.input[0]?.text).toContain(PETICION_FOTO)
    expect(cuerpo.input[0]?.text).toContain('«con 20 g de aceite»')
  })

  it('la clave no viaja en la URL', async () => {
    const { fetch, proveedor } = proveedorCon(Response.json(interaccion(JSON.stringify(ANALISIS))))
    await proveedor.analizarTexto('pan')
    expect(fetch.mock.calls[0]?.[0] as string).not.toContain('clave-falsa')
  })

  it.each([429, 503])('convierte un %i en IASaturadaError', async (estado) => {
    const { proveedor } = proveedorCon(new Response('{}', { status: estado }))
    await expect(proveedor.analizarTexto('pan')).rejects.toBeInstanceOf(IASaturadaError)
  })

  it.each([
    ['un error HTTP', new Response('{"error":{}}', { status: 400 })],
    ['un fallo de red', new TypeError('fetch failed')],
    ['texto que no es JSON', Response.json(interaccion('no es json'))],
    ['JSON fuera de contrato', Response.json(interaccion('{"alimentos":"pan"}'))],
    ['una interacción no completada', Response.json(interaccion('{}', 'failed'))],
    ['una respuesta sin texto', Response.json({ status: 'completed', steps: [] })],
    ['un cuerpo que no es JSON', new Response('<html>', { status: 200 })],
  ])('convierte %s en IANoDisponibleError', async (_caso, respuesta) => {
    const { proveedor } = proveedorCon(respuesta)
    await expect(proveedor.analizarTexto('pan')).rejects.toBeInstanceOf(IANoDisponibleError)
  })

  it('exige clave y modelo', () => {
    expect(() => new ProveedorGemini({ claveApi: '', modelo: 'm' })).toThrow('clave')
    expect(() => new ProveedorGemini({ claveApi: 'k', modelo: '' })).toThrow('modelo')
  })
})

describe('INSTRUCCIONES_NUTRICION', () => {
  const regla = INSTRUCCIONES_NUTRICION.split('\n').find((linea) => linea.includes('en seco'))

  it('distingue lo que se mide en seco, por el envase, de lo que ya está cocido', () => {
    expect(regla).toMatch(/pasta, arroz, legumbres/i)
    expect(regla).toMatch(/envase \(bolsa, paquete/)
    expect(regla).toMatch(/plato servido/)
  })

  it('pide que el nombre diga si las cifras son en seco o en cocido', () => {
    expect(regla).toMatch(/nombre.*«\(en seco\)».*«\(cocido\)»/)
  })
})

describe('textoDeInteraccion', () => {
  it('junta los textos de todos los pasos model_output', () => {
    expect(
      textoDeInteraccion({
        status: 'completed',
        steps: [
          { type: 'model_output', content: [{ type: 'text', text: '{"a":' }] },
          { type: 'model_output', content: [{ type: 'image' }, { type: 'text', text: '1}' }] },
        ],
      }),
    ).toBe('{"a":1}')
  })
})
