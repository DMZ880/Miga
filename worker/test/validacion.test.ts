import { describe, expect, it } from 'vitest'
import { NIVELES_CONFIANZA } from '../src/analisis/contrato.ts'
import {
  AnalisisNoValidoError,
  ESQUEMA_ANALISIS,
  MAX_ALIMENTOS,
  sumarNutrientes,
  validarAnalisis,
} from '../src/analisis/validacion.ts'

const ARROZ = {
  nombre: 'Arroz blanco cocido',
  cantidad: '1 plato',
  gramos: 200,
  kcal: 260,
  proteinas: 5.4,
  carbohidratos: 56.4,
  grasas: 0.6,
  fibra: 0.8,
  azucares: 0.2,
}
const POLLO = {
  nombre: 'Pechuga de pollo',
  cantidad: '120 g',
  gramos: 120,
  kcal: 198,
  proteinas: 37.2,
  carbohidratos: 0,
  grasas: 4.3,
  fibra: 0,
  azucares: 0,
}

describe('validarAnalisis', () => {
  it('acepta una respuesta correcta', () => {
    const analisis = { plato: 'Arroz con pollo', alimentos: [ARROZ, POLLO], confianza: 'media' }
    expect(validarAnalisis(analisis)).toEqual(analisis)
  })

  it('acepta una lista vacía (texto que no es comida) y deja el plato vacío', () => {
    expect(validarAnalisis({ plato: 'Nada', alimentos: [], confianza: 'baja' })).toEqual({
      plato: '',
      alimentos: [],
      confianza: 'baja',
    })
  })

  it('si la IA no da el nombre del plato, lo forma con los dos primeros alimentos', () => {
    const sinPlato = validarAnalisis({ alimentos: [ARROZ, POLLO, ARROZ], confianza: 'media' })
    expect(sinPlato.plato).toBe('Arroz blanco cocido y Pechuga de pollo')
    const vacio = validarAnalisis({ plato: '  ', alimentos: [POLLO], confianza: 'alta' })
    expect(vacio.plato).toBe('Pechuga de pollo')
  })

  it('normaliza: recorta textos, redondea cifras y quita campos de más', () => {
    const resultado = validarAnalisis({
      plato: '  Arroz blanco  ',
      alimentos: [
        { ...ARROZ, nombre: '  Arroz  ', kcal: 260.4, gramos: 199.6, grasas: 0.66, extra: 'x' },
      ],
      confianza: 'alta',
      comentario: 'ignorado',
    })
    expect(resultado).toEqual({
      plato: 'Arroz blanco',
      alimentos: [{ ...ARROZ, nombre: 'Arroz', kcal: 260, gramos: 200, grasas: 0.7 }],
      confianza: 'alta',
    })
  })

  it('si las cifras de un alimento no cuadran, lo marca y baja la confianza', () => {
    const resultado = validarAnalisis({
      plato: 'Arroz con pollo',
      alimentos: [ARROZ, { ...POLLO, kcal: 5000 }],
      confianza: 'alta',
    })
    expect(resultado.confianza).toBe('baja')
    // 37,2·4 + 4,3·9 = 187,5
    expect(resultado.alimentos).toEqual([ARROZ, { ...POLLO, kcal: 188, revisar: true }])
  })

  it.each([
    ['no es un objeto', 'texto'],
    ['es null', null],
    ['es una lista', []],
    ['falta alimentos', { confianza: 'alta' }],
    ['alimentos no es lista', { alimentos: {}, confianza: 'alta' }],
    ['confianza desconocida', { alimentos: [], confianza: 'muy alta' }],
    ['falta confianza', { alimentos: [] }],
    ['alimento no es objeto', { alimentos: ['arroz'], confianza: 'alta' }],
    ['nombre vacío', { alimentos: [{ ...ARROZ, nombre: '  ' }], confianza: 'alta' }],
    ['kcal negativas', { alimentos: [{ ...ARROZ, kcal: -1 }], confianza: 'alta' }],
    ['kcal como texto', { alimentos: [{ ...ARROZ, kcal: '260' }], confianza: 'alta' }],
    ['proteínas NaN', { alimentos: [{ ...ARROZ, proteinas: Number.NaN }], confianza: 'alta' }],
    ['grasas infinitas', { alimentos: [{ ...ARROZ, grasas: Infinity }], confianza: 'alta' }],
    ['falta fibra', { alimentos: [{ ...ARROZ, fibra: undefined }], confianza: 'alta' }],
    ['kcal absurdas', { alimentos: [{ ...ARROZ, kcal: 50_000 }], confianza: 'alta' }],
    ['gramos absurdos', { alimentos: [{ ...ARROZ, gramos: 90_000 }], confianza: 'alta' }],
    [
      'demasiados alimentos',
      { alimentos: Array.from({ length: MAX_ALIMENTOS + 1 }, () => ARROZ), confianza: 'alta' },
    ],
  ])('rechaza una respuesta en la que %s', (_caso, valor) => {
    expect(() => validarAnalisis(valor)).toThrow(AnalisisNoValidoError)
  })
})

describe('sumarNutrientes', () => {
  it('suma todos los alimentos y redondea', () => {
    expect(sumarNutrientes([ARROZ, POLLO])).toEqual({
      kcal: 458,
      proteinas: 42.6,
      carbohidratos: 56.4,
      grasas: 4.9,
      fibra: 0.8,
      azucares: 0.2,
    })
  })

  it('devuelve ceros sin alimentos', () => {
    expect(sumarNutrientes([])).toEqual({
      kcal: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      fibra: 0,
      azucares: 0,
    })
  })
})

describe('ESQUEMA_ANALISIS', () => {
  it('pide a la IA los mismos campos que exige la validación', () => {
    expect(ESQUEMA_ANALISIS.required).toEqual(['plato', 'alimentos', 'confianza'])
    expect(ESQUEMA_ANALISIS.properties.confianza.enum).toEqual([...NIVELES_CONFIANZA])
    const item = ESQUEMA_ANALISIS.properties.alimentos.items
    expect([...item.required].sort()).toEqual(Object.keys(ARROZ).sort())
    expect(Object.keys(item.properties).sort()).toEqual(Object.keys(ARROZ).sort())
  })
})
