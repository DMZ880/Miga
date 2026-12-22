import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoGramos, formatoKcal, formatoPorcentaje } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, type Perfil } from '../nutricion/objetivos.ts'
import { Anillo } from './Anillo.tsx'

const t = textos.hoy
const MACROS = ['proteinas', 'carbohidratos', 'grasas', 'fibra'] as const

export interface PropsResumenDia {
  perfil: Perfil
  total: Nutrientes
  /** Nombre de la sección para lectores de pantalla. */
  etiqueta: string
}

/**
 * Resumen del día, dentro de la banda de «Hoy»: anillo de kcal frente al objetivo, kcal
 * restantes y una casilla por macro («86 / 120 g») con su filo de color, que se llena según
 * la meta.
 * Sin objetivo, solo lo consumido: kcal grandes y los gramos de cada macro.
 */
export function ResumenDia({ perfil, total, etiqueta }: PropsResumenDia) {
  const metas = metasDe(perfil)

  return (
    <section aria-label={etiqueta} className="hoy__resumen">
      {metas ? (
        <ConObjetivo objetivo={metas.kcal} consumidas={total.kcal} />
      ) : (
        <div className="hoy__restantes">
          <span className="texto-cifra-grande cifras">
            {formatoKcal(total.kcal)} {textos.comun.kcal}
          </span>
          <span className="hoy__restantes-texto">{t.consumidasHoy}</span>
        </div>
      )}
      <ul className="hoy__macros">
        {MACROS.map((macro) => (
          <CasillaMacro key={macro} macro={macro} valor={total[macro]} meta={metas?.[macro]} />
        ))}
      </ul>
    </section>
  )
}

function ConObjetivo({ objetivo, consumidas }: { objetivo: number; consumidas: number }) {
  const proporcion = objetivo > 0 ? consumidas / objetivo : 0
  const diferencia = objetivo - consumidas
  return (
    <div className="hoy__kcal">
      <Anillo proporcion={proporcion}>
        <span className="cifras hoy__porcentaje">{formatoPorcentaje(proporcion)}</span>
        <span className="solo-lectores">{t.delObjetivo}</span>
      </Anillo>
      <div className="hoy__restantes">
        <span className="texto-cifra-grande">{formatoKcal(Math.abs(diferencia))}</span>
        <span className="hoy__restantes-texto">{diferencia >= 0 ? t.restantes : t.porEncima}</span>
        <span className="texto-pequeno texto-secundario cifras">
          {t.consumidas(formatoKcal(consumidas), formatoKcal(objetivo))}
        </span>
      </div>
    </div>
  )
}

function CasillaMacro({
  macro,
  valor,
  meta,
}: {
  macro: (typeof MACROS)[number]
  valor: number
  meta: number | undefined
}) {
  const proporcion = meta !== undefined && meta > 0 ? Math.min(1, valor / meta) : 0
  const lector = t.macroLector(
    textos.nutrientes[macro],
    formatoGramos(valor),
    meta === undefined ? undefined : formatoGramos(meta),
  )
  return (
    <li className={`resumen-macro macro--${macro}`}>
      <span className="resumen-macro__filo" aria-hidden="true">
        {meta !== undefined && (
          <span
            className="resumen-macro__relleno"
            style={{ width: `${String(proporcion * 100)}%` }}
          />
        )}
      </span>
      <span className="solo-lectores">{lector}</span>
      <span aria-hidden="true" className="resumen-macro__textos">
        <span className="resumen-macro__nombre">{textos.nutrientesCortos[macro]}</span>
        <span className="resumen-macro__valor cifras">
          {meta === undefined ? (
            `${formatoGramos(valor)} ${textos.comun.g}`
          ) : (
            <>
              <span>{formatoGramos(valor)}</span>{' '}
              <span className="resumen-macro__meta">{t.deMeta(formatoGramos(meta))}</span>
            </>
          )}
        </span>
      </span>
    </li>
  )
}
