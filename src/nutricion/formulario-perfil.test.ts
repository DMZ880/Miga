import { describe, expect, it } from 'vitest'
import {
  aBorrador,
  aDatos,
  camposFueraDeRango,
  metrosACentimetros,
  revisarCampo,
  type BorradorDatos,
} from './formulario-perfil.ts'
import { datosQueFaltan, metasDe, normalizarPerfil, sugerir } from './objetivos.ts'

/** Lo que escribió el usuario que encontró el fallo: la altura, en metros. */
const ESCRITO: BorradorDatos = {
  sexo: 'hombre',
  edad: '24',
  pesoKg: '79',
  alturaCm: '1,72',
  actividad: 'moderada',
  fuerza: true,
}

describe('altura en metros', () => {
  it('se convierte a centímetros con coma o con punto', () => {
    expect(metrosACentimetros('1,72')).toBe(172)
    expect(metrosACentimetros('1.72')).toBe(172)
    expect(metrosACentimetros('1,7')).toBe(170)
    expect(metrosACentimetros('2')).toBe(200)
  })

  it('no toca los centímetros ni lo que no es una altura', () => {
    for (const texto of ['172', '172,5', '', '1', '0,5', '3,1', '1,7,2']) {
      expect(metrosACentimetros(texto)).toBeUndefined()
    }
  })
})

describe('guardar los datos del perfil', () => {
  it('24 años, 79 kg y 1,72 se guardan enteros y dan límites', () => {
    const datos = aDatos(ESCRITO)
    expect(datos).toEqual({
      sexo: 'hombre',
      edad: 24,
      pesoKg: 79,
      alturaCm: 172,
      actividad: 'moderada',
      fuerza: true,
    })
    expect(camposFueraDeRango(ESCRITO)).toEqual([])
    const s = sugerir('mantener', datos)
    // (790 + 1075 − 120 + 5) · 1,7 = 2975; proteína 1,6 · 79 = 126,4
    expect(s).toMatchObject({ tipo: 'calculada', kcal: 3000, proteina: 125 })
    expect(metasDe(normalizarPerfil({ objetivo: 'mantener', datos }))?.kcal).toBe(3000)
  })

  it('con un campo vacío conserva los demás, también al releerlos', () => {
    const datos = aDatos({ ...ESCRITO, alturaCm: '' })
    expect(datos).toEqual({
      sexo: 'hombre',
      edad: 24,
      pesoKg: 79,
      actividad: 'moderada',
      fuerza: true,
    })
    const releido = normalizarPerfil({ objetivo: 'perder', datos })
    expect(releido).toEqual({ objetivo: 'perder', datos })
    expect(aBorrador(releido.datos)).toEqual({ ...ESCRITO, alturaCm: '' })
    expect(datosQueFaltan(releido.datos)).toEqual(['alturaCm'])
    expect(sugerir('perder', releido.datos)).toEqual({ tipo: 'ninguna', motivo: 'faltanDatos' })
  })

  it('distingue lo que falta de lo que está fuera de rango', () => {
    expect(revisarCampo({ ...ESCRITO, edad: '' }, 'edad')).toBe('falta')
    expect(revisarCampo({ ...ESCRITO, edad: '13' }, 'edad')).toBe('fueraDeRango')
    expect(revisarCampo({ ...ESCRITO, edad: '14' }, 'edad')).toBe('bien')
    expect(revisarCampo({ ...ESCRITO, pesoKg: '7,9,1' }, 'pesoKg')).toBe('fueraDeRango')
    expect(revisarCampo(ESCRITO, 'alturaCm')).toBe('bien')
    expect(camposFueraDeRango({ ...ESCRITO, edad: '13', alturaCm: '17', pesoKg: '' })).toEqual([
      'edad',
      'alturaCm',
    ])
  })

  it('enseña los decimales con coma', () => {
    expect(aBorrador({ pesoKg: 79.5 }).pesoKg).toBe('79,5')
  })
})
