import type { Analisis, PeticionAnalisis } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import { aGuardar, crearBorrador, totales } from '../nutricion/correccion.ts'
import { camposCuando, cuandoAhora } from './cuando.ts'
import type { Borrador, Entrada } from './tipos.ts'

/** Lo que se envía al Worker para analizar una entrada. */
export function peticionDeEntrada(entrada: Entrada): PeticionAnalisis {
  if (entrada.tipo === 'texto') return { texto: entrada.texto }
  const { foto, nota } = entrada
  return { imagen: foto.imagen, ...(nota ? { nota } : {}) }
}

/** Borrador nuevo a partir de la respuesta de la IA. */
export function borradorDeAnalisis(entrada: Entrada, analisis: Analisis, fecha: Date): Borrador {
  return {
    entrada,
    original: analisis,
    plato: analisis.plato,
    confianza: analisis.confianza,
    alimentos: crearBorrador(analisis),
    ...cuandoAhora(fecha),
  }
}

/** Vuelve a los alimentos que dio la IA, conservando cuándo se comió. */
export function restablecer(borrador: Borrador): Borrador {
  return { ...borrador, alimentos: crearBorrador(borrador.original) }
}

/**
 * Comida lista para guardar. Los totales se recalculan con los alimentos corregidos.
 * `platoPorDefecto` se usa si la IA no dio nombre (por ejemplo, si todo se añadió a mano).
 */
export function comidaDeBorrador(
  borrador: Borrador,
  { id, platoPorDefecto }: { id: string; platoPorDefecto: string },
): Comida {
  const { entrada, alimentos } = borrador
  const descripcion = entrada.tipo === 'texto' ? entrada.texto : ''
  const plato =
    borrador.plato.trim() ||
    alimentos
      .slice(0, 2)
      .map((a) => a.nombre)
      .join(' y ') ||
    descripcion.slice(0, 60) ||
    platoPorDefecto
  return {
    id,
    ...camposCuando(borrador),
    plato,
    alimentos: alimentos.map(aGuardar),
    total: totales(alimentos),
    confianza: borrador.confianza,
    origen: entrada.tipo,
    ...(entrada.tipo === 'foto' ? { miniatura: entrada.foto.miniatura } : {}),
  }
}
