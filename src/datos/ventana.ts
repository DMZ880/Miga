import { useEffect, useEffectEvent, useRef, useState } from 'react'

/** Añade los datos de una clave y olvida los de las que ya no están en `vigentes`. */
export function recordar<T>(
  previas: ReadonlyMap<string, T>,
  vigentes: ReadonlySet<string>,
  clave: string,
  datos: T,
): Map<string, T> {
  const nuevas = new Map([...previas].filter(([otra]) => vigentes.has(otra)))
  return nuevas.set(clave, datos)
}

/**
 * Lee a la vez los datos de varias claves (lo que se ve y sus vecinos) y los recuerda al
 * moverse entre ellas, así lo que entra ya está listo y lo que sale no se queda en blanco.
 * Vuelve a leer al cambiar `version` y al volver a la pantalla (sin claves no lee nada);
 * mientras, se sigue viendo lo anterior. En una visita no se olvida nada de lo leído, para que
 * nunca falte lo que está a la vista; lo de la visita anterior se suelta al volver.
 *
 * Devuelve cómo consultar una clave: `undefined` si aún se está leyendo y `null` si falló.
 */
export function useVentana<T>(
  claves: readonly string[],
  version: number,
  cargar: (clave: string) => Promise<T>,
): (clave: string) => T | null | undefined {
  const [datos, setDatos] = useState<ReadonlyMap<string, T | null>>(() => new Map())
  /** Última lectura pedida de cada clave: solo ella puede escribir. */
  const pedidas = useRef(new Map<string, { version: number }>())
  const leer = useEffectEvent(cargar)
  const firma = claves.join('|')

  useEffect(() => {
    if (firma === '') {
      // Fuera de la pantalla los datos pueden cambiar: al volver se lee todo otra vez
      pedidas.current.clear()
      return
    }
    for (const clave of firma.split('|')) {
      if (pedidas.current.get(clave)?.version === version) continue
      const peticion = { version }
      pedidas.current.set(clave, peticion)
      leer(clave)
        .then((leidos) => {
          if (pedidas.current.get(clave) !== peticion) return
          const vigentes = new Set(pedidas.current.keys())
          setDatos((previos) => recordar(previos, vigentes, clave, leidos))
        })
        .catch((error: unknown) => {
          console.error(error)
          if (pedidas.current.get(clave) !== peticion) return
          const vigentes = new Set(pedidas.current.keys())
          pedidas.current.delete(clave)
          setDatos((previos) => recordar(previos, vigentes, clave, previos.get(clave) ?? null))
        })
    }
  }, [firma, version])

  return (clave) => datos.get(clave)
}
