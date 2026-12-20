import { describe, expect, it } from 'vitest'
import { cuandoFue } from './presentacion.ts'

describe('cuándo fue la última copia', () => {
  const ahora = new Date(2026, 11, 20, 18, 0)

  it('dice hoy, ayer o el día', () => {
    expect(cuandoFue(new Date(2026, 11, 20, 14, 5).toISOString(), ahora)).toBe('hoy a las 14:05')
    expect(cuandoFue(new Date(2026, 11, 19, 9, 30).toISOString(), ahora)).toBe('ayer a las 09:30')
    expect(cuandoFue(new Date(2026, 11, 18, 21, 10).toISOString(), ahora)).toBe(
      '18 de diciembre a las 21:10',
    )
  })
})
