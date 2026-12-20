import { describe, expect, it } from 'vitest'
import { CopiaNube, partir } from '../src/copia/copia-nube.ts'
import { D1EnMemoria } from './d1-node.ts'

describe('partir', () => {
  it('parte en trozos del tamaño pedido y se vuelve a unir igual', () => {
    expect(partir('abcdefg', 3)).toEqual(['abc', 'def', 'g'])
    expect(partir('', 3)).toEqual([])
  })

  it('no corta un emoji (par sustituto) por la mitad', () => {
    const texto = 'ab🥔cd'
    const partes = partir(texto, 3)
    expect(partes.join('')).toBe(texto)
    // Ninguna parte acaba en la primera mitad de un par sustituto
    for (const parte of partes) expect(/[\uD800-\uDBFF]$/.test(parte)).toBe(false)
    expect(partes.some((p) => p.includes('🥔'))).toBe(true)
  })
})

describe('CopiaNube', () => {
  it('si falla a mitad de guardar, se queda la copia anterior', async () => {
    const d1 = D1EnMemoria.conMigraciones()
    const copia = new CopiaNube(d1, 4)
    await copia.guardar('ana', '{"version":1}', new Date('2026-12-19T10:00:00Z'))
    // Una parte con datos NULL rompe la restricción NOT NULL en mitad del batch
    const original = d1.batch.bind(d1)
    d1.batch = (sentencias) =>
      original([
        ...sentencias,
        d1.prepare('INSERT INTO copias_partes VALUES (?1, 99, NULL)').bind('ana'),
      ])

    await expect(copia.guardar('ana', '{"version":2,"x":1}', new Date())).rejects.toThrow()

    const leida = await copia.leer('ana')
    expect(leida?.datos).toBe('{"version":1}')
    expect(leida?.actualizada).toBe('2026-12-19T10:00:00.000Z')
  })

  it('borrar quita la copia y sus partes', async () => {
    const d1 = D1EnMemoria.conMigraciones()
    const copia = new CopiaNube(d1, 4)
    await copia.guardar('ana', '{"version":1,"largo":"xxxxxxxx"}', new Date())

    await copia.borrar('ana')

    expect(await copia.leer('ana')).toBeNull()
    expect(d1.bd.prepare('SELECT COUNT(*) AS n FROM copias_partes').get()).toEqual({ n: 0 })
  })
})
