import { useState } from 'react'
import type { Plantilla } from '../datos/almacen.ts'
import { cuandoAhora, esFutura, type Cuando } from '../flujo/cuando.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from './Boton.tsx'
import { EditorCuando } from './EditorCuando.tsx'
import { Hoja } from './Hoja.tsx'
import { Icono } from './Icono.tsx'

const t = textos.repetir

export interface PropsConfirmarRepetir {
  plantilla: Plantilla
  ocupado: boolean
  error?: string | undefined
  onCancelar: () => void
  onAnadir: (cuando: Cuando) => void
}

/** Antes de volver a añadir una comida: qué plato es, sus kcal y cuándo se comió. */
export function ConfirmarRepetir({
  plantilla,
  ocupado,
  error,
  onCancelar,
  onAnadir,
}: PropsConfirmarRepetir) {
  const [cuando, setCuando] = useState(() => cuandoAhora(new Date()))
  const ahora = new Date()
  return (
    <Hoja
      titulo={t.titulo}
      onCerrar={onCancelar}
      pie={
        <>
          {error && (
            <p role="alert" className="mensaje-error">
              {error}
            </p>
          )}
          <div className="pie-doble">
            <Boton variante="secundario" className="pie-doble__secundario" onClick={onCancelar}>
              {textos.comun.cancelar}
            </Boton>
            <Boton
              className="pie-doble__principal"
              disabled={ocupado || esFutura(cuando.fecha, ahora)}
              onClick={() => {
                onAnadir(cuando)
              }}
            >
              {t.anadir}
            </Boton>
          </div>
        </>
      }
    >
      <div className="plato-resumen">
        <span className="fila-comida__icono">
          {plantilla.miniatura ? (
            <img src={plantilla.miniatura} alt="" className="fila-comida__miniatura" />
          ) : (
            <Icono nombre="comida" tamano={20} />
          )}
        </span>
        <strong className="plato-resumen__nombre">{plantilla.plato}</strong>
        <span className="fila-comida__kcal cifras">
          {formatoKcal(plantilla.total.kcal)} {textos.comun.kcal}
        </span>
      </div>
      <EditorCuando cuando={cuando} onCambiar={setCuando} ahora={ahora} />
    </Hoja>
  )
}
