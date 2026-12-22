import { useState } from 'react'
import type { EstadoNube } from '../copia/gestor.ts'
import { cuandoFue } from '../copia/presentacion.ts'
import { textos } from '../i18n/es.ts'
import { Boton } from './Boton.tsx'
import { Seccion } from './Seccion.tsx'

const t = textos.copia

export interface PropsSeccionCopia {
  estado: EstadoNube
  ocupado: boolean
  ahora: Date
  onActivar: () => void
  onCopiarAhora: () => void
  onDesconectar: () => void
  onBorrar: () => void
}

/** Sección de Perfil: activar la copia con Google o ver cómo va, copiar ya, desconectar o borrar. */
export function SeccionCopia({
  estado,
  ocupado,
  ahora,
  onActivar,
  onCopiarAhora,
  onDesconectar,
  onBorrar,
}: PropsSeccionCopia) {
  const [confirmando, setConfirmando] = useState(false)
  if (estado.tipo === 'cargando') return null

  let detalle: string
  if (estado.tipo === 'activa') {
    switch (estado.fase) {
      case 'subiendo':
        detalle = t.subiendo
        break
      case 'error':
        detalle = t.error
        break
      case 'pendiente':
        detalle = t.pendiente
        break
      case 'al-dia':
        detalle = estado.ultima ? t.ultima(cuandoFue(estado.ultima, ahora)) : t.sinCopia
    }
  } else {
    detalle = ''
  }

  return (
    <Seccion titulo={t.titulo} className="copia">
      {estado.tipo === 'inactiva' ? (
        <>
          <p className="texto-pequeno texto-secundario copia__texto">{t.explicacion}</p>
          <div className="acciones">
            <Boton variante="fila" icono="perfil" onClick={onActivar} disabled={ocupado}>
              {ocupado ? t.conectando : t.activar}
            </Boton>
          </div>
        </>
      ) : (
        <>
          <p className="copia__cuenta">
            {estado.cuenta.email ? t.conectada(estado.cuenta.email) : t.conectadaSinEmail}
          </p>
          <p
            className={
              estado.fase === 'error'
                ? 'texto-pequeno copia__texto copia__texto--error'
                : 'texto-pequeno texto-secundario copia__texto'
            }
            aria-live="polite"
          >
            {detalle} {estado.fase !== 'error' && t.automatica}
          </p>
          {confirmando ? (
            <div className="acciones" role="group" aria-label={t.borrar}>
              <p className="acciones__pregunta texto-compacto">{t.confirmarBorrar}</p>
              <Boton
                variante="fila"
                icono="quitar"
                className="boton--peligro"
                disabled={ocupado}
                onClick={() => {
                  setConfirmando(false)
                  onBorrar()
                }}
              >
                {t.siBorrar}
              </Boton>
              <Boton
                variante="fila"
                icono="volver"
                onClick={() => {
                  setConfirmando(false)
                }}
              >
                {t.noBorrar}
              </Boton>
            </div>
          ) : (
            <div className="acciones">
              <Boton
                variante="fila"
                icono="repetir"
                onClick={onCopiarAhora}
                disabled={ocupado || estado.fase === 'subiendo'}
              >
                {t.copiarAhora}
              </Boton>
              <Boton variante="fila" icono="cerrar" onClick={onDesconectar} disabled={ocupado}>
                {t.desconectar}
              </Boton>
              <Boton
                variante="fila"
                icono="quitar"
                className="boton--peligro"
                disabled={ocupado}
                onClick={() => {
                  setConfirmando(true)
                }}
              >
                {t.borrar}
              </Boton>
            </div>
          )}
        </>
      )}
    </Seccion>
  )
}
