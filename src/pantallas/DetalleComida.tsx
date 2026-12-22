import type { ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { cuandoDe, type Cuando } from '../flujo/cuando.ts'
import { textos } from '../i18n/es.ts'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { ChipConfianza } from '../ui/ChipConfianza.tsx'
import { Icono } from '../ui/Icono.tsx'
import { ListaAlimentos } from '../ui/ListaAlimentos.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { SelectorCuando } from '../ui/SelectorCuando.tsx'
import { TotalesComida } from '../ui/TotalesComida.tsx'

const t = textos.detalle

export interface PropsDetalleComida {
  comida: Comida
  favorita: boolean
  ocupado: boolean
  error?: string | undefined
  aviso?: ReactNode
  onVolver: () => void
  onCambiarCuando: (cuando: Cuando) => void
  onFavorita: () => void
  onBorrar: () => void
  onCorregir: () => void
  onRepetir: () => void
}

/** Una comida guardada: cambiar cuándo fue, corregirla, marcarla como favorita, repetirla o borrarla. */
export function DetalleComida({
  comida,
  favorita,
  ocupado,
  error,
  aviso,
  onVolver,
  onCambiarCuando,
  onFavorita,
  onBorrar,
  onCorregir,
  onRepetir,
}: PropsDetalleComida) {
  return (
    <Pantalla
      aviso={aviso}
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={t.volver}
          derecha={
            <>
              <BotonIcono
                icono="favoritos"
                relleno={favorita}
                className={
                  favorita ? 'detalle__favorita detalle__favorita--activa' : 'detalle__favorita'
                }
                aria-label={t.favorita}
                aria-pressed={favorita}
                disabled={ocupado}
                onClick={onFavorita}
              />
              <BotonIcono
                icono="quitar"
                aria-label={t.borrar}
                disabled={ocupado}
                onClick={onBorrar}
              />
            </>
          }
        />
      }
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
              icono="repetir"
              className="pie-doble__principal"
              disabled={ocupado}
              onClick={onRepetir}
            >
              {t.repetir}
            </Boton>
          </div>
        </>
      }
    >
      <div className="resultado__plato">
        <div className="resultado__imagen">
          {comida.miniatura ? (
            <img src={comida.miniatura} alt={textos.resultado.fotoDelPlato} />
          ) : (
            <Icono nombre="comida" tamano={32} />
          )}
        </div>
        <div className="resultado__titulo">
          <h1 className="titular texto-titulo-2">{comida.plato}</h1>
          <div className="resultado__chips">
            <ChipConfianza confianza={comida.confianza} />
          </div>
        </div>
      </div>
      <SelectorCuando
        cuando={cuandoDe(comida)}
        aceptar={textos.cuando.guardar}
        ocupado={ocupado}
        onCambiar={onCambiarCuando}
      />
      <TotalesComida total={comida.total} />
      <ListaAlimentos
        titulo={t.alimentos(String(comida.alimentos.length))}
        alimentos={comida.alimentos}
      />
    </Pantalla>
  )
}
