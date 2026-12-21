import { describe, expect, it, vi } from 'vitest'
import { atenderAtras, registrarAtras } from './atras.ts'

describe('atrás de Android', () => {
  it('sin nada abierto no lo atiende nadie', () => {
    expect(atenderAtras()).toBe(false)
  })

  it('cierra lo último que se abrió y deja de atenderlo al quitarlo', () => {
    const primero = vi.fn()
    const segundo = vi.fn()
    const quitarPrimero = registrarAtras(primero)
    const quitarSegundo = registrarAtras(segundo)

    expect(atenderAtras()).toBe(true)
    expect(segundo).toHaveBeenCalledOnce()
    expect(primero).not.toHaveBeenCalled()

    quitarSegundo()
    expect(atenderAtras()).toBe(true)
    expect(primero).toHaveBeenCalledOnce()

    quitarPrimero()
    expect(atenderAtras()).toBe(false)
  })
})
