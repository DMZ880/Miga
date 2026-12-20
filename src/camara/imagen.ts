// Prepara la foto en el móvil antes de enviarla: la reduce, la pasa a JPEG y crea una miniatura.
// Al redibujarla en un canvas se pierden los metadatos EXIF (incluida la ubicación).
import { IMAGEN_MAX_BYTES, type ImagenComida } from '../../worker/src/analisis/contrato.ts'

/** Lado mayor de la foto que se envía: de sobra para reconocer un plato. */
export const LADO_MAX = 1280
/** Lado mayor de la miniatura que se guarda con la comida. */
export const LADO_MINIATURA = 160
/** Calidades JPEG que se prueban hasta que la foto cabe en el límite. */
export const CALIDADES = [0.82, 0.7, 0.6] as const
/** Margen bajo el límite del Worker (el base64 ocupa 4/3 y no queremos rozarlo). */
export const BYTES_OBJETIVO = Math.floor(IMAGEN_MAX_BYTES * 0.6)

export interface Medidas {
  ancho: number
  alto: number
}

/** Medidas para que el lado mayor no pase de `ladoMax`, sin agrandar nunca la imagen. */
export function medidasReducidas(ancho: number, alto: number, ladoMax: number): Medidas {
  if (!(ancho > 0) || !(alto > 0)) throw new RangeError('La imagen no tiene medidas')
  const escala = Math.min(1, ladoMax / Math.max(ancho, alto))
  return {
    ancho: Math.max(1, Math.round(ancho * escala)),
    alto: Math.max(1, Math.round(alto * escala)),
  }
}

/** Bytes reales de un base64 (sin el relleno). */
export function bytesDeBase64(base64: string): number {
  const relleno = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return (base64.length / 4) * 3 - relleno
}

export interface FotoPreparada {
  /** Lo que se envía al Worker. */
  imagen: ImagenComida
  /** data URL para enseñarla mientras se analiza. */
  vistaPrevia: string
  /** data URL pequeña que se guarda con la comida. */
  miniatura: string
}

function lienzo({ ancho, alto }: Medidas): {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
} {
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Sin canvas 2D')
  ctx.imageSmoothingQuality = 'high'
  return { canvas, ctx }
}

function aDataUrl(canvas: HTMLCanvasElement, calidad: number): string {
  return canvas.toDataURL('image/jpeg', calidad)
}

/** Dibuja la fuente reducida y la codifica en JPEG hasta que cabe en BYTES_OBJETIVO. */
export function prepararFoto(
  fuente: CanvasImageSource,
  ancho: number,
  alto: number,
): FotoPreparada {
  let lado = LADO_MAX
  for (;;) {
    const medidas = medidasReducidas(ancho, alto, lado)
    const { canvas, ctx } = lienzo(medidas)
    ctx.drawImage(fuente, 0, 0, medidas.ancho, medidas.alto)
    for (const calidad of CALIDADES) {
      const dataUrl = aDataUrl(canvas, calidad)
      const datos = dataUrl.slice(dataUrl.indexOf(',') + 1)
      if (bytesDeBase64(datos) <= BYTES_OBJETIVO || lado <= 480) {
        const mini = medidasReducidas(medidas.ancho, medidas.alto, LADO_MINIATURA)
        const pequeno = lienzo(mini)
        pequeno.ctx.drawImage(canvas, 0, 0, mini.ancho, mini.alto)
        return {
          imagen: { tipo: 'image/jpeg', datos },
          vistaPrevia: dataUrl,
          miniatura: aDataUrl(pequeno.canvas, 0.7),
        }
      }
    }
    lado = Math.round(lado * 0.75)
  }
}

/** Fotograma actual del visor de la cámara. */
export function prepararDesdeVideo(video: HTMLVideoElement): FotoPreparada {
  return prepararFoto(video, video.videoWidth, video.videoHeight)
}

/** Foto de la galería o de la cámara del sistema (respeta la orientación EXIF). */
export async function prepararDesdeBlob(blob: Blob): Promise<FotoPreparada> {
  if (typeof createImageBitmap === 'function') {
    try {
      const mapa = await createImageBitmap(blob, { imageOrientation: 'from-image' })
      try {
        return prepararFoto(mapa, mapa.width, mapa.height)
      } finally {
        mapa.close()
      }
    } catch {
      // Algunos WebView no decodifican ciertos formatos con createImageBitmap: se prueba con <img>
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return prepararFoto(img, img.naturalWidth, img.naturalHeight)
  } finally {
    URL.revokeObjectURL(url)
  }
}
