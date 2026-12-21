import { useState, type ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, type Perfil } from '../nutricion/objetivos.ts'
import { agruparPorDia, diasDeSemana, resumenDia, sumarDias } from '../seguimiento/dias.ts'
import { nombreDia, nombreSemana, textoEstado } from '../seguimiento/presentacion.ts'
import { progresoDe, rangoDe } from '../seguimiento/progreso.ts'
import { BarraNavegacion, type Seccion } from '../ui/BarraNavegacion.tsx'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { FilaComida } from '../ui/FilaComida.tsx'
import { GraficoKcal } from '../ui/GraficoKcal.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Tarjeta } from '../ui/Tarjeta.tsx'

const t = textos.historial

export interface PropsHistorial {
  hoy: Date
  /** Lunes de la semana que se ve. */
  lunes: Date
  /** Comidas de esa semana (`undefined` mientras se leen). */
  comidas: readonly Comida[] | undefined
  perfil: Perfil
  aviso?: ReactNode
  onSemana: (desplazamiento: -1 | 1) => void
  onVerDia: (dia: string) => void
  onProgreso: () => void
  onAbrir: (comida: Comida) => void
  onRepetir: (comida: Comida) => void
  onIr: (seccion: Seccion) => void
}

export function Historial({
  hoy,
  lunes,
  comidas,
  perfil,
  aviso,
  onSemana,
  onVerDia,
  onProgreso,
  onAbrir,
  onRepetir,
  onIr,
}: PropsHistorial) {
  const dias = diasDeSemana(lunes, hoy)
  const grupos = agruparPorDia(comidas ?? [])
  const esSemanaActual = claveDia(sumarDias(lunes, 6)) >= claveDia(hoy)
  // Se abre el día más reciente que tenga comidas; luego, el que toque la persona
  const [abierto, setAbierto] = useState<string | null | undefined>(undefined)
  const abiertoPorDefecto = dias.find((dia) => grupos.has(dia))
  const diaAbierto = abierto === undefined ? abiertoPorDefecto : abierto
  const progreso = progresoDe(comidas ?? [], rangoDe('semana', lunes), perfil, hoy)
  const objetivo = metasDe(perfil)?.kcal

  return (
    <Pantalla
      className="historial"
      aviso={aviso}
      navegacion={<BarraNavegacion activa="historial" onIr={onIr} />}
    >
      <header className="historial__cabecera">
        <h1 className="titular texto-titulo-1">{t.titulo}</h1>
        <div className="historial__semana">
          <BotonIcono
            icono="volver"
            aria-label={t.semanaAnterior}
            onClick={() => {
              setAbierto(undefined)
              onSemana(-1)
            }}
          />
          <span className="historial__nombre-semana" aria-live="polite">
            {nombreSemana(lunes)}
          </span>
          <BotonIcono
            icono="avanzar"
            aria-label={t.semanaSiguiente}
            disabled={esSemanaActual}
            onClick={() => {
              setAbierto(undefined)
              onSemana(1)
            }}
          />
        </div>
      </header>

      <Tarjeta
        como="section"
        aria-label={t.grafico}
        className="historial__grafico"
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
      </Tarjeta>

      {comidas && grupos.size === 0 && <p className="hoy__vacio texto-secundario">{t.vacio}</p>}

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
              {estaAbierto && (
                <div className="dia-historial__detalle">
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
    </Pantalla>
  )
}
