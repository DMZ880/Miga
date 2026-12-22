import type { Cuando } from '../flujo/cuando.ts'
import type { Borrador } from '../flujo/tipos.ts'
import { textos } from '../i18n/es.ts'
import { totales } from '../nutricion/correccion.ts'
import { AvisoAproximado } from '../ui/AvisoAproximado.tsx'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Icono } from '../ui/Icono.tsx'
import { ListaAlimentos } from '../ui/ListaAlimentos.tsx'
import { NivelConfianza } from '../ui/NivelConfianza.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Seccion } from '../ui/Seccion.tsx'
import { SelectorCuando } from '../ui/SelectorCuando.tsx'
import { TotalesComida } from '../ui/TotalesComida.tsx'

const t = textos.resultado

export interface PropsResultado {
  borrador: Borrador
  guardando: boolean
  error?: string | undefined
  onDescartar: () => void
  onCorregir: () => void
  onGuardar: () => void
  onCambiarCuando: (cuando: Cuando) => void
}

export function Resultado({
  borrador,
  guardando,
  error,
  onDescartar,
  onCorregir,
  onGuardar,
  onCambiarCuando,
}: PropsResultado) {
  const { entrada, alimentos } = borrador
  const total = totales(alimentos)
  const plato = borrador.plato || t.platoSinNombre
  const vacio = alimentos.length === 0

  return (
    <Pantalla
      cabecera={<Cabecera onVolver={onDescartar} etiquetaVolver={t.descartar} centro={t.titulo} />}
      pie={
        <>
          {error && (
            <p role="alert" className="mensaje-error">
              {error}
            </p>
          )}
          <div className="pie-doble">
            <Boton variante="secundario" className="pie-doble__secundario" onClick={onCorregir}>
              {t.corregir}
            </Boton>
            <Boton
              className="pie-doble__principal"
              onClick={onGuardar}
              disabled={guardando || vacio}
            >
              {guardando ? t.guardando : t.guardar}
            </Boton>
          </div>
        </>
      }
    >
      <Seccion className="resultado__cabecera">
        <div className="resultado__plato">
          <div className="resultado__imagen">
            {entrada.tipo === 'foto' ? (
              <img src={entrada.foto.miniatura} alt={t.fotoDelPlato} />
            ) : (
              <Icono nombre="comida" tamano={56} trazo={1.25} />
            )}
          </div>
          <div className="resultado__titulo">
            <h1 className="titular texto-titulo-2">{plato}</h1>
            <NivelConfianza confianza={borrador.confianza} />
          </div>
        </div>

        <SelectorCuando
          cuando={borrador}
          aceptar={textos.cuando.listo}
          onCambiar={onCambiarCuando}
        />

        <AvisoAproximado />
      </Seccion>

      {vacio ? (
        <Seccion titulo={t.sinAlimentos.titulo}>
          <p className="texto-secundario texto-compacto">{t.sinAlimentos.texto}</p>
        </Seccion>
      ) : (
        <>
          <TotalesComida total={total} />
          <ListaAlimentos titulo={t.alimentos(String(alimentos.length))} alimentos={alimentos} />
        </>
      )}
    </Pantalla>
  )
}
