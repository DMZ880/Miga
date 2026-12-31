import type { ColoresMacros } from '../diseno/tokens.ts'
import { formatoGramos } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'

const t = textos.hoy

export interface PropsCifrasMacros {
  macros: readonly (keyof ColoresMacros)[]
  total: Record<keyof ColoresMacros, number>
  /** Límite diario de cada macro. Sin él, solo los gramos. */
  metas?: Partial<Record<keyof ColoresMacros, number>> | undefined
}

/**
 * Los macros en columnas, sin cajas: cada uno bajo un filo de su color, que se llena según la
 * meta (entero si no la hay), con su nombre y «86 / 120 g».
 */
export function CifrasMacros({ macros, total, metas }: PropsCifrasMacros) {
  return (
    <ul className={metas ? 'cifras-macros cifras-macros--con-meta' : 'cifras-macros'}>
      {macros.map((macro) => (
        <CifraMacro key={macro} macro={macro} valor={total[macro]} meta={metas?.[macro]} />
      ))}
    </ul>
  )
}

function CifraMacro({
  macro,
  valor,
  meta,
}: {
  macro: keyof ColoresMacros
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
    <li className={`cifra-macro macro--${macro}`}>
      <span className="cifra-macro__filo" aria-hidden="true">
        {meta !== undefined && (
          <span
            className="cifra-macro__relleno"
            style={{ width: `${String(proporcion * 100)}%` }}
          />
        )}
      </span>
      <span className="solo-lectores">{lector}</span>
      <span aria-hidden="true" className="cifra-macro__textos">
        <span className="cifra-macro__nombre">{textos.nutrientesCortos[macro]}</span>
        <span className="cifra-macro__valor cifras">
          {meta === undefined ? (
            `${formatoGramos(valor)} ${textos.comun.g}`
          ) : (
            <>
              <span>{formatoGramos(valor)}</span>{' '}
              <span className="cifra-macro__meta">{t.deMeta(formatoGramos(meta))}</span>
            </>
          )}
        </span>
      </span>
    </li>
  )
}
