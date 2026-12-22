import type { Confianza } from '../../worker/src/analisis/contrato.ts'
import { textos } from '../i18n/es.ts'

/** Un punto de color y el texto: el nivel nunca depende solo del color. */
export function NivelConfianza({ confianza }: { confianza: Confianza }) {
  return (
    <span className={`confianza confianza--${confianza}`}>
      <span className="confianza__punto" aria-hidden="true" />
      {textos.confianza[confianza]}
    </span>
  )
}
