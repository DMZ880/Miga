import type { Comida } from '../datos/almacen.ts'
import { formatoHora, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { BotonIcono } from './Boton.tsx'
import { Icono } from './Icono.tsx'

export interface PropsFilaComida {
  comida: Comida
  /** Recién guardada: se resalta. */
  nueva?: boolean
  /** Abre el detalle (editar, eliminar, favorita). */
  onAbrir: () => void
  /** Si se pasa, muestra el botón «Repetir». */
  onRepetir?: (() => void) | undefined
  /** Sin miniatura ni borde, dentro de un día del historial. */
  compacta?: boolean
}

/** Fila de una comida guardada: momento y hora, plato y kcal. Al tocarla se abre su detalle. */
export function FilaComida({
  comida,
  nueva = false,
  onAbrir,
  onRepetir,
  compacta = false,
}: PropsFilaComida) {
  const clases = [
    'fila-comida',
    nueva ? 'fila-comida--nueva' : '',
    compacta ? 'fila-comida--compacta' : '',
  ]
  return (
    <li className={clases.filter(Boolean).join(' ')}>
      <button type="button" className="fila-comida__abrir" onClick={onAbrir}>
        {!compacta && (
          <span className="fila-comida__icono">
            {comida.miniatura ? (
              <img src={comida.miniatura} alt="" className="fila-comida__miniatura" />
            ) : (
              <Icono nombre="comida" tamano={20} />
            )}
          </span>
        )}
        <span className="fila-comida__textos">
          <span className="texto-pequeno texto-secundario">
            {textos.momentos[comida.momento]} · {formatoHora(new Date(comida.creada))}
          </span>
          <span className="fila-comida__plato">{comida.plato}</span>
        </span>
        <span className="fila-comida__kcal cifras">
          {formatoKcal(comida.total.kcal)} {textos.comun.kcal}
        </span>
        {/* Sin el botón de repetir al lado, una flecha indica que la fila se abre */}
        {!onRepetir && <Icono nombre="avanzar" tamano={18} className="fila-comida__flecha" />}
      </button>
      {onRepetir && (
        <BotonIcono
          icono="repetir"
          className="fila-comida__repetir"
          aria-label={textos.historial.repetir(comida.plato)}
          onClick={onRepetir}
        />
      )}
    </li>
  )
}
