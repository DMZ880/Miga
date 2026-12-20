import type { Analisis } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { aGuardar, crearBorrador, totales } from '../nutricion/correccion.ts'
import { momentoPorHora } from '../nutricion/momentos.ts'
import type { Borrador, Entrada } from './tipos.ts'

/** Borrador nuevo a partir de la respuesta de la IA. */
export function borradorDeAnalisis(entrada: Entrada, analisis: Analisis, fecha: Date): Borrador {
  return {
    entrada,
    original: analisis,
    plato: analisis.plato,
    confianza: analisis.confianza,
    alimentos: crearBorrador(analisis),
    momento: momentoPorHora(fecha),
    fecha,
  }
}

/** Vuelve a los alimentos que dio la IA, conservando el momento elegido. */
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
  const { entrada, alimentos, fecha } = borrador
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
    creada: fecha.toISOString(),
    dia: claveDia(fecha),
    momento: borrador.momento,
    plato,
    alimentos: alimentos.map(aGuardar),
    total: totales(alimentos),
    confianza: borrador.confianza,
    origen: entrada.tipo,
    ...(entrada.tipo === 'foto' ? { miniatura: entrada.foto.miniatura } : {}),
  }
}
