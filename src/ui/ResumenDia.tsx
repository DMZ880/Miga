import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoKcal, formatoPorcentaje } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, type Perfil } from '../nutricion/objetivos.ts'
import { Anillo } from './Anillo.tsx'
import { CifrasMacros } from './CifrasMacros.tsx'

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
 * restantes y los macros («86 / 120 g»), cada uno bajo su filo de color.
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
      <CifrasMacros macros={MACROS} total={total} metas={metas} />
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
