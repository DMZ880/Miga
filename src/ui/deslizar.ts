// Pasar de una semana o un mes a otro deslizando: funciones puras, sin DOM. El
// «desplazamiento» se mide en páginas: 0 es el periodo actual en su sitio; 1, corrido una
// página entera a la derecha (se ve el anterior); -1, a la izquierda (se ve el siguiente).
import { RECORRIDO_MINIMO, VELOCIDAD_DECISIVA } from './arrastre.ts'

/** Cuánto cede como mucho (en páginas) al tirar hacia donde no hay nada. */
const TOPE_RESISTENCIA = 0.25
/** Franja (px) de los bordes en la que deslizar es el gesto «atrás» de Android. */
const BORDE_ATRAS = 24

export interface Pagina {
  clave: string
  /** Páginas de distancia a la actual: -1 es la anterior y 1 la siguiente. */
  posicion: number
}

/** Si dos claves («semana:…», «mes:…») son del mismo tipo y por tanto van una al lado de otra. */
export function mismaPista(a: string, b: string): boolean {
  return a.split(':')[0] === b.split(':')[0]
}

/**
 * Coloca cada página respecto a la actual, sin repetir y en orden. Las de otro tipo (la semana
 * que se va al pasar a meses) no están a ningún lado: quedan en el mismo sitio.
 */
export function colocarPaginas(claves: readonly string[], actual: string): Pagina[] {
  const unicas = [...new Set([...claves, actual])].sort()
  const vecinas = unicas.filter((clave) => mismaPista(clave, actual))
  const centro = vecinas.indexOf(actual)
  return unicas.map((clave) => ({
    clave,
    posicion: mismaPista(clave, actual) ? vecinas.indexOf(clave) - centro : 0,
  }))
}

/** Si apoyar el dedo en `x` puede empezar el gesto, o es del borde de la pantalla. */
export function lejosDelBorde(x: number, anchoPantalla: number): boolean {
  return x >= BORDE_ATRAS && x <= anchoPantalla - BORDE_ATRAS
}

/**
 * Desplazamiento tras mover el dedo `dx` px desde `inicial`. Sigue al dedo hasta una página
 * por lado; sin periodo siguiente, hacia allí cede cada vez menos.
 */
export function desplazamientoAlArrastrar({
  inicial,
  dx,
  ancho,
  haySiguiente,
}: {
  inicial: number
  dx: number
  ancho: number
  haySiguiente: boolean
}): number {
  if (ancho <= 0) return inicial
  const libre = Math.min(Math.max(1, inicial), inicial + dx / ancho)
  if (libre >= 0) return libre
  if (haySiguiente) return Math.max(Math.min(-1, inicial), libre)
  // Si se agarra a media animación de vuelta, parte de donde está
  if (inicial < 0) return Math.max(inicial, libre)
  return libre / (1 - libre / TOPE_RESISTENCIA)
}

/** Adónde va al soltar: al periodo anterior (-1), al siguiente (1) o se queda (0). */
export function pasoAlSoltar({
  desplazamiento,
  velocidad,
  haySiguiente,
}: {
  desplazamiento: number
  /** En px/ms, positiva hacia la derecha. */
  velocidad: number
  haySiguiente: boolean
}): -1 | 0 | 1 {
  const lado = desplazamiento > 0 ? -1 : 1
  if (desplazamiento === 0 || (lado === 1 && !haySiguiente)) return 0
  const deprisa = Math.abs(velocidad) >= VELOCIDAD_DECISIVA
  // Deprisa manda el sentido: hacia fuera pasa de periodo y hacia dentro vuelve a su sitio
  const pasa = deprisa
    ? velocidad > 0 === desplazamiento > 0
    : Math.abs(desplazamiento) >= RECORRIDO_MINIMO
  return pasa ? lado : 0
}

/** Alto a medio camino entre la página actual y la vecina que asoma. */
export function altoIntermedio(actual: number, vecina: number, desplazamiento: number): number {
  return actual + (vecina - actual) * Math.min(1, Math.abs(desplazamiento))
}
