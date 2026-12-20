// Copia en la nube: cuándo se sube, qué pasa al entrar con Google y al desconectar.
import type { Cuenta } from '../auth/sesion.ts'
import type { Almacen, EstadoCopia } from '../datos/almacen.ts'
import { fusionar, leerCopia, prepararCopia } from './datos.ts'
import type { ServiciosCopia } from './servicio.ts'

/** Tras el último cambio se espera un poco para subir varios cambios seguidos de una vez. */
export const RETRASO_SUBIDA_MS = 10_000

export type FaseCopia = 'al-dia' | 'pendiente' | 'subiendo' | 'error'

export type EstadoNube =
  | { tipo: 'cargando' }
  /** Sin cuenta de Google: no hay copia. */
  | { tipo: 'inactiva' }
  | { tipo: 'activa'; cuenta: Cuenta; fase: FaseCopia; ultima?: string | undefined }

export type ResultadoActivar =
  | { ok: true; habiaCopia: boolean; comidasRecuperadas: number }
  | { ok: false; error: 'cancelado' | 'red' | 'otro' }

/** Métodos del almacén que cambian datos que van en la copia. */
const ESCRITURAS = [
  'guardarPerfil',
  'guardarReciente',
  'guardarComida',
  'borrarComida',
  'guardarFavorito',
  'borrarFavorito',
] as const satisfies readonly (keyof Almacen)[]

/** El mismo almacén, pero avisa tras cada escritura que va en la copia. */
export function observarCambios(almacen: Almacen, alCambiar: () => void): Almacen {
  const observado: Almacen = { ...almacen }
  for (const metodo of ESCRITURAS) {
    const original = almacen[metodo].bind(almacen) as (...argumentos: unknown[]) => Promise<void>
    ;(observado[metodo] as (...argumentos: unknown[]) => Promise<void>) = async (...argumentos) => {
      await original(...argumentos)
      alCambiar()
    }
  }
  return observado
}

export interface OpcionesGestor {
  alCambiarEstado: (estado: EstadoNube) => void
  retrasoMs?: number
  ahora?: () => Date
}

export class GestorCopia {
  private readonly servicios: ServiciosCopia
  private readonly almacen: Almacen
  private readonly alCambiarEstado: (estado: EstadoNube) => void
  private readonly retrasoMs: number
  private readonly ahora: () => Date
  private estado: EstadoNube = { tipo: 'cargando' }
  private persistido: EstadoCopia = { pendiente: false }
  private temporizador: ReturnType<typeof setTimeout> | undefined
  private subida: Promise<boolean> | undefined
  /** Llegó un cambio mientras se subía: al acabar, otra vuelta. */
  private otraVuelta = false

  constructor(servicios: ServiciosCopia, almacen: Almacen, opciones: OpcionesGestor) {
    this.servicios = servicios
    this.almacen = almacen
    this.alCambiarEstado = opciones.alCambiarEstado
    this.retrasoMs = opciones.retrasoMs ?? RETRASO_SUBIDA_MS
    this.ahora = opciones.ahora ?? (() => new Date())
  }

  get actual(): EstadoNube {
    return this.estado
  }

  private poner(estado: EstadoNube) {
    this.estado = estado
    this.alCambiarEstado(estado)
  }

  private activa(fase: FaseCopia) {
    if (this.estado.tipo !== 'activa') return
    this.poner({ ...this.estado, fase, ultima: this.persistido.ultima })
  }

  private async guardarPersistido(cambios: Partial<EstadoCopia>) {
    this.persistido = { ...this.persistido, ...cambios }
    await this.almacen.guardarEstadoCopia(this.persistido)
  }

  /** Al abrir la app: lee la cuenta y sube lo que quedara pendiente. */
  async iniciar(): Promise<void> {
    const [cuenta, persistido] = await Promise.all([
      this.servicios.cuenta(),
      this.almacen.leerEstadoCopia(),
    ])
    this.persistido = persistido
    if (!cuenta) {
      this.poner({ tipo: 'inactiva' })
      return
    }
    this.poner({
      tipo: 'activa',
      cuenta,
      fase: persistido.pendiente ? 'pendiente' : 'al-dia',
      ultima: persistido.ultima,
    })
    if (persistido.pendiente) void this.subirAhora()
  }

  /** Hay datos nuevos: se suben al cabo de un rato (o al volver a abrir la app). */
  marcarCambio(): void {
    if (this.estado.tipo !== 'activa') return
    if (!this.persistido.pendiente)
      void this.guardarPersistido({ pendiente: true }).catch(console.error)
    if (this.subida) {
      this.otraVuelta = true
      return
    }
    this.activa('pendiente')
    clearTimeout(this.temporizador)
    this.temporizador = setTimeout(() => {
      void this.subirAhora()
    }, this.retrasoMs)
  }

  /** Sube ya lo que haya pendiente (la app pasa a segundo plano, «Hacer copia ahora»…). */
  subirAhora(): Promise<boolean> {
    clearTimeout(this.temporizador)
    if (this.estado.tipo !== 'activa') return Promise.resolve(false)
    if (this.subida) {
      this.otraVuelta = true
      return this.subida
    }
    this.subida = this.subir().finally(() => {
      this.subida = undefined
      if (this.otraVuelta) {
        this.otraVuelta = false
        this.marcarCambio()
      }
    })
    return this.subida
  }

  private async subir(): Promise<boolean> {
    this.activa('subiendo')
    try {
      const datos = prepararCopia(await this.almacen.volcar(), this.ahora())
      const resultado = await this.servicios.subir(datos)
      if (!resultado.ok) {
        if (resultado.error === 'cuenta') {
          // La sesión ya no es de Google (se cerró en otro sitio)
          this.poner({ tipo: 'inactiva' })
        } else {
          this.activa('error')
        }
        return false
      }
      await this.guardarPersistido({
        ultima: resultado.valor.actualizada,
        pendiente: this.otraVuelta,
      })
      this.activa(this.otraVuelta ? 'pendiente' : 'al-dia')
      return true
    } catch (error) {
      console.error(error)
      this.activa('error')
      return false
    }
  }

  /**
   * Entra con Google, recupera la copia de esa cuenta (si hay) juntándola con lo que hay
   * en el móvil y sube el resultado. Si no se puede leer la copia, se sale de Google para
   * no pisarla con los datos del móvil.
   */
  async activar(): Promise<ResultadoActivar> {
    const entrada = await this.servicios.entrar()
    if (!entrada.ok) return entrada
    const bajada = await this.servicios.bajar()
    if (!bajada.ok) {
      await this.servicios.salir().catch(console.error)
      return { ok: false, error: bajada.error === 'red' ? 'red' : 'otro' }
    }
    let comidasRecuperadas = 0
    const nube = bajada.valor && leerCopia(bajada.valor.datos)
    if (nube) {
      const fusion = fusionar(await this.almacen.volcar(), nube)
      await this.almacen.reemplazar(fusion.datos)
      comidasRecuperadas = fusion.comidasNuevas
    }
    this.persistido = { pendiente: true, ultima: bajada.valor?.actualizada }
    await this.almacen.guardarEstadoCopia(this.persistido)
    this.poner({
      tipo: 'activa',
      cuenta: entrada.entrada.cuenta,
      fase: 'pendiente',
      ultima: this.persistido.ultima,
    })
    void this.subirAhora()
    return { ok: true, habiaCopia: nube !== null, comidasRecuperadas }
  }

  /** Cierra la sesión de Google. Antes intenta subir lo pendiente; la copia se queda. */
  async desconectar(): Promise<void> {
    if (this.persistido.pendiente) await this.subirAhora()
    clearTimeout(this.temporizador)
    await this.servicios.salir()
    await this.guardarPersistido({ pendiente: false, ultima: undefined })
    this.poner({ tipo: 'inactiva' })
  }

  /** Borra la copia de la nube y cierra la sesión de Google. Los datos del móvil se quedan. */
  async borrarNube(): Promise<boolean> {
    clearTimeout(this.temporizador)
    await this.subida
    const resultado = await this.servicios.borrar()
    if (!resultado.ok) return false
    await this.servicios.salir()
    await this.guardarPersistido({ pendiente: false, ultima: undefined })
    this.poner({ tipo: 'inactiva' })
    return true
  }

  detener(): void {
    clearTimeout(this.temporizador)
  }
}
