import { describe, expect, it } from 'vitest'
import { IMAGEN_MAX_BYTES } from '../../worker/src/analisis/contrato.ts'
import { BYTES_OBJETIVO, bytesDeBase64, LADO_MAX, medidasReducidas } from './imagen.ts'

describe('medidasReducidas', () => {
  it('reduce una foto de 12 MP a 1280 px de lado mayor manteniendo la proporción', () => {
    expect(medidasReducidas(4000, 3000, LADO_MAX)).toEqual({ ancho: 1280, alto: 960 })
    expect(medidasReducidas(3000, 4000, LADO_MAX)).toEqual({ ancho: 960, alto: 1280 })
  })

  it('no agranda una foto pequeña', () => {
    expect(medidasReducidas(800, 600, LADO_MAX)).toEqual({ ancho: 800, alto: 600 })
  })

  it('nunca deja un lado a 0 y rechaza imágenes sin medidas', () => {
    expect(medidasReducidas(10_000, 3, 160)).toEqual({ ancho: 160, alto: 1 })
    expect(() => medidasReducidas(0, 100, 160)).toThrow(RangeError)
  })
})

describe('tamaño de la foto', () => {
  it('cuenta los bytes reales de un base64', () => {
    expect(bytesDeBase64(btoa('abc'))).toBe(3)
    expect(bytesDeBase64(btoa('abcd'))).toBe(4)
    expect(bytesDeBase64(btoa('abcde'))).toBe(5)
  })

  it('el objetivo deja margen bajo el límite del Worker', () => {
    expect(BYTES_OBJETIVO).toBeLessThan(IMAGEN_MAX_BYTES)
  })
})
