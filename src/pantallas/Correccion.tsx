import { useState } from 'react'
import type { Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { ResultadoAnalisis } from '../analisis/cliente.ts'
import { formatoGramos, formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import {
  alimentoManual,
  cambiarGramos,
  CAMPOS_NUTRIENTES,
  MAX_GRAMOS,
  nutrientesVacios,
  pasoGramos,
  quitarAlimento,
  reemplazarAlimento,
  totales,
  type AlimentoEditable,
} from '../nutricion/correccion.ts'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { PasoAPaso } from '../ui/PasoAPaso.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Seccion } from '../ui/Seccion.tsx'

const t = textos.correccion

export interface PropsCorreccion {
  alimentos: readonly AlimentoEditable[]
  guardando: boolean
  error?: string | undefined
  onCambiar: (alimentos: AlimentoEditable[]) => void
  onRestablecer: () => void
  onVolver: () => void
  onGuardar: () => void
  /** Estima con la IA los valores de un ingrediente («100 g de tomate»). */
  onEstimar: (descripcion: string) => Promise<ResultadoAnalisis>
}

export function Correccion({
  alimentos,
  guardando,
  error,
  onCambiar,
  onRestablecer,
  onVolver,
  onGuardar,
  onEstimar,
}: PropsCorreccion) {
  const total = totales(alimentos)
  const { iniciales } = textos

  return (
    <Pantalla
      cabecera={
        <Cabecera
          onVolver={onVolver}
          etiquetaVolver={t.volver}
          centro={<h1 className="titular cabecera__titulo">{t.titulo}</h1>}
          derecha={
            <Boton variante="texto" onClick={onRestablecer}>
              {t.restablecer}
            </Boton>
          }
        />
      }
      pie={
        <>
          {error && (
            <p role="alert" className="mensaje-error">
              {error}
            </p>
          )}
          <Boton ancho onClick={onGuardar} disabled={guardando || alimentos.length === 0}>
            {guardando ? textos.resultado.guardando : t.guardar}
          </Boton>
        </>
      }
    >
      <div role="status" aria-live="polite" className="correccion__totales">
        <span className="texto-cifra">
          {formatoKcal(total.kcal)} <span className="correccion__unidad">{textos.comun.kcal}</span>
        </span>
        <span className="texto-secundario cifras correccion__macros">
          {iniciales.proteinas} {formatoGramos(total.proteinas)} · {iniciales.carbohidratos}{' '}
          {formatoGramos(total.carbohidratos)} · {iniciales.grasas} {formatoGramos(total.grasas)}{' '}
          {textos.comun.g}
        </span>
      </div>

      <Seccion className="correccion__alimentos">
        {alimentos.length === 0 ? (
          <p className="texto-secundario">{t.vacio}</p>
        ) : (
          <ul className="lista-correccion">
            {alimentos.map((alimento) => (
              <li key={alimento.id} className="fila-correccion">
                <div className="fila-correccion__cabecera">
                  <span className="fila-correccion__nombre">{alimento.nombre}</span>
                  <span className="cifras fila-correccion__kcal">
                    {formatoKcal(alimento.kcal)} {textos.comun.kcal}
                  </span>
                  <BotonIcono
                    icono="quitar"
                    aria-label={t.quitar(alimento.nombre)}
                    className="fila-correccion__quitar"
                    onClick={() => {
                      onCambiar(quitarAlimento(alimentos, alimento.id))
                    }}
                  />
                </div>
                {alimento.revisar && (
                  <span className="texto-pequeno alimento-dudoso">{textos.resultado.revisar}</span>
                )}
                <div className="fila-correccion__gramos">
                  <PasoAPaso
                    valor={alimento.gramos}
                    unidad={textos.comun.g}
                    etiqueta={t.gramosDe(alimento.nombre)}
                    etiquetaMenos={t.menos(alimento.nombre)}
                    etiquetaMas={t.mas(alimento.nombre)}
                    min={0}
                    max={MAX_GRAMOS}
                    onMenos={() => {
                      onCambiar(reemplazarAlimento(alimentos, pasoGramos(alimento, -1)))
                    }}
                    onMas={() => {
                      onCambiar(reemplazarAlimento(alimentos, pasoGramos(alimento, 1)))
                    }}
                    onCambiar={(gramos) => {
                      onCambiar(reemplazarAlimento(alimentos, cambiarGramos(alimento, gramos)))
                    }}
                  />
                  {alimento.manual && (
                    <span className="texto-pequeno texto-secundario">{t.manual}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Seccion>

      <AnadirIngrediente
        onAnadir={(nuevo) => {
          onCambiar([...alimentos, nuevo])
        }}
        onEstimar={onEstimar}
      />
    </Pantalla>
  )
}

type Valores = Record<keyof Nutrientes, string>

const VALORES_VACIOS: Valores = {
  kcal: '',
  proteinas: '',
  carbohidratos: '',
  grasas: '',
  fibra: '',
  azucares: '',
}

const numero = (texto: string) => (texto.trim() === '' ? 0 : Number(texto.replace(',', '.')))

function AnadirIngrediente({
  onAnadir,
  onEstimar,
}: {
  onAnadir: (alimento: AlimentoEditable) => void
  onEstimar: (descripcion: string) => Promise<ResultadoAnalisis>
}) {
  const ta = t.anadir
  const [abierto, setAbierto] = useState(false)
  const [nombre, setNombre] = useState('')
  const [gramos, setGramos] = useState('100')
  const [valores, setValores] = useState<Valores>(VALORES_VACIOS)
  const [estimando, setEstimando] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)

  const gramosNumero = numero(gramos)
  const nombreValido = nombre.trim() !== ''
  const gramosValidos = gramosNumero > 0 && gramosNumero <= MAX_GRAMOS

  if (!abierto) {
    return (
      <Seccion className="anadir-ingrediente--cerrado">
        <Boton
          variante="fila"
          icono="anadir"
          onClick={() => {
            setAbierto(true)
          }}
        >
          {ta.titulo}
        </Boton>
      </Seccion>
    )
  }

  const estimar = async () => {
    setEstimando(true)
    setMensaje(null)
    const resultado = await onEstimar(ta.peticion(formatoGramos(gramosNumero), nombre.trim()))
    setEstimando(false)
    if (!resultado.ok) {
      setMensaje(textos.errores[resultado.error])
      return
    }
    if (resultado.datos.analisis.alimentos.length === 0) {
      setMensaje(ta.sinEstimacion)
      return
    }
    const { total } = resultado.datos
    const estimados = { ...VALORES_VACIOS }
    for (const campo of CAMPOS_NUTRIENTES) estimados[campo] = String(total[campo]).replace('.', ',')
    setValores(estimados)
  }

  const anadir = () => {
    const nutrientes = nutrientesVacios()
    for (const campo of CAMPOS_NUTRIENTES) nutrientes[campo] = numero(valores[campo])
    const nuevo = alimentoManual({ nombre, gramos: gramosNumero, nutrientes })
    if (!nuevo) {
      setMensaje(ta.noValido)
      return
    }
    onAnadir(nuevo)
    setNombre('')
    setGramos('100')
    setValores(VALORES_VACIOS)
    setMensaje(null)
    setAbierto(false)
  }

  return (
    <Seccion titulo={ta.titulo} className="anadir-ingrediente">
      <div className="anadir-ingrediente__fila">
        <label className="campo">
          <span className="campo__etiqueta">{ta.nombre}</span>
          <input
            className="campo__control"
            value={nombre}
            maxLength={120}
            placeholder={ta.ejemplo}
            autoComplete="off"
            onChange={(evento) => {
              setNombre(evento.target.value)
            }}
          />
        </label>
        <label className="campo">
          <span className="campo__etiqueta">{ta.gramos}</span>
          <input
            className="campo__control cifras"
            inputMode="numeric"
            value={gramos}
            onChange={(evento) => {
              setGramos(evento.target.value.replace(/[^\d]/g, '').slice(0, 4))
            }}
          />
        </label>
      </div>
      <div className="acciones anadir-ingrediente__estimar">
        <Boton
          variante="fila"
          icono="analisis"
          disabled={!nombreValido || !gramosValidos || estimando}
          onClick={() => void estimar()}
        >
          {estimando ? ta.estimando : ta.estimar}
        </Boton>
        <p className="texto-pequeno texto-secundario">{ta.estimarAyuda}</p>
      </div>
      <fieldset className="anadir-ingrediente__valores">
        <legend className="campo__etiqueta">{ta.valores}</legend>
        {CAMPOS_NUTRIENTES.map((campo) => (
          <label key={campo} className="campo-fila">
            <span className="campo-fila__etiqueta">
              {textos.nutrientes[campo]} ({campo === 'kcal' ? textos.comun.kcal : textos.comun.g})
            </span>
            <input
              className="campo__control campo-fila__valor cifras"
              inputMode="decimal"
              value={valores[campo]}
              placeholder="0"
              onChange={(evento) => {
                setValores({
                  ...valores,
                  [campo]: evento.target.value.replace(/[^\d.,]/g, '').slice(0, 6),
                })
              }}
            />
          </label>
        ))}
      </fieldset>
      {mensaje && (
        <p role="alert" className="mensaje-error">
          {mensaje}
        </p>
      )}
      <div className="acciones">
        <Boton
          variante="fila"
          icono="hecho"
          onClick={anadir}
          disabled={!nombreValido || !gramosValidos}
        >
          {ta.anadir}
        </Boton>
        <Boton
          variante="fila"
          icono="cerrar"
          onClick={() => {
            setAbierto(false)
            setMensaje(null)
          }}
        >
          {textos.comun.cancelar}
        </Boton>
      </div>
    </Seccion>
  )
}
