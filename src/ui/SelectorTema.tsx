import { useState } from 'react'
import { cambiarTema, leerTema, PREFERENCIAS_TEMA } from '../diseno/tema.ts'
import { textos } from '../i18n/es.ts'
import { Seccion } from './Seccion.tsx'
import { Selector } from './Selector.tsx'

const t = textos.apariencia

/** Modo claro, oscuro o el del móvil. Se aplica y se recuerda al tocarlo, sin «Guardar». */
export function SelectorTema() {
  const [tema, setTema] = useState(leerTema)
  return (
    <Seccion titulo={t.titulo}>
      <Selector
        variante="linea"
        etiqueta={t.titulo}
        seleccionado={tema}
        onCambiar={(nuevo) => {
          cambiarTema(nuevo)
          setTema(nuevo)
        }}
        opciones={PREFERENCIAS_TEMA.map((valor) => ({ valor, contenido: t.opciones[valor] }))}
      />
      <p className="texto-pequeno texto-secundario">{t.ayuda}</p>
    </Seccion>
  )
}
