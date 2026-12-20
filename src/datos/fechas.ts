/** Día local de una fecha como `AAAA-MM-DD`, para agrupar las comidas por día. */
export function claveDia(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${String(fecha.getFullYear())}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`
}
