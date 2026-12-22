import { describe, expect, it } from 'vitest'
import {
  formatoDiaMes,
  formatoDiaSemana,
  formatoEntero,
  formatoLista,
  formatoFechaLarga,
  formatoGramos,
  formatoHora,
  formatoKcal,
  formatoPorcentaje,
  mayuscula,
} from './numeros.ts'

// Intl usa espacios de no separación; se normalizan para comparar
const plano = (texto: string) => texto.replace(/[\u00a0\u202f]/g, ' ')

describe('formato de números (es-ES)', () => {
  it('kcal enteras, sin punto en cuatro cifras y con punto en cinco', () => {
    expect(formatoKcal(1240.4)).toBe('1240')
    expect(formatoKcal(12400)).toBe('12.400')
    expect(formatoKcal(0)).toBe('0')
  })

  it('gramos con coma decimal por debajo de 10 y enteros a partir de ahí', () => {
    expect(formatoGramos(0.5)).toBe('0,5')
    expect(formatoGramos(4)).toBe('4')
    expect(formatoGramos(37.26)).toBe('37')
    expect(formatoEntero(180.6)).toBe('181')
  })

  it('porcentaje con espacio antes del símbolo', () => {
    expect(plano(formatoPorcentaje(0.41))).toBe('41 %')
  })

  it('fecha larga con mayúscula inicial y hora de 24 h', () => {
    const fecha = new Date(2026, 11, 19, 14, 5)
    expect(formatoFechaLarga(fecha)).toBe('Sábado, 19 de diciembre')
    expect(formatoHora(fecha)).toBe('14:05')
  })
})

describe('fechas del historial', () => {
  it('día de la semana con número y día con mes', () => {
    const jueves = new Date(2026, 11, 17, 12)
    expect(formatoDiaSemana(jueves)).toBe('jueves 17')
    expect(formatoDiaMes(jueves)).toBe('17 de diciembre')
    expect(mayuscula(formatoDiaSemana(jueves))).toBe('Jueves 17')
  })
})

describe('listas', () => {
  it('une los elementos con comas e «y»', () => {
    expect(formatoLista(['altura'])).toBe('altura')
    expect(formatoLista(['edad', 'peso', 'altura'])).toBe('edad, peso y altura')
  })
})
