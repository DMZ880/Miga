import type { ReactNode } from 'react'
import type { Favorito, Plantilla } from '../datos/almacen.ts'
import { formatoEntero, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import type { Sugerencia } from '../seguimiento/repetidas.ts'
import { BotonIcono } from '../ui/Boton.tsx'
import { Icono } from '../ui/Icono.tsx'
import { MenuLateral, type Seccion } from '../ui/MenuLateral.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'

const t = textos.favoritos

export interface PropsFavoritos {
  favoritos: readonly Favorito[]
  /** `undefined` mientras se leen. */
  sugerencias: readonly Sugerencia[] | undefined
  ocupado: boolean
  aviso?: ReactNode
  onAnadir: (plantilla: Plantilla) => void
  onQuitarFavorito: (favorito: Favorito) => void
  onMarcarFavorito: (plantilla: Plantilla) => void
  onIr: (seccion: Seccion) => void
}

interface PropsFila {
  plantilla: Plantilla
  detalle?: string
  favorita: boolean
  ocupado: boolean
  onAnadir: () => void
  onFavorita: () => void
}

/** Fila que vuelve a añadir la comida (se confirma antes); la estrella la guarda o la quita de favoritos. */
function FilaRepetible({ plantilla, detalle, favorita, ocupado, onAnadir, onFavorita }: PropsFila) {
  return (
    <li className="fila-comida">
      <button
        type="button"
        className="fila-comida__abrir"
        aria-label={t.anadirA(plantilla.plato)}
        disabled={ocupado}
        onClick={onAnadir}
      >
        <span className="fila-comida__icono">
          {plantilla.miniatura ? (
            <img src={plantilla.miniatura} alt="" className="fila-comida__miniatura" />
          ) : (
            <Icono nombre="comida" tamano={20} />
          )}
        </span>
        <span className="fila-comida__textos">
          <span className="fila-comida__plato">{plantilla.plato}</span>
          <span className="texto-pequeno texto-secundario cifras">
            {formatoKcal(plantilla.total.kcal)} {textos.comun.kcal}
            {detalle ? ` · ${detalle}` : ''}
          </span>
        </span>
        <span className="favoritos__anadir" aria-hidden="true">
          {t.anadir}
        </span>
      </button>
      <BotonIcono
        icono="favoritos"
        relleno={favorita}
        className={favorita ? 'detalle__favorita detalle__favorita--activa' : 'detalle__favorita'}
        aria-label={favorita ? t.quitar(plantilla.plato) : t.marcar(plantilla.plato)}
        disabled={ocupado}
        onClick={onFavorita}
      />
    </li>
  )
}

export function Favoritos({
  favoritos,
  sugerencias,
  ocupado,
  aviso,
  onAnadir,
  onQuitarFavorito,
  onMarcarFavorito,
  onIr,
}: PropsFavoritos) {
  return (
    <Pantalla className="favoritos" aviso={aviso}>
      <header className="encabezado favoritos__cabecera">
        <div className="titulo-con-menu">
          <h1 className="titular texto-titulo-1">{t.titulo}</h1>
          <MenuLateral activa="favoritos" onIr={onIr} />
        </div>
        <p className="texto-secundario">{t.subtitulo}</p>
      </header>

      <section aria-labelledby="titulo-favoritos" className="hoy__comidas">
        <h2 id="titulo-favoritos" className="titular texto-titulo-3">
          {t.tuyos}
        </h2>
        {favoritos.length === 0 ? (
          <p className="hoy__vacio texto-secundario">{t.vacio}</p>
        ) : (
          <ul className="lista-comidas">
            {favoritos.map((favorito) => (
              <FilaRepetible
                key={favorito.id}
                plantilla={favorito}
                favorita
                ocupado={ocupado}
                onAnadir={() => {
                  onAnadir(favorito)
                }}
                onFavorita={() => {
                  onQuitarFavorito(favorito)
                }}
              />
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="titulo-sugerencias"
        className="hoy__comidas"
        aria-busy={!sugerencias}
      >
        <div>
          <h2 id="titulo-sugerencias" className="titular texto-titulo-3">
            {t.sugerencias}
          </h2>
          <p className="texto-pequeno texto-secundario">{t.sugerenciasAyuda}</p>
        </div>
        {sugerencias?.length === 0 ? (
          <p className="hoy__vacio texto-secundario">{t.sinSugerencias}</p>
        ) : (
          <ul className="lista-comidas">
            {(sugerencias ?? []).map(({ comida, veces }) => (
              <FilaRepetible
                key={comida.id}
                plantilla={comida}
                {...(veces >= 2 ? { detalle: t.veces(formatoEntero(veces)) } : {})}
                favorita={false}
                ocupado={ocupado}
                onAnadir={() => {
                  onAnadir(comida)
                }}
                onFavorita={() => {
                  onMarcarFavorito(comida)
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </Pantalla>
  )
}
