import type { Alimento } from '../../worker/src/analisis/contrato.ts'
import { formatoGramos, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { Seccion } from './Seccion.tsx'

export interface PropsListaAlimentos {
  titulo: string
  alimentos: readonly (Alimento & { id?: string })[]
}

/** Alimentos de una comida con su cantidad aproximada y sus kcal. */
export function ListaAlimentos({ titulo, alimentos }: PropsListaAlimentos) {
  const t = textos.resultado
  return (
    <Seccion titulo={titulo}>
      <ul className="lista-alimentos">
        {alimentos.map((alimento, indice) => (
          <li
            key={alimento.id ?? `${String(indice)}-${alimento.nombre}`}
            className="lista-alimentos__fila"
          >
            <span className="lista-alimentos__textos">
              <span className="lista-alimentos__nombre">{alimento.nombre}</span>
              <span className="texto-pequeno texto-secundario cifras">
                {t.aproximadamente(formatoGramos(alimento.gramos))}
                {alimento.cantidad && !alimento.cantidad.endsWith(' g')
                  ? ` · ${alimento.cantidad}`
                  : ''}
              </span>
              {alimento.revisar && (
                <span className="texto-pequeno alimento-dudoso">{t.revisar}</span>
              )}
            </span>
            <span className="lista-alimentos__kcal cifras">
              {formatoKcal(alimento.kcal)} {textos.comun.kcal}
            </span>
          </li>
        ))}
      </ul>
    </Seccion>
  )
}
