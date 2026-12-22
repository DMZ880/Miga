import { useId, useState, type KeyboardEvent } from 'react'
import { Hoja } from './Hoja.tsx'
import { Icono } from './Icono.tsx'
import { moverEnLista } from './teclado.ts'

export interface OpcionDesplegable<T extends string> {
  valor: T
  nombre: string
  /** Explicación debajo del nombre. */
  detalle?: string
}

export interface PropsDesplegable<T extends string> {
  /** Encima del campo y título del menú. */
  etiqueta: string
  opciones: readonly OpcionDesplegable<T>[]
  seleccionado: T
  onCambiar: (valor: T) => void
  /** `id` del texto que describe el campo. */
  descritoPor?: string
  /** `linea`: sin caja, sobre una línea (docs/diseno.md). */
  variante?: 'caja' | 'linea'
}

/**
 * Campo que abre un menú de opciones con el diseño de Miga (sustituye al <select> del
 * sistema). Las flechas mueven el foco; tocar, Intro o espacio eligen y cierran.
 */
export function Desplegable<T extends string>({
  etiqueta,
  opciones,
  seleccionado,
  onCambiar,
  descritoPor,
  variante = 'caja',
}: PropsDesplegable<T>) {
  const [abierto, setAbierto] = useState(false)
  const id = useId()
  const actual = opciones.find((opcion) => opcion.valor === seleccionado)
  const cerrar = () => {
    setAbierto(false)
  }

  const alPulsarTecla = (evento: KeyboardEvent<HTMLDivElement>) => {
    const botones = [...evento.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')]
    const posicion = botones.findIndex((boton) => boton === document.activeElement)
    const siguiente = moverEnLista(evento.key, posicion, botones.length)
    if (siguiente === undefined) return
    evento.preventDefault()
    botones[siguiente]?.focus()
  }

  return (
    <div className="campo">
      <span id={`${id}-etiqueta`} className="campo__etiqueta">
        {etiqueta}
      </span>
      <button
        type="button"
        id={`${id}-boton`}
        className={
          variante === 'linea'
            ? 'campo__control campo__control--linea desplegable'
            : 'campo__control desplegable'
        }
        aria-labelledby={`${id}-etiqueta ${id}-boton`}
        aria-describedby={descritoPor}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          setAbierto(true)
        }}
      >
        {actual?.nombre}
        <Icono nombre="desplegar" tamano={20} />
      </button>
      {abierto && (
        <Hoja titulo={etiqueta} onCerrar={cerrar}>
          <div
            role="radiogroup"
            aria-label={etiqueta}
            className="opciones"
            onKeyDown={alPulsarTecla}
          >
            {opciones.map(({ valor, nombre, detalle }) => {
              const elegida = valor === seleccionado
              return (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={elegida}
                  tabIndex={elegida ? 0 : -1}
                  data-foco-inicial={elegida ? '' : undefined}
                  className="opciones__opcion"
                  onClick={() => {
                    onCambiar(valor)
                    cerrar()
                  }}
                >
                  <span className="opciones__textos">
                    <span className="opciones__nombre">{nombre}</span>
                    {detalle && <span className="texto-pequeno texto-secundario">{detalle}</span>}
                  </span>
                  {elegida && <Icono nombre="hecho" tamano={22} trazo={2} />}
                </button>
              )
            })}
          </div>
        </Hoja>
      )}
    </div>
  )
}
