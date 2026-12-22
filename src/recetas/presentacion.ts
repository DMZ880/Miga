// Qué recetas se ofrecen según el perfil. Decisiones: docs/recetas.md («En la app»).
import { OBJETIVOS, sugerir, type Objetivo, type Perfil } from '../nutricion/objetivos.ts'
import { RECETAS, type Receta } from './recetas.ts'

/** `profesional`: consultarlo antes; `tca`: además, sin kcal ni recetas para perder peso. */
export type AvisoRecetas = 'profesional' | 'tca'

export interface OfertaRecetas {
  objetivos: readonly Objetivo[]
  /** Objetivo con el que se abre la pantalla. */
  inicial: Objetivo
  mostrarKcal: boolean
  aviso?: AvisoRecetas
}

/**
 * Si la app no calcula objetivos por prudencia (situación especial, menor de edad, IMC bajo o
 * cifra fuera de rango), avisa y no propone perder peso de entrada. Que solo falten datos no
 * cambia nada.
 */
export function ofertaRecetas({ objetivo, datos, situaciones }: Perfil): OfertaRecetas {
  const sugerencia = sugerir(objetivo, datos, situaciones)
  if (sugerencia.tipo === 'calculada' || sugerencia.motivo === 'faltanDatos') {
    return { objetivos: OBJETIVOS, inicial: objetivo, mostrarKcal: true }
  }
  const inicial = objetivo === 'perder' ? 'mantener' : objetivo
  if (situaciones?.includes('tca')) {
    return {
      objetivos: OBJETIVOS.filter((o) => o !== 'perder'),
      inicial,
      mostrarKcal: false,
      aviso: 'tca',
    }
  }
  return { objetivos: OBJETIVOS, inicial, mostrarKcal: true, aviso: 'profesional' }
}

export function recetasPara(objetivo: Objetivo): Receta[] {
  return RECETAS.filter((receta) => receta.objetivo === objetivo)
}
