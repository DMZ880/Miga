// Corrección manual del análisis: cambiar gramos, quitar y añadir alimentos, con totales al momento.
import type { Alimento, Analisis, Nutrientes } from '../../worker/src/analisis/contrato.ts'

export const CAMPOS_NUTRIENTES = [
  'kcal',
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

/** Gramos máximos de un alimento (los mismos que acepta el Worker). */
export const MAX_GRAMOS = 5000

export interface AlimentoEditable extends Alimento {
  id: string
  /** Añadido a mano en la corrección (no lo detectó la IA). */
  manual: boolean
  /**
   * Nutrientes por gramo según el valor original, para escalar al cambiar los gramos.
   * `null` si el original no tenía peso (no se puede escalar).
   */
  porGramo: Nutrientes | null
}

export function nutrientesVacios(): Nutrientes {
  return { kcal: 0, proteinas: 0, carbohidratos: 0, grasas: 0, fibra: 0, azucares: 0 }
}

/** Enteros para las kcal y un decimal para los gramos de cada nutriente. */
function redondear(campo: keyof Nutrientes, valor: number): number {
  return campo === 'kcal' ? Math.round(valor) : Math.round(valor * 10) / 10
}

let contador = 0
function nuevoId(): string {
  contador += 1
  return `a${String(Date.now())}-${String(contador)}`
}

function densidad(alimento: Alimento): Nutrientes | null {
  if (!(alimento.gramos > 0)) return null
  const porGramo = nutrientesVacios()
  for (const campo of CAMPOS_NUTRIENTES) porGramo[campo] = alimento[campo] / alimento.gramos
  return porGramo
}

export function aEditable(alimento: Alimento, manual = false): AlimentoEditable {
  return { ...alimento, id: nuevoId(), manual, porGramo: densidad(alimento) }
}

/** Lista editable a partir del análisis de la IA. */
export function crearBorrador(analisis: Pick<Analisis, 'alimentos'>): AlimentoEditable[] {
  return analisis.alimentos.map((alimento) => aEditable(alimento))
}

/** Paso del «− / +»: 10 g, o 5 g en aceites y grasas para untar. */
export function pasoDe(nombre: string): number {
  return /aceite|mantequilla|margarina|manteca/i.test(nombre) ? 5 : 10
}

/** Cambia los gramos y escala sus nutrientes en proporción. */
export function cambiarGramos(alimento: AlimentoEditable, gramos: number): AlimentoEditable {
  const nuevos = Math.min(MAX_GRAMOS, Math.max(0, Math.round(Number.isFinite(gramos) ? gramos : 0)))
  if (nuevos === alimento.gramos) return alimento
  const cambiado: AlimentoEditable = {
    ...alimento,
    gramos: nuevos,
    cantidad: `${String(nuevos)} g`,
  }
  const { porGramo } = alimento
  if (porGramo) {
    for (const campo of CAMPOS_NUTRIENTES) {
      cambiado[campo] = redondear(campo, porGramo[campo] * nuevos)
    }
  }
  return cambiado
}

/** Suma o resta un paso de gramos. */
export function pasoGramos(alimento: AlimentoEditable, direccion: 1 | -1): AlimentoEditable {
  return cambiarGramos(alimento, alimento.gramos + direccion * pasoDe(alimento.nombre))
}

export function quitarAlimento(lista: readonly AlimentoEditable[], id: string): AlimentoEditable[] {
  return lista.filter((alimento) => alimento.id !== id)
}

export function reemplazarAlimento(
  lista: readonly AlimentoEditable[],
  alimento: AlimentoEditable,
): AlimentoEditable[] {
  return lista.map((actual) => (actual.id === alimento.id ? alimento : actual))
}

export interface DatosAlimentoManual {
  nombre: string
  gramos: number
  /** Valores de esa cantidad (no por 100 g). Los que falten cuentan como 0. */
  nutrientes: Partial<Nutrientes>
}

/** Comprueba y normaliza un ingrediente añadido a mano; `null` si no es válido. */
export function alimentoManual({
  nombre,
  gramos,
  nutrientes,
}: DatosAlimentoManual): AlimentoEditable | null {
  const limpio = nombre.replace(/\s+/g, ' ').trim()
  if (limpio === '' || !Number.isFinite(gramos) || gramos <= 0 || gramos > MAX_GRAMOS) return null
  const valores = nutrientesVacios()
  for (const campo of CAMPOS_NUTRIENTES) {
    const valor = nutrientes[campo] ?? 0
    if (!Number.isFinite(valor) || valor < 0) return null
    valores[campo] = redondear(campo, valor)
  }
  const nombreBonito = limpio.charAt(0).toLocaleUpperCase('es-ES') + limpio.slice(1)
  return aEditable(
    {
      nombre: nombreBonito.slice(0, 120),
      cantidad: `${String(Math.round(gramos))} g`,
      gramos: Math.round(gramos),
      ...valores,
    },
    true,
  )
}

/** Suma de los nutrientes de la lista, redondeada como en el Worker. */
export function totales(lista: readonly Nutrientes[]): Nutrientes {
  const total = nutrientesVacios()
  for (const alimento of lista) {
    for (const campo of CAMPOS_NUTRIENTES) total[campo] += alimento[campo]
  }
  for (const campo of CAMPOS_NUTRIENTES) total[campo] = redondear(campo, total[campo])
  return total
}

/** El alimento tal cual se guarda: sin los campos de edición. */
export function aGuardar(alimento: AlimentoEditable): Alimento & { manual: boolean } {
  const { nombre, cantidad, gramos, manual } = alimento
  const valores = nutrientesVacios()
  for (const campo of CAMPOS_NUTRIENTES) valores[campo] = alimento[campo]
  return { nombre, cantidad, gramos, ...valores, manual }
}
