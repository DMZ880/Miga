import logo from '../diseno/marca/logo.webp'
import { textos } from '../i18n/es.ts'

/** La rebanada mordida. `decorativo` si el nombre de la app ya está escrito al lado. */
export function Logo({ decorativo = false }: { decorativo?: boolean }) {
  return (
    <img
      src={logo}
      width={640}
      height={568}
      alt={decorativo ? '' : textos.app.nombre}
      className="logo"
    />
  )
}
