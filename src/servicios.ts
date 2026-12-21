import type { PeticionAnalisis, UsoDiario } from '../worker/src/analisis/contrato.ts'
import { analizar, consultarUso, type ResultadoAnalisis } from './analisis/cliente.ts'
import { crearSesion } from './auth/sesion.ts'
import { leerConfig } from './config.ts'
import { crearServiciosCopia, type ServiciosCopia } from './copia/servicio.ts'
import { serviciosFalsos } from './servicios-falsos.ts'

export interface Servicios {
  /** Analiza una descripción o una foto. `signal` permite cancelarlo. */
  analizar(peticion: PeticionAnalisis, signal?: AbortSignal): Promise<ResultadoAnalisis>
  /** Análisis que quedan hoy, sin gastar ninguno; `null` si no se puede saber. */
  consultarUso(): Promise<UsoDiario | null>
  /** Inicia la sesión anónima en segundo plano para que el primer análisis no espere. */
  precalentar(): void
  /** Copia en la nube con Google. `undefined` si no está configurada. */
  copia?: ServiciosCopia | undefined
}

export type EstadoServicios = { ok: true; servicios: Servicios } | { ok: false; faltan: string[] }

function crearServicios(): EstadoServicios {
  if (import.meta.env.DEV && import.meta.env.VITE_IA_FALSA === '1') {
    return { ok: true, servicios: serviciosFalsos() }
  }
  const resultado = leerConfig(import.meta.env)
  if (!resultado.ok) return resultado
  const { firebase, urlWorker, clienteWebGoogle } = resultado.config
  const sesion = crearSesion(firebase)
  return {
    ok: true,
    servicios: {
      analizar: (peticion, signal) =>
        analizar(peticion, {
          urlWorker,
          obtenerToken: (forzar) => sesion.obtenerToken(forzar),
          ...(signal ? { signal } : {}),
        }),
      consultarUso: () =>
        consultarUso({ urlWorker, obtenerToken: (forzar) => sesion.obtenerToken(forzar) }),
      precalentar: () => {
        // Si falla (sin conexión), se reintenta al analizar
        sesion.obtenerToken().catch(() => undefined)
      },
      copia: clienteWebGoogle
        ? crearServiciosCopia(sesion, urlWorker, clienteWebGoogle)
        : undefined,
    },
  }
}

/** Una sola instancia de Firebase para toda la app. */
export const estadoServicios = crearServicios()
