import { describe, expect, it } from 'vitest'
import { sePuedeReintentar, tipoError } from './errores.ts'

describe('tipoError', () => {
  it.each([
    ['red', 'sinConexion'],
    ['sesion', 'sinConexion'],
    ['limite_diario', 'limite'],
    ['ia_saturada', 'ia'],
    ['ia_no_disponible', 'ia'],
    ['respuesta_no_valida', 'otro'],
    ['no_autorizado', 'otro'],
  ] as const)('%s → %s', (codigo, tipo) => {
    expect(tipoError(codigo)).toBe(tipo)
  })

  it('solo el límite diario no deja reintentar', () => {
    expect(sePuedeReintentar('limite')).toBe(false)
    expect(sePuedeReintentar('sinConexion')).toBe(true)
    expect(sePuedeReintentar('ia')).toBe(true)
  })
})
