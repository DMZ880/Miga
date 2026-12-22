import { describe, expect, it } from 'vitest'
import {
  aperturaAlArrastrar,
  conMuestra,
  duracionRestante,
  quedaAbierto,
  tipoDeGesto,
  velocidadAlSoltar,
  type Muestra,
} from './arrastre.ts'

describe('tipo de gesto', () => {
  it('un toque con el dedo algo inquieto no arrastra', () => {
    expect(tipoDeGesto(0, 0)).toBe('pendiente')
    expect(tipoDeGesto(-5, 4)).toBe('pendiente')
  })

  it('distingue arrastrar de lado y desplazar la pantalla', () => {
    expect(tipoDeGesto(-12, 5)).toBe('horizontal')
    expect(tipoDeGesto(12, -5)).toBe('horizontal')
    expect(tipoDeGesto(-6, 20)).toBe('vertical')
    expect(tipoDeGesto(10, 10)).toBe('vertical')
  })
})

describe('apertura al arrastrar', () => {
  it('sigue al dedo: a la izquierda abre y a la derecha cierra', () => {
    expect(aperturaAlArrastrar(0, -150, 300)).toBe(0.5)
    expect(aperturaAlArrastrar(1, 75, 300)).toBe(0.75)
  })

  it('no pasa de los extremos ni falla sin ancho', () => {
    expect(aperturaAlArrastrar(0, 50, 300)).toBe(0)
    expect(aperturaAlArrastrar(1, -50, 300)).toBe(1)
    expect(aperturaAlArrastrar(0, -500, 300)).toBe(1)
    expect(aperturaAlArrastrar(1, -10, 0)).toBe(1)
  })
})

describe('velocidad al soltar', () => {
  const recorrido = (puntos: Muestra[]) =>
    puntos.reduce<Muestra[]>((previas, m) => conMuestra(previas, m), [])

  it('mide px por ms, negativa hacia la izquierda', () => {
    const muestras = recorrido([
      { x: 300, t: 0 },
      { x: 270, t: 30 },
      { x: 240, t: 60 },
    ])
    expect(velocidadAlSoltar(muestras)).toBe(-1)
  })

  it('solo cuenta lo último: un cambio de sentido manda sobre el principio', () => {
    const muestras = recorrido([
      { x: 300, t: 0 },
      { x: 100, t: 200 },
      { x: 150, t: 250 },
    ])
    expect(muestras).toHaveLength(2)
    expect(velocidadAlSoltar(muestras)).toBe(1)
  })

  it('es 0 si el dedo se para antes de soltar o no hay muestras', () => {
    const muestras = recorrido([
      { x: 300, t: 0 },
      { x: 200, t: 50 },
      { x: 200, t: 400 },
    ])
    expect(velocidadAlSoltar(muestras)).toBe(0)
    expect(velocidadAlSoltar([])).toBe(0)
    expect(velocidadAlSoltar([{ x: 1, t: 5 }])).toBe(0)
  })

  it('soltar justo después en el mismo sitio no frena un gesto rápido', () => {
    const muestras = recorrido([
      { x: 300, t: 0 },
      { x: 240, t: 60 },
      { x: 240, t: 100 },
    ])
    expect(velocidadAlSoltar(muestras)).toBe(-1)
  })

  it('no confunde un tirón del móvil con un dedo parado', () => {
    // Medido en un emulador lento: 180 ms sin movimientos y el dedo se suelta mucho más allá
    const muestras = recorrido([
      { x: 396, t: 0 },
      { x: 349, t: 60 },
      { x: 221, t: 240 },
    ])
    expect(velocidadAlSoltar(muestras)).toBeLessThan(-0.4)
  })
})

describe('al soltar a medias', () => {
  it('despacio decide la distancia, contada desde donde estaba', () => {
    const lento = { velocidad: 0.1 }
    expect(quedaAbierto({ ...lento, estabaAbierto: false, apertura: 0.2 })).toBe(false)
    expect(quedaAbierto({ ...lento, estabaAbierto: false, apertura: 0.4 })).toBe(true)
    expect(quedaAbierto({ ...lento, estabaAbierto: true, apertura: 0.8 })).toBe(true)
    expect(quedaAbierto({ ...lento, estabaAbierto: true, apertura: 0.6 })).toBe(false)
  })

  it('deprisa decide hacia dónde iba el dedo', () => {
    expect(quedaAbierto({ estabaAbierto: false, apertura: 0.1, velocidad: -0.8 })).toBe(true)
    expect(quedaAbierto({ estabaAbierto: false, apertura: 0.9, velocidad: 0.8 })).toBe(false)
    expect(quedaAbierto({ estabaAbierto: true, apertura: 0.95, velocidad: 0.8 })).toBe(false)
  })
})

describe('duración restante', () => {
  const tiempos = { rapido: 150, normal: 250 }

  it('es la normal en el recorrido entero y menor si falta menos, con un mínimo', () => {
    expect(duracionRestante(0, 1, tiempos)).toBe(250)
    expect(duracionRestante(1, 0.2, tiempos)).toBe(200)
    expect(duracionRestante(0.95, 1, tiempos)).toBe(150)
  })
})
