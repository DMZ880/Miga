import type { Confianza } from '../../worker/src/analisis/contrato.ts'
import { textos } from '../i18n/es.ts'

/** Chip con un punto de color y el texto: el nivel nunca depende solo del color. */
export function ChipConfianza({ confianza }: { confianza: Confianza }) {
  return (
    <span className={`chip chip--confianza chip--${confianza}`}>
      <span className="chip__punto" aria-hidden="true" />
      {textos.confianza[confianza]}
    </span>
  )
}
