import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import type { UsoDiario } from '../../worker/src/analisis/contrato.ts'
import { elegirDeGaleria, hacerFotoConElSistema } from '../camara/fotos.ts'
import { prepararDesdeVideo, type FotoPreparada } from '../camara/imagen.ts'
import {
  abrirVisor,
  cambiarLinterna,
  cerrarVisor,
  ErrorCamara,
  tieneLinterna,
  type ProblemaCamara,
} from '../camara/visor.ts'
import { formatoEntero } from '../formato/numeros.ts'
import { textos } from '../i18n/es.ts'
import { Boton, BotonIcono } from '../ui/Boton.tsx'
import { Icono } from '../ui/Icono.tsx'

const t = textos.camara

type Estado =
  | { fase: 'abriendo' }
  | { fase: 'lista'; linterna: boolean }
  | { fase: 'problema'; problema: ProblemaCamara }

export interface PropsCamara {
  uso?: UsoDiario | undefined
  onCerrar: () => void
  onEscribir: () => void
  onFoto: (foto: FotoPreparada) => void
}

export function Camara({ uso, onCerrar, onEscribir, onFoto }: PropsCamara) {
  const video = useRef<HTMLVideoElement>(null)
  const flujo = useRef<MediaStream | null>(null)
  const [estado, setEstado] = useState<Estado>({ fase: 'abriendo' })
  const [intento, setIntento] = useState(0)
  const [linternaEncendida, setLinternaEncendida] = useState(false)
  const [ocupada, setOcupada] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // La cámara es oscura también en modo claro: iconos claros en la barra de estado
  useEffect(() => {
    void SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => undefined)
    return () => {
      void SystemBars.setStyle({ style: SystemBarsStyle.Default }).catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    let vigente = true
    abrirVisor()
      .then(async (abierto) => {
        if (!vigente) {
          cerrarVisor(abierto)
          return
        }
        flujo.current = abierto
        const elemento = video.current
        if (elemento) {
          elemento.srcObject = abierto
          await elemento.play().catch(() => undefined)
        }
        setEstado({ fase: 'lista', linterna: tieneLinterna(abierto) })
      })
      .catch((causa: unknown) => {
        if (!vigente) return
        setEstado({
          fase: 'problema',
          problema: causa instanceof ErrorCamara ? causa.problema : 'noDisponible',
        })
      })
    return () => {
      vigente = false
      cerrarVisor(flujo.current)
      flujo.current = null
    }
  }, [intento])

  const usarFoto = async (obtener: () => Promise<FotoPreparada | null>) => {
    setOcupada(true)
    setError(null)
    try {
      const foto = await obtener()
      if (foto) onFoto(foto)
    } catch (causa) {
      console.error(causa)
      setError(t.fotoNoValida)
    } finally {
      setOcupada(false)
    }
  }

  const disparar = () => {
    const elemento = video.current
    if (!elemento || elemento.videoWidth === 0) return
    void usarFoto(() => Promise.resolve(prepararDesdeVideo(elemento)))
  }

  const lista = estado.fase === 'lista'

  return (
    <div className="pantalla pantalla--oscura camara">
      <main className="camara__visor" aria-label={t.guia}>
        <video
          ref={video}
          className="camara__video"
          playsInline
          muted
          autoPlay
          aria-hidden="true"
          hidden={!lista}
        />
        {lista && (
          <div className="camara__guia" aria-hidden="true">
            <span className="camara__esquina camara__esquina--1" />
            <span className="camara__esquina camara__esquina--2" />
            <span className="camara__esquina camara__esquina--3" />
            <span className="camara__esquina camara__esquina--4" />
          </div>
        )}
        {estado.fase === 'abriendo' && (
          <p className="camara__estado" role="status">
            {t.abriendo}
          </p>
        )}
        {estado.fase === 'problema' && (
          <div className="camara__problema" role="alert">
            <Icono nombre="camara" tamano={40} />
            <h1 className="titular texto-titulo-3">{t[estado.problema].titulo}</h1>
            <p className="texto-compacto">{t[estado.problema].texto}</p>
            <Boton
              variante="secundario"
              className="camara__boton-problema"
              disabled={ocupada}
              onClick={() => void usarFoto(hacerFotoConElSistema)}
            >
              {t.camaraSistema}
            </Boton>
            <Boton
              variante="texto"
              className="camara__reintentar"
              onClick={() => {
                setEstado({ fase: 'abriendo' })
                setIntento((n) => n + 1)
              }}
            >
              {t.reintentar}
            </Boton>
          </div>
        )}
        <div className="camara__barra">
          <BotonIcono icono="cerrar" variante="camara" aria-label={t.cerrar} onClick={onCerrar} />
          {lista && <span className="camara__pastilla">{t.guia}</span>}
          {estado.fase === 'lista' && estado.linterna ? (
            <BotonIcono
              icono="flash"
              variante="camara"
              aria-label={t.linterna}
              aria-pressed={linternaEncendida}
              onClick={() => {
                const encender = !linternaEncendida
                const abierto = flujo.current
                if (!abierto) return
                cambiarLinterna(abierto, encender)
                  .then(() => {
                    setLinternaEncendida(encender)
                  })
                  .catch(() => undefined)
              }}
            />
          ) : (
            <span className="camara__hueco" />
          )}
        </div>
      </main>

      <div className="camara__mandos">
        <div role="group" aria-label={t.modo} className="modo modo--camara">
          <span className="modo__opcion" aria-current="true">
            {t.foto}
          </span>
          <button type="button" className="modo__opcion" onClick={onEscribir}>
            {t.escribir}
          </button>
        </div>
        <div className="camara__fila">
          <button
            type="button"
            className="camara__lateral"
            aria-label={t.galeria}
            disabled={ocupada}
            onClick={() => void usarFoto(elegirDeGaleria)}
          >
            <Icono nombre="galeria" />
          </button>
          <button
            type="button"
            className="camara__disparador"
            aria-label={t.disparar}
            disabled={!lista || ocupada}
            onClick={disparar}
          >
            <span className="camara__disparador-centro" />
          </button>
          <span className="camara__lateral camara__lateral--vacio" aria-hidden="true" />
        </div>
        {error && (
          <p role="alert" className="camara__error texto-pequeno">
            {error}
          </p>
        )}
        {uso && (
          <p className="camara__uso texto-pequeno cifras">
            {textos.comun.usosRestantes(formatoEntero(uso.restantes), formatoEntero(uso.limite))}
          </p>
        )}
      </div>
    </div>
  )
}
