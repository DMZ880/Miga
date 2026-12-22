import { useId, type ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { formatoEntero, formatoGramos, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import {
  PERIODOS,
  periodoDeClave,
  progresoDe,
  type Periodo,
  type Rango,
  type Ventana,
} from '../seguimiento/progreso.ts'
import { BarraMacro } from '../ui/BarraMacro.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { GraficoKcal } from '../ui/GraficoKcal.tsx'
import { NavegadorPeriodo } from '../ui/NavegadorPeriodo.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Pista } from '../ui/Pista.tsx'
import { Selector } from '../ui/Selector.tsx'
import { useDeslizar } from '../ui/useDeslizar.ts'

const t = textos.progreso

export interface PropsProgreso {
  periodo: Periodo
  /** El periodo que se ve y sus vecinos. */
  ventana: Ventana
  hoy: Date
  /** Comidas de un periodo (`undefined` mientras se leen). */
  comidasDe: (clave: string) => readonly Comida[] | null | undefined
  perfil: Perfil
  aviso?: ReactNode
  onVolver: () => void
  onPeriodo: (periodo: Periodo) => void
  onDesplazar: (desplazamiento: -1 | 1) => void
  onVerDia: (dia: string) => void
}

function Cifra({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <div className="progreso__cifra">
      <span className="texto-pequeno texto-secundario">{titulo}</span>
      <strong className="texto-cifra cifras">{valor}</strong>
      {detalle && <span className="texto-pequeno texto-secundario cifras">{detalle}</span>}
    </div>
  )
}

/** Gráfico de kcal por día y medias de la semana o del mes frente al objetivo. */
export function Progreso({
  periodo,
  ventana,
  hoy,
  comidasDe,
  perfil,
  aviso,
  onVolver,
  onPeriodo,
  onDesplazar,
  onVerDia,
}: PropsProgreso) {
  const deslizamiento = useDeslizar({
    ventana,
    lista: comidasDe(ventana.actual) !== undefined,
    onDesplazar,
  })

  return (
    <Pantalla
      className="progreso"
      aviso={aviso}
      cabecera={<Cabecera onVolver={onVolver} etiquetaVolver={t.volver} />}
    >
      <h1 className="titular texto-titulo-1">{t.titulo}</h1>

      <Selector
        etiqueta={t.periodo}
        seleccionado={periodo}
        onCambiar={onPeriodo}
        className="progreso__periodo"
        opciones={PERIODOS.map((p) => ({ valor: p, contenido: t.periodos[p] }))}
      />

      <NavegadorPeriodo
        deslizamiento={deslizamiento}
        etiquetaAnterior={t.anterior[periodo]}
        etiquetaSiguiente={t.siguiente[periodo]}
        haySiguiente={ventana.siguiente !== undefined}
        onDesplazar={onDesplazar}
      />

      <Pista
        deslizamiento={deslizamiento}
        className="pista--pantalla"
        pintar={(clave) => (
          <PeriodoProgreso
            {...periodoDeClave(clave)}
            hoy={hoy}
            comidas={comidasDe(clave) ?? undefined}
            perfil={perfil}
            onVerDia={onVerDia}
          />
        )}
      />
    </Pantalla>
  )
}

interface PropsPeriodo extends Pick<PropsProgreso, 'periodo' | 'hoy' | 'perfil' | 'onVerDia'> {
  rango: Rango
  comidas: readonly Comida[] | undefined
}

/** Gráfico, cifras y macros de una semana o de un mes. */
function PeriodoProgreso({ periodo, rango, hoy, comidas, perfil, onVerDia }: PropsPeriodo) {
  const idMacros = useId()
  const progreso = progresoDe(comidas ?? [], rango, perfil, hoy)
  const { media, objetivos } = progreso

  return (
    <>
      <div className="banda progreso__grafico" aria-busy={comidas === undefined}>
        <GraficoKcal
          dias={progreso.dias}
          objetivo={objetivos?.kcal}
          hoy={hoy}
          media={media.kcal}
          onDia={periodo === 'semana' ? onVerDia : undefined}
        />
        {comidas && progreso.diasConComidas === 0 && (
          <p className="texto-secundario progreso__vacio">{t.vacio[periodo]}</p>
        )}
      </div>

      {progreso.diasConComidas > 0 && (
        <>
          <div className="progreso__cifras">
            <Cifra
              titulo={t.mediaKcal}
              valor={formatoKcal(media.kcal)}
              {...(objetivos ? { detalle: t.deKcal(formatoKcal(objetivos.kcal)) } : {})}
            />
            <Cifra
              titulo={t.mediaProteina}
              valor={`${formatoGramos(media.proteinas)} ${textos.comun.g}`}
              {...(objetivos ? { detalle: t.deGramos(formatoGramos(objetivos.proteinas)) } : {})}
            />
            {objetivos && (
              <Cifra
                titulo={t.diasObjetivo}
                valor={formatoEntero(progreso.cumplidos)}
                detalle={t.deDias(formatoEntero(progreso.diasCerrados))}
              />
            )}
          </div>

          <section aria-labelledby={idMacros} className="progreso__macros">
            <h2 id={idMacros} className="titular texto-titulo-3">
              {t.macros}
            </h2>
            <BarraMacro macro="proteinas" valor={media.proteinas} meta={objetivos?.proteinas} />
            <BarraMacro
              macro="carbohidratos"
              valor={media.carbohidratos}
              meta={objetivos?.carbohidratos}
            />
            <BarraMacro macro="grasas" valor={media.grasas} meta={objetivos?.grasas} />
          </section>

          <p className="texto-pequeno texto-secundario">
            {objetivos ? t.ayuda : t.ayudaSinObjetivo}
          </p>
        </>
      )}
    </>
  )
}
