import { textos } from '../i18n/es.ts'

/** Icono de la app (rebanada sobre terracota) y el logotipo «miga». */
export function Logo() {
  return (
    <div className="logo">
      <svg width="64" height="64" viewBox="0 0 108 108" aria-hidden="true" className="logo__icono">
        <rect width="108" height="108" rx="26" className="logo__fondo" />
        <path
          d="M30 50c0-13 10.7-22 24-22s24 9 24 22c0 5-2.6 8-6 10v20a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V60c-3.4-2-6-5-6-10z"
          className="logo__pan"
        />
      </svg>
      <span className="titular logo__texto" lang="es">
        {textos.app.nombre.toLocaleLowerCase('es-ES')}
      </span>
    </div>
  )
}
