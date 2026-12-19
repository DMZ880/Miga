import { describe, expect, it } from 'vitest'
import { ICONOS } from './iconos.ts'

describe('iconos', () => {
  it.each(Object.entries(ICONOS))(
    '%s tiene trazados válidos dentro de la cuadrícula de 24',
    (_, trazados) => {
      expect(trazados.length).toBeGreaterThan(0)
      for (const d of trazados) {
        expect(d).toMatch(/^M[\d\s.,a-zA-Z-]+$/)
        // Las coordenadas absolutas (tras M, L, H, V) no se salen de 0–24
        for (const [, numeros] of d.matchAll(/[MLHV]([\d\s.,-]+)/g)) {
          for (const n of (numeros ?? '').split(/[\s,]+|(?=-)/).filter(Boolean)) {
            const v = Number(n)
            expect(v).toBeGreaterThanOrEqual(0)
            expect(v).toBeLessThanOrEqual(24)
          }
        }
      }
    },
  )
})
