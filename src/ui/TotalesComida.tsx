import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoGramos, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'

const MACROS = [
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

/** Kcal grandes y casillas de macros de una comida, en una banda a todo lo ancho. */
export function TotalesComida({ total }: { total: Nutrientes }) {
  return (
    <section className="banda totales-comida" aria-label={textos.resultado.totales}>
      <p className="resultado__kcal">
        <span className="texto-cifra-grande">{formatoKcal(total.kcal)}</span>
        <span className="resultado__unidad">{textos.comun.kcal}</span>
      </p>
      <dl className="casillas-macros">
        {MACROS.map((macro) => (
          <div key={macro} className={`casilla-macro macro--${macro}`}>
            <dt className="casilla-macro__nombre">
              <span className="casilla-macro__punto" aria-hidden="true" />
              {textos.nutrientesCortos[macro]}
            </dt>
            <dd className="casilla-macro__valor cifras">
              {formatoGramos(total[macro])} {textos.comun.g}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
