// Momento del día de una comida. Se propone según la hora y se puede cambiar en el resultado.

export const MOMENTOS = ['desayuno', 'comida', 'merienda', 'cena', 'picoteo'] as const
export type Momento = (typeof MOMENTOS)[number]

/** Horarios españoles: desayuno hasta las 11, comida hasta las 17, merienda hasta las 20. */
export function momentoPorHora(fecha: Date): Momento {
  const hora = fecha.getHours()
  if (hora >= 5 && hora < 11) return 'desayuno'
  if (hora >= 11 && hora < 17) return 'comida'
  if (hora >= 17 && hora < 20) return 'merienda'
  return 'cena'
}
