import { describe, expect, it } from 'vitest'
import { claveDia } from '../datos/fechas.ts'
import {
  agruparPorDia,
  diasDeSemana,
  fechaDeClave,
  lunesDe,
  moverEnCalendario,
  resumenDia,
  semanasDelMes,
  sumarDias,
  totalDelDia,
} from './dias.ts'
import { comidaDePrueba } from './prueba.ts'

describe('calendario para elegir el día', () => {
  it('reparte el mes en semanas de lunes a domingo, con huecos', () => {
    const semanas = semanasDelMes('2026-12-22')
    expect(semanas).toHaveLength(5)
    expect(semanas[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    expect(semanas[4]?.slice(2)).toEqual(['2026-12-30', '2026-12-31', null, null, null])
    // Febrero de 2027 empieza en lunes y ocupa cuatro semanas justas
    expect(semanasDelMes('2027-02-10')).toHaveLength(4)
  })

  it('las flechas mueven por días y semanas, y las páginas por meses', () => {
    expect(moverEnCalendario('ArrowLeft', '2026-12-01')).toBe('2026-11-30')
    expect(moverEnCalendario('ArrowRight', '2026-12-31')).toBe('2027-01-01')
    expect(moverEnCalendario('ArrowUp', '2026-12-22')).toBe('2026-12-15')
    expect(moverEnCalendario('ArrowDown', '2026-12-22')).toBe('2026-12-29')
    expect(moverEnCalendario('PageUp', '2027-01-15')).toBe('2026-12-15')
    expect(moverEnCalendario('PageDown', '2026-11-15')).toBe('2026-12-15')
    expect(moverEnCalendario('PageUp', '2026-03-31')).toBe('2026-02-28')
    expect(moverEnCalendario('Enter', '2026-12-22')).toBeUndefined()
  })
})

describe('fechas del historial', () => {
  it('convierte una clave de día en fecha local y vuelta', () => {
    const fecha = fechaDeClave('2026-03-29')
    expect(claveDia(fecha)).toBe('2026-03-29')
    expect(fecha.getHours()).toBe(12)
  })

  it('suma días cruzando meses, años y el cambio de hora', () => {
    expect(claveDia(sumarDias(fechaDeClave('2026-12-31'), 1))).toBe('2027-01-01')
    expect(claveDia(sumarDias(fechaDeClave('2026-03-28'), 1))).toBe('2026-03-29')
    expect(claveDia(sumarDias(fechaDeClave('2026-03-01'), -1))).toBe('2026-02-28')
  })

  it('las semanas empiezan en lunes', () => {
    expect(claveDia(lunesDe(fechaDeClave('2026-12-20')))).toBe('2026-12-14') // domingo
    expect(claveDia(lunesDe(fechaDeClave('2026-12-14')))).toBe('2026-12-14') // lunes
    expect(claveDia(lunesDe(fechaDeClave('2026-12-17')))).toBe('2026-12-14') // jueves
    expect(claveDia(lunesDe(fechaDeClave('2027-01-01')))).toBe('2026-12-28') // viernes
  })

  it('días de la semana hasta hoy, del más reciente al más antiguo', () => {
    const lunes = fechaDeClave('2026-12-14')
    expect(diasDeSemana(lunes, fechaDeClave('2026-12-16'))).toEqual([
      '2026-12-16',
      '2026-12-15',
      '2026-12-14',
    ])
    expect(diasDeSemana(lunes, fechaDeClave('2027-01-10'))).toHaveLength(7)
    expect(diasDeSemana(lunes, fechaDeClave('2026-12-10'))).toEqual([])
  })
})

describe('agrupación por día', () => {
  it('agrupa por el día de cada comida y ordena por hora', () => {
    const grupos = agruparPorDia([
      comidaDePrueba('cena', '2026-12-19T21:00:00.000Z'),
      comidaDePrueba('ayer', '2026-12-18T13:00:00.000Z'),
      comidaDePrueba('desayuno', '2026-12-19T08:00:00.000Z'),
    ])
    expect([...grupos.keys()].sort()).toEqual(['2026-12-18', '2026-12-19'])
    expect(grupos.get('2026-12-19')?.map((c) => c.id)).toEqual(['desayuno', 'cena'])
    expect(agruparPorDia([]).size).toBe(0)
  })
})

describe('resumen del día', () => {
  const dia = [
    comidaDePrueba('a', '2026-12-19T08:00:00.000Z'),
    comidaDePrueba('b', '2026-12-19T14:00:00.000Z', {
      total: { kcal: 333, proteinas: 10.04, carbohidratos: 20, grasas: 5, fibra: 1, azucares: 0 },
    }),
  ]

  it('suma los totales igual que «Hoy» (kcal enteras, gramos con un decimal)', () => {
    expect(totalDelDia(dia)).toEqual({
      kcal: 833,
      proteinas: 40,
      carbohidratos: 80,
      grasas: 17.5,
      fibra: 3,
      azucares: 1,
    })
  })

  it('un día sin comidas está vacío', () => {
    expect(resumenDia([], 2000, true)).toEqual({
      total: { kcal: 0, proteinas: 0, carbohidratos: 0, grasas: 0, fibra: 0, azucares: 0 },
      comidas: 0,
      estado: { tipo: 'vacio' },
    })
  })

  it('hoy cuenta lo que queda o lo que se ha pasado', () => {
    expect(resumenDia(dia, 2000, true).estado).toEqual({ tipo: 'quedan', kcal: 1167 })
    expect(resumenDia(dia, 833, true).estado).toEqual({ tipo: 'quedan', kcal: 0 })
    expect(resumenDia(dia, 800, true).estado).toEqual({ tipo: 'encima', kcal: 33 })
  })

  it('un día pasado está cumplido si queda a menos de un 5 % del objetivo', () => {
    expect(resumenDia(dia, 2000, false).estado).toEqual({ tipo: 'debajo', kcal: 1167 })
    expect(resumenDia(dia, 870, false).estado).toEqual({ tipo: 'cumplido' })
    expect(resumenDia(dia, 800, false).estado).toEqual({ tipo: 'cumplido' })
    expect(resumenDia(dia, 700, false).estado).toEqual({ tipo: 'encima', kcal: 133 })
    expect(resumenDia(dia, 2000, false).comidas).toBe(2)
  })

  it('sin objetivo solo cuenta las comidas', () => {
    expect(resumenDia(dia, undefined, true).estado).toEqual({ tipo: 'sinObjetivo' })
    expect(resumenDia([], undefined, false).estado).toEqual({ tipo: 'vacio' })
  })
})
