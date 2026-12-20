import type { Borrador } from '../flujo/tipos.ts'
import { textos } from '../i18n/es.ts'
import { totales } from '../nutricion/correccion.ts'
import type { Momento } from '../nutricion/momentos.ts'
import { AvisoAproximado } from '../ui/AvisoAproximado.tsx'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { ChipConfianza } from '../ui/ChipConfianza.tsx'
import { Icono } from '../ui/Icono.tsx'
import { ListaAlimentos } from '../ui/ListaAlimentos.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { SelectorMomento } from '../ui/SelectorMomento.tsx'
import { Tarjeta } from '../ui/Tarjeta.tsx'
import { TotalesComida } from '../ui/TotalesComida.tsx'

const t = textos.resultado

export interface PropsResultado {
  borrador: Borrador
  guardando: boolean
  error?: string | undefined
  onDescartar: () => void
  onCorregir: () => void
  onGuardar: () => void
  onCambiarMomento: (momento: Momento) => void
}

export function Resultado({
  borrador,
  guardando,
  error,
  onDescartar,
  onCorregir,
  onGuardar,
  onCambiarMomento,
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
      <div className="resultado__plato">
        <div className="resultado__imagen">
          {entrada.tipo === 'foto' ? (
            <img src={entrada.foto.miniatura} alt={t.fotoDelPlato} />
          ) : (
            <Icono nombre="comida" tamano={32} />
          )}
        </div>
        <div className="resultado__titulo">
          <h1 className="titular texto-titulo-2">{plato}</h1>
          <div className="resultado__chips">
            <ChipConfianza confianza={borrador.confianza} />
            <SelectorMomento
              momento={borrador.momento}
              fecha={borrador.fecha}
              onCambiar={onCambiarMomento}
            />
          </div>
        </div>
      </div>

      <AvisoAproximado />

      {vacio ? (
        <Tarjeta>
          <h2 className="titular texto-titulo-3">{t.sinAlimentos.titulo}</h2>
          <p className="texto-secundario texto-compacto">{t.sinAlimentos.texto}</p>
        </Tarjeta>
      ) : (
        <>
          <TotalesComida total={total} />
          <ListaAlimentos titulo={t.alimentos(String(alimentos.length))} alimentos={alimentos} />
        </>
      )}
    </Pantalla>
  )
}
