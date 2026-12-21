import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { afterEach, describe, expect, it } from 'vitest'
import { perfilInicial } from '../nutricion/objetivos.ts'
import {
  crearAlmacen,
  MAX_RECIENTES,
  VERSION_BD,
  type Almacen,
  type Comida,
  type Favorito,
} from './almacen.ts'
import { claveDia } from './fechas.ts'

let abiertos: Almacen[] = []
let nombres = 0
function nuevoAlmacen(nombre = `prueba-${String((nombres += 1))}`) {
  const almacen = crearAlmacen(nombre)
  abiertos.push(almacen)
  return { almacen, nombre }
}

afterEach(() => {
  for (const almacen of abiertos) almacen.cerrar()
  abiertos = []
})

function comida(id: string, creada: string, cambios: Partial<Comida> = {}): Comida {
  return {
    id,
    creada,
    dia: creada.slice(0, 10),
    momento: 'comida',
    plato: 'Arroz con pollo',
    alimentos: [
      {
        nombre: 'Arroz',
        cantidad: '1 plato',
        gramos: 200,
        kcal: 260,
        proteinas: 5,
        carbohidratos: 56,
        grasas: 1,
        fibra: 1,
        azucares: 0,
        manual: false,
      },
    ],
    total: { kcal: 260, proteinas: 5, carbohidratos: 56, grasas: 1, fibra: 1, azucares: 0 },
    confianza: 'media',
    origen: 'foto',
    ...cambios,
  }
}

describe('almacén local (IndexedDB)', () => {
  it('sin datos no hay perfil (primera vez: bienvenida)', async () => {
    const { almacen } = nuevoAlmacen()
    await expect(almacen.leerPerfil()).resolves.toBeUndefined()
    await expect(almacen.comidasDelDia('2026-12-19')).resolves.toEqual([])
  })

  it('guarda el perfil y lo lee tras cerrar y volver a abrir', async () => {
    const { almacen, nombre } = nuevoAlmacen()
    const perfil = {
      ...perfilInicial(),
      objetivo: 'perder' as const,
      apodo: 'Ana',
      datos: {
        sexo: 'mujer' as const,
        edad: 30,
        pesoKg: 60,
        alturaCm: 165,
        actividad: 'moderada' as const,
        fuerza: false,
      },
      kcalObjetivo: 1750,
      proteinaObjetivo: 85,
    }

    await almacen.guardarPerfil(perfil)
    almacen.cerrar()

    const { almacen: reabierto } = nuevoAlmacen(nombre)
    await expect(reabierto.leerPerfil()).resolves.toEqual(perfil)
  })

  it('guarda comidas, las lee por día en orden y sobreviven a reabrir', async () => {
    const { almacen, nombre } = nuevoAlmacen()
    await almacen.guardarComida(comida('cena', '2026-12-19T21:00:00.000Z', { momento: 'cena' }))
    await almacen.guardarComida(comida('desayuno', '2026-12-19T08:00:00.000Z'))
    await almacen.guardarComida(comida('ayer', '2026-12-18T14:00:00.000Z'))
    almacen.cerrar()

    const { almacen: reabierto } = nuevoAlmacen(nombre)
    const hoy = await reabierto.comidasDelDia('2026-12-19')
    expect(hoy.map((c) => c.id)).toEqual(['desayuno', 'cena'])
    expect(hoy[1]).toEqual(comida('cena', '2026-12-19T21:00:00.000Z', { momento: 'cena' }))
  })

  it('borra una comida (Deshacer)', async () => {
    const { almacen } = nuevoAlmacen()
    await almacen.guardarComida(comida('a', '2026-12-19T08:00:00.000Z'))
    await almacen.guardarComida(comida('b', '2026-12-19T09:00:00.000Z'))

    await almacen.borrarComida('a')

    expect((await almacen.comidasDelDia('2026-12-19')).map((c) => c.id)).toEqual(['b'])
  })

  it('guarda el último uso conocido del límite diario', async () => {
    const { almacen } = nuevoAlmacen()
    const uso = { dia: '2026-12-19', usados: 2, limite: 20, restantes: 18 }
    await almacen.guardarUso(uso)
    await expect(almacen.leerUso()).resolves.toEqual(uso)
  })
})

describe('descripciones recientes', () => {
  it('guarda la más reciente primero, sin repetir y como mucho MAX_RECIENTES', async () => {
    const { almacen } = nuevoAlmacen()
    await expect(almacen.leerRecientes()).resolves.toEqual([])

    for (const texto of ['Yogur', 'Tostada  con tomate', 'yogur', 'a', 'b', 'c', 'd']) {
      await almacen.guardarReciente(texto)
    }

    expect(await almacen.leerRecientes()).toEqual([
      'd',
      'c',
      'b',
      'a',
      'yogur',
      'Tostada con tomate',
    ])

    await almacen.guardarReciente('e')
    const recientes = await almacen.leerRecientes()
    expect(recientes).toHaveLength(MAX_RECIENTES)
    expect(recientes[0]).toBe('e')
    expect(recientes).not.toContain('Tostada con tomate')
  })
})

describe('historial y favoritos', () => {
  it('lee las comidas de un intervalo de días, ambos incluidos y en orden', async () => {
    const { almacen } = nuevoAlmacen()
    await almacen.guardarComida(comida('lunes', '2026-12-14T13:00:00.000Z'))
    await almacen.guardarComida(comida('domingo', '2026-12-20T09:00:00.000Z'))
    await almacen.guardarComida(comida('miercoles', '2026-12-16T20:00:00.000Z'))
    await almacen.guardarComida(comida('antes', '2026-12-13T20:00:00.000Z'))
    await almacen.guardarComida(comida('despues', '2026-12-21T08:00:00.000Z'))

    const semana = await almacen.comidasEntre('2026-12-14', '2026-12-20')
    expect(semana.map((c) => c.id)).toEqual(['lunes', 'miercoles', 'domingo'])
  })

  it('lee las últimas comidas, la más reciente primero y con límite', async () => {
    const { almacen } = nuevoAlmacen()
    await almacen.guardarComida(comida('b', '2026-12-18T09:00:00.000Z'))
    await almacen.guardarComida(comida('c', '2026-12-19T09:00:00.000Z'))
    await almacen.guardarComida(comida('a', '2026-12-17T09:00:00.000Z'))

    expect((await almacen.comidasRecientes(2)).map((c) => c.id)).toEqual(['c', 'b'])
    expect(await almacen.comidasRecientes(10)).toHaveLength(3)
  })

  it('edita una comida guardándola con el mismo id', async () => {
    const { almacen } = nuevoAlmacen()
    await almacen.guardarComida(comida('a', '2026-12-19T08:00:00.000Z'))
    await almacen.guardarComida(comida('a', '2026-12-19T08:00:00.000Z', { momento: 'cena' }))

    const dia = await almacen.comidasDelDia('2026-12-19')
    expect(dia).toHaveLength(1)
    expect(dia[0]?.momento).toBe('cena')
  })

  it('guarda, lee (el más reciente primero) y borra favoritos', async () => {
    const { almacen, nombre } = nuevoAlmacen()
    const base = comida('x', '2026-12-19T08:00:00.000Z')
    const favorito = (id: string, creado: string): Favorito => ({
      id,
      creado,
      firma: id,
      plato: base.plato,
      alimentos: base.alimentos,
      total: base.total,
      confianza: base.confianza,
      origen: base.origen,
    })
    await expect(almacen.leerFavoritos()).resolves.toEqual([])
    await almacen.guardarFavorito(favorito('viejo', '2026-12-01T08:00:00.000Z'))
    await almacen.guardarFavorito(favorito('nuevo', '2026-12-19T08:00:00.000Z'))
    almacen.cerrar()

    const { almacen: reabierto } = nuevoAlmacen(nombre)
    expect((await reabierto.leerFavoritos()).map((f) => f.id)).toEqual(['nuevo', 'viejo'])
    await reabierto.borrarFavorito('viejo')
    expect((await reabierto.leerFavoritos()).map((f) => f.id)).toEqual(['nuevo'])
  })
})

describe('copia en la nube', () => {
  it('vuelca todo y lo sustituye en otra base de datos', async () => {
    const { almacen: origen } = nuevoAlmacen()
    await origen.guardarPerfil(perfilInicial())
    await origen.guardarComida(comida('a', '2026-12-19T13:00:00.000Z'))
    await origen.guardarReciente('pan con tomate')
    const volcado = await origen.volcar()
    expect(volcado.comidas.map((c) => c.id)).toEqual(['a'])
    expect(volcado.recientes).toEqual(['pan con tomate'])

    const { almacen: destino } = nuevoAlmacen()
    await destino.guardarComida(comida('vieja', '2026-12-01T13:00:00.000Z'))
    await destino.guardarUso({ dia: '2026-12-19', usados: 1, limite: 20, restantes: 19 })
    await destino.reemplazar(volcado)

    expect(await destino.volcar()).toEqual(volcado)
    expect(await destino.comidasDelDia('2026-12-19')).toHaveLength(1)
    // El uso del día no forma parte de la copia y se queda como estaba
    expect((await destino.leerUso())?.usados).toBe(1)
  })

  it('sin perfil en los datos, quita el que hubiera', async () => {
    const { almacen } = nuevoAlmacen()
    await almacen.guardarPerfil(perfilInicial())

    await almacen.reemplazar({ perfil: undefined, comidas: [], favoritos: [], recientes: [] })

    expect(await almacen.leerPerfil()).toBeUndefined()
  })

  it('recuerda el estado de la copia', async () => {
    const { almacen } = nuevoAlmacen()
    expect(await almacen.leerEstadoCopia()).toEqual({ pendiente: false })

    await almacen.guardarEstadoCopia({ ultima: '2026-12-20T10:00:00.000Z', pendiente: true })

    expect(await almacen.leerEstadoCopia()).toEqual({
      ultima: '2026-12-20T10:00:00.000Z',
      pendiente: true,
    })
  })
})

describe('migración desde la base de datos de la Fase 2 (versión 1)', () => {
  it('conserva perfil, uso, recientes y comidas, y añade favoritos y el índice de recientes', async () => {
    const nombre = `fase2-${String((nombres += 1))}`
    const perfil = { ...perfilInicial(), kcalObjetivo: 1900 }
    const uso = { dia: '2026-12-19', usados: 3, limite: 20, restantes: 17 }
    const desayuno = comida('desayuno', '2026-12-19T08:00:00.000Z', { miniatura: 'data:x' })
    const cena = comida('cena', '2026-12-18T21:00:00.000Z', { momento: 'cena', origen: 'texto' })

    // Base de datos tal cual la dejaba la Fase 2
    const v1 = await openDB(nombre, 1, {
      upgrade(bd) {
        bd.createObjectStore('ajustes')
        bd.createObjectStore('comidas', { keyPath: 'id' }).createIndex('dia', 'dia')
      },
    })
    await v1.put('ajustes', perfil, 'perfil')
    await v1.put('ajustes', uso, 'uso')
    await v1.put('ajustes', ['Yogur con nueces'], 'recientes')
    await v1.put('comidas', desayuno)
    await v1.put('comidas', cena)
    v1.close()

    const { almacen } = nuevoAlmacen(nombre)
    // Un perfil sin datos corporales ya no tiene objetivo: se conserva lo demás
    await expect(almacen.leerPerfil()).resolves.toEqual({ objetivo: perfil.objetivo })
    await expect(almacen.leerUso()).resolves.toEqual(uso)
    await expect(almacen.leerRecientes()).resolves.toEqual(['Yogur con nueces'])
    await expect(almacen.comidasDelDia('2026-12-19')).resolves.toEqual([desayuno])
    await expect(almacen.comidasDelDia('2026-12-18')).resolves.toEqual([cena])
    // Las comidas antiguas entran en el índice nuevo
    await expect(almacen.comidasRecientes(5)).resolves.toEqual([desayuno, cena])
    await expect(almacen.leerFavoritos()).resolves.toEqual([])
    almacen.cerrar()

    const comprobacion = await openDB(nombre)
    expect(comprobacion.version).toBe(VERSION_BD)
    expect([...comprobacion.objectStoreNames].sort()).toEqual(['ajustes', 'comidas', 'favoritos'])
    comprobacion.close()
  })
})

describe('claveDia', () => {
  it('usa el día local con ceros a la izquierda', () => {
    expect(claveDia(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
