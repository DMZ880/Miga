import { describe, expect, it } from 'vitest'
import type { DatosCorporales, Perfil } from '../nutricion/objetivos.ts'
import { ofertaRecetas } from './presentacion.ts'

const DATOS: DatosCorporales = {
  sexo: 'mujer',
  edad: 35,
  pesoKg: 70,
  alturaCm: 168,
  actividad: 'ligera',
  fuerza: false,
}

describe('ofertaRecetas', () => {
  it.each(['perder', 'mantener', 'ganar'] as const)('empieza en el objetivo: %s', (objetivo) => {
    const esperada = {
      objetivos: ['perder', 'mantener', 'ganar'],
      inicial: objetivo,
      mostrarKcal: true,
    }
    expect(ofertaRecetas({ objetivo, datos: DATOS })).toEqual(esperada)
    // Que falten datos no es motivo de aviso
    expect(ofertaRecetas({ objetivo })).toEqual(esperada)
  })

  it.each<[string, Partial<Perfil>]>([
    ['embarazo', { situaciones: ['embarazo'] }],
    ['enfermedad renal', { situaciones: ['renal'] }],
    ['menor de edad', { datos: { ...DATOS, edad: 16 } }],
    ['IMC bajo', { datos: { ...DATOS, pesoKg: 45 } }],
  ])('avisa y no propone perder peso de entrada: %s', (_, cambios) => {
    const oferta = ofertaRecetas({ objetivo: 'perder', datos: DATOS, ...cambios })
    expect(oferta).toMatchObject({ inicial: 'mantener', aviso: 'profesional', mostrarKcal: true })
  })

  it('con una situación especial respeta el objetivo si no es perder peso', () => {
    expect(ofertaRecetas({ objetivo: 'ganar', situaciones: ['renal'] }).inicial).toBe('ganar')
  })

  it('con TCA no ofrece perder peso ni enseña kcal, aunque haya otra situación', () => {
    for (const situaciones of [['tca'], ['embarazo', 'tca']] as const) {
      expect(ofertaRecetas({ objetivo: 'perder', datos: DATOS, situaciones })).toEqual({
        objetivos: ['mantener', 'ganar'],
        inicial: 'mantener',
        mostrarKcal: false,
        aviso: 'tca',
      })
    }
  })
})
