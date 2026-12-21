import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoKcal, formatoPorcentaje } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, type Perfil } from '../nutricion/objetivos.ts'
import { Anillo } from './Anillo.tsx'
import { BarraMacro } from './BarraMacro.tsx'
import { Tarjeta } from './Tarjeta.tsx'

const t = textos.hoy

export interface PropsResumenDia {
  perfil: Perfil
  total: Nutrientes
  /** Nombre de la sección para lectores de pantalla. */
  etiqueta: string
}

/**
 * Tarjeta del día: anillo de kcal frente al objetivo, kcal restantes y barras de macros.
 * Sin objetivo, solo lo consumido: kcal grandes y los gramos de cada macro, sin barras.
 */
export function ResumenDia({ perfil, total, etiqueta }: PropsResumenDia) {
  const metas = metasDe(perfil)

  return (
    <Tarjeta como="section" aria-label={etiqueta} className="hoy__resumen">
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
      <div className="hoy__macros">
        <BarraMacro macro="proteinas" valor={total.proteinas} meta={metas?.proteinas} />
        <BarraMacro macro="carbohidratos" valor={total.carbohidratos} meta={metas?.carbohidratos} />
        <BarraMacro macro="grasas" valor={total.grasas} meta={metas?.grasas} />
        <BarraMacro macro="fibra" valor={total.fibra} meta={metas?.fibra} />
      </div>
    </Tarjeta>
  )
}

function ConObjetivo({ objetivo, consumidas }: { objetivo: number; consumidas: number }) {
  const proporcion = objetivo > 0 ? consumidas / objetivo : 0
  const diferencia = objetivo - consumidas
  return (
    <div className="hoy__kcal">
      <Anillo proporcion={proporcion}>
        <span className="cifras hoy__porcentaje">{formatoPorcentaje(proporcion)}</span>
        <span className="hoy__del-objetivo texto-secundario">{t.delObjetivo}</span>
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
