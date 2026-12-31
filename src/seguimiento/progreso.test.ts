import { describe, expect, it } from 'vitest'
import { claveDia } from '../datos/fechas.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import { fechaDeClave } from './dias.ts'
import {
  desplazarPeriodo,
  periodoDeClave,
  progresoDe,
  rangoDe,
  techoGrafico,
  ventanaDe,
} from './progreso.ts'
import { comidaDePrueba } from './prueba.ts'

const perfil: Perfil = { objetivo: 'mantener', kcalObjetivo: 2000, proteinaObjetivo: 150 }

/** Comida de un día con unas kcal y proteínas concretas. */
function comida(id: string, dia: string, kcal: number, proteinas = 30) {
  return comidaDePrueba(id, `${dia}T13:00:00.000Z`, {
    total: { kcal, proteinas, carbohidratos: 100, grasas: 40, fibra: 5, azucares: 10 },
  })
}

describe('rangos de los periodos', () => {
  it('la semana va de lunes a domingo', () => {
    const rango = rangoDe('semana', fechaDeClave('2026-12-17'))
    expect(rango.desde).toBe('2026-12-14')
    expect(rango.hasta).toBe('2026-12-20')
    expect(rango.dias).toHaveLength(7)
  })

  it('una semana puede cruzar el cambio de año', () => {
    const rango = rangoDe('semana', fechaDeClave('2027-01-01'))
    expect(rango.desde).toBe('2026-12-28')
    expect(rango.hasta).toBe('2027-01-03')
  })

  it('el mes tiene todos sus días, también en febrero y en bisiesto', () => {
    expect(rangoDe('mes', fechaDeClave('2026-12-20')).dias).toHaveLength(31)
    expect(rangoDe('mes', fechaDeClave('2027-02-10')).hasta).toBe('2027-02-28')
    expect(rangoDe('mes', fechaDeClave('2028-02-10')).hasta).toBe('2028-02-29')
    expect(rangoDe('mes', fechaDeClave('2026-03-30')).dias).toHaveLength(31) // cambio de hora
  })

  it('se desplaza al periodo anterior y al siguiente', () => {
    expect(claveDia(desplazarPeriodo('semana', '2026-12-14', -1))).toBe('2026-12-07')
    expect(claveDia(desplazarPeriodo('semana', '2026-12-28', 1))).toBe('2027-01-04')
    expect(claveDia(desplazarPeriodo('mes', '2026-12-01', 1))).toBe('2027-01-01')
    expect(claveDia(desplazarPeriodo('mes', '2026-01-01', -1))).toBe('2025-12-01')
  })
})

describe('progreso de un periodo', () => {
  const rango = rangoDe('semana', fechaDeClave('2026-12-17'))
  const hoy = fechaDeClave('2026-12-17') // jueves

  it('suma cada día y marca los que aún no han llegado', () => {
    const p = progresoDe(
      [comida('a', '2026-12-14', 800), comida('b', '2026-12-14', 1200)],
      rango,
      perfil,
      hoy,
    )
    expect(p.dias[0]).toMatchObject({ dia: '2026-12-14', kcal: 2000, comidas: 2, cumplido: true })
    expect(p.dias.filter((d) => d.futuro).map((d) => d.dia)).toEqual([
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ])
  })

  it('las medias no cuentan los días vacíos ni hoy, que aún no ha terminado', () => {
    const p = progresoDe(
      [
        comida('a', '2026-12-14', 1800, 100),
        comida('b', '2026-12-16', 2400, 140),
        comida('c', '2026-12-17', 500, 20),
      ],
      rango,
      perfil,
      hoy,
    )
    expect(p.diasConComidas).toBe(3)
    expect(p.media.kcal).toBe(2100)
    expect(p.media.proteinas).toBe(120)
  })

  it('si solo hay comidas hoy, las medias son las de hoy', () => {
    const p = progresoDe([comida('a', '2026-12-17', 900, 50)], rango, perfil, hoy)
    expect(p.diasCerrados).toBe(0)
    expect(p.media.kcal).toBe(900)
  })

  it('cuenta como cumplidos los días cerrados a menos de un 5 % del objetivo', () => {
    const p = progresoDe(
      [
        comida('a', '2026-12-14', 1900), // −5 %: cumplido
        comida('b', '2026-12-15', 2101), // +5,05 %: no
        comida('c', '2026-12-16', 1500), // por debajo
        comida('d', '2026-12-17', 2000), // hoy: aún no se cierra
      ],
      rango,
      perfil,
      hoy,
    )
    expect(p.diasCerrados).toBe(3)
    expect(p.cumplidos).toBe(1)
    expect(p.diasConComidas).toBe(4)
  })

  it('sin comidas, las medias son cero', () => {
    const p = progresoDe([], rango, perfil, hoy)
    expect(p.diasConComidas).toBe(0)
    expect(p.media).toEqual({ kcal: 0, proteinas: 0, carbohidratos: 0, grasas: 0 })
    expect(p.objetivos?.kcal).toBe(2000)
    expect(p.objetivos?.proteinas).toBe(150)
  })

  it('sin objetivo no hay metas ni días cumplidos', () => {
    const p = progresoDe(
      [comida('a', '2026-12-14', 2000), comida('b', '2026-12-15', 1950)],
      rango,
      { objetivo: 'mantener' },
      hoy,
    )
    expect(p.objetivos).toBeUndefined()
    expect(p.cumplidos).toBe(0)
    expect(p.diasConComidas).toBe(2)
  })

  it('ignora las comidas de fuera del rango', () => {
    const p = progresoDe([comida('a', '2026-12-10', 3000)], rango, perfil, hoy)
    expect(p.diasConComidas).toBe(0)
  })
})

describe('escala del gráfico', () => {
  it('deja aire sobre el objetivo y redondea a centenas', () => {
    expect(techoGrafico([1200, 1800], 2000)).toBe(2500)
    expect(techoGrafico([3120], 2000)).toBe(3200)
    expect(techoGrafico([], 0)).toBe(100)
    expect(techoGrafico([1830])).toBe(1900)
  })
})

describe('periodo que se ve y sus vecinos', () => {
  const hoy = fechaDeClave('2026-12-22')

  it('tiene anterior y siguiente, también al cambiar de año', () => {
    expect(ventanaDe('semana', '2026-12-07', hoy)).toEqual({
      anterior: 'semana:2026-11-30',
      actual: 'semana:2026-12-07',
      siguiente: 'semana:2026-12-14',
    })
    expect(ventanaDe('mes', '2026-01-01', hoy)).toEqual({
      anterior: 'mes:2025-12-01',
      actual: 'mes:2026-01-01',
      siguiente: 'mes:2026-02-01',
    })
  })

  it('no pasa de la semana ni del mes actual', () => {
    expect(ventanaDe('semana', '2026-12-21', hoy).siguiente).toBeUndefined()
    expect(ventanaDe('semana', '2026-12-14', hoy).siguiente).toBe('semana:2026-12-21')
    expect(ventanaDe('mes', '2026-12-01', hoy).siguiente).toBeUndefined()
  })

  it('de la clave se saca el periodo entero', () => {
    expect(periodoDeClave('mes:2026-02-01')).toEqual({
      periodo: 'mes',
      rango: rangoDe('mes', fechaDeClave('2026-02-10')),
    })
    expect(periodoDeClave('semana:2026-12-14').rango.hasta).toBe('2026-12-20')
  })
})
