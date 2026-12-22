import { describe, expect, it } from 'vitest'
import documento from '../../docs/recetas.md?raw'
import { OBJETIVOS } from '../nutricion/objetivos.ts'
import { recetasPara } from './presentacion.ts'
import { RECETAS } from './recetas.ts'

describe('recetas recomendadas', () => {
  it.each(OBJETIVOS)('%s: 10 españolas y después 3 en inglés', (objetivo) => {
    expect(recetasPara(objetivo).map((r) => r.idioma)).toEqual([
      ...Array<string>(10).fill('es'),
      ...Array<string>(3).fill('en'),
    ])
  })

  it('las URL son https y no se repiten', () => {
    for (const { url } of RECETAS) {
      const { protocol, search, href } = new URL(url)
      expect(protocol).toBe('https:')
      expect(search).toBe('')
      expect(href).toBe(url)
    }
    expect(new Set(RECETAS.map((r) => r.url)).size).toBe(RECETAS.length)
  })

  it('las kcal por ración cumplen los criterios de cada objetivo', () => {
    for (const { titulo, objetivo, tipo, kcal } of RECETAS) {
      const principal = tipo === 'comida' || tipo === 'cena'
      const minimo = objetivo !== 'ganar' ? 50 : principal ? 500 : 300
      const maximo = objetivo === 'perder' ? 450 : 1000
      expect(kcal, titulo).toBeGreaterThanOrEqual(minimo)
      expect(kcal, titulo).toBeLessThan(maximo)
    }
  })

  it('coinciden con docs/recetas.md', () => {
    const filas = documento
      .split(/\r?\n/)
      .filter((linea) => linea.includes('<https://'))
      .map((linea) => {
        const [titulo, web, url, tipo, idioma, , kcal] = linea
          .split('|')
          .slice(1)
          .map((celda) => celda.trim())
        return [titulo, web, url?.slice(1, -1), tipo, idioma, Number(kcal?.replace(',', '.'))]
      })
    expect(filas).toEqual(
      RECETAS.map((r) => [
        r.titulo,
        r.web,
        r.url,
        r.tipo === 'tentempie' ? 'tentempié' : r.tipo,
        r.idioma === 'es' ? 'español' : 'inglés',
        r.kcal,
      ]),
    )
  })
})
