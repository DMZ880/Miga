// Genera todas las versiones del logo a partir de src/diseno/marca/logo-miga.png:
//   node scripts/generar-logo.mjs
// Usa `sharp`, que ya está en node_modules como dependencia indirecta de otras herramientas.
import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import sharp from 'sharp'

const ORIGEN = 'src/diseno/marca/logo-miga.png'
const RES = 'android/app/src/main/res'
/** `superficie2` claro (src/diseno/tokens.ts). */
const HARINA = [0xf3, 0xe8, 0xd8]

const { data, info } = await sharp(ORIGEN).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const { width: ancho, height: alto } = info

/** Distancia al cuadrado de cada píxel al más cercano que cumple `es` (exacta, en dos pasadas). */
function distancias(w, h, es) {
  const INF = 1e9
  const pasada = (f, n) => {
    const d = new Float64Array(n)
    const v = new Int32Array(n)
    const z = new Float64Array(n + 1)
    let k = 0
    z[0] = -INF
    z[1] = INF
    for (let q = 1; q < n; q++) {
      const corte = () => (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
      let s = corte()
      while (s <= z[k]) {
        k--
        s = corte()
      }
      k++
      v[k] = q
      z[k] = s
      z[k + 1] = INF
    }
    k = 0
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++
      d[q] = (q - v[k]) ** 2 + f[v[k]]
    }
    return d
  }
  const r = new Float64Array(w * h)
  for (let i = 0; i < r.length; i++) r[i] = es(i) ? 0 : INF
  for (let x = 0; x < w; x++) {
    const columna = pasada(
      Float64Array.from({ length: h }, (_, y) => r[y * w + x]),
      h,
    )
    for (let y = 0; y < h; y++) r[y * w + x] = columna[y]
  }
  for (let y = 0; y < h; y++) r.set(pasada(r.slice(y * w, (y + 1) * w), w), y * w)
  return r
}

// 1. Lienzo con aire alrededor (para el filo) y contorno limpio: el recorte del fondo blanco
//    dejó motas grises en los píxeles de fuera, que sobre oscuro se ven claras
const AIRE = 60
const W = ancho + AIRE * 2
const H = alto + AIRE * 2
const logo = Buffer.alloc(W * H * 4)
for (let y = 0; y < alto; y++) {
  data.copy(logo, ((y + AIRE) * W + AIRE) * 4, y * ancho * 4, (y + 1) * ancho * 4)
}
const alfa = (i) => logo[i * 4 + 3]
const luz = (i) => 0.3 * logo[i * 4] + 0.6 * logo[i * 4 + 1] + 0.1 * logo[i * 4 + 2]
const alExterior = distancias(W, H, (i) => alfa(i) < 16)
for (let i = 0; i < W * H; i++) {
  if (alfa(i) > 0 && alExterior[i] <= 3.5 ** 2) logo.fill(0, i * 4, i * 4 + 3)
}

// 2. Silueta ensanchada: el filo color harina que separa lo negro de un fondo oscuro
const aSilueta = distancias(W, H, (i) => alfa(i) >= 128)
const cobertura = (d2, radio) => Math.max(0, Math.min(1, radio + 0.5 - Math.sqrt(d2)))
const pintar = (color, opacidad) => {
  const b = Buffer.alloc(W * H * 4)
  for (let i = 0; i < W * H; i++) b.set([...color, Math.round(255 * opacidad(i))], i * 4)
  return b
}
const png = (b) =>
  sharp(b, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toBuffer()
const normal = await png(logo)
const conFilo = async (radio) =>
  sharp(await png(pintar(HARINA, (i) => cobertura(aSilueta[i], radio))))
    .composite([{ input: normal }])
    .png()
    .toBuffer()

// 3. Monocroma: la silueta con las letras caladas. Las letras son lo negro que queda al
//    adelgazar lo oscuro (el contorno, más fino, desaparece) y volver a engordarlo
const oscuro = (i) => alfa(i) >= 128 && luz(i) < 10
const GRUESO = 24
const aClaro = distancias(W, H, (i) => !oscuro(i))
const aNucleo = distancias(W, H, (i) => aClaro[i] > GRUESO ** 2)
const monocroma = await png(
  pintar([0, 0, 0], (i) =>
    // El margen extra recupera las esquinas de las letras, que al engordar salen redondas
    oscuro(i) && aNucleo[i] <= (GRUESO + 6) ** 2 ? 0 : cobertura(aSilueta[i], 16),
  ),
)

// 4. Círculo centrado en el dibujo que lo contiene entero: encaja en las zonas seguras de Android
const [cx, cy] = [W / 2, H / 2]
let radio = 0
for (let i = 0; i < W * H; i++) {
  if (alfa(i) >= 16) radio = Math.max(radio, Math.hypot((i % W) - cx, Math.floor(i / W) - cy))
}

const guardar = async (imagen, ruta, opciones = {}) => {
  await mkdir(dirname(ruta), { recursive: true })
  const { size } = await (
    ruta.endsWith('.png')
      ? imagen.png({ palette: true, quality: 90 })
      : imagen.webp({ quality: 84, alphaQuality: 100, ...opciones })
  ).toFile(ruta)
  console.log(`${ruta}  ${(size / 1024).toFixed(0)} KB`)
}

/** Lienzo cuadrado de `lado` px con el círculo del logo, centrado, de `diametro` px. */
const enCirculo = async (imagen, lado, diametro) => {
  const escala = diametro / (radio * 2)
  const [w, h] = [Math.round(W * escala), Math.round(H * escala)]
  const chica = await sharp(imagen).resize(w, h).png().toBuffer()
  const izquierda = Math.round(lado / 2 - cx * escala)
  const arriba = Math.round(lado / 2 - cy * escala)
  const x = Math.max(0, -izquierda)
  const y = Math.max(0, -arriba)
  const recorte = await sharp(chica)
    .extract({
      left: x,
      top: y,
      width: Math.min(w - x, lado - Math.max(0, izquierda)),
      height: Math.min(h - y, lado - Math.max(0, arriba)),
    })
    .png()
    .toBuffer()
  return sharp({
    create: { width: lado, height: lado, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  }).composite([{ input: recorte, left: Math.max(0, izquierda), top: Math.max(0, arriba) }])
}

// App: ajustado al dibujo. En oscuro, el filo lo pone el CSS (`.logo` en ui.css)
await guardar(
  sharp(
    await sharp(normal).extract({ left: AIRE, top: AIRE, width: ancho, height: alto }).toBuffer(),
  ).resize({ width: 640 }),
  'src/diseno/marca/logo.webp',
)
await guardar(
  await enCirculo(await conFilo(36), 96, (94 * radio * 2) / (ancho + 36 * 2)),
  'public/favicon.png',
)

// Android, a xxxhdpi (4 px por dp): icono de 108 dp con el logo en el círculo seguro de 66 dp
await guardar(
  await enCirculo(normal, 432, 262),
  `${RES}/drawable-xxxhdpi/ic_launcher_foreground.webp`,
)
await guardar(
  await enCirculo(monocroma, 432, 256),
  `${RES}/drawable-xxxhdpi/ic_launcher_monochrome.webp`,
)

// Splash, a xxhdpi (3 px por dp): lienzo de 288 dp; Android enseña el círculo de 192 dp
await guardar(await enCirculo(normal, 864, 540), `${RES}/drawable-xxhdpi/splash_logo.webp`)
await guardar(
  await enCirculo(await conFilo(11), 864, 540),
  `${RES}/drawable-night-xxhdpi/splash_logo.webp`,
)
