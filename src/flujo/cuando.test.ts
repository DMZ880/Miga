import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { fusionar, leerCopia, prepararCopia } from '../copia/datos.ts'
import { crearAlmacen } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { agruparPorDia, totalDelDia } from '../seguimiento/dias.ts'
import { comidaDePrueba } from '../seguimiento/prueba.ts'
import {
  camposCuando,
  conDia,
  conHora,
  conMomento,
  cuandoAhora,
  cuandoDe,
  esFutura,
  moverComida,
  saltarMinutos,
  sumarMinutos,
  type Cuando,
} from './cuando.ts'

const A_LAS_SEIS = new Date(2026, 11, 22, 18, 0, 30)
const hora = ({ fecha }: Cuando) => [claveDia(fecha), fecha.getHours(), fecha.getMinutes()]
/** Comida guardada a una fecha local, como la guarda la app. */
const guardada = (id: string, fecha: Date, momento = cuandoAhora(fecha).momento) =>
  comidaDePrueba(id, fecha.toISOString(), { dia: claveDia(fecha), momento })

describe('cambiar la hora', () => {
  it('por defecto es ahora, con el tipo según la hora', () => {
    expect(cuandoAhora(A_LAS_SEIS)).toEqual({
      fecha: A_LAS_SEIS,
      momento: 'merienda',
      momentoElegido: false,
    })
  })

  it('propone el tipo que corresponde a la hora nueva', () => {
    const alMediodia = conHora(cuandoAhora(A_LAS_SEIS), 14, 0)
    expect(hora(alMediodia)).toEqual(['2026-12-22', 14, 0])
    expect(alMediodia.momento).toBe('comida')
    expect(conHora(alMediodia, 9, 30).momento).toBe('desayuno')
  })

  it('respeta el tipo elegido a mano, aunque sea el mismo que se proponía', () => {
    const picoteo = conMomento(cuandoAhora(A_LAS_SEIS), 'picoteo')
    expect(conHora(picoteo, 14, 0).momento).toBe('picoteo')
    const merienda = conMomento(cuandoAhora(A_LAS_SEIS), 'merienda')
    expect(conHora(merienda, 14, 0).momento).toBe('merienda')
  })

  it('poner la misma hora no cambia nada', () => {
    const ahora = cuandoAhora(A_LAS_SEIS)
    expect(conHora(ahora, 18, 0)).toBe(ahora)
  })

  it('suma y resta sin salirse del día', () => {
    const tarde = conHora(cuandoAhora(A_LAS_SEIS), 23, 50)
    expect(hora(sumarMinutos(tarde, 60))).toEqual(['2026-12-22', 0, 50])
    expect(hora(sumarMinutos(conHora(tarde, 0, 10), -60))).toEqual(['2026-12-22', 23, 10])
  })

  it('los minutos saltan de cinco en cinco a horas redondas', () => {
    const a = (minutos: number) => conHora(cuandoAhora(A_LAS_SEIS), 14, minutos)
    expect(hora(saltarMinutos(a(7), 1))).toEqual(['2026-12-22', 14, 10])
    expect(hora(saltarMinutos(a(7), -1))).toEqual(['2026-12-22', 14, 5])
    expect(hora(saltarMinutos(a(55), 1))).toEqual(['2026-12-22', 15, 0])
    expect(hora(saltarMinutos(a(0), -1))).toEqual(['2026-12-22', 13, 55])
  })
})

describe('cambiar el día', () => {
  it('conserva la hora y el tipo, y `creada` y `dia` cuentan lo mismo', () => {
    const ayer = conDia(conHora(cuandoAhora(A_LAS_SEIS), 14, 5), '2026-12-21')
    expect(hora(ayer)).toEqual(['2026-12-21', 14, 5])
    expect(camposCuando(ayer)).toEqual({
      creada: new Date(2026, 11, 21, 14, 5).toISOString(),
      dia: '2026-12-21',
      momento: 'comida',
    })
  })

  it('cruza meses y años', () => {
    const enero = cuandoAhora(new Date(2027, 0, 1, 13, 0))
    expect(hora(conDia(enero, '2026-12-31'))).toEqual(['2026-12-31', 13, 0])
  })

  it('cerca de medianoche cada comida se queda en su día local', () => {
    const pasadas = new Date(2026, 11, 22, 0, 20)
    const cena = conDia(conHora(cuandoAhora(pasadas), 23, 55), '2026-12-21')
    expect(camposCuando(cena)).toMatchObject({ dia: '2026-12-21', momento: 'cena' })
    expect(claveDia(new Date(camposCuando(cena).creada))).toBe('2026-12-21')
    const madrugada = conHora(cuandoAhora(pasadas), 0, 5)
    expect(claveDia(new Date(camposCuando(madrugada).creada))).toBe('2026-12-22')
  })
})

describe('fechas futuras', () => {
  it('no vale una hora de hoy que aún no ha llegado, pero ayer sí', () => {
    const cena = conHora(cuandoAhora(A_LAS_SEIS), 21, 0)
    expect(esFutura(cena.fecha, A_LAS_SEIS)).toBe(true)
    expect(esFutura(conDia(cena, '2026-12-21').fecha, A_LAS_SEIS)).toBe(false)
    expect(esFutura(conDia(cena, '2026-12-23').fecha, A_LAS_SEIS)).toBe(true)
  })

  it('vale ahora mismo y el minuto en curso', () => {
    expect(esFutura(A_LAS_SEIS, A_LAS_SEIS)).toBe(false)
    const antes = conHora(cuandoAhora(A_LAS_SEIS), 17, 0)
    expect(esFutura(conHora(antes, 18, 0).fecha, A_LAS_SEIS)).toBe(false)
  })
})

describe('una comida ya guardada', () => {
  it('se sabe si el tipo se eligió a mano comparándolo con la hora', () => {
    const fecha = new Date(2026, 11, 22, 14, 0)
    expect(cuandoDe(guardada('a', fecha)).momentoElegido).toBe(false)
    expect(cuandoDe(guardada('a', fecha, 'picoteo')).momentoElegido).toBe(true)
  })

  it('cambiar solo el tipo no toca la fecha', () => {
    const comida = guardada('a', A_LAS_SEIS)
    const cena = moverComida(comida, conMomento(cuandoDe(comida), 'cena'))
    expect(cena).toEqual({ ...comida, momento: 'cena' })
  })

  it('tras un viaje manda el día en que se guardó', () => {
    const comida = { ...guardada('a', new Date(2026, 11, 22, 1, 0)), dia: '2026-12-21' }
    expect(hora(cuandoDe(comida))).toEqual(['2026-12-21', 1, 0])
    // Sin mover la fecha, se queda exactamente como estaba
    expect(moverComida(comida, conMomento(cuandoDe(comida), 'cena'))).toEqual({
      ...comida,
      momento: 'cena',
    })
  })

  it('al moverla cuenta en el día nuevo, deja de contar en el anterior y queda en orden', async () => {
    const almacen = crearAlmacen('mover')
    const desayunoAyer = guardada('desayuno', new Date(2026, 11, 21, 9, 0))
    const cenaAyer = guardada('cena', new Date(2026, 11, 21, 21, 0))
    const olvidada = guardada('olvidada', A_LAS_SEIS)
    for (const c of [cenaAyer, olvidada, desayunoAyer]) await almacen.guardarComida(c)
    const kcal = async (dia: string) => totalDelDia(await almacen.comidasDelDia(dia)).kcal
    expect([await kcal('2026-12-21'), await kcal('2026-12-22')]).toEqual([1000, 500])

    const cuando = conDia(conHora(cuandoDe(olvidada), 14, 0), '2026-12-21')
    await almacen.guardarComida(moverComida(olvidada, cuando))

    expect([await kcal('2026-12-21'), await kcal('2026-12-22')]).toEqual([1500, 0])
    const enOrden = ['desayuno', 'olvidada', 'cena']
    expect((await almacen.comidasDelDia('2026-12-21')).map((c) => c.id)).toEqual(enOrden)
    const semana = await almacen.comidasEntre('2026-12-21', '2026-12-27')
    expect(
      agruparPorDia(semana)
        .get('2026-12-21')
        ?.map((c) => c.id),
    ).toEqual(enOrden)
    expect((await almacen.comidasRecientes(9)).map((c) => c.id)).toEqual([...enOrden].reverse())

    // Deshacer: se vuelve a guardar la de antes
    await almacen.guardarComida(olvidada)
    expect([await kcal('2026-12-21'), await kcal('2026-12-22')]).toEqual([1000, 500])
    almacen.cerrar()
  })

  it('al eliminarla se restan sus kcal y nutrientes del día', async () => {
    const almacen = crearAlmacen('eliminar')
    const una = guardada('una', new Date(2026, 11, 22, 9, 0))
    const otra = guardada('otra', new Date(2026, 11, 22, 14, 0))
    await almacen.guardarComida(una)
    await almacen.guardarComida(otra)
    expect(totalDelDia(await almacen.comidasDelDia('2026-12-22'))).toMatchObject({
      kcal: 1000,
      proteinas: 60,
      fibra: 4,
    })
    await almacen.borrarComida('una')
    expect(totalDelDia(await almacen.comidasDelDia('2026-12-22'))).toEqual(otra.total)
    almacen.cerrar()
  })

  it('una comida movida se copia en la nube y se recupera igual', () => {
    const comida = guardada('a', A_LAS_SEIS)
    const movida = moverComida(comida, conDia(cuandoDe(comida), '2026-12-20'))
    const local = { perfil: undefined, comidas: [movida], favoritos: [], recientes: [] }
    const copia = leerCopia(JSON.parse(JSON.stringify(prepararCopia(local, A_LAS_SEIS))))
    if (!copia) throw new Error('copia no válida')
    expect(fusionar({ ...local, comidas: [] }, copia).datos.comidas).toEqual([movida])
  })
})
