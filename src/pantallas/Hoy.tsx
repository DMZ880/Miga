import type { ReactNode } from 'react'
import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import { formatoFechaLarga } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { metasDe, sugerir, type Perfil } from '../nutricion/objetivos.ts'
import { saludo } from '../seguimiento/presentacion.ts'
import { BarraNavegacion, type Seccion } from '../ui/BarraNavegacion.tsx'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { FilaComida } from '../ui/FilaComida.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { ResumenDia } from '../ui/ResumenDia.tsx'

const t = textos.hoy

export interface PropsHoy {
  fecha: Date
  perfil: Perfil
  comidas: readonly Comida[]
  total: Nutrientes
  /** Comida recién guardada o repetida: se resalta. */
  comidaNueva?: string | undefined
  aviso?: ReactNode
  onAnadir: () => void
  onEscribir: () => void
  onPerfil: () => void
  onAbrir: (comida: Comida) => void
  onIr: (seccion: Seccion) => void
}

export function Hoy({
  fecha,
  perfil,
  comidas,
  total,
  comidaNueva,
  aviso,
  onAnadir,
  onEscribir,
  onPerfil,
  onAbrir,
  onIr,
}: PropsHoy) {
  // Sin objetivo por falta de datos se invita a completarlos; por otros motivos, no se insiste
  const sugerencia = sugerir(perfil.objetivo, perfil.datos, perfil.situaciones)
  const faltanDatos =
    !metasDe(perfil) && (sugerencia.tipo === 'calculada' || sugerencia.motivo === 'faltanDatos')
  return (
    <Pantalla
      className="hoy"
      aviso={aviso}
      navegacion={<BarraNavegacion activa="hoy" onIr={onIr} />}
      pie={
        <div className="hoy__acciones">
          <Boton icono="camara" className="hoy__anadir" onClick={onAnadir}>
            {t.anadir}
          </Boton>
          <BotonIcono
            icono="escribir"
            variante="tarjeta"
            className="hoy__escribir"
            aria-label={t.escribir}
            onClick={onEscribir}
          />
        </div>
      }
    >
      <header className="hoy__cabecera">
        <div>
          <p className="hoy__saludo">{saludo(fecha, perfil.apodo)}</p>
          <h1 className="titular texto-titulo-1">{t.titulo}</h1>
          <p className="texto-secundario hoy__fecha">{formatoFechaLarga(fecha)}</p>
        </div>
        <BotonIcono icono="perfil" variante="tarjeta" aria-label={t.perfil} onClick={onPerfil} />
      </header>

      <ResumenDia perfil={perfil} total={total} etiqueta={t.resumen} />
      {faltanDatos && (
        <Boton variante="texto" className="hoy__completar" onClick={onPerfil}>
          {t.completarPerfil}
        </Boton>
      )}

      <section aria-labelledby="titulo-comidas" className="hoy__comidas">
        <h2 id="titulo-comidas" className="titular texto-titulo-3">
          {t.comidas}
        </h2>
        {comidas.length === 0 ? (
          <p className="hoy__vacio texto-secundario">{t.vacio}</p>
        ) : (
          <ul className="lista-comidas">
            {comidas.map((comida) => (
              <FilaComida
                key={comida.id}
                comida={comida}
                nueva={comida.id === comidaNueva}
                onAbrir={() => {
                  onAbrir(comida)
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </Pantalla>
  )
}
