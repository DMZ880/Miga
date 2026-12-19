// Pantalla provisional de la Fase 0: el diseño real llega en la Fase 1.
import { textos } from './i18n/es.ts'
import { PantallaPrueba } from './prueba/PantallaPrueba.tsx'
import { estadoServicios } from './servicios.ts'

export function App() {
  if (!estadoServicios.ok) {
    return (
      <main className="prueba">
        <h1>Miga</h1>
        <p role="alert">{textos.errores.configuracion}</p>
        <p>
          <code>{estadoServicios.faltan.join(', ')}</code>
        </p>
      </main>
    )
  }
  return <PantallaPrueba servicios={estadoServicios.servicios} />
}
