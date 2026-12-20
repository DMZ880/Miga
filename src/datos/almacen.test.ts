import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { perfilInicial } from '../nutricion/objetivos.ts'
import { crearAlmacen, type Almacen, type Comida } from './almacen.ts'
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
    const perfil = { ...perfilInicial(), objetivo: 'perder' as const, kcalObjetivo: 1750 }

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

describe('claveDia', () => {
  it('usa el día local con ceros a la izquierda', () => {
    expect(claveDia(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
