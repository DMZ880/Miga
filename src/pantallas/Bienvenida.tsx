import type { NombreIcono } from '../diseno/iconos.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from '../ui/Boton.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Logo } from './Logo.tsx'

const t = textos.bienvenida
const ICONOS_PASOS: readonly NombreIcono[] = ['camara', 'analisis', 'hecho']

export function Bienvenida({ onEmpezar }: { onEmpezar: () => void }) {
  return (
    <Pantalla
      className="bienvenida"
      pie={
        <>
          <Boton ancho onClick={onEmpezar}>
            {t.empezar}
          </Boton>
          <p className="texto-pequeno texto-secundario bienvenida__aviso">{t.aviso}</p>
        </>
      }
    >
      <Logo />
      <h1 className="titular texto-titulo-1">{t.titular}</h1>
      <p className="texto-secundario">{t.descripcion}</p>
      <ol className="bienvenida__pasos">
        {t.pasos.map((paso, i) => (
          <li key={paso} className="bienvenida__paso">
            <span className="bienvenida__icono">
              <Icono nombre={ICONOS_PASOS[i] ?? 'hecho'} tamano={22} />
            </span>
            {paso}
          </li>
        ))}
      </ol>
    </Pantalla>
  )
}
