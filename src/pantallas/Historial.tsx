import { useState, type ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, type Perfil } from '../nutricion/objetivos.ts'
import { agruparPorDia, diasDeSemana, fechaDeClave, resumenDia } from '../seguimiento/dias.ts'
import { nombreDia, textoEstado } from '../seguimiento/presentacion.ts'
import { periodoDeClave, progresoDe, type Rango, type Ventana } from '../seguimiento/progreso.ts'
import { Boton } from '../ui/Boton.tsx'
import { FilaComida } from '../ui/FilaComida.tsx'
import { GraficoKcal } from '../ui/GraficoKcal.tsx'
import { Icono } from '../ui/Icono.tsx'
import { NavegadorPeriodo } from '../ui/NavegadorPeriodo.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Pista } from '../ui/Pista.tsx'
import { useDeslizar } from '../ui/useDeslizar.ts'

const t = textos.historial

export interface PropsHistorial {
  hoy: Date
  /** La semana que se ve y sus vecinas. */
  ventana: Ventana
  /** Comidas de una semana (`undefined` mientras se leen). */
  comidasDe: (clave: string) => readonly Comida[] | null | undefined
  perfil: Perfil
  aviso?: ReactNode
  onSemana: (desplazamiento: -1 | 1) => void
  onVerDia: (dia: string) => void
  onProgreso: () => void
  onAbrir: (comida: Comida) => void
  onRepetir: (comida: Comida) => void
}

export function Historial({
  hoy,
  ventana,
  comidasDe,
  perfil,
  aviso,
  onSemana,
  ...acciones
}: PropsHistorial) {
  const deslizamiento = useDeslizar({
    ventana,
    lista: comidasDe(ventana.actual) !== undefined,
    onDesplazar: onSemana,
  })

  return (
    <Pantalla className="historial" aviso={aviso}>
      <header className="historial__cabecera">
        <h1 className="titular texto-titulo-1 junto-a-pestana">{t.titulo}</h1>
        <NavegadorPeriodo
          deslizamiento={deslizamiento}
          etiquetaAnterior={t.semanaAnterior}
          etiquetaSiguiente={t.semanaSiguiente}
          haySiguiente={ventana.siguiente !== undefined}
          onDesplazar={onSemana}
        />
      </header>

      <Pista
        deslizamiento={deslizamiento}
        className="pista--pantalla"
        pintar={(clave) => (
          <SemanaHistorial
            rango={periodoDeClave(clave).rango}
            hoy={hoy}
            comidas={comidasDe(clave) ?? undefined}
            perfil={perfil}
            {...acciones}
          />
        )}
      />
    </Pantalla>
  )
}

interface PropsSemana extends Pick<
  PropsHistorial,
  'hoy' | 'perfil' | 'onVerDia' | 'onProgreso' | 'onAbrir' | 'onRepetir'
> {
  rango: Rango
  comidas: readonly Comida[] | undefined
}

/** Gráfico y días de una semana. Cada una recuerda qué día tiene abierto. */
function SemanaHistorial({
  rango,
  hoy,
  comidas,
  perfil,
  onVerDia,
  onProgreso,
  onAbrir,
  onRepetir,
}: PropsSemana) {
  const dias = diasDeSemana(fechaDeClave(rango.desde), hoy)
  const grupos = agruparPorDia(comidas ?? [])
  // Se abre el día más reciente que tenga comidas; luego, el que toque la persona
  const [abierto, setAbierto] = useState<string | null | undefined>(undefined)
  const abiertoPorDefecto = dias.find((dia) => grupos.has(dia))
  const diaAbierto = abierto === undefined ? abiertoPorDefecto : abierto
  const progreso = progresoDe(comidas ?? [], rango, perfil, hoy)
  const objetivo = metasDe(perfil)?.kcal

  return (
    <>
      <section
        aria-label={t.grafico}
        className="banda historial__grafico"
        aria-busy={comidas === undefined}
      >
        <GraficoKcal
          dias={progreso.dias}
          objetivo={objetivo}
          hoy={hoy}
          media={progreso.media.kcal}
          onDia={onVerDia}
        />
        <Boton variante="texto" className="historial__progreso" onClick={onProgreso}>
          {t.verProgreso}
        </Boton>
      </section>

      {comidas && grupos.size === 0 && (
        <p className="historial__vacio texto-secundario">{t.vacio}</p>
      )}

      <ul className="historial__dias" aria-busy={comidas === undefined}>
        {dias.map((dia) => {
          const delDia = grupos.get(dia) ?? []
          const resumen = resumenDia(delDia, objetivo, dia === claveDia(hoy))
          const proporcion =
            objetivo !== undefined && objetivo > 0 ? Math.min(1, resumen.total.kcal / objetivo) : 0
          const estado = textoEstado(resumen.estado)
          const estaAbierto = diaAbierto === dia && delDia.length > 0
          const idLista = `comidas-${dia}`
          const contenido = (
            <span className="dia-historial__textos">
              <span className="dia-historial__fila">
                <strong>{nombreDia(dia, hoy)}</strong>
                <span className="cifras">
                  {objetivo === undefined
                    ? `${formatoKcal(resumen.total.kcal)} ${textos.comun.kcal}`
                    : t.kcalDe(formatoKcal(resumen.total.kcal), formatoKcal(objetivo))}
                </span>
              </span>
              {objetivo !== undefined && (
                <span className="dia-historial__pista" aria-hidden="true">
                  <span
                    className="dia-historial__relleno"
                    style={{ width: `${String(proporcion * 100)}%` }}
                  />
                </span>
              )}
              <span className="texto-pequeno texto-secundario">
                {delDia.length > 0
                  ? [textos.estadoDia.comidas(delDia.length), estado].filter(Boolean).join(' · ')
                  : estado}
              </span>
            </span>
          )
          return (
            <li key={dia} className="dia-historial">
              {delDia.length > 0 ? (
                <button
                  type="button"
                  className="dia-historial__cabecera"
                  aria-expanded={estaAbierto}
                  aria-controls={idLista}
                  onClick={() => {
                    setAbierto(estaAbierto ? null : dia)
                  }}
                >
                  {contenido}
                  <Icono
                    nombre="desplegar"
                    tamano={20}
                    className={
                      estaAbierto
                        ? 'dia-historial__flecha dia-historial__flecha--abierta'
                        : 'dia-historial__flecha'
                    }
                  />
                </button>
              ) : (
                <div className="dia-historial__cabecera dia-historial__cabecera--vacia">
                  {contenido}
                </div>
              )}
              {delDia.length > 0 && (
                <div className="dia-historial__detalle" hidden={!estaAbierto}>
                  <ul id={idLista} className="dia-historial__comidas">
                    {delDia.map((comida) => (
                      <FilaComida
                        key={comida.id}
                        comida={comida}
                        compacta
                        onAbrir={() => {
                          onAbrir(comida)
                        }}
                        onRepetir={() => {
                          onRepetir(comida)
                        }}
                      />
                    ))}
                  </ul>
                  <Boton
                    variante="texto"
                    className="dia-historial__ver"
                    onClick={() => {
                      onVerDia(dia)
                    }}
                  >
                    {t.verDia}
                  </Boton>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
