import { describe, expect, it } from 'vitest'
import { fechaDeClave } from './dias.ts'
import {
  lugarAlGuardar,
  lugarDe,
  nombreDia,
  nombreDiaCompleto,
  nombreMes,
  nombreSemana,
  textoEstado,
} from './presentacion.ts'

describe('textos del historial', () => {
  it('nombra la semana, también cuando cambia de mes', () => {
    expect(nombreSemana(fechaDeClave('2026-12-14'))).toBe('Semana del 14 al 20 de diciembre')
    expect(nombreSemana(fechaDeClave('2026-12-28'))).toBe(
      'Semana del 28 de diciembre al 3 de enero',
    )
  })

  it('nombra el mes con su año', () => {
    expect(nombreMes(fechaDeClave('2026-12-20'))).toBe('Diciembre de 2026')
    expect(nombreMes(fechaDeClave('2027-01-01'))).toBe('Enero de 2027')
  })

  it('nombra hoy, ayer y el resto de días', () => {
    const hoy = fechaDeClave('2026-12-19')
    expect(nombreDia('2026-12-19', hoy)).toBe('Hoy, sábado 19')
    expect(nombreDia('2026-12-18', hoy)).toBe('Ayer, viernes 18')
    expect(nombreDia('2026-12-17', hoy)).toBe('Jueves 17')
  })

  it('dice el día entero, con el año si es otro', () => {
    const hoy = fechaDeClave('2026-12-19')
    expect(nombreDiaCompleto('2026-12-19', hoy)).toBe('Hoy')
    expect(nombreDiaCompleto('2026-12-18', hoy)).toBe('Ayer')
    expect(nombreDiaCompleto('2026-12-17', hoy)).toBe('Jueves, 17 de diciembre')
    expect(nombreDiaCompleto('2025-12-19', hoy)).toBe('Viernes, 19 de diciembre de 2025')
  })

  it('dice dónde ha quedado una comida; al guardar, el día solo si no es hoy', () => {
    const hoy = fechaDeClave('2026-12-19')
    expect(lugarDe({ dia: '2026-12-19', momento: 'comida' }, hoy)).toBe('Comida de hoy')
    expect(lugarDe({ dia: '2026-12-18', momento: 'comida' }, hoy)).toBe('Comida de ayer')
    expect(lugarDe({ dia: '2026-12-17', momento: 'cena' }, hoy)).toBe(
      'Cena del jueves, 17 de diciembre',
    )
    expect(lugarAlGuardar({ dia: '2026-12-19', momento: 'comida' }, hoy)).toBe('Comida')
    expect(lugarAlGuardar({ dia: '2026-12-18', momento: 'comida' }, hoy)).toBe('Comida de ayer')
  })

  it('describe el estado del día frente al objetivo', () => {
    expect(textoEstado({ tipo: 'vacio' })).toBe('Sin comidas')
    expect(textoEstado({ tipo: 'quedan', kcal: 1135 })).toBe('quedan 1135 kcal')
    expect(textoEstado({ tipo: 'cumplido' })).toBe('objetivo cumplido')
    expect(textoEstado({ tipo: 'debajo', kcal: 210 })).toBe('210 kcal por debajo')
    expect(textoEstado({ tipo: 'encima', kcal: 1250 })).toBe('1250 kcal por encima')
  })
})
