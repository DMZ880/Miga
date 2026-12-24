import { describe, expect, it } from 'vitest'
import { kcalDesdeMacros } from '../src/analisis/energia.ts'

describe('kcalDesdeMacros', () => {
  it('aplica 4 kcal/g a proteínas y carbohidratos y 9 kcal/g a grasas', () => {
    expect(kcalDesdeMacros({ proteinas: 10, carbohidratos: 0, grasas: 0 })).toBe(40)
    expect(kcalDesdeMacros({ proteinas: 0, carbohidratos: 10, grasas: 0 })).toBe(40)
    expect(kcalDesdeMacros({ proteinas: 0, carbohidratos: 0, grasas: 10 })).toBe(90)
  })

  it('suma los tres macronutrientes y redondea al entero', () => {
    // 31·4 + 45.5·4 + 7.3·9 = 124 + 182 + 65.7 = 371.7
    expect(kcalDesdeMacros({ proteinas: 31, carbohidratos: 45.5, grasas: 7.3 })).toBe(372)
  })

  it('devuelve 0 sin macronutrientes', () => {
    expect(kcalDesdeMacros({ proteinas: 0, carbohidratos: 0, grasas: 0 })).toBe(0)
  })

  it('rechaza cantidades negativas o no numéricas', () => {
    expect(() => kcalDesdeMacros({ proteinas: -1, carbohidratos: 0, grasas: 0 })).toThrow(
      RangeError,
    )
    expect(() => kcalDesdeMacros({ proteinas: 0, carbohidratos: Number.NaN, grasas: 0 })).toThrow(
      /carbohidratos/,
    )
    expect(() =>
      kcalDesdeMacros({ proteinas: 0, carbohidratos: 0, grasas: Number.POSITIVE_INFINITY }),
    ).toThrow(RangeError)
  })
})
