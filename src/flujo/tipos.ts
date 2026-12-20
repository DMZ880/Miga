import type { Analisis, Confianza } from '../../worker/src/analisis/contrato.ts'
import type { FotoPreparada } from '../camara/imagen.ts'
import type { AlimentoEditable } from '../nutricion/correccion.ts'
import type { Momento } from '../nutricion/momentos.ts'

/** Lo que se manda a analizar. */
export type Entrada = { tipo: 'texto'; texto: string } | { tipo: 'foto'; foto: FotoPreparada }

/** Resultado del análisis mientras se revisa y corrige, antes de guardarlo. */
export interface Borrador {
  entrada: Entrada
  /** Análisis tal cual llegó, para «Restablecer». */
  original: Analisis
  plato: string
  confianza: Confianza
  alimentos: AlimentoEditable[]
  momento: Momento
  /** Cuándo se hizo la foto o se escribió la descripción: es la hora de la comida. */
  fecha: Date
}
