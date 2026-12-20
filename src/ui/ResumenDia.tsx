import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import { formatoKcal, formatoPorcentaje } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { objetivosMacros, type Perfil } from '../nutricion/objetivos.ts'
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

/** Tarjeta del día: anillo de kcal frente al objetivo, kcal restantes y barras de macros. */
export function ResumenDia({ perfil, total, etiqueta }: PropsResumenDia) {
  const objetivo = perfil.kcalObjetivo
  const proporcion = objetivo > 0 ? total.kcal / objetivo : 0
  const diferencia = objetivo - total.kcal
  const metas = objetivosMacros(perfil)

  return (
    <Tarjeta como="section" aria-label={etiqueta} className="hoy__resumen">
      <div className="hoy__kcal">
        <Anillo proporcion={proporcion}>
          <span className="cifras hoy__porcentaje">{formatoPorcentaje(proporcion)}</span>
          <span className="hoy__del-objetivo texto-secundario">{t.delObjetivo}</span>
        </Anillo>
        <div className="hoy__restantes">
          <span className="texto-cifra-grande">{formatoKcal(Math.abs(diferencia))}</span>
          <span className="hoy__restantes-texto">
            {diferencia >= 0 ? t.restantes : t.porEncima}
          </span>
          <span className="texto-pequeno texto-secundario cifras">
            {t.consumidas(formatoKcal(total.kcal), formatoKcal(objetivo))}
          </span>
        </div>
      </div>
      <div className="hoy__macros">
        <BarraMacro macro="proteinas" valor={total.proteinas} meta={metas.proteinas} />
        <BarraMacro macro="carbohidratos" valor={total.carbohidratos} meta={metas.carbohidratos} />
        <BarraMacro macro="grasas" valor={total.grasas} meta={metas.grasas} />
      </div>
    </Tarjeta>
  )
}
