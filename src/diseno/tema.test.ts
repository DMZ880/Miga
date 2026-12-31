import { SystemBarsStyle } from '@capacitor/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aplicarTema, cambiarTema, leerTema, oscurecerBarras } from './tema.ts'

const { barras, ventana, oscurecer } = vi.hoisted(() => ({
  barras: vi.fn(),
  ventana: vi.fn(),
  oscurecer: vi.fn(),
}))
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  SystemBars: { setStyle: barras },
  registerPlugin: () => ({ elegir: ventana, oscurecer }),
}))

describe('tema elegido', () => {
  let guardado: Map<string, string>
  let dataset: Record<string, string>

  beforeEach(() => {
    guardado = new Map()
    dataset = {}
    barras.mockReset().mockResolvedValue(undefined)
    ventana.mockReset().mockResolvedValue(undefined)
    oscurecer.mockReset().mockResolvedValue(undefined)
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
    expect(ventana).toHaveBeenLastCalledWith({ modo: 'sistema' })
  })

  it.each([
    ['claro', SystemBarsStyle.Light],
    ['oscuro', SystemBarsStyle.Dark],
  ] as const)('%s se fuerza, se recuerda y cambia las barras', (tema, style) => {
    cambiarTema(tema)
    expect(dataset.tema).toBe(tema)
    expect(leerTema()).toBe(tema)
    expect(barras).toHaveBeenLastCalledWith({ style })
    expect(ventana).toHaveBeenLastCalledWith({ modo: tema })
  })

  it('volver a automático deja de forzarlo', () => {
    cambiarTema('oscuro')
    cambiarTema('sistema')
    expect(dataset).toEqual({})
    expect(leerTema()).toBe('sistema')
  })

  it('la cámara oscurece las barras sin cambiar el modo, y al salir las repone', () => {
    cambiarTema('claro')
    ventana.mockClear()
    const reponer = oscurecerBarras()
    expect(barras).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Dark })
    expect(oscurecer).toHaveBeenCalledOnce()
    reponer()
    expect(barras).toHaveBeenLastCalledWith({ style: SystemBarsStyle.Light })
    expect(ventana).not.toHaveBeenCalled()
    expect(leerTema()).toBe('claro')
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
