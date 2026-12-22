import { describe, expect, it } from 'vitest'
import { moverEnLista } from './teclado.ts'

describe('flechas en una lista', () => {
  it('mueve con las flechas y da la vuelta en los extremos', () => {
    expect(moverEnLista('ArrowDown', 0, 5)).toBe(1)
    expect(moverEnLista('ArrowDown', 4, 5)).toBe(0)
    expect(moverEnLista('ArrowUp', 0, 5)).toBe(4)
  })

  it('va al principio y al final, y deja pasar el resto de teclas', () => {
    expect(moverEnLista('Home', 3, 5)).toBe(0)
    expect(moverEnLista('End', 1, 5)).toBe(4)
    expect(moverEnLista('Enter', 1, 5)).toBeUndefined()
    expect(moverEnLista('ArrowDown', 0, 0)).toBeUndefined()
  })
})
