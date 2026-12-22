import { describe, expect, it } from 'vitest'
import { contraste, MINIMO_GRAFICO, MINIMO_TEXTO } from './contraste.ts'
import css from './tokens.css?raw'
import {
  colorCamara,
  colores,
  coloresCamara,
  espacios,
  fuentes,
  movimiento,
  radios,
  tamanos,
  tipografia,
  type ColoresTema,
  type NombreTema,
} from './tokens.ts'

const temas = Object.keys(colores) as NombreTema[]
const kebab = (s: string) => s.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()
/** Object.entries de un objeto de colores (las interfaces no tienen firma de índice). */
const entradas = (o: object) => Object.entries(o) as [string, string][]
const rem = (px: number) => `${String(+(px / 16).toFixed(4))}rem`

/** Declaraciones `--nombre: valor` de un bloque CSS. */
function declaraciones(bloque: string): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const [, nombre, valor] of bloque.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    if (nombre && valor) mapa.set(nombre, valor.trim())
  }
  return mapa
}

function bloque(selector: string): Map<string, string> {
  const inicio = css.indexOf(selector)
  expect(inicio, `falta el bloque ${selector}`).toBeGreaterThanOrEqual(0)
  const apertura = css.indexOf('{', inicio)
  return declaraciones(css.slice(apertura + 1, css.indexOf('}', apertura)))
}

/** Variables de color esperadas, en minúsculas como las deja Prettier. */
function esperadasColores(c: ColoresTema): [string, string][] {
  const { macros, ...resto } = c
  return [
    ...entradas(resto).map(([n, v]): [string, string] => [`--miga-color-${kebab(n)}`, v]),
    ...entradas(macros).map(([n, v]): [string, string] => [`--miga-macro-${kebab(n)}`, v]),
  ].map(([n, v]) => [n, v.toLowerCase()])
}

describe('tokens.css coincide con tokens.ts', () => {
  const raiz = bloque(':root {')

  it('modo claro en :root', () => {
    for (const [nombre, valor] of esperadasColores(colores.claro)) {
      expect(raiz.get(nombre), nombre).toBe(valor)
    }
    expect(raiz.get('--miga-color-camara')).toBe(colorCamara.toLowerCase())
    for (const [nombre, valor] of entradas(coloresCamara)) {
      expect(raiz.get(`--miga-camara-${kebab(nombre)}`), nombre).toBe(valor.toLowerCase())
    }
  })

  it('modo oscuro según el sistema y forzado con data-tema', () => {
    for (const selector of [":root:not([data-tema='claro'])", ":root[data-tema='oscuro']"]) {
      const oscuro = bloque(selector)
      for (const [nombre, valor] of esperadasColores(colores.oscuro)) {
        expect(oscuro.get(nombre), `${selector} ${nombre}`).toBe(valor)
      }
    }
  })

  it('tipografía en rem, espacios, radios, tamaños y movimiento', () => {
    expect(raiz.get('--miga-fuente-titulares')).toBe(fuentes.titulares)
    expect(raiz.get('--miga-fuente-texto')).toBe(fuentes.texto)
    expect(raiz.get('--miga-ajustes-titulares')).toBeUndefined()
    for (const [n, e] of Object.entries(tipografia)) {
      expect(raiz.get(`--miga-texto-${kebab(n)}-tamano`), n).toBe(rem(e.tamano))
      expect(raiz.get(`--miga-texto-${kebab(n)}-interlineado`), n).toBe(rem(e.interlineado))
      expect(raiz.get(`--miga-texto-${kebab(n)}-peso`), n).toBe(String(e.peso))
    }
    for (const [n, v] of Object.entries(espacios)) {
      expect(raiz.get(`--miga-espacio-${n}`), n).toBe(`${String(v)}px`)
    }
    for (const [n, v] of Object.entries(radios)) {
      expect(raiz.get(`--miga-radio-${kebab(n)}`), n).toBe(`${String(v)}px`)
    }
    expect(raiz.get('--miga-tactil-minimo')).toBe(`${String(tamanos.tactilMinimo)}px`)
    expect(raiz.get('--miga-boton-principal')).toBe(`${String(tamanos.botonPrincipal)}px`)
    expect(raiz.get('--miga-duracion-rapida')).toBe(`${String(movimiento.rapido)}ms`)
    expect(raiz.get('--miga-duracion-normal')).toBe(`${String(movimiento.normal)}ms`)
  })
})

describe.each(temas)('contraste WCAG AA en modo %s', (tema) => {
  const c: ColoresTema = colores[tema]

  it.each([
    ['texto', 'fondo'],
    ['texto', 'superficie'],
    ['texto', 'superficie2'],
    ['texto', 'primarioSuave'],
    ['texto2', 'fondo'],
    ['texto2', 'superficie'],
    ['texto2', 'superficie2'],
    ['primario', 'fondo'],
    ['primario', 'superficie'],
    ['primario', 'superficie2'],
    ['primario', 'primarioSuave'],
    ['sobrePrimario', 'primario'],
    ['sobrePrimario', 'error'],
    ['exito', 'superficie'],
    ['error', 'fondo'],
    ['error', 'superficie'],
  ] as const)('texto %s sobre %s ≥ 4,5:1', (texto, fondo) => {
    expect(contraste(c[texto], c[fondo])).toBeGreaterThanOrEqual(MINIMO_TEXTO)
  })

  it('macros y avisos ≥ 3:1 sobre la superficie y el fondo (gráficos)', () => {
    for (const color of [...entradas(c.macros).map(([, v]) => v), c.aviso]) {
      expect(contraste(color, c.superficie), color).toBeGreaterThanOrEqual(MINIMO_GRAFICO)
      expect(contraste(color, c.fondo), color).toBeGreaterThanOrEqual(MINIMO_GRAFICO)
    }
  })

  it('el texto también se lee sobre la cámara', () => {
    expect(contraste(colores.oscuro.texto, colorCamara)).toBeGreaterThanOrEqual(MINIMO_TEXTO)
  })
})

describe('escalas', () => {
  it('ningún texto baja de 13 px, el cuerpo es de 16 px y lo pequeño no va en peso fino', () => {
    for (const e of Object.values(tipografia)) {
      expect(e.tamano).toBeGreaterThanOrEqual(13)
      if (e.tamano < 16) expect(e.peso).toBeGreaterThanOrEqual(450)
    }
    expect(tipografia.cuerpo.tamano).toBe(16)
  })

  it('los espacios son múltiplos de 4 y las zonas táctiles miden al menos 48 px', () => {
    for (const v of Object.values(espacios)) {
      expect(v % 4).toBe(0)
    }
    expect(tamanos.tactilMinimo).toBeGreaterThanOrEqual(48)
    expect(tamanos.botonPrincipal).toBeGreaterThanOrEqual(tamanos.tactilMinimo)
  })
})

describe('contraste WCAG AA en la cámara', () => {
  it.each([
    ['texto', colorCamara],
    ['texto', coloresCamara.superficie],
    ['texto2', colorCamara],
    ['texto2', coloresCamara.superficie],
  ] as const)('texto %s sobre %s ≥ 4,5:1', (texto, fondo) => {
    expect(contraste(coloresCamara[texto], fondo)).toBeGreaterThanOrEqual(MINIMO_TEXTO)
  })

  it('el disparador y el borde se distinguen del fondo (≥ 3:1 el disparador)', () => {
    expect(contraste(coloresCamara.disparador, colorCamara)).toBeGreaterThanOrEqual(MINIMO_GRAFICO)
  })
})
