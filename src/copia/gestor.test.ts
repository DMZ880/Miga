import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InfoCopia } from '../../worker/src/analisis/contrato.ts'
import type { Cuenta } from '../auth/sesion.ts'
import { crearAlmacen, type Almacen } from '../datos/almacen.ts'
import { perfilInicial } from '../nutricion/objetivos.ts'
import { comidaDePrueba } from '../seguimiento/prueba.ts'
import type { CopiaBajada, Resultado } from './cliente.ts'
import { prepararCopia, type DatosCopia } from './datos.ts'
import { GestorCopia, observarCambios, type EstadoNube } from './gestor.ts'
import type { ServiciosCopia } from './servicio.ts'

const CUENTA: Cuenta = { email: 'ana@ejemplo.com', nombre: 'Ana' }

let abiertos: Almacen[] = []
let n = 0
afterEach(() => {
  for (const a of abiertos) a.cerrar()
  abiertos = []
})

function nuevoAlmacen() {
  const almacen = crearAlmacen(`gestor-${String((n += 1))}`)
  abiertos.push(almacen)
  return almacen
}

/** Nube falsa: guarda lo que se sube y deja simular fallos. */
function nube({ cuenta = null as Cuenta | null, guardada = null as CopiaBajada | null } = {}) {
  const estado = { cuenta, guardada, fallarBajada: false, fallarSubida: false }
  const subidas: DatosCopia[] = []
  const salir = vi.fn(() => {
    estado.cuenta = null
    return Promise.resolve()
  })
  const subir = vi.fn((datos: DatosCopia): Promise<Resultado<InfoCopia>> => {
    if (estado.fallarSubida) return Promise.resolve({ ok: false, error: 'red' })
    subidas.push(datos)
    const info = { actualizada: `2026-12-20T10:00:0${String(subidas.length)}.000Z`, bytes: 1 }
    estado.guardada = { ...info, datos: JSON.parse(JSON.stringify(datos)) as unknown }
    return Promise.resolve({ ok: true, valor: info })
  })
  const servicios: ServiciosCopia = {
    cuenta: () => Promise.resolve(estado.cuenta),
    entrar: vi.fn(() => {
      estado.cuenta = CUENTA
      return Promise.resolve({
        ok: true as const,
        entrada: { cuenta: CUENTA, cambioDeCuenta: true },
      })
    }),
    salir,
    subir,
    bajar: () =>
      Promise.resolve(
        estado.fallarBajada
          ? { ok: false as const, error: 'red' as const }
          : { ok: true as const, valor: estado.guardada },
      ),
    borrar: vi.fn(() => {
      estado.guardada = null
      return Promise.resolve({ ok: true as const, valor: null })
    }),
  }
  return { servicios, estado, subidas, subir, salir }
}

function gestor(servicios: ServiciosCopia, almacen: Almacen) {
  const estados: EstadoNube[] = []
  const g = new GestorCopia(servicios, almacen, {
    retrasoMs: 0,
    alCambiarEstado: (e) => estados.push(e),
    ahora: () => new Date('2026-12-20T10:00:00Z'),
  })
  return { g, estados }
}

const esperar = () => new Promise((r) => setTimeout(r, 20))

describe('gestor de la copia', () => {
  it('sin cuenta de Google queda inactiva y no sube nada', async () => {
    const { servicios, subir } = nube()
    const { g } = gestor(servicios, nuevoAlmacen())

    await g.iniciar()
    g.marcarCambio()
    await esperar()

    expect(g.actual).toEqual({ tipo: 'inactiva' })
    expect(subir).not.toHaveBeenCalled()
  })

  it('al activar en un móvil nuevo recupera la copia de la cuenta y la vuelve a subir', async () => {
    const antes = prepararCopia(
      {
        perfil: perfilInicial(),
        comidas: [comidaDePrueba('a', '2026-12-18T13:00:00Z')],
        favoritos: [],
        recientes: [],
      },
      new Date('2026-12-18T20:00:00Z'),
    )
    const { servicios, subidas } = nube({
      guardada: { actualizada: '2026-12-18T20:00:00.000Z', bytes: 1, datos: antes },
    })
    const almacen = nuevoAlmacen()
    await almacen.guardarComida(comidaDePrueba('b', '2026-12-20T09:00:00Z'))
    const { g } = gestor(servicios, almacen)
    await g.iniciar()

    const resultado = await g.activar()
    await esperar()

    expect(resultado).toEqual({ ok: true, habiaCopia: true, comidasRecuperadas: 1 })
    expect(await almacen.leerPerfil()).toEqual(perfilInicial())
    expect((await almacen.volcar()).comidas.map((c) => c.id).sort()).toEqual(['a', 'b'])
    expect(
      subidas
        .at(-1)
        ?.comidas.map((c) => c.id)
        .sort(),
    ).toEqual(['a', 'b'])
    expect(g.actual).toMatchObject({ tipo: 'activa', cuenta: CUENTA, fase: 'al-dia' })
    expect(await almacen.leerEstadoCopia()).toEqual({
      pendiente: false,
      ultima: '2026-12-20T10:00:01.000Z',
    })
  })

  it('si no puede leer la copia de la cuenta, sale de Google y no sube nada encima', async () => {
    const { servicios, estado, subir, salir } = nube()
    estado.fallarBajada = true
    const { g } = gestor(servicios, nuevoAlmacen())
    await g.iniciar()

    expect(await g.activar()).toEqual({ ok: false, error: 'red' })
    expect(salir).toHaveBeenCalled()
    expect(subir).not.toHaveBeenCalled()
    expect(g.actual).toEqual({ tipo: 'inactiva' })
  })

  it('sube tras los cambios y recuerda lo pendiente si falla', async () => {
    const { servicios, estado, subidas } = nube({ cuenta: CUENTA })
    const almacen = nuevoAlmacen()
    const { g } = gestor(servicios, almacen)
    const observado = observarCambios(almacen, () => {
      g.marcarCambio()
    })
    await g.iniciar()

    estado.fallarSubida = true
    await observado.guardarComida(comidaDePrueba('a', '2026-12-20T09:00:00Z'))
    await vi.waitFor(() => {
      expect(g.actual).toMatchObject({ fase: 'error' })
    })
    expect((await almacen.leerEstadoCopia()).pendiente).toBe(true)

    // Al volver a abrir la app se sube lo pendiente
    estado.fallarSubida = false
    const { g: otraVez } = gestor(servicios, almacen)
    await otraVez.iniciar()
    await vi.waitFor(() => {
      expect(otraVez.actual).toMatchObject({ fase: 'al-dia' })
    })
    expect(subidas).toHaveLength(1)
    expect((await almacen.leerEstadoCopia()).pendiente).toBe(false)
  })

  it('el uso del día no cuenta como cambio', async () => {
    const { subir } = nube({ cuenta: CUENTA })
    const almacen = nuevoAlmacen()
    const alCambiar = vi.fn()
    const observado = observarCambios(almacen, alCambiar)

    await observado.guardarUso({ dia: '2026-12-20', usados: 1, limite: 20, restantes: 19 })
    await observado.borrarComida('nada')

    expect(alCambiar).toHaveBeenCalledTimes(1)
    expect(subir).not.toHaveBeenCalled()
  })

  it('borrar la copia la quita de la nube, sale de Google y deja los datos del móvil', async () => {
    const { servicios, estado } = nube({ cuenta: CUENTA })
    const almacen = nuevoAlmacen()
    await almacen.guardarComida(comidaDePrueba('a', '2026-12-20T09:00:00Z'))
    const { g } = gestor(servicios, almacen)
    await g.iniciar()
    await g.subirAhora()

    expect(await g.borrarNube()).toBe(true)

    expect(estado.guardada).toBeNull()
    expect(estado.cuenta).toBeNull()
    expect(g.actual).toEqual({ tipo: 'inactiva' })
    expect(await almacen.comidasDelDia('2026-12-20')).toHaveLength(1)
  })
})
