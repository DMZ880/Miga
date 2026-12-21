import { claveDia } from '../datos/fechas.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { fechaDeClave } from '../seguimiento/dias.ts'
import { nombreDia } from '../seguimiento/presentacion.ts'
import { techoGrafico, type DiaProgreso } from '../seguimiento/progreso.ts'

const t = textos.progreso

export interface PropsGraficoKcal {
  dias: readonly DiaProgreso[]
  /** Sin objetivo no se dibuja la línea. */
  objetivo: number | undefined
  hoy: Date
  /** Media del periodo, para el resumen que leen los lectores de pantalla. */
  media: number
  /**
   * Si se pasa, cada barra es un botón que abre ese día. Solo en la semana: en el mes las
   * barras son demasiado estrechas para tocarlas.
   */
  onDia?: ((dia: string) => void) | undefined
}

/** Etiqueta bajo cada barra: inicial y número en la semana; el número cada 7 días en el mes. */
function etiqueta(dia: string, indice: number, semana: boolean) {
  const numero = String(fechaDeClave(dia).getDate())
  if (semana) {
    return (
      <>
        <span>{t.inicialesDias[indice]}</span>
        <span className="grafico__numero">{numero}</span>
      </>
    )
  }
  return indice % 7 === 0 ? numero : ''
}

/** Barras de kcal por día con la línea del objetivo. */
export function GraficoKcal({ dias, objetivo, hoy, media, onDia }: PropsGraficoKcal) {
  const semana = dias.length <= 7
  const techo = techoGrafico(
    dias.map((d) => d.kcal),
    objetivo,
  )
  const alto = (kcal: number) => `${String(Math.min(100, (kcal / techo) * 100))}%`
  const claveHoy = claveDia(hoy)

  return (
    <figure
      className={semana ? 'grafico grafico--semana' : 'grafico grafico--mes'}
      aria-label={t.grafico}
    >
      <figcaption className="solo-lectores">
        {objetivo === undefined
          ? t.resumenGraficoSinObjetivo(formatoKcal(media))
          : t.resumenGrafico(formatoKcal(media), formatoKcal(objetivo))}
      </figcaption>
      <div className="grafico__area">
        {objetivo !== undefined && (
          <div className="grafico__objetivo" style={{ bottom: alto(objetivo) }} aria-hidden="true">
            <span className="grafico__objetivo-texto cifras">
              {t.objetivo(formatoKcal(objetivo))}
            </span>
          </div>
        )}
        <ol className="grafico__barras" aria-hidden={onDia ? undefined : true}>
          {dias.map((d) => {
            const clase = [
              'grafico__columna',
              d.futuro ? 'grafico__columna--futura' : '',
              d.comidas === 0 ? 'grafico__columna--vacia' : '',
              d.dia === claveHoy ? 'grafico__columna--hoy' : '',
            ]
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim()
            const barra = (
              <span
                className="grafico__barra"
                style={{ height: d.comidas > 0 ? alto(d.kcal) : undefined }}
              />
            )
            const nombre = nombreDia(d.dia, hoy)
            return (
              <li key={d.dia} className={clase}>
                {onDia && !d.futuro ? (
                  <button
                    type="button"
                    className="grafico__boton"
                    aria-label={
                      d.comidas > 0 ? t.barra(nombre, formatoKcal(d.kcal)) : t.barraVacia(nombre)
                    }
                    onClick={() => {
                      onDia(d.dia)
                    }}
                  >
                    {barra}
                  </button>
                ) : (
                  barra
                )}
              </li>
            )
          })}
        </ol>
      </div>
      <ol className="grafico__etiquetas" aria-hidden="true">
        {dias.map((d, i) => (
          <li key={d.dia} className={d.dia === claveHoy ? 'grafico__etiqueta--hoy' : undefined}>
            {etiqueta(d.dia, i, semana)}
          </li>
        ))}
      </ol>
    </figure>
  )
}
