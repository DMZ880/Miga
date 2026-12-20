import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { Borrador } from '../flujo/tipos.ts'
import { formatoGramos, formatoHora, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { totales } from '../nutricion/correccion.ts'
import { MOMENTOS, type Momento } from '../nutricion/momentos.ts'
import { AvisoAproximado } from '../ui/AvisoAproximado.tsx'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { ChipConfianza } from '../ui/ChipConfianza.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Tarjeta } from '../ui/Tarjeta.tsx'

const t = textos.resultado
const MACROS = [
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

export interface PropsResultado {
  borrador: Borrador
  guardando: boolean
  error?: string | undefined
  onDescartar: () => void
  onCorregir: () => void
  onGuardar: () => void
  onCambiarMomento: (momento: Momento) => void
}

export function Resultado({
  borrador,
  guardando,
  error,
  onDescartar,
  onCorregir,
  onGuardar,
  onCambiarMomento,
}: PropsResultado) {
  const { entrada, alimentos } = borrador
  const total = totales(alimentos)
  const plato = borrador.plato || t.platoSinNombre
  const vacio = alimentos.length === 0

  return (
    <Pantalla
      cabecera={<Cabecera onVolver={onDescartar} etiquetaVolver={t.descartar} centro={t.titulo} />}
      pie={
        <>
          {error && (
            <p role="alert" className="mensaje-error">
              {error}
            </p>
          )}
          <div className="pie-doble">
            <Boton variante="secundario" className="pie-doble__secundario" onClick={onCorregir}>
              {t.corregir}
            </Boton>
            <Boton
              className="pie-doble__principal"
              onClick={onGuardar}
              disabled={guardando || vacio}
            >
              {guardando ? t.guardando : t.guardar}
            </Boton>
          </div>
        </>
      }
    >
      <div className="resultado__plato">
        <div className="resultado__imagen">
          {entrada.tipo === 'foto' ? (
            <img src={entrada.foto.miniatura} alt={t.fotoDelPlato} />
          ) : (
            <Icono nombre="comida" tamano={32} />
          )}
        </div>
        <div className="resultado__titulo">
          <h1 className="titular texto-titulo-2">{plato}</h1>
          <div className="resultado__chips">
            <ChipConfianza confianza={borrador.confianza} />
            <label className="chip chip--selector">
              <span className="solo-lectores">{t.momento}</span>
              <span aria-hidden="true">
                {textos.momentos[borrador.momento]} · {formatoHora(borrador.fecha)}
              </span>
              <Icono nombre="desplegar" tamano={16} />
              <select
                value={borrador.momento}
                onChange={(evento) => {
                  const momento = MOMENTOS.find((m) => m === evento.target.value)
                  if (momento) onCambiarMomento(momento)
                }}
              >
                {MOMENTOS.map((momento) => (
                  <option key={momento} value={momento}>
                    {textos.momentos[momento]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <AvisoAproximado />

      {vacio ? (
        <Tarjeta>
          <h2 className="titular texto-titulo-3">{t.sinAlimentos.titulo}</h2>
          <p className="texto-secundario texto-compacto">{t.sinAlimentos.texto}</p>
        </Tarjeta>
      ) : (
        <>
          <Tarjeta como="section" aria-label={t.totales}>
            <p className="resultado__kcal">
              <span className="texto-cifra-grande">{formatoKcal(total.kcal)}</span>
              <span className="resultado__unidad">{textos.comun.kcal}</span>
            </p>
            <dl className="casillas-macros">
              {MACROS.map((macro) => (
                <div key={macro} className={`casilla-macro macro--${macro}`}>
                  <dt className="casilla-macro__nombre">
                    <span className="casilla-macro__punto" aria-hidden="true" />
                    {textos.nutrientes[macro]}
                  </dt>
                  <dd className="casilla-macro__valor cifras">
                    {formatoGramos(total[macro])} {textos.comun.g}
                  </dd>
                </div>
              ))}
            </dl>
          </Tarjeta>

          <section aria-labelledby="titulo-alimentos" className="resultado__alimentos">
            <h2 id="titulo-alimentos" className="subtitulo">
              {t.alimentos(String(alimentos.length))}
            </h2>
            <ul className="lista-alimentos">
              {alimentos.map((alimento) => (
                <li key={alimento.id} className="lista-alimentos__fila">
                  <span className="lista-alimentos__textos">
                    <span className="lista-alimentos__nombre">{alimento.nombre}</span>
                    <span className="texto-pequeno texto-secundario cifras">
                      {t.aproximadamente(formatoGramos(alimento.gramos))}
                      {alimento.cantidad && !alimento.cantidad.endsWith(' g')
                        ? ` · ${alimento.cantidad}`
                        : ''}
                    </span>
                  </span>
                  <span className="lista-alimentos__kcal cifras">
                    {formatoKcal(alimento.kcal)} {textos.comun.kcal}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </Pantalla>
  )
}
