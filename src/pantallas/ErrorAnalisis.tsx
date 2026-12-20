import type { CodigoErrorCliente } from '../analisis/cliente.ts'
import { sePuedeReintentar, tipoError } from '../analisis/errores.ts'
import type { NombreIcono } from '../diseno/iconos.ts'
import type { Entrada } from '../flujo/tipos.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from '../ui/Boton.tsx'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Icono } from '../ui/Icono.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'

const t = textos.errorAnalisis
const ICONO: Record<ReturnType<typeof tipoError>, NombreIcono> = {
  sinConexion: 'info',
  limite: 'historial',
  ia: 'analisis',
  otro: 'info',
}

export interface PropsErrorAnalisis {
  codigo: CodigoErrorCliente
  entrada: Entrada
  onReintentar: () => void
  onVolverHoy: () => void
  onEscribir: () => void
}

/** Error del análisis con un texto claro y qué se puede hacer. */
export function ErrorAnalisis({
  codigo,
  entrada,
  onReintentar,
  onVolverHoy,
  onEscribir,
}: PropsErrorAnalisis) {
  const tipo = tipoError(codigo)
  const reintentar = sePuedeReintentar(tipo)
  const alternativaEscribir = entrada.tipo === 'foto' && tipo !== 'limite' && tipo !== 'sinConexion'

  return (
    <Pantalla
      cabecera={
        <Cabecera onVolver={onVolverHoy} iconoVolver="cerrar" etiquetaVolver={t.volverHoy} />
      }
      pie={
        <>
          {reintentar && (
            <Boton ancho onClick={onReintentar}>
              {t.reintentar}
            </Boton>
          )}
          {alternativaEscribir ? (
            <Boton ancho variante="secundario" onClick={onEscribir}>
              {t.escribir}
            </Boton>
          ) : (
            <Boton ancho variante={reintentar ? 'secundario' : 'principal'} onClick={onVolverHoy}>
              {t.volverHoy}
            </Boton>
          )}
        </>
      }
    >
      <div className="error-analisis" role="alert">
        <span className="error-analisis__icono">
          <Icono nombre={ICONO[tipo]} tamano={36} />
        </span>
        <h1 className="titular texto-titulo-2">{t[tipo].titulo}</h1>
        <p className="texto-secundario">{t[tipo].texto}</p>
        {tipo === 'otro' && (
          <p className="texto-pequeno texto-secundario">{textos.errores[codigo]}</p>
        )}
      </div>
    </Pantalla>
  )
}
