import { describe, expect, it } from 'vitest'
import { comprobarCoherencia } from '../src/analisis/coherencia.ts'
import type { Alimento } from '../src/analisis/contrato.ts'

function alimento(cambios: Partial<Alimento>): Alimento {
  return {
    nombre: 'Conejo',
    cantidad: '1 ración',
    gramos: 150,
    kcal: 296,
    proteinas: 43.7,
    carbohidratos: 0,
    grasas: 12.2,
    fibra: 0,
    azucares: 0,
    ...cambios,
  }
}

const nada = { proteinas: 0, carbohidratos: 0, grasas: 0 }

describe('comprobarCoherencia', () => {
  it.each([
    ['conejo', {}],
    ['aceite', { ...nada, gramos: 10, kcal: 88, grasas: 10 }],
    ['café solo', { ...nada, gramos: 50, kcal: 1 }],
    [
      'aguacate',
      { gramos: 100, kcal: 160, proteinas: 2, carbohidratos: 8.5, grasas: 14.7, fibra: 6.7 },
    ],
    [
      'salvado, casi todo fibra',
      { gramos: 100, kcal: 216, proteinas: 15.6, carbohidratos: 64.5, grasas: 4.3, fibra: 42.8 },
    ],
    ['cerveza', { ...nada, gramos: 330, kcal: 142, proteinas: 1.5, carbohidratos: 11.7 }],
    ['vino', { ...nada, gramos: 150, kcal: 125, proteinas: 0.1, carbohidratos: 3.8 }],
    ['ginebra', { ...nada, gramos: 50, kcal: 116 }],
  ])('deja igual %s', (_nombre, cambios) => {
    const original = alimento(cambios)
    expect(comprobarCoherencia(original)).toBe(original)
  })

  it.each([
    ['demasiadas', 900],
    ['imposibles para ese peso', 5000],
    ['muy pocas', 90],
  ])('con kcal %s las recalcula con los macros y lo marca', (_caso, kcal) => {
    // 43,7·4 + 12,2·9 = 284,6
    expect(comprobarCoherencia(alimento({ kcal }))).toEqual(alimento({ kcal: 285, revisar: true }))
  })

  it.each([
    [
      'más macros que peso',
      { gramos: 100, kcal: 830, proteinas: 90, carbohidratos: 50, grasas: 30 },
    ],
    ['más azúcares que carbohidratos', { azucares: 40 }],
    ['kcal sin peso', { ...nada, gramos: 0, kcal: 120 }],
    ['kcal sin macros que las expliquen', { ...nada, gramos: 10, kcal: 88 }],
  ])('con %s lo marca sin inventar otras cifras', (_caso, cambios) => {
    expect(comprobarCoherencia(alimento(cambios))).toEqual(alimento({ ...cambios, revisar: true }))
  })
})
