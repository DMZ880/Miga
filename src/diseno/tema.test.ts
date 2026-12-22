import { SystemBarsStyle } from '@capacitor/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aplicarTema, cambiarTema, leerTema } from './tema.ts'

const { barras } = vi.hoisted(() => ({ barras: vi.fn() }))
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  SystemBars: { setStyle: barras },
}))

describe('tema elegido', () => {
  let guardado: Map<string, string>
  let dataset: Record<string, string>

  beforeEach(() => {
    guardado = new Map()
    dataset = {}
    barras.mockReset().mockResolvedValue(undefined)
    vi.stubGlobal('localStorage', {
      getItem: (clave: string) => guardado.get(clave) ?? null,
      setItem: (clave: string, valor: string) => guardado.set(clave, valor),
    })
    vi.stubGlobal('document', { documentElement: { dataset } })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sin elegir nada sigue al sistema', () => {
    expect(leerTema()).toBe('sistema')
    aplicarTema(leerTema())
    expect(dataset).toEqual({})
    expect(barras).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Default })
  })

  it.each([
    ['claro', SystemBarsStyle.Light],
    ['oscuro', SystemBarsStyle.Dark],
  ] as const)('%s se fuerza, se recuerda y cambia las barras', (tema, style) => {
    cambiarTema(tema)
    expect(dataset.tema).toBe(tema)
    expect(leerTema()).toBe(tema)
    expect(barras).toHaveBeenLastCalledWith({ style })
  })

  it('volver a automático deja de forzarlo', () => {
    cambiarTema('oscuro')
    cambiarTema('sistema')
    expect(dataset).toEqual({})
    expect(leerTema()).toBe('sistema')
  })

  it('un valor guardado desconocido o sin almacenamiento cuenta como sistema', () => {
    guardado.set('miga-tema', 'morado')
    expect(leerTema()).toBe('sistema')
    vi.stubGlobal('localStorage', undefined)
    expect(leerTema()).toBe('sistema')
    cambiarTema('oscuro')
    expect(dataset.tema).toBe('oscuro')
  })
})
