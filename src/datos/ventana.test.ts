import { describe, expect, it } from 'vitest'
import { recordar } from './ventana.ts'

describe('datos que se recuerdan al cambiar de periodo', () => {
  it('añade y sustituye sin tocar los anteriores', () => {
    const previas = new Map([['a', 1]])
    const vigentes = new Set(['a', 'b'])
    expect([...recordar(previas, vigentes, 'b', 2)]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect(recordar(previas, vigentes, 'a', 3).get('a')).toBe(3)
    expect([...previas]).toEqual([['a', 1]])
  })

  it('no olvida nada de esta visita, por muchos periodos que se recorran', () => {
    const claves = Array.from({ length: 60 }, (_, i) => `semana:${String(i)}`)
    let datos = new Map<string, number>()
    for (const [i, clave] of claves.entries()) datos = recordar(datos, new Set(claves), clave, i)
    expect(datos.size).toBe(60)
  })

  it('suelta lo de la visita anterior', () => {
    const previas = new Map([
      ['vieja', 1],
      ['a', 2],
    ])
    expect([...recordar(previas, new Set(['a', 'b']), 'b', 3).keys()]).toEqual(['a', 'b'])
  })
})
