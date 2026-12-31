// Gesto de arrastrar el menú lateral: funciones puras, sin DOM. La «apertura» va de 0
// (cerrado, fuera de la pantalla) a 1 (abierto del todo). El panel está a la derecha, así
// que arrastrar hacia la izquierda (x negativa) abre y hacia la derecha cierra.

/** Lo que tiene que moverse el dedo (px) para dejar de ser un toque. */
const HOLGURA = 8
/** Parte del recorrido que hay que arrastrar para cambiar de estado al soltar despacio. */
export const RECORRIDO_MINIMO = 0.35
/** A partir de esta velocidad (px/ms) manda hacia dónde iba el dedo, no la distancia. */
export const VELOCIDAD_DECISIVA = 0.4
/** La velocidad se mide solo con lo último: si el dedo se para antes de soltar, es 0. */
const VENTANA_MS = 100

export interface Muestra {
  x: number
  /** Momento en ms. */
  t: number
}

/** Qué es el movimiento desde que se apoyó el dedo: solo el horizontal arrastra el menú. */
export function tipoDeGesto(dx: number, dy: number): 'pendiente' | 'horizontal' | 'vertical' {
  if (Math.hypot(dx, dy) < HOLGURA) return 'pendiente'
  return Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
}

/** Apertura tras mover el dedo `dx` px desde donde el panel estaba en `inicial`. */
export function aperturaAlArrastrar(inicial: number, dx: number, ancho: number): number {
  if (ancho <= 0) return inicial
  return Math.min(1, Math.max(0, inicial - dx / ancho))
}

/**
 * Añade una muestra y descarta las que ya no cuentan para la velocidad. Si el móvil va a
 * tirones puede que no quede ninguna reciente: entonces se compara con la última que hubo.
 */
export function conMuestra(muestras: readonly Muestra[], nueva: Muestra): Muestra[] {
  // Soltar unos ms después en el mismo sitio no es pararse: no frena un gesto rápido
  const ultima = muestras.at(-1)
  if (ultima?.x === nueva.x && nueva.t - ultima.t <= VENTANA_MS) return [...muestras]
  const recientes = muestras.filter((m) => nueva.t - m.t <= VENTANA_MS)
  return [...(recientes.length > 0 ? recientes : muestras.slice(-1)), nueva]
}

/**
 * Velocidad horizontal en px/ms (negativa hacia la izquierda). La última muestra tiene que
 * ser la de soltar: si el dedo estaba quieto, está en el mismo sitio y sale 0.
 */
export function velocidadAlSoltar(muestras: readonly Muestra[]): number {
  const primera = muestras[0]
  const ultima = muestras.at(-1)
  if (!primera || !ultima || ultima.t <= primera.t) return 0
  return (ultima.x - primera.x) / (ultima.t - primera.t)
}

/** Si al soltar el menú se queda abierto. */
export function quedaAbierto({
  estabaAbierto,
  apertura,
  velocidad,
}: {
  estabaAbierto: boolean
  apertura: number
  velocidad: number
}): boolean {
  if (Math.abs(velocidad) >= VELOCIDAD_DECISIVA) return velocidad < 0
  return estabaAbierto ? apertura > 1 - RECORRIDO_MINIMO : apertura >= RECORRIDO_MINIMO
}

/** Lo que tarda en terminar el recorrido: menos cuanto menos falte, sin llegar a ser un salto. */
export function duracionRestante(
  desde: number,
  hasta: number,
  { rapido, normal }: { rapido: number; normal: number },
): number {
  return Math.round(Math.max(rapido, normal * Math.abs(hasta - desde)))
}
