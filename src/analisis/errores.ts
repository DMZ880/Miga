import type { CodigoErrorCliente } from './cliente.ts'

/** Los errores que ve la persona, agrupados por lo que puede hacer al respecto. */
export type TipoErrorAnalisis = 'sinConexion' | 'limite' | 'ia' | 'otro'

export function tipoError(codigo: CodigoErrorCliente): TipoErrorAnalisis {
  switch (codigo) {
    case 'red':
    case 'sesion':
      return 'sinConexion'
    case 'limite_diario':
      return 'limite'
    case 'ia_saturada':
    case 'ia_no_disponible':
      return 'ia'
    default:
      return 'otro'
  }
}

/** Reintentar no sirve de nada con el límite diario agotado. */
export function sePuedeReintentar(tipo: TipoErrorAnalisis): boolean {
  return tipo !== 'limite'
}
