import type { Entrada } from '../flujo/tipos.ts'
import { textos } from '../i18n/es.ts'
import { Cabecera } from '../ui/Cabecera.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'

const t = textos.analizando

/** Estado automático mientras llega el análisis: no hace falta tocar nada. */
export function Analizando({ entrada, onCancelar }: { entrada: Entrada; onCancelar: () => void }) {
  return (
    <Pantalla
      cabecera={<Cabecera onVolver={onCancelar} iconoVolver="cerrar" etiquetaVolver={t.cancelar} />}
    >
      <div className="analizando" role="status" aria-live="polite">
        {entrada.tipo === 'foto' ? (
          <>
            <img src={entrada.foto.vistaPrevia} alt="" className="analizando__foto" />
            {entrada.nota && <blockquote className="analizando__texto">{entrada.nota}</blockquote>}
          </>
        ) : (
          <blockquote className="analizando__texto">{entrada.texto}</blockquote>
        )}
        <div className="encabezado">
          <h1 className="titular texto-titulo-2">
            {entrada.tipo === 'foto' ? t.tituloFoto : t.tituloTexto}
          </h1>
          <p className="texto-secundario texto-compacto">{t.texto}</p>
        </div>
        <div className="analizando__progreso" aria-hidden="true">
          <div className="analizando__barra" />
        </div>
        <div className="analizando__esqueleto" aria-hidden="true">
          <span className="esqueleto esqueleto--titulo" />
          <span className="esqueleto" />
          <span className="esqueleto" />
          <span className="esqueleto" />
        </div>
      </div>
    </Pantalla>
  )
}
