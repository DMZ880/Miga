import { useId, useState } from 'react'
import { NOTA_MAX } from '../../worker/src/analisis/contrato.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from './Boton.tsx'
import { Hoja } from './Hoja.tsx'

const t = textos.camara.nota

export interface PropsHojaNota {
  inicial: string
  onCerrar: () => void
  /** Recibe la nota sin espacios de más; vacía la quita. */
  onAceptar: (nota: string) => void
}

/** Lo que la foto no enseña: aceite, salsas, ingredientes o cantidades. */
export function HojaNota({ inicial, onCerrar, onAceptar }: PropsHojaNota) {
  const [nota, setNota] = useState(inicial)
  const ids = { campo: useId(), ayuda: useId() }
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
            onClick={() => {
              onAceptar(nota.replace(/\s+/g, ' ').trim())
            }}
          >
            {t.listo}
          </Boton>
        </div>
      }
    >
      <div className="campo">
        <label htmlFor={ids.campo} className="campo__etiqueta">
          {t.etiqueta}
        </label>
        <textarea
          id={ids.campo}
          data-foco-inicial
          className="campo__control texto__campo"
          rows={3}
          value={nota}
          maxLength={NOTA_MAX}
          placeholder={t.ejemplo}
          aria-describedby={ids.ayuda}
          onChange={(evento) => {
            setNota(evento.target.value)
          }}
        />
        <div className="texto__ayuda texto-pequeno texto-secundario">
          <span id={ids.ayuda}>{t.ayuda}</span>
          <span className="cifras" aria-hidden="true">
            {nota.length}/{NOTA_MAX}
          </span>
        </div>
      </div>
    </Hoja>
  )
}
