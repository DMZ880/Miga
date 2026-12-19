import { describe, expect, it } from 'vitest'
import { contraste, luminancia } from './contraste.ts'

describe('contraste', () => {
  it('da 21:1 entre negro y blanco y 1:1 entre colores iguales', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contraste('#A8401B', '#A8401B')).toBe(1)
  })

  it('no depende del orden de los colores', () => {
    expect(contraste('#2B1D14', '#FBF6EE')).toBe(contraste('#FBF6EE', '#2B1D14'))
  })

  it('rechaza colores que no son #RRGGBB', () => {
    expect(() => luminancia('rojo')).toThrow(RangeError)
    expect(() => luminancia('#FFF')).toThrow(RangeError)
  })
})
