import { describe, expect, it } from 'vitest'
import { diaEnZona, LimiteDiario } from '../src/limite/limite-diario.ts'
import { D1EnMemoria } from './d1-node.ts'

const DIA = '2026-12-19'

describe('LimiteDiario (SQLite real con las migraciones)', () => {
  it('permite usos hasta el límite y luego los rechaza', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 3)

    const usos = []
    for (let i = 0; i < 4; i++) usos.push(await limite.consumir('ana', DIA))

    expect(usos.map((u) => u.permitido)).toEqual([true, true, true, false])
    expect(usos[2]?.uso).toEqual({ usados: 3, limite: 3, restantes: 0 })
    expect(usos[3]?.uso).toEqual({ usados: 3, limite: 3, restantes: 0 })
    expect(await limite.consultar('ana', DIA)).toEqual({ usados: 3, limite: 3, restantes: 0 })
  })

  it('cuenta por separado cada usuario y cada día', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 1)

    expect((await limite.consumir('ana', DIA)).permitido).toBe(true)
    expect((await limite.consumir('ana', DIA)).permitido).toBe(false)
    expect((await limite.consumir('luis', DIA)).permitido).toBe(true)
    expect((await limite.consumir('ana', '2026-12-20')).permitido).toBe(true)
  })

  it('no se pasa del límite con peticiones simultáneas', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 5)

    const resultados = await Promise.all(
      Array.from({ length: 12 }, () => limite.consumir('ana', DIA)),
    )

    expect(resultados.filter((r) => r.permitido)).toHaveLength(5)
    expect((await limite.consultar('ana', DIA)).usados).toBe(5)
  })

  it('devolver un uso libera cupo y nunca baja de cero', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 1)

    await limite.consumir('ana', DIA)
    await limite.devolver('ana', DIA)
    expect(await limite.consultar('ana', DIA)).toEqual({ usados: 0, limite: 1, restantes: 1 })
    expect((await limite.consumir('ana', DIA)).permitido).toBe(true)

    await limite.devolver('ana', DIA)
    await limite.devolver('ana', DIA)
    await limite.devolver('nadie', DIA)
    expect((await limite.consultar('ana', DIA)).usados).toBe(0)
  })

  it('con límite 0 no permite ningún análisis', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 0)

    expect(await limite.consumir('ana', DIA)).toEqual({
      permitido: false,
      uso: { usados: 0, limite: 0, restantes: 0 },
    })
  })

  it('rechaza límites que no son enteros no negativos', () => {
    const d1 = D1EnMemoria.conMigraciones()
    expect(() => new LimiteDiario(d1, -1)).toThrow(RangeError)
    expect(() => new LimiteDiario(d1, 2.5)).toThrow(RangeError)
    expect(() => new LimiteDiario(d1, Number.NaN)).toThrow(RangeError)
  })

  it('borra solo los días anteriores al indicado', async () => {
    const limite = new LimiteDiario(D1EnMemoria.conMigraciones(), 5)
    await limite.consumir('ana', '2026-12-10')
    await limite.consumir('ana', '2026-12-12')
    await limite.consumir('ana', DIA)

    await limite.borrarAnteriores('2026-12-12')

    expect((await limite.consultar('ana', '2026-12-10')).usados).toBe(0)
    expect((await limite.consultar('ana', '2026-12-12')).usados).toBe(1)
    expect((await limite.consultar('ana', DIA)).usados).toBe(1)
  })
})

describe('diaEnZona', () => {
  it('usa la fecha local de la zona horaria, no la UTC', () => {
    // 23:30 UTC del 31 de diciembre = 00:30 del 1 de enero en Madrid (UTC+1)
    const instante = new Date('2026-12-31T23:30:00Z')
    expect(diaEnZona(instante, 'Europe/Madrid')).toBe('2027-01-01')
    expect(diaEnZona(instante, 'UTC')).toBe('2026-12-31')
  })

  it('tiene en cuenta el horario de verano', () => {
    // 22:30 UTC del 15 de julio = 00:30 del 16 en Madrid (UTC+2)
    expect(diaEnZona(new Date('2026-07-15T22:30:00Z'), 'Europe/Madrid')).toBe('2026-07-16')
  })
})
