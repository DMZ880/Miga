// Pantalla mínima de la Fase 0 para probar el análisis por texto de extremo a extremo.
// No es el diseño de la app: eso llega en la Fase 1.
import { useEffect, useState, type SubmitEvent } from 'react'
import { TEXTO_MAX, TEXTO_MIN, type Nutrientes } from '../../worker/src/analisis/contrato.ts'
import type { ResultadoAnalisis } from '../analisis/cliente.ts'
import { textos } from '../i18n/es.ts'
import type { Servicios } from '../servicios.ts'

const t = textos.prueba
const COLUMNAS = [
  'kcal',
  'proteinas',
  'carbohidratos',
  'grasas',
  'fibra',
  'azucares',
] as const satisfies readonly (keyof Nutrientes)[]

function Celdas({ valores }: { valores: Nutrientes }) {
  return COLUMNAS.map((columna) => <td key={columna}>{valores[columna]}</td>)
}

function Resultado({ resultado }: { resultado: ResultadoAnalisis }) {
  if (!resultado.ok) {
    return (
      <p role="alert" className="prueba__error">
        {textos.errores[resultado.error]}
      </p>
    )
  }
  const { analisis, total, uso } = resultado.datos
  return (
    <section aria-live="polite">
      {analisis.alimentos.length === 0 ? (
        <p>{t.sinAlimentos}</p>
      ) : (
        <div className="prueba__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.columnas.alimento}</th>
                {COLUMNAS.map((columna) => (
                  <th scope="col" key={columna}>
                    {t.columnas[columna]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analisis.alimentos.map((alimento, i) => (
                <tr key={i}>
                  <th scope="row">
                    {alimento.nombre}
                    <br />
                    <small>
                      {alimento.cantidad} · {alimento.gramos} g
                    </small>
                  </th>
                  <Celdas valores={alimento} />
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t.total}</th>
                <Celdas valores={total} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <p>
        {t.confianza[analisis.confianza]} · {t.usosRestantes(uso.restantes, uso.limite)}
      </p>
    </section>
  )
}

export function PantallaPrueba({ servicios }: { servicios: Servicios }) {
  const [texto, setTexto] = useState('')
  const [cargando, setCargando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoAnalisis | null>(null)

  useEffect(() => {
    servicios.precalentar()
  }, [servicios])

  async function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault()
    setCargando(true)
    try {
      setResultado(await servicios.analizar({ texto }))
    } finally {
      setCargando(false)
    }
  }

  const valido = texto.trim().length >= TEXTO_MIN

  return (
    <main className="prueba">
      <h1>{t.titulo}</h1>
      <p>
        <small>{t.aviso}</small>
      </p>
      <form onSubmit={(evento) => void enviar(evento)}>
        <label htmlFor="texto">{t.etiqueta}</label>
        <textarea
          id="texto"
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value)
          }}
          placeholder={t.ejemplo}
          maxLength={TEXTO_MAX}
          rows={3}
        />
        <button type="submit" disabled={!valido || cargando}>
          {cargando ? t.analizando : t.analizar}
        </button>
      </form>
      {resultado && <Resultado resultado={resultado} />}
    </main>
  )
}
