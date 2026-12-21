import { useId, useState, type ReactNode } from 'react'
import type { UsoDiario } from '../../worker/src/analisis/contrato.ts'
import type { NombreIcono } from '../diseno/iconos.ts'
import { formatoEntero, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import {
  ACTIVIDADES,
  ajustarAlLimite,
  datosValidos,
  LIMITE_KCAL,
  LIMITE_PROTEINA,
  LONGITUD_APODO,
  OBJETIVOS,
  RANGO_DATOS,
  SEXOS,
  SITUACIONES,
  sugerir,
  type Actividad,
  type DatosCorporales,
  type Objetivo,
  type Perfil,
  type Sexo,
  type Situacion,
} from '../nutricion/objetivos.ts'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Icono } from '../ui/Icono.tsx'
import { PasoAPaso } from '../ui/PasoAPaso.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Selector } from '../ui/Selector.tsx'
import { Tarjeta } from '../ui/Tarjeta.tsx'

const t = textos.perfil
const ICONO_OBJETIVO: Record<Objetivo, NombreIcono> = {
  perder: 'perder',
  mantener: 'mantener',
  ganar: 'ganar',
}

/** Datos corporales mientras se escriben (los campos pueden estar vacíos). */
interface Borrador {
  sexo: Sexo
  edad: string
  pesoKg: string
  alturaCm: string
  actividad: Actividad
  fuerza: boolean
}

function aBorrador(datos: DatosCorporales | undefined): Borrador {
  return {
    sexo: datos?.sexo ?? 'mujer',
    edad: datos ? String(datos.edad) : '',
    pesoKg: datos ? String(datos.pesoKg) : '',
    alturaCm: datos ? String(datos.alturaCm) : '',
    actividad: datos?.actividad ?? 'ligera',
    fuerza: datos?.fuerza ?? false,
  }
}

function aDatos(borrador: Borrador): DatosCorporales | undefined {
  const numero = (texto: string) => Number(texto.replace(',', '.'))
  const datos: DatosCorporales = {
    sexo: borrador.sexo,
    edad: numero(borrador.edad),
    pesoKg: numero(borrador.pesoKg),
    alturaCm: numero(borrador.alturaCm),
    actividad: borrador.actividad,
    fuerza: borrador.fuerza,
  }
  return datosValidos(datos) ? datos : undefined
}

export interface PropsPerfil {
  perfil: Perfil
  primeraVez: boolean
  onGuardar: (perfil: Perfil) => void
  onVolver: () => void
  guardando?: boolean
  error?: string | undefined
  /** Análisis de hoy, si se conocen (no se muestran la primera vez). */
  uso?: UsoDiario | undefined
  /** Sección de la copia en la nube (no se muestra la primera vez). */
  copia?: ReactNode
  aviso?: ReactNode
}

export function PantallaPerfil({
  perfil,
  primeraVez,
  onGuardar,
  onVolver,
  guardando = false,
  error,
  uso,
  copia,
  aviso,
}: PropsPerfil) {
  const [apodo, setApodo] = useState(perfil.apodo ?? '')
  const [objetivo, setObjetivo] = useState(perfil.objetivo)
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(perfil.datos))
  const [situaciones, setSituaciones] = useState<readonly Situacion[]>(perfil.situaciones ?? [])
  const inicial = sugerir(perfil.objetivo, perfil.datos, perfil.situaciones)
  const [kcal, setKcal] = useState(
    perfil.kcalObjetivo ?? (inicial.tipo === 'calculada' ? inicial.kcal : LIMITE_KCAL.min),
  )
  const [proteina, setProteina] = useState(
    perfil.proteinaObjetivo ??
      (inicial.tipo === 'calculada' ? inicial.proteina : LIMITE_PROTEINA.min),
  )
  const ids = { apodo: useId(), kcal: useId(), proteina: useId(), uso: useId(), actividad: useId() }

  const datos = aDatos(borrador)
  const sugerencia = sugerir(objetivo, datos, situaciones)

  // Cualquier cambio que afecte al cálculo aplica la sugerencia; luego se puede ajustar a mano
  const recalcular = (
    nuevoObjetivo: Objetivo,
    nuevoBorrador: Borrador,
    nuevasSituaciones: readonly Situacion[],
  ) => {
    const nueva = sugerir(nuevoObjetivo, aDatos(nuevoBorrador), nuevasSituaciones)
    if (nueva.tipo !== 'calculada') return
    setKcal(nueva.kcal)
    setProteina(nueva.proteina)
  }

  const cambiarDato = <K extends keyof Borrador>(campo: K, valor: Borrador[K]) => {
    const siguiente = { ...borrador, [campo]: valor }
    setBorrador(siguiente)
    recalcular(objetivo, siguiente, situaciones)
  }

  const alternarSituacion = (situacion: Situacion, marcada: boolean) => {
    const siguientes = SITUACIONES.filter((s) =>
      s === situacion ? marcada : situaciones.includes(s),
    )
    setSituaciones(siguientes)
    recalcular(objetivo, borrador, siguientes)
  }

  const guardar = () => {
    const nombre = apodo.trim()
    onGuardar({
      objetivo,
      ...(nombre ? { apodo: nombre } : {}),
      ...(datos ? { datos } : {}),
      ...(situaciones.length > 0 ? { situaciones } : {}),
      ...(sugerencia.tipo === 'calculada'
        ? {
            kcalObjetivo: ajustarAlLimite(kcal, LIMITE_KCAL),
            proteinaObjetivo: ajustarAlLimite(proteina, LIMITE_PROTEINA),
          }
        : {}),
    })
  }

  return (
    <Pantalla
      aviso={aviso}
      cabecera={<Cabecera onVolver={onVolver} etiquetaVolver={textos.comun.volver} />}
      pie={
        <>
          {error && (
            <p role="alert" className="mensaje-error">
              {error}
            </p>
          )}
          <Boton ancho onClick={guardar} disabled={guardando}>
            {primeraVez ? t.guardarEmpezar : t.guardar}
          </Boton>
        </>
      }
    >
      <div className="encabezado">
        <h1 className="titular texto-titulo-1">{t.titulo}</h1>
        <p className="texto-secundario texto-compacto">
          {primeraVez ? t.subtituloPrimeraVez : t.subtitulo}
        </p>
      </div>

      <div className="campo">
        <label className="perfil__leyenda" htmlFor={ids.apodo}>
          {t.apodo}
        </label>
        <input
          id={ids.apodo}
          className="campo__control"
          value={apodo}
          maxLength={LONGITUD_APODO}
          autoComplete="nickname"
          aria-describedby={`${ids.apodo}-ayuda`}
          onChange={(evento) => {
            setApodo(evento.target.value.slice(0, LONGITUD_APODO))
          }}
        />
        <span id={`${ids.apodo}-ayuda`} className="texto-pequeno texto-secundario">
          {t.apodoAyuda}
        </span>
      </div>

      <fieldset className="perfil__grupo">
        <legend className="perfil__leyenda">{t.pregunta}</legend>
        <Selector
          etiqueta={t.pregunta}
          className="perfil__objetivos"
          seleccionado={objetivo}
          onCambiar={(nuevo) => {
            setObjetivo(nuevo)
            recalcular(nuevo, borrador, situaciones)
          }}
          opciones={OBJETIVOS.map((valor) => ({
            valor,
            contenido: (
              <span className="perfil__objetivo">
                <Icono nombre={ICONO_OBJETIVO[valor]} />
                {t.objetivos[valor]}
              </span>
            ),
          }))}
        />
      </fieldset>

      <Tarjeta como="section" aria-label={t.tusDatos} className="perfil__datos">
        <h2 className="perfil__leyenda">{t.tusDatos}</h2>
        <Selector
          etiqueta={t.datos.sexo}
          seleccionado={borrador.sexo}
          onCambiar={(sexo) => {
            cambiarDato('sexo', sexo)
          }}
          opciones={SEXOS.map((valor) => ({ valor, contenido: t.datos.sexos[valor] }))}
        />
        <div className="perfil__numeros">
          <CampoNumero
            etiqueta={t.datos.edad}
            valor={borrador.edad}
            rango={RANGO_DATOS.edad}
            onCambiar={(v) => {
              cambiarDato('edad', v)
            }}
          />
          <CampoNumero
            etiqueta={t.datos.peso}
            valor={borrador.pesoKg}
            rango={RANGO_DATOS.pesoKg}
            decimal
            onCambiar={(v) => {
              cambiarDato('pesoKg', v)
            }}
          />
          <CampoNumero
            etiqueta={t.datos.altura}
            valor={borrador.alturaCm}
            rango={RANGO_DATOS.alturaCm}
            onCambiar={(v) => {
              cambiarDato('alturaCm', v)
            }}
          />
        </div>
        <label className="campo">
          <span className="campo__etiqueta">{t.datos.actividad}</span>
          <select
            className="campo__control"
            value={borrador.actividad}
            aria-describedby={ids.actividad}
            onChange={(evento) => {
              const actividad = ACTIVIDADES.find((a) => a === evento.target.value)
              if (actividad) cambiarDato('actividad', actividad)
            }}
          >
            {ACTIVIDADES.map((actividad) => (
              <option key={actividad} value={actividad}>
                {t.datos.actividades[actividad]}
              </option>
            ))}
          </select>
          <span id={ids.actividad} className="texto-pequeno texto-secundario">
            {t.datos.descripciones[borrador.actividad]} {t.datos.actividadAyuda}
          </span>
        </label>
        <label className="casilla">
          <input
            type="checkbox"
            checked={borrador.fuerza}
            onChange={(evento) => {
              cambiarDato('fuerza', evento.target.checked)
            }}
          />
          <span>{t.datos.fuerza}</span>
        </label>
        <p className="texto-pequeno texto-secundario">{t.datos.privacidad}</p>
      </Tarjeta>

      <Tarjeta>
        <fieldset className="perfil__grupo">
          <legend className="perfil__leyenda">{t.situaciones.titulo}</legend>
          {SITUACIONES.map((situacion) => (
            <label key={situacion} className="casilla">
              <input
                type="checkbox"
                checked={situaciones.includes(situacion)}
                onChange={(evento) => {
                  alternarSituacion(situacion, evento.target.checked)
                }}
              />
              <span>{t.situaciones.opciones[situacion]}</span>
            </label>
          ))}
          <p className="texto-pequeno texto-secundario">{t.situaciones.ayuda}</p>
        </fieldset>
      </Tarjeta>

      <section className="perfil__grupo" aria-labelledby={ids.kcal}>
        <h2 id={ids.kcal} className="perfil__leyenda">
          {t.objetivoDiario}
        </h2>
        {sugerencia.tipo === 'calculada' ? (
          <>
            <Tarjeta>
              <span className="tarjeta__titulo">{t.kcal}</span>
              <PasoAPaso
                tamano="grande"
                valor={kcal}
                unidad={textos.comun.kcal}
                etiqueta={t.kcal}
                etiquetaMenos={t.restarKcal}
                etiquetaMas={t.sumarKcal}
                min={LIMITE_KCAL.min}
                max={LIMITE_KCAL.max}
                onMenos={() => {
                  setKcal(ajustarAlLimite(kcal - LIMITE_KCAL.paso, LIMITE_KCAL))
                }}
                onMas={() => {
                  setKcal(ajustarAlLimite(kcal + LIMITE_KCAL.paso, LIMITE_KCAL))
                }}
                onCambiar={(valor) => {
                  setKcal(ajustarAlLimite(valor, { ...LIMITE_KCAL, paso: 1 }))
                }}
              />
              <span className="texto-pequeno texto-secundario">
                {t.sugerencia(t.paraObjetivo[objetivo], formatoKcal(sugerencia.kcal))}
              </span>
            </Tarjeta>
            <Tarjeta>
              <span id={ids.proteina} className="tarjeta__titulo">
                {t.proteina}
              </span>
              <PasoAPaso
                tamano="grande"
                valor={proteina}
                unidad={textos.comun.g}
                etiqueta={t.proteina}
                etiquetaMenos={t.restarProteina}
                etiquetaMas={t.sumarProteina}
                min={LIMITE_PROTEINA.min}
                max={LIMITE_PROTEINA.max}
                onMenos={() => {
                  setProteina(ajustarAlLimite(proteina - LIMITE_PROTEINA.paso, LIMITE_PROTEINA))
                }}
                onMas={() => {
                  setProteina(ajustarAlLimite(proteina + LIMITE_PROTEINA.paso, LIMITE_PROTEINA))
                }}
                onCambiar={(valor) => {
                  setProteina(ajustarAlLimite(valor, { ...LIMITE_PROTEINA, paso: 1 }))
                }}
              />
              <span className="texto-pequeno texto-secundario">
                {t.sugerenciaProteina(formatoEntero(sugerencia.proteina))}
              </span>
            </Tarjeta>
            {sugerencia.avisos.map((a) => (
              <p key={a} className="perfil__aviso texto-compacto">
                {t.avisos[a]}
              </p>
            ))}
          </>
        ) : (
          <p className="perfil__aviso texto-compacto">{t.sinObjetivo[sugerencia.motivo]}</p>
        )}
        <details className="perfil__explicacion">
          <summary>{t.comoSeCalcula}</summary>
          <p className="texto-pequeno texto-secundario">{t.explicacion}</p>
        </details>
      </section>

      {!primeraVez && uso && (
        <Tarjeta como="section" aria-labelledby={ids.uso}>
          <h2 id={ids.uso} className="perfil__leyenda">
            {t.analisis}
          </h2>
          <p className="cifras perfil__uso">
            {textos.comun.usosRestantes(formatoEntero(uso.restantes), formatoEntero(uso.limite))}
          </p>
          <span className="texto-pequeno texto-secundario">{t.analisisAyuda}</span>
        </Tarjeta>
      )}

      {!primeraVez && copia}
    </Pantalla>
  )
}

function CampoNumero({
  etiqueta,
  valor,
  rango,
  decimal = false,
  onCambiar,
}: {
  etiqueta: string
  valor: string
  rango: { min: number; max: number }
  decimal?: boolean
  onCambiar: (valor: string) => void
}) {
  return (
    <label className="campo">
      <span className="campo__etiqueta">{etiqueta}</span>
      <input
        className="campo__control cifras"
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={valor}
        min={rango.min}
        max={rango.max}
        onChange={(evento) => {
          onCambiar(evento.target.value.replace(/[^\d.,]/g, '').slice(0, 5))
        }}
      />
    </label>
  )
}
