import type { Analisis, Confianza } from '../../worker/src/analisis/contrato.ts'
import type { FotoPreparada } from '../camara/imagen.ts'
import type { AlimentoEditable } from '../nutricion/correccion.ts'
import type { Cuando } from './cuando.ts'

/** Lo que se manda a analizar. */
export type Entrada =
  | { tipo: 'texto'; texto: string }
  /** `nota`: lo que no se ve en la foto («con dos cucharadas de aceite»). */
  | { tipo: 'foto'; foto: FotoPreparada; nota?: string }

/** Resultado del análisis mientras se revisa y corrige, antes de guardarlo. La hora
 * que se propone es la de la foto o la de la descripción. */
export interface Borrador extends Cuando {
  entrada: Entrada
  /** Análisis tal cual llegó, para «Restablecer». */
  original: Analisis
  plato: string
  confianza: Confianza
  alimentos: AlimentoEditable[]
}
