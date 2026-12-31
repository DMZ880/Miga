import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { NombreIcono } from '../diseno/iconos.ts'
import { Icono } from './Icono.tsx'

export type VarianteBoton = 'principal' | 'secundario' | 'texto' | 'fila'

export interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton
  icono?: NombreIcono
  /** Ocupa todo el ancho disponible. */
  ancho?: boolean
  children: ReactNode
}

/**
 * Botón de la app. Solo el principal (uno por pantalla) va relleno; el secundario lo acompaña en
 * el pie, `texto` va suelto y `fila` ocupa una línea de `.acciones`.
 */
export function Boton({
  variante = 'principal',
  icono,
  ancho = false,
  className,
  children,
  type = 'button',
  ...resto
}: PropsBoton) {
  const clases = ['boton', `boton--${variante}`, ancho ? 'boton--ancho' : '', className ?? '']
  return (
    <button type={type} className={clases.filter(Boolean).join(' ')} {...resto}>
      {icono && <Icono nombre={icono} tamano={22} />}
      {children}
    </button>
  )
}

export interface PropsBotonIcono extends ButtonHTMLAttributes<HTMLButtonElement> {
  icono: NombreIcono
  /** Obligatorio: es lo único que oye un lector de pantalla. */
  'aria-label': string
  variante?: 'plano' | 'camara'
  /** Icono relleno (por ejemplo, la estrella de una favorita). */
  relleno?: boolean
}

/** Botón que solo tiene icono (48 × 48, zona táctil mínima). */
export function BotonIcono({
  icono,
  variante = 'plano',
  relleno = false,
  className,
  type = 'button',
  ...resto
}: PropsBotonIcono) {
  return (
    <button
      type={type}
      className={['boton-icono', `boton-icono--${variante}`, className ?? ''].join(' ').trim()}
      {...resto}
    >
      <Icono nombre={icono} relleno={relleno} />
    </button>
  )
}
