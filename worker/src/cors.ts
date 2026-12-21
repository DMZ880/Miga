/** Lee la lista de orígenes permitidos de una variable separada por comas. */
export function leerOrigenes(valor: string | undefined): string[] {
  return (valor ?? '')
    .split(',')
    .map((origen) => origen.trim().replace(/\/+$/, ''))
    .filter((origen) => origen !== '')
}

/**
 * Resultado de comprobar el origen de una petición:
 * - `sin-origen`: no la hace un navegador (curl, tests); CORS no aplica.
 * - `permitido`: se responde con las cabeceras CORS de ese origen.
 * - `prohibido`: se rechaza.
 */
export type EstadoOrigen = 'sin-origen' | 'permitido' | 'prohibido'

export function estadoOrigen(origen: string | null, permitidos: readonly string[]): EstadoOrigen {
  if (origen === null) return 'sin-origen'
  return permitidos.includes(origen) ? 'permitido' : 'prohibido'
}

export function cabecerasCors(origen: string): Record<string, string> {
  return {
    'access-control-allow-origin': origen,
    'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-max-age': '86400',
    vary: 'Origin',
  }
}
