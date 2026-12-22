import { describe, expect, it } from 'vitest'
import {
  altoIntermedio,
  colocarPaginas,
  desplazamientoAlArrastrar,
  lejosDelBorde,
  mismaPista,
  pasoAlSoltar,
} from './deslizar.ts'

describe('colocar las páginas', () => {
  it('pone cada semana a su lado, en orden y sin repetir', () => {
    expect(
      colocarPaginas(
        ['semana:2026-12-14', 'semana:2026-11-30', 'semana:2026-12-14'],
        'semana:2026-12-07',
      ),
    ).toEqual([
      { clave: 'semana:2026-11-30', posicion: -1 },
      { clave: 'semana:2026-12-07', posicion: 0 },
      { clave: 'semana:2026-12-14', posicion: 1 },
    ])
  })

  it('al pulsar varias veces, las que aún se ven quedan más lejos', () => {
    const paginas = colocarPaginas(
      ['semana:2026-12-21', 'semana:2026-12-14', 'semana:2026-12-07', 'semana:2026-11-30'],
      'semana:2026-12-07',
    )
    expect(paginas.find((p) => p.clave === 'semana:2026-12-21')?.posicion).toBe(2)
  })

  it('al cambiar entre semana y mes, lo que sale se queda en el mismo sitio', () => {
    expect(mismaPista('semana:2026-12-14', 'mes:2026-12-01')).toBe(false)
    expect(colocarPaginas(['semana:2026-12-14', 'mes:2026-11-01'], 'mes:2026-12-01')).toEqual([
      { clave: 'mes:2026-11-01', posicion: -1 },
      { clave: 'mes:2026-12-01', posicion: 0 },
      { clave: 'semana:2026-12-14', posicion: 0 },
    ])
  })
})

describe('bordes de la pantalla', () => {
  it('deja los bordes para el gesto «atrás»', () => {
    expect(lejosDelBorde(10, 360)).toBe(false)
    expect(lejosDelBorde(350, 360)).toBe(false)
    expect(lejosDelBorde(40, 360)).toBe(true)
  })
})

describe('seguir al dedo', () => {
  const base = { inicial: 0, ancho: 360, haySiguiente: true }

  it('va a la par que el dedo, hasta una página por lado', () => {
    expect(desplazamientoAlArrastrar({ ...base, dx: 180 })).toBe(0.5)
    expect(desplazamientoAlArrastrar({ ...base, dx: -90 })).toBe(-0.25)
    expect(desplazamientoAlArrastrar({ ...base, dx: 900 })).toBe(1)
    expect(desplazamientoAlArrastrar({ ...base, dx: -900 })).toBe(-1)
    expect(desplazamientoAlArrastrar({ ...base, ancho: 0, dx: -90 })).toBe(0)
  })

  it('parte de donde estaba si se agarra a media animación', () => {
    expect(desplazamientoAlArrastrar({ ...base, inicial: -0.5, dx: 90 })).toBe(-0.25)
    expect(desplazamientoAlArrastrar({ ...base, inicial: -1.5, dx: 0 })).toBe(-1.5)
    expect(
      desplazamientoAlArrastrar({ ...base, inicial: -0.5, dx: -90, haySiguiente: false }),
    ).toBe(-0.5)
  })

  it('más allá del periodo actual se resiste cada vez más', () => {
    const tirar = (dx: number) => desplazamientoAlArrastrar({ ...base, haySiguiente: false, dx })
    expect(tirar(-36)).toBeLessThan(0)
    expect(tirar(-36)).toBeGreaterThan(-0.1)
    expect(tirar(-180)).toBeLessThan(tirar(-90))
    expect(tirar(-3600)).toBeGreaterThan(-0.25)
    expect(tirar(180)).toBe(0.5)
  })
})

describe('al soltar', () => {
  const base = { velocidad: 0, haySiguiente: true }

  it('despacio decide la distancia', () => {
    expect(pasoAlSoltar({ ...base, desplazamiento: 0.2 })).toBe(0)
    expect(pasoAlSoltar({ ...base, desplazamiento: 0.4 })).toBe(-1)
    expect(pasoAlSoltar({ ...base, desplazamiento: -0.4 })).toBe(1)
    expect(pasoAlSoltar({ ...base, desplazamiento: 0 })).toBe(0)
  })

  it('deprisa decide el sentido: hacia fuera pasa y hacia dentro vuelve', () => {
    expect(pasoAlSoltar({ ...base, desplazamiento: 0.1, velocidad: 0.8 })).toBe(-1)
    expect(pasoAlSoltar({ ...base, desplazamiento: -0.1, velocidad: -0.8 })).toBe(1)
    expect(pasoAlSoltar({ ...base, desplazamiento: 0.8, velocidad: -0.8 })).toBe(0)
    expect(pasoAlSoltar({ ...base, desplazamiento: -0.8, velocidad: 0.8 })).toBe(0)
  })

  it('nunca pasa del periodo actual', () => {
    const sinSiguiente = { desplazamiento: -0.24, haySiguiente: false }
    expect(pasoAlSoltar({ ...sinSiguiente, velocidad: -3 })).toBe(0)
    expect(pasoAlSoltar({ ...sinSiguiente, desplazamiento: -0.9, velocidad: 0 })).toBe(0)
  })
})

describe('alto durante el gesto', () => {
  it('pasa poco a poco del de una página al de la otra', () => {
    expect(altoIntermedio(100, 200, 0)).toBe(100)
    expect(altoIntermedio(100, 200, -0.5)).toBe(150)
    expect(altoIntermedio(200, 100, 2)).toBe(100)
  })
})
