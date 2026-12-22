import { describe, expect, it } from 'vitest'
import {
  ajustarAlLimite,
  datosQueFaltan,
  datosValidos,
  gastoDiario,
  imc,
  LIMITE_PROTEINA,
  metabolismoBasal,
  metasDe,
  normalizarPerfil,
  pesoParaProteina,
  sugerir,
  type DatosCorporales,
  type Perfil,
} from './objetivos.ts'

const ANA: DatosCorporales = {
  sexo: 'mujer',
  edad: 30,
  pesoKg: 60,
  alturaCm: 165,
  actividad: 'moderada',
  fuerza: false,
}

/** Hombre con obesidad y mucha actividad: activa el tope del déficit y el peso ajustado. */
const LUIS: DatosCorporales = {
  sexo: 'hombre',
  edad: 30,
  pesoKg: 120,
  alturaCm: 190,
  actividad: 'muyAlta',
  fuerza: true,
}

function calculada(s: ReturnType<typeof sugerir>) {
  if (s.tipo !== 'calculada') throw new Error(`Sin sugerencia: ${s.motivo}`)
  return s
}

describe('gasto diario', () => {
  it('calcula el gasto en reposo con Mifflin-St Jeor', () => {
    // 10·60 + 6,25·165 − 5·30 − 161 = 1320,25
    expect(metabolismoBasal(ANA)).toBeCloseTo(1320.25)
    expect(metabolismoBasal({ ...ANA, sexo: 'hombre' })).toBeCloseTo(1486.25)
  })

  it('multiplica por el extremo bajo de cada tramo de actividad de la FAO', () => {
    expect(gastoDiario({ ...ANA, actividad: 'sedentaria' })).toBeCloseTo(1320.25 * 1.4)
    expect(gastoDiario({ ...ANA, actividad: 'ligera' })).toBeCloseTo(1320.25 * 1.55)
    expect(gastoDiario(ANA)).toBeCloseTo(1320.25 * 1.7)
    expect(gastoDiario({ ...ANA, actividad: 'alta' })).toBeCloseTo(1320.25 * 1.85)
    expect(gastoDiario({ ...ANA, actividad: 'muyAlta' })).toBeCloseTo(1320.25 * 2)
  })
})

describe('sugerencia de kcal', () => {
  it('mantener usa el gasto redondeado a 50 kcal', () => {
    // 1320,25 · 1,7 = 2244,4
    expect(calculada(sugerir('mantener', ANA)).kcal).toBe(2250)
  })

  it('perder resta un 15 %', () => {
    // 2244,4 − 336,7 = 1907,8
    expect(calculada(sugerir('perder', ANA)).kcal).toBe(1900)
  })

  it('perder nunca resta más de 500 kcal', () => {
    // gasto 2242,5 · 2 = 4485; el 15 % serían 673 → se restan 500
    expect(calculada(sugerir('perder', LUIS)).kcal).toBe(4000)
  })

  it('ganar suma un 5 % solo si se entrena fuerza', () => {
    // 2244,4 · 1,05 = 2356,6
    expect(calculada(sugerir('ganar', { ...ANA, fuerza: true })).kcal).toBe(2350)
    const sinFuerza = calculada(sugerir('ganar', ANA))
    expect(sinFuerza.kcal).toBe(2250)
    expect(sinFuerza.avisos).toContain('ganarSinFuerza')
  })

  it('el ejemplo de docs/calculos.md con los factores adoptados', () => {
    // Mujer de 40 años, 80 kg, 170 cm, ligera: 1501,5 · 1,55 = 2327,3; −15 % = 1978,2
    const datos: DatosCorporales = {
      ...ANA,
      edad: 40,
      pesoKg: 80,
      alturaCm: 170,
      actividad: 'ligera',
    }
    expect(calculada(sugerir('perder', datos)).kcal).toBe(2000)
  })
})

describe('sin objetivo', () => {
  it('sin datos o con datos fuera de rango', () => {
    expect(sugerir('mantener', undefined)).toEqual({ tipo: 'ninguna', motivo: 'faltanDatos' })
    expect(datosValidos({ ...ANA, edad: 5 })).toBe(false)
    expect(datosValidos({ ...ANA, pesoKg: Number.NaN })).toBe(false)
    expect(sugerir('mantener', { ...ANA, alturaCm: 300 })).toEqual({
      tipo: 'ninguna',
      motivo: 'faltanDatos',
    })
  })

  it('con alguna situación que debe pautar un profesional', () => {
    const sinObjetivo = { tipo: 'ninguna', motivo: 'situacion' }
    expect(sugerir('perder', ANA, ['embarazo'])).toEqual(sinObjetivo)
    // Aunque falten datos: no se piden si no se van a usar
    expect(sugerir('perder', undefined, ['tca'])).toEqual(sinObjetivo)
  })

  it('en menores de 18 años', () => {
    expect(sugerir('mantener', { ...ANA, edad: 16 })).toEqual({ tipo: 'ninguna', motivo: 'menor' })
  })

  it('con bajo peso (IMC < 18,5)', () => {
    expect(sugerir('mantener', { ...ANA, pesoKg: 50, alturaCm: 170 })).toEqual({
      tipo: 'ninguna',
      motivo: 'bajoPeso',
    })
  })

  it('si queda por debajo del suelo por sexo o por encima de 4500 kcal', () => {
    // Mujer de 70 años, 45 kg, 150 cm, sedentaria: 876,5 · 1,4 = 1227; −15 % = 1043 < 1200
    const pequena: DatosCorporales = {
      ...ANA,
      edad: 70,
      pesoKg: 45,
      alturaCm: 150,
      actividad: 'sedentaria',
    }
    expect(sugerir('perder', pequena)).toEqual({ tipo: 'ninguna', motivo: 'fueraDeRango' })
    // 4485 · 1,05 = 4709 > 4500
    expect(sugerir('ganar', LUIS)).toEqual({ tipo: 'ninguna', motivo: 'fueraDeRango' })
  })
})

describe('proteína', () => {
  it('depende del objetivo y de si se entrena fuerza', () => {
    expect(calculada(sugerir('mantener', ANA)).proteina).toBe(60) // 1 g/kg
    expect(calculada(sugerir('mantener', { ...ANA, fuerza: true })).proteina).toBe(95) // 1,6
    expect(calculada(sugerir('perder', ANA)).proteina).toBe(85) // 1,4 · 60 = 84
    expect(calculada(sugerir('ganar', { ...ANA, fuerza: true })).proteina).toBe(95)
  })

  it('con obesidad usa el peso ajustado y lo avisa', () => {
    // IMC 33,2; referencia 25 · 1,9² = 90,25; ajustado 90,25 + 0,33 · 29,75 = 100,07
    expect(imc(LUIS)).toBeCloseTo(33.24, 2)
    expect(pesoParaProteina(LUIS)).toBeCloseTo(100.0675)
    const s = calculada(sugerir('perder', LUIS))
    expect(s.proteina).toBe(140)
    expect(s.avisos).toContain('pesoAjustado')
    expect(pesoParaProteina(ANA)).toBe(60)
  })

  it('avisa a partir de los 65 años', () => {
    expect(calculada(sugerir('mantener', { ...ANA, edad: 70 })).avisos).toContain('mayor')
  })

  it('respeta los límites del ajuste manual', () => {
    expect(ajustarAlLimite(10, LIMITE_PROTEINA)).toBe(LIMITE_PROTEINA.min)
    expect(ajustarAlLimite(Number.NaN, LIMITE_PROTEINA)).toBe(LIMITE_PROTEINA.min)
    expect(ajustarAlLimite(123, LIMITE_PROTEINA)).toBe(125)
  })
})

describe('perfiles guardados', () => {
  it('un perfil antiguo sin datos se queda sin objetivo', () => {
    const antiguo = { objetivo: 'mantener', kcalObjetivo: 2100, proteinaObjetivo: 140 } as Perfil
    expect(normalizarPerfil(antiguo)).toEqual({ objetivo: 'mantener' })
  })

  it('un perfil antiguo con datos conserva sus metas y gana «fuerza: false»', () => {
    const sinFuerza: Partial<DatosCorporales> = { ...ANA }
    delete sinFuerza.fuerza
    const antiguo = {
      objetivo: 'mantener',
      kcalObjetivo: 2050,
      proteinaObjetivo: 100,
      datos: sinFuerza,
    } as Perfil
    expect(normalizarPerfil(antiguo)).toEqual({
      objetivo: 'mantener',
      kcalObjetivo: 2050,
      proteinaObjetivo: 100,
      datos: ANA,
    })
  })

  it('conserva dato a dato lo que haya, aunque falte o no valga alguno', () => {
    const datos = { sexo: 'hombre', edad: 13, pesoKg: 79, alturaCm: null, actividad: 'volar' }
    const perfil = { objetivo: 'perder', kcalObjetivo: 2000, datos } as unknown as Perfil
    expect(normalizarPerfil(perfil)).toEqual({
      objetivo: 'perder',
      datos: { sexo: 'hombre', edad: 13, pesoKg: 79, fuerza: false },
    })
    expect(datosQueFaltan(normalizarPerfil(perfil).datos)).toEqual([
      'edad',
      'alturaCm',
      'actividad',
    ])
  })

  it('una situación especial quita las metas', () => {
    const perfil: Perfil = {
      objetivo: 'perder',
      datos: ANA,
      situaciones: ['renal'],
      kcalObjetivo: 1900,
      proteinaObjetivo: 85,
    }
    expect(metasDe(normalizarPerfil(perfil))).toBeUndefined()
  })
})

describe('metas del día', () => {
  it('reparte grasas al 30 % y el resto en carbohidratos, con 25 g de fibra', () => {
    expect(metasDe({ objetivo: 'mantener', kcalObjetivo: 2000, proteinaObjetivo: 112 })).toEqual({
      kcal: 2000,
      proteinas: 112,
      grasas: 67,
      carbohidratos: 237,
      fibra: 25,
    })
  })

  it('sin metas no hay objetivo', () => {
    expect(metasDe({ objetivo: 'perder' })).toBeUndefined()
  })
})
