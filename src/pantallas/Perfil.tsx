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
  OBJETIVOS,
  RANGO_DATOS,
  SEXOS,
  sugerirKcal,
  sugerirProteina,
  type Actividad,
  type DatosCorporales,
  type Objetivo,
  type Perfil,
  type Sexo,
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
}

function aBorrador(datos: DatosCorporales | undefined): Borrador {
  return {
    sexo: datos?.sexo ?? 'mujer',
    edad: datos ? String(datos.edad) : '',
    pesoKg: datos ? String(datos.pesoKg) : '',
    alturaCm: datos ? String(datos.alturaCm) : '',
    actividad: datos?.actividad ?? 'ligera',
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
  const [objetivo, setObjetivo] = useState(perfil.objetivo)
  const [kcal, setKcal] = useState(perfil.kcalObjetivo)
  const [proteina, setProteina] = useState(perfil.proteinaObjetivo)
  const [verCalculo, setVerCalculo] = useState(perfil.datos !== undefined)
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(perfil.datos))
  const ids = { kcal: useId(), proteina: useId(), calculo: useId(), uso: useId() }

  const datos = verCalculo ? aDatos(borrador) : undefined
  const sugerencia = sugerirKcal(objetivo, datos)
  const textoSugerencia = (datos ? t.sugerenciaCalculada : t.sugerencia)(
    t.paraObjetivo[objetivo],
    formatoKcal(sugerencia),
  )

  // Elegir objetivo o cambiar los datos aplica la sugerencia; luego se puede ajustar a mano
  const aplicarSugerencias = (
    nuevoObjetivo: Objetivo,
    nuevosDatos: DatosCorporales | undefined,
  ) => {
    setKcal(sugerirKcal(nuevoObjetivo, nuevosDatos))
    setProteina(sugerirProteina(nuevoObjetivo, nuevosDatos))
  }

  const cambiarDato = <K extends keyof Borrador>(campo: K, valor: Borrador[K]) => {
    const siguiente = { ...borrador, [campo]: valor }
    setBorrador(siguiente)
    const nuevos = aDatos(siguiente)
    if (nuevos) aplicarSugerencias(objetivo, nuevos)
  }

  const guardar = () => {
    onGuardar({
      objetivo,
      kcalObjetivo: ajustarAlLimite(kcal, LIMITE_KCAL),
      proteinaObjetivo: ajustarAlLimite(proteina, LIMITE_PROTEINA),
      ...(datos ? { datos } : {}),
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

      <fieldset className="perfil__grupo">
        <legend className="perfil__leyenda">{t.pregunta}</legend>
        <Selector
          etiqueta={t.pregunta}
          className="perfil__objetivos"
          seleccionado={objetivo}
          onCambiar={(nuevo) => {
            setObjetivo(nuevo)
            aplicarSugerencias(nuevo, datos)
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

      <Tarjeta>
        <span id={ids.kcal} className="tarjeta__titulo">
          {t.kcal}
        </span>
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
        <span className="texto-pequeno texto-secundario">{textoSugerencia}</span>
        <button
          type="button"
          className="enlace"
          aria-expanded={verCalculo}
          aria-controls={ids.calculo}
          onClick={() => {
            const ver = !verCalculo
            setVerCalculo(ver)
            const nuevos = ver ? aDatos(borrador) : undefined
            aplicarSugerencias(objetivo, nuevos)
          }}
        >
          {verCalculo ? t.ocultarCalculo : t.calcular}
        </button>
        {verCalculo && (
          <div id={ids.calculo} className="perfil__calculo">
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
            </label>
            <p className="texto-pequeno texto-secundario">
              {datos ? t.datos.privacidad : t.datos.incompletos}
            </p>
          </div>
        )}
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
        <span className="texto-pequeno texto-secundario">{t.recomendacionProteina}</span>
      </Tarjeta>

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
