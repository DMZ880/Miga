import { describe, expect, it } from 'vitest'
import { momentoPorHora } from './momentos.ts'

const a = (hora: number, minuto = 0) => new Date(2026, 11, 19, hora, minuto)

describe('momentoPorHora', () => {
  it.each([
    [a(7, 30), 'desayuno'],
    [a(10, 59), 'desayuno'],
    [a(11), 'comida'],
    [a(14, 15), 'comida'],
    [a(17), 'merienda'],
    [a(19, 59), 'merienda'],
    [a(21, 30), 'cena'],
    [a(1), 'cena'],
  ])('%s → %s', (fecha, momento) => {
    expect(momentoPorHora(fecha)).toBe(momento)
  })
})
