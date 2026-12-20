// Fotos que vienen de fuera del visor: la galería y la cámara del sistema (plugin de Capacitor).
import { Camera, MediaTypeSelection } from '@capacitor/camera'
import { prepararDesdeBlob, type FotoPreparada } from './imagen.ts'

function cancelado(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(error.message)
}

async function blobDe(webPath: string | undefined, base64: string | undefined): Promise<Blob> {
  if (webPath) return (await fetch(webPath)).blob()
  if (base64) return (await fetch(`data:image/jpeg;base64,${base64}`)).blob()
  throw new Error('La foto no tiene ruta ni datos')
}

/** Abre la galería. Devuelve `null` si la persona cancela. */
export async function elegirDeGaleria(): Promise<FotoPreparada | null> {
  try {
    const { results } = await Camera.chooseFromGallery({
      mediaType: MediaTypeSelection.Photo,
      allowMultipleSelection: false,
      quality: 90,
      webUseInput: true,
    })
    const [foto] = results
    if (!foto) return null
    return await prepararDesdeBlob(await blobDe(foto.webPath, foto.thumbnail))
  } catch (error) {
    if (cancelado(error)) return null
    throw error
  }
}

/** Abre la app de cámara del sistema (respaldo si el visor no funciona). `null` si se cancela. */
export async function hacerFotoConElSistema(): Promise<FotoPreparada | null> {
  try {
    const foto = await Camera.takePhoto({
      quality: 90,
      correctOrientation: true,
      webUseInput: true,
    })
    return await prepararDesdeBlob(await blobDe(foto.webPath, foto.thumbnail))
  } catch (error) {
    if (cancelado(error)) return null
    throw error
  }
}
