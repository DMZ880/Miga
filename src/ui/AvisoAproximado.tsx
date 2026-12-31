import { textos } from '../i18n/es.ts'
import { Nota } from './Nota.tsx'

/** Aviso obligatorio en cualquier resultado de la IA. */
export function AvisoAproximado() {
  return (
    <Nota>
      <strong>{textos.comun.aproximado.destacado}</strong>
      {textos.comun.aproximado.resto}
    </Nota>
  )
}
