// Favoritos y comidas repetidas: volver a añadir una comida con un toque, sin gastar análisis.
import type { Comida, Favorito, Plantilla } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { momentoPorHora } from '../nutricion/momentos.ts'

/** Cuántas sugerencias se muestran como mucho. */
export const MAX_SUGERENCIAS = 8

/**
 * Clave para reconocer el mismo plato aunque cambien mayúsculas, tildes o espacios:
 * «Lentejas  de mi Madre» y «lentejas de mi madre» son la misma comida.
 */
export function firma(plato: string): string {
  return plato
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('es-ES')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Lo que se copia de una comida para repetirla o guardarla como favorita. */
export function plantillaDe(base: Plantilla): Plantilla {
  return {
    plato: base.plato,
    alimentos: base.alimentos.map((alimento) => ({ ...alimento })),
    total: { ...base.total },
    confianza: base.confianza,
    origen: base.origen,
    ...(base.miniatura ? { miniatura: base.miniatura } : {}),
  }
}

/** Una comida nueva, ahora, con el mismo contenido (el momento se propone según la hora). */
export function comidaRepetida(
  base: Plantilla,
  { id, fecha }: { id: string; fecha: Date },
): Comida {
  return {
    ...plantillaDe(base),
    id,
    creada: fecha.toISOString(),
    dia: claveDia(fecha),
    momento: momentoPorHora(fecha),
  }
}

export function favoritoDe(base: Plantilla, { id, fecha }: { id: string; fecha: Date }): Favorito {
  return { ...plantillaDe(base), id, creado: fecha.toISOString(), firma: firma(base.plato) }
}

/** El favorito que corresponde a esta comida, si lo hay. */
export function favoritoDeComida(
  comida: Pick<Plantilla, 'plato'>,
  favoritos: readonly Favorito[],
): Favorito | undefined {
  const clave = firma(comida.plato)
  return favoritos.find((favorito) => favorito.firma === clave)
}

export interface Sugerencia {
  /** La vez más reciente que se comió (es la que se repite). */
  comida: Comida
  veces: number
}

/**
 * Sugerencias para repetir: primero las comidas más repetidas (dos veces o más) y después
 * las más recientes, sin las que ya son favoritas y sin duplicados.
 * `comidas` puede venir en cualquier orden.
 */
export function sugerencias(
  comidas: readonly Comida[],
  favoritos: readonly Favorito[],
  maximo = MAX_SUGERENCIAS,
): Sugerencia[] {
  const favoritas = new Set(favoritos.map((favorito) => favorito.firma))
  const grupos = new Map<string, Sugerencia>()
  for (const comida of comidas) {
    const clave = firma(comida.plato)
    if (clave === '' || favoritas.has(clave)) continue
    const grupo = grupos.get(clave)
    if (!grupo) grupos.set(clave, { comida, veces: 1 })
    else {
      grupo.veces += 1
      if (comida.creada > grupo.comida.creada) grupo.comida = comida
    }
  }
  return [...grupos.values()]
    .sort((a, b) => {
      const repetidaA = a.veces >= 2 ? a.veces : 0
      const repetidaB = b.veces >= 2 ? b.veces : 0
      return repetidaB - repetidaA || b.comida.creada.localeCompare(a.comida.creada)
    })
    .slice(0, maximo)
}
