import type { ColoresMacros } from '../diseno/tokens.ts'
import { formatoGramos } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'

export interface PropsBarraMacro {
  macro: keyof ColoresMacros
  valor: number
  /** Sin meta (perfil sin objetivo) solo se muestran los gramos, sin barra. */
  meta?: number | undefined
}

/** Barra de 8 px con el nombre del macro y «valor / meta g», o solo «valor g» sin meta. */
export function BarraMacro({ macro, valor, meta }: PropsBarraMacro) {
  const proporcion = meta !== undefined && meta > 0 ? Math.min(1, valor / meta) : 0
  return (
    <div className={`barra-macro barra-macro--${macro}`}>
      <div className="barra-macro__cabecera">
        <span className="barra-macro__nombre">
          <span className="barra-macro__punto" aria-hidden="true" />
          {textos.nutrientes[macro]}
        </span>
        <span className="barra-macro__cifras cifras">
          <strong>{formatoGramos(valor)}</strong>
          {meta !== undefined && <> / {formatoGramos(meta)}</>} {textos.comun.g}
        </span>
      </div>
      {meta !== undefined && (
        <div className="barra-macro__pista" aria-hidden="true">
          <div className="barra-macro__relleno" style={{ width: `${String(proporcion * 100)}%` }} />
        </div>
      )}
    </div>
  )
}
