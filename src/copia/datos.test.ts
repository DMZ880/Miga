import { describe, expect, it } from 'vitest'
import type { Favorito } from '../datos/almacen.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import { comidaDePrueba } from '../seguimiento/prueba.ts'
import { fusionar, leerCopia, prepararCopia, type DatosLocales } from './datos.ts'

const perfil: Perfil = { objetivo: 'perder', kcalObjetivo: 1800, proteinaObjetivo: 140 }

function favorito(id: string, firma: string): Favorito {
  const { plato, alimentos, total, confianza, origen } = comidaDePrueba('x', '2026-12-01T10:00:00Z')
  return { id, firma, creado: '2026-12-01T10:00:00Z', plato, alimentos, total, confianza, origen }
}

function locales(cambios: Partial<DatosLocales> = {}): DatosLocales {
  return { perfil: undefined, comidas: [], favoritos: [], recientes: [], ...cambios }
}

describe('preparar la copia', () => {
  it('lleva todo menos las miniaturas', () => {
    const conFoto = comidaDePrueba('a', '2026-12-19T13:00:00Z', {
      miniatura: 'data:image/jpeg;base64,xx',
    })
    const copia = prepararCopia(
      locales({
        perfil,
        comidas: [conFoto],
        favoritos: [{ ...favorito('f', 'tortilla'), miniatura: 'data:' }],
        recientes: ['pan'],
      }),
      new Date('2026-12-20T10:00:00Z'),
    )
    expect(copia.version).toBe(1)
    expect(copia.creada).toBe('2026-12-20T10:00:00.000Z')
    expect(copia.perfil).toEqual(perfil)
    expect(copia.comidas[0]).not.toHaveProperty('miniatura')
    expect(copia.favoritos[0]).not.toHaveProperty('miniatura')
    expect(conFoto.miniatura).toBeDefined() // no toca lo que hay en el móvil
    expect(copia.recientes).toEqual(['pan'])
  })

  it('sobrevive a pasar por JSON y volver a leerse', () => {
    const copia = prepararCopia(
      locales({
        perfil,
        comidas: [comidaDePrueba('a', '2026-12-19T13:00:00Z')],
        favoritos: [favorito('f', 'arroz')],
      }),
      new Date(),
    )
    expect(leerCopia(JSON.parse(JSON.stringify(copia)))).toEqual(copia)
  })
})

describe('leer una copia', () => {
  it('rechaza lo que no es una copia de esta versión', () => {
    expect(leerCopia(null)).toBeNull()
    expect(leerCopia([])).toBeNull()
    expect(leerCopia({ version: 2, comidas: [] })).toBeNull()
  })

  it('descarta solo los elementos con forma rara', () => {
    const buena = comidaDePrueba('a', '2026-12-19T13:00:00Z')
    const copia = leerCopia({
      version: 1,
      perfil: { objetivo: 'volar', kcalObjetivo: 1 },
      comidas: [
        buena,
        { ...buena, id: 'b', dia: '19/12/2026' },
        { ...buena, id: 'c', total: { kcal: 'mucho' } },
        'nada',
      ],
      favoritos: [favorito('f', 'x'), { id: 'g' }],
      recientes: ['pan', 3],
    })
    expect(copia?.perfil).toBeNull()
    expect(copia?.comidas.map((c) => c.id)).toEqual(['a'])
    expect(copia?.favoritos.map((f) => f.id)).toEqual(['f'])
    expect(copia?.recientes).toEqual(['pan'])
  })

  it('acepta un perfil sin objetivo (sin datos no hay metas)', () => {
    const copia = leerCopia({
      version: 1,
      creada: '',
      perfil: { objetivo: 'mantener', apodo: 'Ana' },
      comidas: [],
      favoritos: [],
      recientes: [],
    })
    expect(copia?.perfil).toEqual({ objetivo: 'mantener', apodo: 'Ana' })
  })
})

describe('fusionar con lo del móvil', () => {
  const nube = (cambios: Partial<DatosLocales> = {}) => prepararCopia(locales(cambios), new Date())

  it('en un móvil vacío lo recupera todo', () => {
    const { datos, comidasNuevas } = fusionar(
      locales(),
      nube({
        perfil,
        comidas: [comidaDePrueba('a', '2026-12-19T13:00:00Z')],
        favoritos: [favorito('f', 'x')],
      }),
    )
    expect(datos.perfil).toEqual(perfil)
    expect(datos.comidas).toHaveLength(1)
    expect(datos.favoritos).toHaveLength(1)
    expect(comidasNuevas).toBe(1)
  })

  it('no pierde nada de ningún lado y, si algo está en los dos, gana el móvil', () => {
    const enElMovil = comidaDePrueba('a', '2026-12-19T13:00:00Z', {
      plato: 'Del móvil',
      miniatura: 'data:',
    })
    const { datos, comidasNuevas } = fusionar(
      locales({
        perfil: { ...perfil, kcalObjetivo: 2000 },
        comidas: [enElMovil, comidaDePrueba('b', '2026-12-18T13:00:00Z')],
        favoritos: [favorito('f1', 'tortilla')],
        recientes: ['pan', 'Arroz'],
      }),
      nube({
        perfil,
        comidas: [
          comidaDePrueba('a', '2026-12-19T13:00:00Z', { plato: 'De la nube' }),
          comidaDePrueba('c', '2026-12-10T13:00:00Z'),
        ],
        favoritos: [favorito('f2', 'tortilla'), favorito('f3', 'lentejas')],
        recientes: ['arroz', 'fruta'],
      }),
    )
    expect(datos.perfil?.kcalObjetivo).toBe(2000)
    expect(datos.comidas.map((c) => c.id).sort()).toEqual(['a', 'b', 'c'])
    expect(datos.comidas.find((c) => c.id === 'a')).toBe(enElMovil)
    expect(comidasNuevas).toBe(1)
    // Mismo plato (misma firma) en los dos lados: un solo favorito
    expect(datos.favoritos.map((f) => f.id)).toEqual(['f1', 'f3'])
    expect(datos.recientes).toEqual(['pan', 'Arroz', 'fruta'])
  })

  describe('perfil', () => {
    const datos = {
      sexo: 'hombre',
      edad: 24,
      pesoKg: 79,
      alturaCm: 172,
      actividad: 'ligera',
      fuerza: false,
    } as const
    const completo: Perfil = {
      objetivo: 'perder',
      datos,
      kcalObjetivo: 2300,
      proteinaObjetivo: 110,
    }
    const aMedias: Perfil = {
      objetivo: 'mantener',
      apodo: 'Ana',
      datos: { sexo: 'mujer', actividad: 'ligera', fuerza: false },
    }
    const elegido = (local: Perfil, copia: Perfil) =>
      fusionar(locales({ perfil: local }), nube({ perfil: copia })).datos.perfil

    it('uno a medias no borra el completo de la copia, pero conserva el apodo', () => {
      expect(elegido(aMedias, completo)).toEqual({ ...completo, apodo: 'Ana' })
    })

    it('ni borra una situación especial de la copia', () => {
      const conSituacion: Perfil = { objetivo: 'mantener', situaciones: ['embarazo'] }
      expect(elegido(aMedias, conSituacion)?.situaciones).toEqual(['embarazo'])
    })

    it('si el del móvil está completo o los dos están a medias, gana el del móvil', () => {
      const otro: Perfil = { ...completo, kcalObjetivo: 1900 }
      expect(elegido(otro, completo)).toBe(otro)
      expect(elegido(aMedias, { objetivo: 'ganar' })).toBe(aMedias)
      const conSituacion: Perfil = { objetivo: 'mantener', situaciones: ['tca'] }
      expect(elegido(conSituacion, completo)).toBe(conSituacion)
    })
  })
})
