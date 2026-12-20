import { describe, expect, it } from 'vitest'
import {
  ajustarAlLimite,
  datosValidos,
  KCAL_BASE,
  LIMITE_KCAL,
  LIMITE_PROTEINA,
  metabolismoBasal,
  objetivosMacros,
  perfilInicial,
  PROTEINA_BASE,
  sugerirKcal,
  sugerirProteina,
  type DatosCorporales,
} from './objetivos.ts'

const ANA: DatosCorporales = {
  sexo: 'mujer',
  edad: 30,
  pesoKg: 60,
  alturaCm: 165,
  actividad: 'moderada',
}

describe('sugerencia de kcal', () => {
  it('sin datos corporales usa la base de cada objetivo', () => {
    expect(sugerirKcal('perder')).toBe(1800)
    expect(sugerirKcal('mantener')).toBe(2100)
    expect(sugerirKcal('ganar')).toBe(2400)
  })

  it('calcula el metabolismo basal con Mifflin-St Jeor', () => {
    // 10·60 + 6,25·165 − 5·30 − 161 = 1320,25
    expect(metabolismoBasal(ANA)).toBeCloseTo(1320.25)
    expect(metabolismoBasal({ ...ANA, sexo: 'hombre' })).toBeCloseTo(1486.25)
  })

  it('con datos ajusta el gasto al objetivo y redondea a 50 kcal', () => {
    // gasto = 1320,25 · 1,55 = 2046,4
    expect(sugerirKcal('mantener', ANA)).toBe(2050)
    expect(sugerirKcal('perder', ANA)).toBe(1750) // · 0,85 = 1739
    expect(sugerirKcal('ganar', ANA)).toBe(2250) // · 1,1 = 2251
  })

  it('nunca sugiere menos de 1200 ni más de 4500 kcal', () => {
    const pequena = {
      ...ANA,
      pesoKg: 35,
      alturaCm: 130,
      edad: 90,
      actividad: 'sedentaria' as const,
    }
    expect(sugerirKcal('perder', pequena)).toBe(LIMITE_KCAL.min)
    const grande = { ...ANA, sexo: 'hombre' as const, pesoKg: 200, alturaCm: 210, edad: 20 }
    expect(sugerirKcal('ganar', { ...grande, actividad: 'muyAlta' })).toBe(LIMITE_KCAL.max)
  })

  it('ignora datos fuera de rango y vuelve a la base', () => {
    expect(datosValidos({ ...ANA, edad: 5 })).toBe(false)
    expect(datosValidos({ ...ANA, pesoKg: Number.NaN })).toBe(false)
    expect(sugerirKcal('mantener', { ...ANA, alturaCm: 400 })).toBe(KCAL_BASE.mantener)
  })
})

describe('sugerencia de proteína', () => {
  it('sin peso usa la base y con peso entre 1,6 y 2 g por kilo', () => {
    expect(sugerirProteina('perder')).toBe(PROTEINA_BASE)
    expect(sugerirProteina('mantener', ANA)).toBe(95) // 96 → múltiplo de 5
    expect(sugerirProteina('perder', ANA)).toBe(120)
    expect(sugerirProteina('ganar', ANA)).toBe(110) // 108
  })
})

describe('ajustarAlLimite', () => {
  it('redondea al paso y limita al rango', () => {
    expect(ajustarAlLimite(2123, LIMITE_KCAL)).toBe(2100)
    expect(ajustarAlLimite(1000, LIMITE_KCAL)).toBe(1200)
    expect(ajustarAlLimite(301, LIMITE_PROTEINA)).toBe(300)
    expect(ajustarAlLimite(Number.NaN, LIMITE_PROTEINA)).toBe(40)
  })
})

describe('objetivosMacros', () => {
  it('reparte las kcal: proteína elegida, 30 % grasas y el resto carbohidratos', () => {
    const macros = objetivosMacros({
      ...perfilInicial(),
      kcalObjetivo: 2100,
      proteinaObjetivo: 140,
    })
    expect(macros).toEqual({ proteinas: 140, grasas: 70, carbohidratos: 228 })
    // 140·4 + 228·4 + 70·9 = 2102 ≈ 2100
  })

  it('no da carbohidratos negativos con mucha proteína', () => {
    const macros = objetivosMacros({
      ...perfilInicial(),
      kcalObjetivo: 1200,
      proteinaObjetivo: 300,
    })
    expect(macros.carbohidratos).toBe(0)
  })
})
