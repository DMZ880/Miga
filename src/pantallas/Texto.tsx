import { useId, useState, type SubmitEvent } from 'react'
import { TEXTO_MAX, TEXTO_MIN, type UsoDiario } from '../../worker/src/analisis/contrato.ts'
import type { Favorito } from '../datos/almacen.ts'
import { formatoEntero } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'

const t = textos.texto

export interface PropsTexto {
  textoInicial?: string
  recientes: readonly string[]
  /** Se añaden a hoy con un toque, sin gastar análisis. */
  favoritos?: readonly Favorito[]
  uso?: UsoDiario | undefined
  onVolver: () => void
  onFoto: () => void
  onAnalizar: (texto: string) => void
  onAnadirFavorito?: (favorito: Favorito) => void
}

export function Texto({
  textoInicial = '',
  recientes,
  favoritos = [],
  uso,
  onVolver,
  onFoto,
  onAnalizar,
  onAnadirFavorito,
}: PropsTexto) {
  const [texto, setTexto] = useState(textoInicial)
  const ids = { campo: useId(), ayuda: useId(), formulario: useId() }
  const limpio = texto.replace(/\s+/g, ' ').trim()
  const valido = limpio.length >= TEXTO_MIN && limpio.length <= TEXTO_MAX

  const enviar = (evento: SubmitEvent<HTMLFormElement>) => {
    evento.preventDefault()
    if (valido) onAnalizar(limpio)
  }

  return (
    <Pantalla
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={textos.comun.volver}
          derecha={
            <div role="group" aria-label={textos.camara.modo} className="modo">
              <button type="button" className="modo__opcion" onClick={onFoto}>
                {textos.camara.foto}
              </button>
              <span className="modo__opcion" aria-current="true">
                {textos.camara.escribir}
              </span>
            </div>
          }
        />
      }
      pie={
        <>
          <Boton ancho type="submit" form={ids.formulario} disabled={!valido}>
            {t.analizar}
          </Boton>
          {uso && (
            <p className="texto-pequeno texto-secundario cifras texto-centrado">
              {textos.comun.usosRestantes(formatoEntero(uso.restantes), formatoEntero(uso.limite))}
            </p>
          )}
        </>
      }
    >
      <form id={ids.formulario} className="texto" onSubmit={enviar}>
        <label htmlFor={ids.campo} className="titular texto-titulo-1 texto__etiqueta">
          {t.etiqueta}
        </label>
        <div className="campo">
          <textarea
            id={ids.campo}
            className="texto__campo"
            rows={4}
            value={texto}
            maxLength={TEXTO_MAX}
            placeholder={t.ejemplo}
            aria-describedby={ids.ayuda}
            onChange={(evento) => {
              setTexto(evento.target.value)
            }}
          />
          <div className="texto__ayuda texto-pequeno texto-secundario">
            <span id={ids.ayuda}>{t.ayuda}</span>
            <span className="cifras" aria-hidden="true">
              {texto.length}/{TEXTO_MAX}
            </span>
          </div>
        </div>
      </form>
      {favoritos.length > 0 && onAnadirFavorito && (
        <section aria-labelledby="titulo-favoritos-texto" className="texto__recientes">
          <div>
            <h2 id="titulo-favoritos-texto" className="texto__subtitulo">
              {t.favoritos}
            </h2>
            <p className="texto-pequeno texto-secundario">{t.favoritosAyuda}</p>
          </div>
          <div className="texto__chips">
            {favoritos.map((favorito) => (
              <button
                key={favorito.id}
                type="button"
                className="chip chip--boton"
                aria-label={t.anadirFavorito(favorito.plato)}
                onClick={() => {
                  onAnadirFavorito(favorito)
                }}
              >
                <Icono nombre="favoritos" tamano={16} relleno className="texto__estrella" />
                {favorito.plato}
              </button>
            ))}
          </div>
        </section>
      )}
      {recientes.length > 0 && (
        <section aria-labelledby="titulo-recientes" className="texto__recientes">
          <h2 id="titulo-recientes" className="texto__subtitulo">
            {t.recientes}
          </h2>
          <div className="texto__chips">
            {recientes.map((reciente) => (
              <button
                key={reciente}
                type="button"
                className="chip chip--boton"
                onClick={() => {
                  setTexto(reciente)
                }}
              >
                {reciente}
              </button>
            ))}
          </div>
        </section>
      )}
    </Pantalla>
  )
}
