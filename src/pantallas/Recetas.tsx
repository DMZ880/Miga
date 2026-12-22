import { useState, type ReactNode } from 'react'
import { formatoKcal } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import type { Perfil } from '../nutricion/objetivos.ts'
import { ofertaRecetas, recetasPara } from '../recetas/presentacion.ts'
import type { Receta } from '../recetas/recetas.ts'
import { Icono } from '../ui/Icono.tsx'
import { MenuLateral, type Seccion } from '../ui/MenuLateral.tsx'
import { Pantalla } from '../ui/Pantalla.tsx'
import { Selector } from '../ui/Selector.tsx'

const t = textos.recetas

export interface PropsRecetas {
  perfil: Perfil
  aviso?: ReactNode
  onIr: (seccion: Seccion) => void
}

/**
 * Toda la fila es un enlace a la web de origen. En Android, Capacitor abre en el navegador
 * cualquier dirección ajena a la app, así que no hace falta ningún complemento.
 */
function FilaReceta({ receta, mostrarKcal }: { receta: Receta; mostrarKcal: boolean }) {
  const { titulo, web, url, tipo, kcal, idioma } = receta
  return (
    <li className="fila-comida">
      <a
        className="fila-comida__abrir recetas__enlace"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="fila-comida__textos">
          <span className="recetas__titulo" lang={idioma}>
            {titulo}
          </span>
          <span className="texto-pequeno texto-secundario cifras">
            {t.tipos[tipo]}
            {mostrarKcal && ` · ${t.kcalPorRacion(formatoKcal(kcal))}`}
          </span>
          <span className="recetas__origen texto-pequeno texto-secundario">
            {web}
            {idioma === 'en' && <span className="recetas__idioma">{t.enIngles}</span>}
          </span>
          <span className="solo-lectores">{t.seAbreFuera}</span>
        </span>
        <Icono nombre="externo" tamano={20} className="recetas__externo" />
      </a>
    </li>
  )
}

export function Recetas({ perfil, aviso, onIr }: PropsRecetas) {
  const oferta = ofertaRecetas(perfil)
  const [objetivo, setObjetivo] = useState(oferta.inicial)

  return (
    <Pantalla className="recetas" aviso={aviso}>
      <header className="encabezado">
        <div className="titulo-con-menu">
          <h1 className="titular texto-titulo-1">{t.titulo}</h1>
          <MenuLateral activa="recetas" onIr={onIr} />
        </div>
        <p className="texto-secundario">{t.subtitulo}</p>
      </header>

      {oferta.aviso && (
        <p role="note" className="aviso-aproximado">
          <Icono nombre="info" tamano={20} className="aviso-aproximado__icono" />
          <span>{t.avisos[oferta.aviso]}</span>
        </p>
      )}

      <Selector
        etiqueta={t.filtro}
        seleccionado={objetivo}
        onCambiar={setObjetivo}
        opciones={oferta.objetivos.map((valor) => ({
          valor,
          contenido: textos.perfil.objetivos[valor],
        }))}
      />

      <section aria-label={t.lista(textos.perfil.paraObjetivo[objetivo])}>
        <ul className="lista-comidas">
          {recetasPara(objetivo).map((receta) => (
            <FilaReceta key={receta.url} receta={receta} mostrarKcal={oferta.mostrarKcal} />
          ))}
        </ul>
      </section>
    </Pantalla>
  )
}
