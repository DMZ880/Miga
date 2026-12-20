// Visor de la cámara dentro de la app (getUserMedia): así se dispara con un solo toque.
// El permiso se pide con el plugin de cámara de Capacitor, que muestra el diálogo de Android.
import { Capacitor } from '@capacitor/core'
import { Camera } from '@capacitor/camera'

export type ProblemaCamara = 'sinPermiso' | 'noDisponible'

export class ErrorCamara extends Error {
  override name = 'ErrorCamara'
  readonly problema: ProblemaCamara
  constructor(problema: ProblemaCamara, opciones?: ErrorOptions) {
    super(problema, opciones)
    this.problema = problema
  }
}

async function pedirPermiso(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return // en el navegador lo pide getUserMedia
  const estado = await Camera.requestPermissions({ permissions: ['camera'] })
  if (estado.camera === 'denied') throw new ErrorCamara('sinPermiso')
}

/** Abre la cámara trasera. Lanza ErrorCamara si no hay permiso o no se puede abrir. */
export async function abrirVisor(): Promise<MediaStream> {
  await pedirPermiso()
  if (!('mediaDevices' in navigator) || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    throw new ErrorCamara('noDisponible')
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1440 },
      },
    })
  } catch (error) {
    const sinPermiso = error instanceof DOMException && error.name === 'NotAllowedError'
    throw new ErrorCamara(sinPermiso ? 'sinPermiso' : 'noDisponible', { cause: error })
  }
}

export function cerrarVisor(flujo: MediaStream | null): void {
  for (const pista of flujo?.getTracks() ?? []) pista.stop()
}

type CapacidadesConLinterna = MediaTrackCapabilities & { torch?: boolean }

/** La linterna solo existe en algunos móviles (Chrome para Android la expone como `torch`). */
export function tieneLinterna(flujo: MediaStream): boolean {
  const pista = flujo.getVideoTracks()[0]
  if (!pista || typeof pista.getCapabilities !== 'function') return false
  return (pista.getCapabilities() as CapacidadesConLinterna).torch === true
}

export async function cambiarLinterna(flujo: MediaStream, encendida: boolean): Promise<void> {
  const pista = flujo.getVideoTracks()[0]
  if (!pista) return
  await pista.applyConstraints({ advanced: [{ torch: encendida } as MediaTrackConstraintSet] })
}
