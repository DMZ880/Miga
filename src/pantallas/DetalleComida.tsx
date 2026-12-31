import { useState, type ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { cuandoDe, type Cuando } from '../flujo/cuando.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Hoja } from '../ui/Hoja.tsx'
import { ListaAlimentos } from '../ui/ListaAlimentos.tsx'
import { NivelConfianza } from '../ui/NivelConfianza.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Seccion } from '../ui/Seccion.tsx'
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
  onEliminar: () => void
  onCorregir: () => void
  onRepetir: () => void
}

/** Una comida guardada: cambiar cuándo fue, corregirla, marcarla como favorita, repetirla o eliminarla. */
export function DetalleComida({
  comida,
  favorita,
  ocupado,
  error,
  aviso,
  onVolver,
  onCambiarCuando,
  onFavorita,
  onEliminar,
  onCorregir,
  onRepetir,
}: PropsDetalleComida) {
  const [confirmar, setConfirmar] = useState(false)
  const cancelar = () => {
    setConfirmar(false)
  }
  return (
    <Pantalla
      aviso={aviso}
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={t.volver}
          derecha={
            <BotonIcono
              icono="favoritos"
              relleno={favorita}
              className={favorita ? 'favorita--activa' : ''}
              aria-label={t.favorita}
              aria-pressed={favorita}
              disabled={ocupado}
              onClick={onFavorita}
            />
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
          <Boton
            icono="quitar"
            variante="texto"
            className="boton--peligro"
            aria-haspopup="dialog"
            disabled={ocupado}
            onClick={() => {
              setConfirmar(true)
            }}
          >
            {t.eliminar}
          </Boton>
        </>
      }
    >
      <Seccion className="resultado__cabecera">
        <div className="resultado__plato">
          <div className="resultado__imagen">
            {comida.miniatura ? (
              <img src={comida.miniatura} alt={textos.resultado.fotoDelPlato} />
            ) : (
              <Icono nombre="comida" tamano={56} trazo={1.25} />
            )}
          </div>
          <div className="resultado__titulo">
            <h1 className="titular texto-titulo-2">{comida.plato}</h1>
            <NivelConfianza confianza={comida.confianza} />
          </div>
        </div>
        <SelectorCuando
          cuando={cuandoDe(comida)}
          aceptar={textos.cuando.guardar}
          ocupado={ocupado}
          onCambiar={onCambiarCuando}
        />
      </Seccion>
      <TotalesComida total={comida.total} />
      <ListaAlimentos
        titulo={t.alimentos(String(comida.alimentos.length))}
        alimentos={comida.alimentos}
      />
      {confirmar && (
        <Hoja
          titulo={t.confirmar.titulo}
          onCerrar={cancelar}
          pie={
            <div className="pie-doble">
              <Boton
                variante="secundario"
                className="pie-doble__secundario"
                data-foco-inicial=""
                onClick={cancelar}
              >
                {textos.comun.cancelar}
              </Boton>
              <Boton
                className="pie-doble__principal boton--eliminar"
                disabled={ocupado}
                onClick={() => {
                  cancelar()
                  onEliminar()
                }}
              >
                {t.eliminar}
              </Boton>
            </div>
          }
        >
          <p>
            <strong>{comida.plato}</strong>
          </p>
          <p className="texto-secundario">
            {t.confirmar.texto(formatoKcal(comida.total.kcal), comida.dia === claveDia(new Date()))}
          </p>
        </Hoja>
      )}
    </Pantalla>
  )
}
