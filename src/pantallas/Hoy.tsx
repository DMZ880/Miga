import type { Nutrientes, UsoDiario } from '../../worker/src/analisis/contrato.ts'
import type { Comida } from '../datos/almacen.ts'
import {
  formatoFechaLarga,
  formatoHora,
  formatoKcal,
  formatoPorcentaje,
} from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { objetivosMacros, type Perfil } from '../nutricion/objetivos.ts'
import { Anillo } from '../ui/Anillo.tsx'
import { AvisoEmergente } from '../ui/AvisoEmergente.tsx'
import { BarraMacro } from '../ui/BarraMacro.tsx'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Tarjeta } from '../ui/Tarjeta.tsx'

const t = textos.hoy

export interface AvisoGuardado {
  comidaId: string
  momento: string
}

export interface PropsHoy {
  fecha: Date
  perfil: Perfil
  comidas: readonly Comida[]
  total: Nutrientes
  uso?: UsoDiario | undefined
  aviso?: AvisoGuardado | undefined
  onAnadir: () => void
  onEscribir: () => void
  onPerfil: () => void
  onDeshacer: (comidaId: string) => void
  onCerrarAviso: () => void
}

export function Hoy({
  fecha,
  perfil,
  comidas,
  total,
  aviso,
  onAnadir,
  onEscribir,
  onPerfil,
  onDeshacer,
  onCerrarAviso,
}: PropsHoy) {
  const objetivo = perfil.kcalObjetivo
  const proporcion = objetivo > 0 ? total.kcal / objetivo : 0
  const diferencia = objetivo - total.kcal
  const metas = objetivosMacros(perfil)

  return (
    <Pantalla
      className="hoy"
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
          <h1 className="titular texto-titulo-1">{t.titulo}</h1>
          <p className="texto-secundario hoy__fecha">{formatoFechaLarga(fecha)}</p>
        </div>
        <BotonIcono icono="perfil" variante="tarjeta" aria-label={t.perfil} onClick={onPerfil} />
      </header>

      <Tarjeta como="section" aria-label={t.resumen} className="hoy__resumen">
        <div className="hoy__kcal">
          <Anillo proporcion={proporcion}>
            <span className="cifras hoy__porcentaje">{formatoPorcentaje(proporcion)}</span>
            <span className="hoy__del-objetivo texto-secundario">{t.delObjetivo}</span>
          </Anillo>
          <div className="hoy__restantes">
            <span className="texto-cifra-grande">{formatoKcal(Math.abs(diferencia))}</span>
            <span className="hoy__restantes-texto">
              {diferencia >= 0 ? t.restantes : t.porEncima}
            </span>
            <span className="texto-pequeno texto-secundario cifras">
              {t.consumidas(formatoKcal(total.kcal), formatoKcal(objetivo))}
            </span>
          </div>
        </div>
        <div className="hoy__macros">
          <BarraMacro macro="proteinas" valor={total.proteinas} meta={metas.proteinas} />
          <BarraMacro
            macro="carbohidratos"
            valor={total.carbohidratos}
            meta={metas.carbohidratos}
          />
          <BarraMacro macro="grasas" valor={total.grasas} meta={metas.grasas} />
        </div>
      </Tarjeta>

      <section aria-labelledby="titulo-comidas" className="hoy__comidas">
        <h2 id="titulo-comidas" className="titular texto-titulo-3">
          {t.comidas}
        </h2>
        {comidas.length === 0 ? (
          <p className="hoy__vacio texto-secundario">{t.vacio}</p>
        ) : (
          <ul className="lista-comidas">
            {comidas.map((comida) => (
              <FilaComida key={comida.id} comida={comida} nueva={comida.id === aviso?.comidaId} />
            ))}
          </ul>
        )}
      </section>

      {aviso && (
        <AvisoEmergente
          key={aviso.comidaId}
          mensaje={t.guardadoEn(aviso.momento)}
          accion={{
            texto: t.deshacer,
            onPulsar: () => {
              onDeshacer(aviso.comidaId)
            },
          }}
          onCerrar={onCerrarAviso}
        />
      )}
    </Pantalla>
  )
}

function FilaComida({ comida, nueva }: { comida: Comida; nueva: boolean }) {
  const hora = formatoHora(new Date(comida.creada))
  return (
    <li className={['fila-comida', nueva ? 'fila-comida--nueva' : ''].join(' ').trim()}>
      <span className="fila-comida__icono">
        {comida.miniatura ? (
          <img src={comida.miniatura} alt="" className="fila-comida__miniatura" />
        ) : (
          <Icono nombre="comida" tamano={20} />
        )}
      </span>
      <span className="fila-comida__textos">
        <span className="texto-pequeno texto-secundario">
          {textos.momentos[comida.momento]} · {hora}
        </span>
        <span className="fila-comida__plato">{comida.plato}</span>
      </span>
      <span className="fila-comida__kcal cifras">
        {formatoKcal(comida.total.kcal)} {textos.comun.kcal}
      </span>
    </li>
  )
}
