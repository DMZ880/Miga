import type { InfoCopia } from '../../worker/src/analisis/contrato.ts'
import { GoogleCanceladoError, olvidarGoogle, tokenDeGoogle } from '../auth/google.ts'
import type { Cuenta, EntradaGoogle, Sesion } from '../auth/sesion.ts'
import { bajarCopia, borrarCopia, subirCopia, type CopiaBajada, type Resultado } from './cliente.ts'
import type { DatosCopia } from './datos.ts'

export type ResultadoEntrar =
  { ok: true; entrada: EntradaGoogle } | { ok: false; error: 'cancelado' | 'red' | 'otro' }

/** Copia en la nube con una cuenta de Google. */
export interface ServiciosCopia {
  /** La cuenta de Google de la sesión, o `null` si es anónima. */
  cuenta(): Promise<Cuenta | null>
  /** Abre el selector de cuentas de Google y entra con la elegida. */
  entrar(): Promise<ResultadoEntrar>
  /** Cierra la sesión de Google (la copia sigue en la nube). */
  salir(): Promise<void>
  subir(datos: DatosCopia): Promise<Resultado<InfoCopia>>
  bajar(): Promise<Resultado<CopiaBajada | null>>
  borrar(): Promise<Resultado<null>>
}

function esErrorDeRed(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'auth/network-request-failed'
  )
}

export function crearServiciosCopia(
  sesion: Sesion,
  urlWorker: string,
  clienteWebGoogle: string,
): ServiciosCopia {
  const opciones = { urlWorker, obtenerToken: (forzar?: boolean) => sesion.obtenerToken(forzar) }
  return {
    cuenta: () => sesion.cuenta(),
    async entrar() {
      try {
        const idToken = await tokenDeGoogle(clienteWebGoogle)
        return { ok: true, entrada: await sesion.entrarConGoogle(idToken) }
      } catch (error) {
        if (error instanceof GoogleCanceladoError) return { ok: false, error: 'cancelado' }
        console.error(error)
        return { ok: false, error: esErrorDeRed(error) ? 'red' : 'otro' }
      }
    },
    async salir() {
      await sesion.salir()
      await olvidarGoogle()
    },
    subir: (datos) => subirCopia(datos, opciones),
    bajar: () => bajarCopia(opciones),
    borrar: () => borrarCopia(opciones),
  }
}
