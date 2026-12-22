// Flechas del teclado en grupos de botones (menús, calendario).

/**
 * Posición a la que lleva una tecla en una lista vertical de `total` elementos (da la vuelta
 * al llegar al final), o `undefined` si la tecla no mueve.
 */
export function moverEnLista(tecla: string, actual: number, total: number): number | undefined {
  if (total === 0) return undefined
  switch (tecla) {
    case 'ArrowDown':
    case 'ArrowRight':
      return (actual + 1) % total
    case 'ArrowUp':
    case 'ArrowLeft':
      return (actual - 1 + total) % total
    case 'Home':
      return 0
    case 'End':
      return total - 1
    default:
      return undefined
  }
}
