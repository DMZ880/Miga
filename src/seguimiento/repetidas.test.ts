import { describe, expect, it } from 'vitest'
import { conDia, conMomento, cuandoAhora } from '../flujo/cuando.ts'
import {
  comidaRepetida,
  favoritoDe,
  favoritoDeComida,
  firma,
  MAX_SUGERENCIAS,
  sugerencias,
} from './repetidas.ts'
import { comidaDePrueba } from './prueba.ts'

describe('firma de un plato', () => {
  it('ignora mayúsculas, tildes y espacios', () => {
    expect(firma('  Lentejas  de mi MADRE ')).toBe('lentejas de mi madre')
    expect(firma('Café con leche')).toBe(firma('cafe con  leche'))
    expect(firma('Piña')).toBe('pina')
  })
})

describe('repetir una comida', () => {
  it('crea una comida nueva ahora, con el mismo contenido y el momento según la hora', () => {
    const base = comidaDePrueba('vieja', '2026-12-10T08:00:00.000Z', {
      momento: 'desayuno',
      miniatura: 'data:image/jpeg;base64,xx',
    })
    const fecha = new Date(2026, 11, 20, 21, 30)
    const nueva = comidaRepetida(base, 'nueva', cuandoAhora(fecha))

    expect(nueva).toEqual({
      ...base,
      id: 'nueva',
      creada: fecha.toISOString(),
      dia: '2026-12-20',
      momento: 'cena',
    })
    // Copia, no referencia: corregir la nueva no cambia la antigua
    expect(nueva.alimentos[0]).not.toBe(base.alimentos[0])
    expect(nueva.total).not.toBe(base.total)
  })

  it('se puede añadir a otro día y con otro tipo', () => {
    const base = comidaDePrueba('vieja', '2026-12-10T08:00:00.000Z')
    const ahora = cuandoAhora(new Date(2026, 11, 20, 21, 30))
    const nueva = comidaRepetida(base, 'n', conMomento(conDia(ahora, '2026-12-19'), 'picoteo'))
    expect(nueva).toMatchObject({
      creada: new Date(2026, 11, 19, 21, 30).toISOString(),
      dia: '2026-12-19',
      momento: 'picoteo',
    })
  })

  it('repite un favorito sin campos de favorito', () => {
    const favorito = favoritoDe(comidaDePrueba('a', '2026-12-10T08:00:00.000Z'), {
      id: 'f1',
      fecha: new Date(2026, 11, 19),
    })
    const nueva = comidaRepetida(favorito, 'n', cuandoAhora(new Date(2026, 11, 20, 9)))
    expect(nueva).not.toHaveProperty('firma')
    expect(nueva).not.toHaveProperty('creado')
    expect(nueva.momento).toBe('desayuno')
  })
})

describe('favoritos', () => {
  it('un favorito guarda el contenido de la comida y su firma', () => {
    const base = comidaDePrueba('a', '2026-12-10T08:00:00.000Z', { plato: 'Tortilla de Patatas' })
    const favorito = favoritoDe(base, { id: 'f1', fecha: new Date('2026-12-20T10:00:00.000Z') })
    expect(favorito).toEqual({
      id: 'f1',
      creado: '2026-12-20T10:00:00.000Z',
      firma: 'tortilla de patatas',
      plato: base.plato,
      alimentos: base.alimentos,
      total: base.total,
      confianza: base.confianza,
      origen: base.origen,
    })
  })

  it('reconoce si una comida ya es favorita aunque el nombre cambie de forma', () => {
    const favoritos = [
      favoritoDe(comidaDePrueba('a', '2026-12-10T08:00:00.000Z', { plato: 'Yogur con nueces' }), {
        id: 'f1',
        fecha: new Date(),
      }),
    ]
    expect(favoritoDeComida({ plato: 'yogur con NUECES' }, favoritos)?.id).toBe('f1')
    expect(favoritoDeComida({ plato: 'Yogur' }, favoritos)).toBeUndefined()
  })
})

describe('sugerencias de comidas repetidas y recientes', () => {
  const comidas = [
    comidaDePrueba('tostada-1', '2026-12-15T08:00:00.000Z', { plato: 'Tostada con tomate' }),
    comidaDePrueba('lentejas-1', '2026-12-15T14:00:00.000Z', { plato: 'Lentejas' }),
    comidaDePrueba('tostada-2', '2026-12-16T08:00:00.000Z', { plato: 'tostada con tomate' }),
    comidaDePrueba('pizza', '2026-12-18T21:00:00.000Z', { plato: 'Pizza' }),
    comidaDePrueba('tostada-3', '2026-12-17T08:00:00.000Z', { plato: 'Tostada con  tomate' }),
    comidaDePrueba('lentejas-2', '2026-12-19T14:00:00.000Z', { plato: 'Lentejas' }),
    comidaDePrueba('yogur', '2026-12-19T18:00:00.000Z', { plato: 'Yogur' }),
  ]

  it('primero las más repetidas y después las más recientes, sin duplicados', () => {
    const lista = sugerencias(comidas, [])
    expect(lista.map((s) => [s.comida.id, s.veces])).toEqual([
      ['tostada-3', 3],
      ['lentejas-2', 2],
      ['yogur', 1],
      ['pizza', 1],
    ])
  })

  it('repite la versión más reciente de cada comida aunque lleguen desordenadas', () => {
    const [primera] = sugerencias([...comidas].reverse(), [])
    expect(primera?.comida.id).toBe('tostada-3')
  })

  it('no sugiere las que ya son favoritas', () => {
    const favorito = favoritoDe(
      comidaDePrueba('x', '2026-12-01T08:00:00.000Z', { plato: 'TOSTADA con tomate' }),
      {
        id: 'f',
        fecha: new Date(),
      },
    )
    expect(sugerencias(comidas, [favorito]).map((s) => s.comida.id)).toEqual([
      'lentejas-2',
      'yogur',
      'pizza',
    ])
  })

  it('respeta el máximo y funciona sin comidas', () => {
    const muchas = Array.from({ length: 20 }, (_, i) =>
      comidaDePrueba(`c${String(i)}`, `2026-12-${String(i + 1).padStart(2, '0')}T08:00:00.000Z`, {
        plato: `Plato ${String(i)}`,
      }),
    )
    expect(sugerencias(muchas, [])).toHaveLength(MAX_SUGERENCIAS)
    expect(sugerencias(muchas, [], 3).map((s) => s.comida.id)).toEqual(['c19', 'c18', 'c17'])
    expect(sugerencias([], [])).toEqual([])
  })
})
