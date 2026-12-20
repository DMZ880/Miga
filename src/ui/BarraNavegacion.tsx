import type { NombreIcono } from '../diseno/iconos.ts'
import { textos } from '../i18n/es.ts'
import { Icono } from './Icono.tsx'

const SECCIONES = ['hoy', 'historial', 'favoritos', 'perfil'] as const
export type Seccion = (typeof SECCIONES)[number]

const ICONOS = {
  hoy: 'hoy',
  historial: 'historial',
  favoritos: 'favoritos',
  perfil: 'perfil',
} as const satisfies Record<Seccion, NombreIcono>

export interface PropsBarraNavegacion {
  activa: Seccion
  onIr: (seccion: Seccion) => void
}

/** Barra inferior: Hoy, Historial, Favoritos y Perfil. La activa va en negrita con una pastilla. */
export function BarraNavegacion({ activa, onIr }: PropsBarraNavegacion) {
  const t = textos.navegacion
  return (
    <nav aria-label={t.etiqueta} className="navegacion">
      {SECCIONES.map((seccion) => (
        <button
          key={seccion}
          type="button"
          className="navegacion__boton"
          aria-current={seccion === activa ? 'page' : undefined}
          onClick={() => {
            if (seccion !== activa) onIr(seccion)
          }}
        >
          <span className="navegacion__icono">
            <Icono nombre={ICONOS[seccion]} tamano={22} />
          </span>
          {t[seccion]}
        </button>
      ))}
    </nav>
  )
}
