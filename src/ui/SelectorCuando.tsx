import { useState } from 'react'
import { claveDia } from '../datos/fechas.ts'
import { esFutura, type Cuando } from '../flujo/cuando.ts'
import { formatoHora } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { nombreDiaCompleto } from '../seguimiento/presentacion.ts'
import { Boton } from './Boton.tsx'
import { EditorCuando } from './EditorCuando.tsx'
import { Hoja } from './Hoja.tsx'
import { Icono } from './Icono.tsx'

const t = textos.cuando

export interface PropsSelectorCuando {
  cuando: Cuando
  onCambiar: (cuando: Cuando) => void
  /** Botón que aplica el cambio: «Listo» antes de guardar, «Guardar cambios» después. */
  aceptar: string
  ocupado?: boolean
}

/** Fila «Comida · Hoy · 14:05 — Cambiar» que abre la hoja para elegir día, hora y tipo. */
export function SelectorCuando({
  cuando,
  onCambiar,
  aceptar,
  ocupado = false,
}: PropsSelectorCuando) {
  const [abierta, setAbierta] = useState(false)
  const cerrar = () => {
    setAbierta(false)
  }
  return (
    <>
      <button
        type="button"
        className="cuando"
        aria-haspopup="dialog"
        aria-expanded={abierta}
        disabled={ocupado}
        onClick={() => {
          setAbierta(true)
        }}
      >
        <Icono nombre="historial" tamano={22} />
        <span className="cuando__textos">
          <strong>{textos.momentos[cuando.momento]}</strong>
          <span className="texto-pequeno texto-secundario">
            {t.resumen(
              nombreDiaCompleto(claveDia(cuando.fecha), new Date()),
              formatoHora(cuando.fecha),
            )}
          </span>
        </span>
        <span className="cuando__cambiar">{t.cambiar}</span>
      </button>
      {abierta && (
        <HojaCuando
          inicial={cuando}
          aceptar={aceptar}
          onCerrar={cerrar}
          onAceptar={(nuevo) => {
            cerrar()
            if (nuevo !== cuando) onCambiar(nuevo)
          }}
        />
      )}
    </>
  )
}

function HojaCuando({
  inicial,
  aceptar,
  onCerrar,
  onAceptar,
}: {
  inicial: Cuando
  aceptar: string
  onCerrar: () => void
  onAceptar: (cuando: Cuando) => void
}) {
  const [cuando, setCuando] = useState(inicial)
  const ahora = new Date()
  return (
    <Hoja
      titulo={t.titulo}
      onCerrar={onCerrar}
      pie={
        <div className="pie-doble">
          <Boton variante="secundario" className="pie-doble__secundario" onClick={onCerrar}>
            {textos.comun.cancelar}
          </Boton>
          <Boton
            className="pie-doble__principal"
            disabled={esFutura(cuando.fecha, ahora)}
            onClick={() => {
              onAceptar(cuando)
            }}
          >
            {aceptar}
          </Boton>
        </div>
      }
    >
      <EditorCuando cuando={cuando} onCambiar={setCuando} ahora={ahora} />
    </Hoja>
  )
}
