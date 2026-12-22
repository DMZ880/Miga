// Botón «atrás» de Android: lo que esté abierto por encima de la pantalla (el menú
// lateral, una hoja) se cierra antes de que la app cambie de pantalla.

const pila: (() => void)[] = []

/** Registra quién atiende el «atrás» mientras está abierto. Devuelve la función para quitarlo. */
export function registrarAtras(cerrar: () => void): () => void {
  pila.push(cerrar)
  return () => {
    const posicion = pila.lastIndexOf(cerrar)
    if (posicion >= 0) pila.splice(posicion, 1)
  }
}

/** Lo llama la app al pulsar «atrás»: true si algo lo ha atendido (y no hay que navegar). */
export function atenderAtras(): boolean {
  const cerrar = pila.at(-1)
  if (!cerrar) return false
  cerrar()
  return true
}
