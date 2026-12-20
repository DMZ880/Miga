import { describe, expect, it } from 'vitest'
import type { Alimento } from '../../worker/src/analisis/contrato.ts'
import {
  aGuardar,
  alimentoManual,
  cambiarGramos,
  crearBorrador,
  pasoDe,
  pasoGramos,
  quitarAlimento,
  reemplazarAlimento,
  totales,
} from './correccion.ts'

const ARROZ: Alimento = {
  nombre: 'Arroz blanco cocido',
  cantidad: '1 plato',
  gramos: 200,
  kcal: 260,
  proteinas: 5.4,
  carbohidratos: 56,
  grasas: 0.6,
  fibra: 0.8,
  azucares: 0.2,
}
const ACEITE: Alimento = {
  nombre: 'Aceite de oliva',
  cantidad: '1 cucharada',
  gramos: 10,
  kcal: 88,
  proteinas: 0,
  carbohidratos: 0,
  grasas: 10,
  fibra: 0,
  azucares: 0,
}

describe('cambiar gramos', () => {
  it('escala todos los nutrientes en proporción y redondea', () => {
    const [arroz] = crearBorrador({ alimentos: [ARROZ] })
    if (!arroz) throw new Error('falta el arroz')

    const mitad = cambiarGramos(arroz, 100)

    expect(mitad).toMatchObject({
      gramos: 100,
      cantidad: '100 g',
      kcal: 130,
      proteinas: 2.7,
      carbohidratos: 28,
      grasas: 0.3,
      fibra: 0.4,
      azucares: 0.1,
    })
    // Volver al peso original recupera los valores de la IA
    expect(cambiarGramos(mitad, 200)).toMatchObject({ kcal: 260, proteinas: 5.4 })
  })

  it('no baja de 0 g ni sube de 5000 g', () => {
    const [arroz] = crearBorrador({ alimentos: [ARROZ] })
    if (!arroz) throw new Error('falta el arroz')
    expect(cambiarGramos(arroz, -50)).toMatchObject({ gramos: 0, kcal: 0 })
    expect(cambiarGramos(arroz, 99_999).gramos).toBe(5000)
  })

  it('un alimento sin peso original cambia los gramos pero no los nutrientes', () => {
    const [raro] = crearBorrador({ alimentos: [{ ...ARROZ, gramos: 0 }] })
    if (!raro) throw new Error('falta el alimento')
    expect(cambiarGramos(raro, 50)).toMatchObject({ gramos: 50, kcal: 260 })
  })

  it('el paso es de 10 g, y de 5 g en aceites', () => {
    expect(pasoDe('Arroz')).toBe(10)
    expect(pasoDe('Aceite de oliva')).toBe(5)
    expect(pasoDe('mantequilla')).toBe(5)
    const [, aceite] = crearBorrador({ alimentos: [ARROZ, ACEITE] })
    if (!aceite) throw new Error('falta el aceite')
    expect(pasoGramos(aceite, 1)).toMatchObject({ gramos: 15, kcal: 132, grasas: 15 })
    expect(pasoGramos(aceite, -1)).toMatchObject({ gramos: 5, kcal: 44 })
  })
})

describe('lista y totales', () => {
  it('suma los totales al momento al cambiar, quitar o añadir', () => {
    const lista = crearBorrador({ alimentos: [ARROZ, ACEITE] })
    expect(totales(lista)).toEqual({
      kcal: 348,
      proteinas: 5.4,
      carbohidratos: 56,
      grasas: 10.6,
      fibra: 0.8,
      azucares: 0.2,
    })

    const [arroz, aceite] = lista
    if (!arroz || !aceite) throw new Error('faltan alimentos')
    const corregida = reemplazarAlimento(lista, cambiarGramos(arroz, 100))
    expect(totales(corregida).kcal).toBe(218)

    const sinAceite = quitarAlimento(corregida, aceite.id)
    expect(sinAceite).toHaveLength(1)
    expect(totales(sinAceite).kcal).toBe(130)

    const tomate = alimentoManual({
      nombre: '  tomate ',
      gramos: 100,
      nutrientes: { kcal: 18, proteinas: 0.9, carbohidratos: 3.9, grasas: 0.2 },
    })
    if (!tomate) throw new Error('tomate no válido')
    const conTomate = [...sinAceite, tomate]
    expect(totales(conTomate)).toMatchObject({ kcal: 148, proteinas: 3.6, fibra: 0.4 })
  })

  it('no suma errores de coma flotante', () => {
    const lista = crearBorrador({
      alimentos: [
        { ...ARROZ, proteinas: 0.1 },
        { ...ARROZ, proteinas: 0.2 },
      ],
    })
    expect(totales(lista).proteinas).toBe(0.3)
  })

  it('sin alimentos todo es 0', () => {
    expect(totales([])).toEqual({
      kcal: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      fibra: 0,
      azucares: 0,
    })
  })
})

describe('alimento añadido a mano', () => {
  it('normaliza el nombre, marca que es manual y pone a 0 lo que falta', () => {
    const pan = alimentoManual({ nombre: 'pan   integral', gramos: 40, nutrientes: { kcal: 99.6 } })
    expect(pan).toMatchObject({
      nombre: 'Pan integral',
      cantidad: '40 g',
      gramos: 40,
      kcal: 100,
      proteinas: 0,
      manual: true,
    })
    // Y se puede escalar como los demás
    if (!pan) throw new Error('pan no válido')
    expect(cambiarGramos(pan, 80).kcal).toBe(200)
  })

  it.each([
    ['sin nombre', { nombre: '  ', gramos: 50, nutrientes: {} }],
    ['sin gramos', { nombre: 'Pan', gramos: 0, nutrientes: {} }],
    ['gramos absurdos', { nombre: 'Pan', gramos: 9000, nutrientes: {} }],
    ['kcal negativas', { nombre: 'Pan', gramos: 50, nutrientes: { kcal: -3 } }],
    ['kcal no numéricas', { nombre: 'Pan', gramos: 50, nutrientes: { kcal: Number.NaN } }],
  ])('rechaza un alimento %s', (_caso, datos) => {
    expect(alimentoManual(datos)).toBeNull()
  })

  it('al guardar quita los campos de edición', () => {
    const [arroz] = crearBorrador({ alimentos: [ARROZ] })
    if (!arroz) throw new Error('falta el arroz')
    expect(aGuardar(arroz)).toEqual({ ...ARROZ, manual: false })
  })
})
