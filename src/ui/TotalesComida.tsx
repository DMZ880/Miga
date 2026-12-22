import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { CifrasMacros } from './CifrasMacros.tsx'

const MACROS = [
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

/** Kcal grandes y macros de una comida, en una banda a todo lo ancho. */
export function TotalesComida({ total }: { total: Nutrientes }) {
  return (
    <section className="banda totales-comida" aria-label={textos.resultado.totales}>
      <p className="resultado__kcal">
        <span className="texto-cifra-grande">{formatoKcal(total.kcal)}</span>
        <span className="resultado__unidad">{textos.comun.kcal}</span>
      </p>
      <CifrasMacros macros={MACROS} total={total} />
    </section>
  )
}
