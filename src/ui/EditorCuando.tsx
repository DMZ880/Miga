import { useId, useState } from 'react'
import { claveDia } from '../datos/fechas.ts'
import {
  conDia,
  conHora,
  conMomento,
  esFutura,
  saltarMinutos,
  sumarMinutos,
  type Cuando,
} from '../flujo/cuando.ts'
import { formatoHora } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { MOMENTOS } from '../nutricion/momentos.ts'
import { sumarDias } from '../seguimiento/dias.ts'
import { nombreDiaCompleto } from '../seguimiento/presentacion.ts'
import { Boton } from './Boton.tsx'
import { Calendario } from './Calendario.tsx'
import { PasoAPaso } from './PasoAPaso.tsx'
import { Selector } from './Selector.tsx'

const t = textos.cuando

export interface PropsEditorCuando {
  cuando: Cuando
  onCambiar: (cuando: Cuando) => void
  ahora: Date
}

const hasta = (valor: number, maximo: number) => Math.min(maximo, Math.max(0, Math.trunc(valor)))

/** Día, hora y tipo de una comida. Avisa si esa hora de hoy aún no ha llegado. */
export function EditorCuando({ cuando, onCambiar, ahora }: PropsEditorCuando) {
  const id = useId()
  const [verCalendario, setVerCalendario] = useState(false)
  const { fecha } = cuando
  const dia = claveDia(fecha)
  const hoy = claveDia(ahora)
  const ayer = claveDia(sumarDias(ahora, -1))
  const conCalendario = verCalendario || (dia !== hoy && dia !== ayer)
  const futura = esFutura(fecha, ahora)

  const elegirDia = (opcion: 'hoy' | 'ayer' | 'otro') => {
    setVerCalendario(opcion === 'otro')
    if (opcion !== 'otro') onCambiar(conDia(cuando, opcion === 'hoy' ? hoy : ayer))
  }

  return (
    <>
      <div className="campo">
        <span className="campo__etiqueta">
          {t.dia}
          {/* Al pasar de mes, el día elegido puede no verse en el calendario */}
          {conCalendario && <span aria-live="polite">: {nombreDiaCompleto(dia, ahora)}</span>}
        </span>
        <Selector
          etiqueta={t.dia}
          seleccionado={conCalendario ? 'otro' : dia === hoy ? 'hoy' : 'ayer'}
          onCambiar={elegirDia}
          opciones={(['hoy', 'ayer', 'otro'] as const).map((valor) => ({
            valor,
            contenido: t.dias[valor],
          }))}
        />
        {conCalendario && (
          <Calendario
            seleccionado={dia}
            maximo={hoy}
            onElegir={(elegido) => {
              setVerCalendario(true)
              onCambiar(conDia(cuando, elegido))
            }}
          />
        )}
      </div>

      <div className="campo" role="group" aria-labelledby={`${id}-hora`}>
        <span id={`${id}-hora`} className="campo__etiqueta">
          {t.hora}
        </span>
        <div className="hora">
          <PasoAPaso
            valor={fecha.getHours()}
            cifras={2}
            alMomento
            unidad={t.unidadHoras}
            etiqueta={t.horas}
            etiquetaMenos={t.menosHoras}
            etiquetaMas={t.masHoras}
            onMenos={() => {
              onCambiar(sumarMinutos(cuando, -60))
            }}
            onMas={() => {
              onCambiar(sumarMinutos(cuando, 60))
            }}
            onCambiar={(horas) => {
              onCambiar(conHora(cuando, hasta(horas, 23), fecha.getMinutes()))
            }}
          />
          <PasoAPaso
            valor={fecha.getMinutes()}
            cifras={2}
            alMomento
            unidad={t.unidadMinutos}
            etiqueta={t.minutos}
            etiquetaMenos={t.menosMinutos}
            etiquetaMas={t.masMinutos}
            onMenos={() => {
              onCambiar(saltarMinutos(cuando, -1))
            }}
            onMas={() => {
              onCambiar(saltarMinutos(cuando, 1))
            }}
            onCambiar={(minutos) => {
              onCambiar(conHora(cuando, fecha.getHours(), hasta(minutos, 59)))
            }}
          />
        </div>
        {/* Siempre presente: así los lectores de pantalla anuncian el mensaje al aparecer */}
        <div aria-live="polite">
          {futura && (
            <p className="hora__futura">
              <span className="mensaje-error">{t.futura(formatoHora(fecha))}</span>
              <Boton
                variante="texto"
                onClick={() => {
                  elegirDia('ayer')
                }}
              >
                {t.fueAyer}
              </Boton>
            </p>
          )}
        </div>
      </div>

      <div className="campo">
        <span className="campo__etiqueta">{t.tipo}</span>
        <Selector
          etiqueta={t.tipo}
          className="selector--varias-filas"
          seleccionado={cuando.momento}
          onCambiar={(momento) => {
            onCambiar(conMomento(cuando, momento))
          }}
          opciones={MOMENTOS.map((valor) => ({ valor, contenido: textos.momentos[valor] }))}
        />
      </div>
    </>
  )
}
