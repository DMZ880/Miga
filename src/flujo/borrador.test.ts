import { describe, expect, it } from 'vitest'
import type { Analisis } from '../../worker/src/analisis/contrato.ts'
import { alimentoManual, cambiarGramos, quitarAlimento } from '../nutricion/correccion.ts'
import { borradorDeAnalisis, comidaDeBorrador, peticionDeEntrada, restablecer } from './borrador.ts'
import type { Entrada } from './tipos.ts'

const ANALISIS: Analisis = {
  plato: 'Arroz con pollo',
  confianza: 'media',
  alimentos: [
    {
      nombre: 'Arroz',
      cantidad: '1 plato',
      gramos: 200,
      kcal: 260,
      proteinas: 5.4,
      carbohidratos: 56,
      grasas: 0.6,
      fibra: 0.8,
      azucares: 0.2,
    },
    {
      nombre: 'Pollo',
      cantidad: '120 g',
      gramos: 120,
      kcal: 198,
      proteinas: 37.2,
      carbohidratos: 0,
      grasas: 4.3,
      fibra: 0,
      azucares: 0,
    },
  ],
}
const FOTO: Entrada = {
  tipo: 'foto',
  foto: {
    imagen: { tipo: 'image/jpeg', datos: '/9j/' },
    vistaPrevia: 'data:image/jpeg;base64,/9j/',
    miniatura: 'data:image/jpeg;base64,mini',
  },
}
const A_LAS_DOS = new Date(2026, 11, 19, 14, 15)
const opciones = { id: 'c1', platoPorDefecto: 'Comida' }

describe('peticionDeEntrada', () => {
  it('manda la nota solo si la foto la lleva', () => {
    const imagen = { tipo: 'image/jpeg', datos: '/9j/' }
    expect(peticionDeEntrada(FOTO)).toEqual({ imagen })
    expect(peticionDeEntrada({ ...FOTO, nota: 'con aceite' })).toEqual({
      imagen,
      nota: 'con aceite',
    })
    expect(peticionDeEntrada({ tipo: 'texto', texto: 'pan' })).toEqual({ texto: 'pan' })
  })
})

describe('borrador del análisis', () => {
  it('propone el momento según la hora y copia plato y confianza', () => {
    const borrador = borradorDeAnalisis(FOTO, ANALISIS, A_LAS_DOS)
    expect(borrador).toMatchObject({
      plato: 'Arroz con pollo',
      confianza: 'media',
      momento: 'comida',
    })
    expect(borrador.alimentos).toHaveLength(2)
  })

  it('guarda la comida con los totales recalculados tras corregir', () => {
    const borrador = borradorDeAnalisis(FOTO, ANALISIS, A_LAS_DOS)
    const [arroz, pollo] = borrador.alimentos
    if (!arroz || !pollo) throw new Error('faltan alimentos')
    const tomate = alimentoManual({ nombre: 'tomate', gramos: 100, nutrientes: { kcal: 18 } })
    if (!tomate) throw new Error('tomate')
    const corregido = {
      ...borrador,
      momento: 'cena' as const,
      alimentos: [...quitarAlimento([cambiarGramos(arroz, 100), pollo], 'no-existe'), tomate],
    }

    const comida = comidaDeBorrador(corregido, opciones)

    expect(comida).toMatchObject({
      id: 'c1',
      dia: '2026-12-19',
      creada: A_LAS_DOS.toISOString(),
      momento: 'cena',
      plato: 'Arroz con pollo',
      origen: 'foto',
      miniatura: 'data:image/jpeg;base64,mini',
      confianza: 'media',
    })
    expect(comida.total.kcal).toBe(130 + 198 + 18)
    expect(comida.alimentos.map((a) => [a.nombre, a.gramos, a.manual])).toEqual([
      ['Arroz', 100, false],
      ['Pollo', 120, false],
      ['Tomate', 100, true],
    ])
    // Lo guardado no lleva los campos internos de la corrección
    expect(comida.alimentos[0]).not.toHaveProperty('porGramo')
    expect(comida.alimentos[0]).not.toHaveProperty('id')
  })

  it('una comida escrita no lleva miniatura y sin nombre usa los alimentos o la descripción', () => {
    const texto: Entrada = { tipo: 'texto', texto: 'arroz con pollo de mi madre' }
    const borrador = borradorDeAnalisis(texto, { ...ANALISIS, plato: '' }, A_LAS_DOS)

    const comida = comidaDeBorrador(borrador, opciones)
    expect(comida.origen).toBe('texto')
    expect(comida).not.toHaveProperty('miniatura')
    expect(comida.plato).toBe('Arroz y Pollo')

    const vacia = comidaDeBorrador({ ...borrador, alimentos: [] }, opciones)
    expect(vacia.plato).toBe('arroz con pollo de mi madre')
    expect(vacia.total.kcal).toBe(0)
  })

  it('restablecer vuelve a los alimentos de la IA y conserva el momento', () => {
    const borrador = { ...borradorDeAnalisis(FOTO, ANALISIS, A_LAS_DOS), momento: 'cena' as const }
    const vacio = { ...borrador, alimentos: [] }
    const vuelto = restablecer(vacio)
    expect(vuelto.alimentos.map((a) => a.kcal)).toEqual([260, 198])
    expect(vuelto.momento).toBe('cena')
  })
})
