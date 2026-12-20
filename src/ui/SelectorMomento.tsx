import { formatoHora } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { MOMENTOS, type Momento } from '../nutricion/momentos.ts'
import { Icono } from './Icono.tsx'

export interface PropsSelectorMomento {
  momento: Momento
  fecha: Date
  onCambiar: (momento: Momento) => void
}

/** Chip «Comida · 14:05 ▾» que abre el selector nativo del momento del día. */
export function SelectorMomento({ momento, fecha, onCambiar }: PropsSelectorMomento) {
  return (
    <label className="chip chip--selector">
      <span className="solo-lectores">{textos.resultado.momento}</span>
      <span aria-hidden="true">
        {textos.momentos[momento]} · {formatoHora(fecha)}
      </span>
      <Icono nombre="desplegar" tamano={16} />
      <select
        value={momento}
        onChange={(evento) => {
          const elegido = MOMENTOS.find((m) => m === evento.target.value)
          if (elegido) onCambiar(elegido)
        }}
      >
        {MOMENTOS.map((opcion) => (
          <option key={opcion} value={opcion}>
            {textos.momentos[opcion]}
          </option>
        ))}
      </select>
    </label>
  )
}
