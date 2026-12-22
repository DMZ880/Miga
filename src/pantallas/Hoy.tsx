import type { ReactNode } from 'react'
import type { Nutrientes, UsoDiario } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import { formatoEntero, formatoFechaLarga, formatoLista } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { datosQueFaltan, sugerir, type Perfil } from '../nutricion/objetivos.ts'
import { saludo } from '../seguimiento/presentacion.ts'
import { Boton } from '../ui/Boton.tsx'
import { FilaComida } from '../ui/FilaComida.tsx'
import { Icono } from '../ui/Icono.tsx'
import { MenuLateral, type Seccion } from '../ui/MenuLateral.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { ResumenDia } from '../ui/ResumenDia.tsx'

const t = textos.hoy

export interface PropsHoy {
  fecha: Date
  perfil: Perfil
  comidas: readonly Comida[]
  total: Nutrientes
  /** Análisis con IA de hoy, si se conocen. */
  uso?: UsoDiario | undefined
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
  uso,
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
  const faltan =
    sugerencia.tipo === 'ninguna' && sugerencia.motivo === 'faltanDatos'
      ? datosQueFaltan(perfil.datos)
      : []
  return (
    <Pantalla
      className="hoy"
      aviso={aviso}
      pie={
        <div className="hoy__acciones">
          <Boton icono="camara" className="hoy__anadir" onClick={onAnadir}>
            {t.anadir}
          </Boton>
          <Boton
            icono="escribir"
            variante="secundario"
            className="hoy__escribir"
            aria-label={t.escribirEtiqueta}
            onClick={onEscribir}
          >
            {t.escribir}
          </Boton>
        </div>
      }
    >
      {/* Banda a todo lo ancho: cabecera y resumen del día, con un filo de corteza abajo */}
      <div className="banda hoy__banda">
        <header className="hoy__cabecera">
          <div>
            <p className="hoy__saludo">{saludo(fecha, perfil.apodo)}</p>
            <h1 className="titular texto-titulo-1">{t.titulo}</h1>
            <p className="texto-secundario hoy__fecha">{formatoFechaLarga(fecha)}</p>
          </div>
          <MenuLateral activa="hoy" onIr={onIr} />
        </header>

        <ResumenDia perfil={perfil} total={total} etiqueta={t.resumen} />
        {faltan.length > 0 && (
          <div className="hoy__faltan">
            <p className="texto-compacto">
              {t.faltanDatos(formatoLista(faltan.map((dato) => t.datosPerfil[dato])))}
            </p>
            <Boton variante="secundario" onClick={onPerfil}>
              {t.completarPerfil}
            </Boton>
          </div>
        )}
        {uso && (
          <p className="hoy__uso texto-pequeno texto-secundario cifras">
            <Icono nombre="analisis" tamano={20} />
            {textos.comun.usosRestantes(formatoEntero(uso.restantes), formatoEntero(uso.limite))}
          </p>
        )}
      </div>

      <section aria-labelledby="titulo-comidas" className="hoy__comidas">
        <div>
          <h2 id="titulo-comidas" className="titular texto-titulo-3">
            {t.comidas}
          </h2>
          {comidas.length > 0 && <p className="texto-pequeno texto-secundario">{t.comidasAyuda}</p>}
        </div>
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
