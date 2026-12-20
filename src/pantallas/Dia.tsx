import type { ReactNode } from 'react'
import type { Comida } from '../datos/almacen.ts'
import { claveDia } from '../datos/fechas.ts'
import { formatoFechaLarga } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import { fechaDeClave, totalDelDia } from '../seguimiento/dias.ts'
import { BotonIcono } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { FilaComida } from '../ui/FilaComida.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { ResumenDia } from '../ui/ResumenDia.tsx'

const t = textos.dia

export interface PropsDia {
  dia: string
  hoy: Date
  /** `undefined` mientras se leen. */
  comidas: readonly Comida[] | undefined
  perfil: Perfil
  aviso?: ReactNode
  /** Texto del botón de volver para lectores de pantalla. */
  etiquetaVolver?: string
  onVolver: () => void
  onCambiarDia: (desplazamiento: -1 | 1) => void
  onAbrir: (comida: Comida) => void
  onRepetir: (comida: Comida) => void
}

/** Resumen de un día cualquiera: el mismo anillo y las mismas barras que «Hoy». */
export function Dia({
  dia,
  hoy,
  comidas,
  perfil,
  aviso,
  etiquetaVolver = t.volver,
  onVolver,
  onCambiarDia,
  onAbrir,
  onRepetir,
}: PropsDia) {
  const lista = comidas ?? []
  const esHoy = dia >= claveDia(hoy)
  return (
    <Pantalla
      className="dia"
      aviso={aviso}
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={etiquetaVolver}
          derecha={
            <>
              <BotonIcono
                icono="volver"
                aria-label={t.anterior}
                onClick={() => {
                  onCambiarDia(-1)
                }}
              />
              <BotonIcono
                icono="avanzar"
                aria-label={t.siguiente}
                disabled={esHoy}
                onClick={() => {
                  onCambiarDia(1)
                }}
              />
            </>
          }
        />
      }
    >
      <h1 className="titular texto-titulo-1" aria-live="polite">
        {formatoFechaLarga(fechaDeClave(dia))}
      </h1>
      <ResumenDia perfil={perfil} total={totalDelDia(lista)} etiqueta={t.resumen} />
      <section aria-labelledby="titulo-comidas-dia" className="hoy__comidas" aria-busy={!comidas}>
        <h2 id="titulo-comidas-dia" className="titular texto-titulo-3">
          {t.comidas}
        </h2>
        {comidas && lista.length === 0 ? (
          <p className="hoy__vacio texto-secundario">{t.vacio}</p>
        ) : (
          <ul className="lista-comidas">
            {lista.map((comida) => (
              <FilaComida
                key={comida.id}
                comida={comida}
                onAbrir={() => {
                  onAbrir(comida)
                }}
                onRepetir={
                  esHoy
                    ? undefined
                    : () => {
                        onRepetir(comida)
                      }
                }
              />
            ))}
          </ul>
        )}
      </section>
    </Pantalla>
  )
}
