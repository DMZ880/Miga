import { useId, useState, type CSSProperties } from 'react'
import { formatoEntero } from '../formato/numeros.ts'

export interface PropsPasoAPaso {
  valor: number
  unidad: string
  onMenos: () => void
  onMas: () => void
  etiquetaMenos: string
  etiquetaMas: string
  /** Si se da, el número se puede escribir a mano además de usar − y +. */
  onCambiar?: (valor: number) => void
  /** Nombre accesible del número (el texto que lo describe). */
  etiqueta: string
  tamano?: 'grande' | 'normal'
  /** Cifras mínimas al mostrarlo: con 2, el 5 se ve «05» (horas y minutos). */
  cifras?: number
  /** Aplica el número según se escribe, sin esperar a salir del campo. */
  alMomento?: boolean
  /** `linea`: la cifra a la izquierda sobre una línea y − y + a la derecha, sin cajas. */
  variante?: 'caja' | 'linea'
  min?: number
  max?: number
}

/** − valor +. Escribir el número a mano es opcional. */
export function PasoAPaso({
  valor,
  unidad,
  onMenos,
  onMas,
  etiquetaMenos,
  etiquetaMas,
  onCambiar,
  etiqueta,
  tamano = 'normal',
  cifras = 1,
  alMomento = false,
  variante = 'caja',
  min,
  max,
}: PropsPasoAPaso) {
  const id = useId()
  // Mientras se escribe se guarda el texto tal cual; al salir del campo se aplica
  const [escrito, setEscrito] = useState<string | null>(null)

  const aplicar = (texto: string) => {
    const numero = Number(texto.replace(',', '.'))
    if (texto.trim() !== '' && Number.isFinite(numero)) onCambiar?.(numero)
  }

  const texto = escrito ?? String(valor).padStart(cifras, '0')
  const menos = (
    <button
      type="button"
      className="paso-a-paso__boton"
      aria-label={etiquetaMenos}
      onClick={onMenos}
      disabled={min !== undefined && valor <= min}
    >
      −
    </button>
  )
  const mas = (
    <button
      type="button"
      className="paso-a-paso__boton"
      aria-label={etiquetaMas}
      onClick={onMas}
      disabled={max !== undefined && valor >= max}
    >
      +
    </button>
  )
  const numero = onCambiar ? (
    <span className="paso-a-paso__valor">
      <input
        id={id}
        className="paso-a-paso__campo cifras"
        inputMode="numeric"
        aria-label={etiqueta}
        value={texto}
        onChange={(evento) => {
          setEscrito(evento.target.value)
          if (alMomento) aplicar(evento.target.value)
        }}
        onBlur={() => {
          if (escrito !== null && !alMomento) aplicar(escrito)
          setEscrito(null)
        }}
        onKeyDown={(evento) => {
          if (evento.key === 'Enter') evento.currentTarget.blur()
        }}
        onFocus={(evento) => {
          evento.currentTarget.select()
        }}
        {...(variante === 'linea' ? { style: { '--cifras': texto.length } as CSSProperties } : {})}
        {...(min !== undefined ? { min } : {})}
        {...(max !== undefined ? { max } : {})}
      />
      <span className="paso-a-paso__unidad">{unidad}</span>
    </span>
  ) : (
    <output className="paso-a-paso__valor cifras" aria-label={etiqueta}>
      {formatoEntero(valor)} <span className="paso-a-paso__unidad">{unidad}</span>
    </output>
  )

  return (
    <div
      className={[
        'paso-a-paso',
        `paso-a-paso--${tamano}`,
        variante === 'linea' ? 'paso-a-paso--linea' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {variante === 'linea' ? (
        <>
          {numero}
          {menos}
          {mas}
        </>
      ) : (
        <>
          {menos}
          {numero}
          {mas}
        </>
      )}
    </div>
  )
}
