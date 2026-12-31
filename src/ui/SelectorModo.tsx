import { textos } from '../i18n/es.ts'
import { Selector } from './Selector.tsx'

const t = textos.camara
const MODOS = ['foto', 'escribir'] as const
type Modo = (typeof MODOS)[number]

/** «Foto» o «Escribir»: pasa de la cámara a describir la comida y al revés. */
export function SelectorModo({ modo, onCambiar }: { modo: Modo; onCambiar: () => void }) {
  return (
    <Selector
      etiqueta={t.modo}
      className="selector--modo"
      seleccionado={modo}
      onCambiar={(nuevo) => {
        if (nuevo !== modo) onCambiar()
      }}
      opciones={MODOS.map((valor) => ({ valor, contenido: t[valor] }))}
    />
  )
}
