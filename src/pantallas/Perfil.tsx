import { useId, useState, type ReactNode } from 'react'
import type { NombreIcono } from '../diseno/iconos.ts'
import { formatoEntero, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import {
  aBorrador,
  aDatos,
  camposFueraDeRango,
  metrosACentimetros,
  revisarCampo,
  type BorradorDatos,
} from '../nutricion/formulario-perfil.ts'
import {
  ACTIVIDADES,
  ajustarAlLimite,
  CAMPOS_NUMERICOS,
  LIMITE_KCAL,
  LIMITE_PROTEINA,
  LONGITUD_APODO,
  OBJETIVOS,
  SEXOS,
  SITUACIONES,
  sugerir,
  type CampoNumerico,
  type Objetivo,
  type Perfil,
  type Situacion,
} from '../nutricion/objetivos.ts'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Desplegable } from '../ui/Desplegable.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Nota } from '../ui/Nota.tsx'
import { PasoAPaso } from '../ui/PasoAPaso.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Seccion } from '../ui/Seccion.tsx'
import { Selector } from '../ui/Selector.tsx'
import { SelectorTema } from '../ui/SelectorTema.tsx'

const t = textos.perfil
const ICONO_OBJETIVO: Record<Objetivo, NombreIcono> = {
  perder: 'perder',
  mantener: 'mantener',
  ganar: 'ganar',
}

interface MensajeCampo {
  tipo: 'nota' | 'error'
  texto: string
}

export interface PropsPerfil {
  perfil: Perfil
  primeraVez: boolean
  onGuardar: (perfil: Perfil) => void
  onVolver: () => void
  guardando?: boolean
  error?: string | undefined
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
  copia,
  aviso,
}: PropsPerfil) {
  const [apodo, setApodo] = useState(perfil.apodo ?? '')
  const [objetivo, setObjetivo] = useState(perfil.objetivo)
  const [borrador, setBorrador] = useState<BorradorDatos>(() => aBorrador(perfil.datos))
  const [situaciones, setSituaciones] = useState<readonly Situacion[]>(perfil.situaciones ?? [])
  const [haySituacion, setHaySituacion] = useState(situaciones.length > 0)
  const [campoActivo, setCampoActivo] = useState<CampoNumerico | undefined>()
  /** La altura tal como se escribió en metros, para explicar la conversión. */
  const [alturaEnMetros, setAlturaEnMetros] = useState<string | undefined>()
  /** Se ha pulsado «Guardar» con algún valor fuera de rango. */
  const [intentado, setIntentado] = useState(false)
  const inicial = sugerir(perfil.objetivo, perfil.datos, perfil.situaciones)
  const [kcal, setKcal] = useState(
    perfil.kcalObjetivo ?? (inicial.tipo === 'calculada' ? inicial.kcal : LIMITE_KCAL.min),
  )
  const [proteina, setProteina] = useState(
    perfil.proteinaObjetivo ??
      (inicial.tipo === 'calculada' ? inicial.proteina : LIMITE_PROTEINA.min),
  )
  const ids = {
    apodo: useId(),
    edad: useId(),
    pesoKg: useId(),
    alturaCm: useId(),
    proteina: useId(),
    actividad: useId(),
    situaciones: useId(),
  }

  const datos = aDatos(borrador)
  const sugerencia = sugerir(objetivo, datos, situaciones)

  // Cualquier cambio que afecte al cálculo aplica la sugerencia; luego se puede ajustar a mano
  const recalcular = (
    nuevoObjetivo: Objetivo,
    nuevoBorrador: BorradorDatos,
    nuevasSituaciones: readonly Situacion[],
  ) => {
    const nueva = sugerir(nuevoObjetivo, aDatos(nuevoBorrador), nuevasSituaciones)
    if (nueva.tipo !== 'calculada') return
    setKcal(nueva.kcal)
    setProteina(nueva.proteina)
  }

  const cambiarDato = <K extends keyof BorradorDatos>(campo: K, valor: BorradorDatos[K]) => {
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

  /** Al desmarcar la pregunta se quitan las que hubiera. */
  const desplegarSituaciones = (marcada: boolean) => {
    setHaySituacion(marcada)
    if (marcada || situaciones.length === 0) return
    setSituaciones([])
    recalcular(objetivo, borrador, [])
  }

  const fueraDeRango = camposFueraDeRango(borrador)
  const mensajeDe = (campo: CampoNumerico): MensajeCampo | undefined => {
    const estado = revisarCampo(borrador, campo)
    if (campo === 'alturaCm' && estado === 'bien') {
      const cm = metrosACentimetros(borrador.alturaCm)
      if (cm !== undefined) {
        return { tipo: 'nota', texto: t.datos.enCentimetros(borrador.alturaCm, String(cm)) }
      }
      if (alturaEnMetros) {
        return { tipo: 'nota', texto: t.datos.enCentimetros(alturaEnMetros, borrador.alturaCm) }
      }
    }
    // Mientras se escribe no se corrige; al salir del campo o al intentar guardar, sí
    if (estado === 'bien' || (campo === campoActivo && !intentado)) return undefined
    if (estado === 'fueraDeRango') return { tipo: 'error', texto: t.datos.rangos[campo] }
    const empezado = !primeraVez || CAMPOS_NUMERICOS.some((c) => borrador[c] !== '')
    return empezado && sugerencia.tipo === 'ninguna' && sugerencia.motivo === 'faltanDatos'
      ? { tipo: 'nota', texto: t.datos.falta }
      : undefined
  }

  const salirDe = (campo: CampoNumerico) => {
    setCampoActivo(undefined)
    const cm = campo === 'alturaCm' ? metrosACentimetros(borrador.alturaCm) : undefined
    if (cm === undefined) return
    setAlturaEnMetros(borrador.alturaCm)
    setBorrador({ ...borrador, alturaCm: String(cm) })
  }

  const guardar = () => {
    // Un valor fuera de rango no se guarda ni se descarta: se señala para corregirlo
    const [primero] = fueraDeRango
    if (primero) {
      setIntentado(true)
      const campo = document.getElementById(ids[primero])
      campo?.focus({ preventScroll: true })
      // Centrado, para que también se vea el mensaje que lleva debajo
      campo?.scrollIntoView({ block: 'center' })
      return
    }
    const nombre = apodo.trim()
    onGuardar({
      objetivo,
      ...(nombre ? { apodo: nombre } : {}),
      datos,
      ...(situaciones.length > 0 ? { situaciones } : {}),
      ...(sugerencia.tipo === 'calculada'
        ? {
            // Tal como se ve: una cifra escrita a mano no se redondea al paso de − y +
            kcalObjetivo: ajustarAlLimite(kcal, { ...LIMITE_KCAL, paso: 1 }),
            proteinaObjetivo: ajustarAlLimite(proteina, { ...LIMITE_PROTEINA, paso: 1 }),
          }
        : {}),
    })
  }

  return (
    <Pantalla
      className="pantalla--secciones"
      aviso={aviso}
      cabecera={<Cabecera onVolver={onVolver} etiquetaVolver={textos.comun.volver} />}
      pie={
        <>
          {intentado && fueraDeRango.length > 0 && (
            <p role="alert" className="mensaje-error">
              {t.noGuardado} {fueraDeRango.map((campo) => t.datos.errores[campo]).join(' ')}
            </p>
          )}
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

      <Seccion>
        <div className="campo">
          <label className="campo__etiqueta" htmlFor={ids.apodo}>
            {t.apodo}
          </label>
          <input
            id={ids.apodo}
            className="campo__control campo__control--linea"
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
      </Seccion>

      <Seccion>
        <fieldset className="perfil__grupo">
          <legend className="perfil__leyenda titular texto-titulo-3">{t.pregunta}</legend>
          <Selector
            etiqueta={t.pregunta}
            variante="linea"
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
      </Seccion>

      <Seccion titulo={t.tusDatos}>
        <div className="perfil__filas">
          <div className="campo-fila campo-fila--opciones">
            {/* El grupo ya se llama así para los lectores de pantalla */}
            <span className="campo-fila__etiqueta" aria-hidden="true">
              {t.datos.sexo}
            </span>
            <Selector
              etiqueta={t.datos.sexo}
              variante="linea"
              seleccionado={borrador.sexo}
              onCambiar={(sexo) => {
                cambiarDato('sexo', sexo)
              }}
              opciones={SEXOS.map((valor) => ({ valor, contenido: t.datos.sexos[valor] }))}
            />
          </div>
          {CAMPOS_NUMERICOS.map((campo) => (
            <CampoNumero
              key={campo}
              id={ids[campo]}
              etiqueta={t.datos[campo]}
              valor={borrador[campo]}
              decimal={campo !== 'edad'}
              mensaje={mensajeDe(campo)}
              onCambiar={(valor) => {
                if (campo === 'alturaCm') setAlturaEnMetros(undefined)
                cambiarDato(campo, valor)
              }}
              onEntrar={() => {
                setCampoActivo(campo)
              }}
              onSalir={() => {
                salirDe(campo)
              }}
            />
          ))}
        </div>
        <div className="campo">
          <Desplegable
            etiqueta={t.datos.actividad}
            variante="linea"
            seleccionado={borrador.actividad}
            onCambiar={(actividad) => {
              cambiarDato('actividad', actividad)
            }}
            opciones={ACTIVIDADES.map((actividad) => ({
              valor: actividad,
              nombre: t.datos.actividades[actividad],
              detalle: t.datos.descripciones[actividad],
            }))}
            descritoPor={ids.actividad}
          />
          <span id={ids.actividad} className="texto-pequeno texto-secundario">
            {t.datos.descripciones[borrador.actividad]} {t.datos.actividadAyuda}
          </span>
        </div>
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
      </Seccion>

      <Seccion className="perfil__especial">
        <label className="casilla casilla--titulo">
          <input
            type="checkbox"
            checked={haySituacion}
            aria-expanded={haySituacion}
            aria-controls={ids.situaciones}
            onChange={(evento) => {
              desplegarSituaciones(evento.target.checked)
            }}
          />
          <span>{t.situaciones.titulo}</span>
        </label>
        <fieldset
          id={ids.situaciones}
          className="perfil__grupo perfil__situaciones"
          hidden={!haySituacion}
          aria-describedby={`${ids.situaciones}-ayuda`}
        >
          <legend className="solo-lectores">{t.situaciones.cual}</legend>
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
          <p id={`${ids.situaciones}-ayuda`} className="texto-pequeno texto-secundario">
            {t.situaciones.ayuda}
          </p>
        </fieldset>
      </Seccion>

      <Seccion titulo={t.objetivoDiario} tono="banda">
        {sugerencia.tipo === 'calculada' ? (
          <>
            <div className="perfil__meta">
              <span className="campo__etiqueta">{t.kcal}</span>
              <PasoAPaso
                tamano="grande"
                variante="linea"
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
            </div>
            <div className="perfil__meta">
              <span id={ids.proteina} className="campo__etiqueta">
                {t.proteina}
              </span>
              <PasoAPaso
                tamano="grande"
                variante="linea"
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
            </div>
            {sugerencia.avisos.map((a) => (
              <Nota key={a}>{t.avisos[a]}</Nota>
            ))}
          </>
        ) : (
          <Nota>{t.sinObjetivo[sugerencia.motivo]}</Nota>
        )}
        <details className="perfil__explicacion">
          <summary>
            {t.comoSeCalcula}
            <Icono nombre="desplegar" tamano={20} />
          </summary>
          <p className="texto-pequeno texto-secundario">{t.explicacion}</p>
        </details>
      </Seccion>

      <SelectorTema />

      {!primeraVez && copia}
    </Pantalla>
  )
}

function CampoNumero({
  id,
  etiqueta,
  valor,
  decimal,
  mensaje,
  onCambiar,
  onEntrar,
  onSalir,
}: {
  id: string
  etiqueta: string
  valor: string
  decimal: boolean
  mensaje: MensajeCampo | undefined
  onCambiar: (valor: string) => void
  onEntrar: () => void
  onSalir: () => void
}) {
  const error = mensaje?.tipo === 'error'
  return (
    <div className="campo-fila">
      <label className="campo-fila__etiqueta" htmlFor={id}>
        {etiqueta}
      </label>
      <input
        id={id}
        className="campo__control campo__control--linea campo-fila__valor cifras"
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={valor}
        aria-invalid={error}
        aria-describedby={`${id}-mensaje`}
        onFocus={onEntrar}
        onBlur={onSalir}
        onChange={(evento) => {
          onCambiar(evento.target.value.replace(/[^\d.,]/g, '').slice(0, 5))
        }}
      />
      {/* Siempre presente: así los lectores de pantalla anuncian el mensaje al aparecer */}
      <span
        id={`${id}-mensaje`}
        aria-live="polite"
        className={
          error
            ? 'campo-fila__mensaje mensaje-error'
            : 'campo-fila__mensaje texto-pequeno texto-secundario'
        }
      >
        {error && <Icono nombre="info" tamano={18} />}
        {mensaje?.texto}
      </span>
    </div>
  )
}
