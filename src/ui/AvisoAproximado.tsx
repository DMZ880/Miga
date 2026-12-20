import { textos } from '../i18n/es.ts'
import { Icono } from './Icono.tsx'

/** Aviso obligatorio en cualquier resultado de la IA. */
export function AvisoAproximado() {
  return (
    <p role="note" className="aviso-aproximado">
      <Icono nombre="info" tamano={20} className="aviso-aproximado__icono" />
      <span>
        <strong>{textos.comun.aproximado.destacado}</strong>
        {textos.comun.aproximado.resto}
      </span>
    </p>
  )
}
