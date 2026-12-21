import type { ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { formatoEntero, formatoGramos, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import { fechaDeClave } from '../seguimiento/dias.ts'
import { nombreMes, nombreSemana } from '../seguimiento/presentacion.ts'
import { PERIODOS, progresoDe, type Periodo, type Rango } from '../seguimiento/progreso.ts'
import { BarraMacro } from '../ui/BarraMacro.tsx'
import { BotonIcono } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { GraficoKcal } from '../ui/GraficoKcal.tsx'
import { MenuLateral, type Seccion } from '../ui/MenuLateral.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Selector } from '../ui/Selector.tsx'

const t = textos.progreso

export interface PropsProgreso {
  periodo: Periodo
  rango: Rango
  hoy: Date
  /** Comidas del periodo (`undefined` mientras se leen). */
  comidas: readonly Comida[] | undefined
  perfil: Perfil
  aviso?: ReactNode
  onVolver: () => void
  onPeriodo: (periodo: Periodo) => void
  onDesplazar: (desplazamiento: -1 | 1) => void
  onVerDia: (dia: string) => void
  onIr: (seccion: Seccion) => void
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
  rango,
  hoy,
  comidas,
  perfil,
  aviso,
  onVolver,
  onPeriodo,
  onDesplazar,
  onVerDia,
  onIr,
}: PropsProgreso) {
  const progreso = progresoDe(comidas ?? [], rango, perfil, hoy)
  const inicio = fechaDeClave(rango.desde)
  const esActual = rango.hasta >= claveDia(hoy)
  const { media, objetivos } = progreso

  return (
    <Pantalla
      className="progreso"
      aviso={aviso}
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={t.volver}
          derecha={<MenuLateral activa="progreso" onIr={onIr} />}
        />
      }
    >
      <h1 className="titular texto-titulo-1">{t.titulo}</h1>

      <Selector
        etiqueta={t.periodo}
        seleccionado={periodo}
        onCambiar={onPeriodo}
        className="progreso__periodo"
        opciones={PERIODOS.map((p) => ({ valor: p, contenido: t.periodos[p] }))}
      />

      <div className="historial__semana">
        <BotonIcono
          icono="volver"
          aria-label={t.anterior[periodo]}
          onClick={() => {
            onDesplazar(-1)
          }}
        />
        <span className="historial__nombre-semana" aria-live="polite">
          {periodo === 'semana' ? nombreSemana(inicio) : nombreMes(inicio)}
        </span>
        <BotonIcono
          icono="avanzar"
          aria-label={t.siguiente[periodo]}
          disabled={esActual}
          onClick={() => {
            onDesplazar(1)
          }}
        />
      </div>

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

          <section aria-labelledby="titulo-macros-media" className="progreso__macros">
            <h2 id="titulo-macros-media" className="titular texto-titulo-3">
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
    </Pantalla>
  )
}
