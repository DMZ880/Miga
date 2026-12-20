import { App as AppNativa } from '@capacitor/app'
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PeticionAnalisis, UsoDiario } from '../worker/src/analisis/contrato.ts'
import type { CodigoErrorCliente } from './analisis/cliente.ts'
import type { FotoPreparada } from './camara/imagen.ts'
import {
  crearAlmacen,
  pedirAlmacenamientoPersistente,
  type Almacen,
  type Comida,
} from './datos/almacen.ts'
import { claveDia } from './datos/fechas.ts'
import { borradorDeAnalisis, comidaDeBorrador, restablecer } from './flujo/borrador.ts'
import type { Borrador, Entrada } from './flujo/tipos.ts'
import { textos } from './i18n/es.ts'
import { totales } from './nutricion/correccion.ts'
import { perfilInicial, type Perfil } from './nutricion/objetivos.ts'
import { Analizando } from './pantallas/Analizando.tsx'
import { Bienvenida } from './pantallas/Bienvenida.tsx'
import { Camara } from './pantallas/Camara.tsx'
import { Correccion } from './pantallas/Correccion.tsx'
import { ErrorAnalisis } from './pantallas/ErrorAnalisis.tsx'
import { Hoy, type AvisoGuardado } from './pantallas/Hoy.tsx'
import { PantallaPerfil } from './pantallas/Perfil.tsx'
import { Resultado } from './pantallas/Resultado.tsx'
import { Texto } from './pantallas/Texto.tsx'
import { estadoServicios, type Servicios } from './servicios.ts'

type Vista =
  | { nombre: 'cargando' }
  | { nombre: 'fallo' }
  | { nombre: 'bienvenida' }
  | { nombre: 'perfil'; primeraVez: boolean }
  | { nombre: 'hoy' }
  | { nombre: 'camara' }
  | { nombre: 'texto' }
  | { nombre: 'analizando'; entrada: Entrada }
  | { nombre: 'error'; entrada: Entrada; codigo: CodigoErrorCliente }
  | { nombre: 'resultado'; borrador: Borrador }
  | { nombre: 'correccion'; borrador: Borrador }

export function App() {
  if (!estadoServicios.ok) {
    return (
      <main className="configuracion">
        <h1 className="titular texto-titulo-1">{textos.app.nombre}</h1>
        <p role="alert">{textos.errores.configuracion}</p>
        <p>
          <code>{estadoServicios.faltan.join(', ')}</code>
        </p>
      </main>
    )
  }
  return <Miga servicios={estadoServicios.servicios} />
}

function Miga({ servicios }: { servicios: Servicios }) {
  const [almacen] = useState<Almacen>(() => crearAlmacen())
  const [vista, setVista] = useState<Vista>({ nombre: 'cargando' })
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [fecha, setFecha] = useState(() => new Date())
  const [comidas, setComidas] = useState<Comida[]>([])
  const [uso, setUso] = useState<(UsoDiario & { dia: string }) | undefined>()
  const [recientes, setRecientes] = useState<string[]>([])
  const [aviso, setAviso] = useState<AvisoGuardado | undefined>()
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | undefined>()
  const analisisEnCurso = useRef<AbortController | null>(null)

  const recargarHoy = useCallback(async () => {
    const ahora = new Date()
    setFecha(ahora)
    setComidas(await almacen.comidasDelDia(claveDia(ahora)))
  }, [almacen])

  // Carga inicial: perfil (si no hay, es la primera vez), comidas de hoy y último uso
  useEffect(() => {
    servicios.precalentar()
    void pedirAlmacenamientoPersistente()
    let vigente = true
    const dia = claveDia(new Date())
    Promise.all([
      almacen.leerPerfil(),
      almacen.leerUso(),
      almacen.leerRecientes(),
      almacen.comidasDelDia(dia),
    ])
      .then(([guardado, usoGuardado, textosRecientes, comidasDeHoy]) => {
        if (!vigente) return
        setComidas(comidasDeHoy)
        setPerfil(guardado ?? null)
        setUso(usoGuardado)
        setRecientes(textosRecientes)
        setVista(guardado ? { nombre: 'hoy' } : { nombre: 'bienvenida' })
      })
      .catch((error: unknown) => {
        console.error(error)
        if (vigente) setVista({ nombre: 'fallo' })
      })
    return () => {
      vigente = false
    }
  }, [almacen, servicios])

  const irAHoy = useCallback(() => {
    analisisEnCurso.current?.abort()
    analisisEnCurso.current = null
    setErrorGuardado(undefined)
    setVista({ nombre: 'hoy' })
    void recargarHoy()
  }, [recargarHoy])

  const registrarUso = useCallback(
    (nuevo: UsoDiario) => {
      const conDia = { ...nuevo, dia: claveDia(new Date()) }
      setUso(conDia)
      void almacen.guardarUso(conDia).catch(() => undefined)
    },
    [almacen],
  )

  const pedirAnalisis = useCallback(
    async (peticion: PeticionAnalisis, signal?: AbortSignal) => {
      const resultado = await servicios.analizar(peticion, signal)
      if (resultado.ok) registrarUso(resultado.datos.uso)
      return resultado
    },
    [servicios, registrarUso],
  )

  // El análisis empieza al disparar o al pulsar «Analizar», no en un efecto: así nunca se
  // lanza dos veces (y no se gastan dos usos del límite diario).
  const analizar = useCallback(
    async (entrada: Entrada) => {
      analisisEnCurso.current?.abort()
      const control = new AbortController()
      analisisEnCurso.current = control
      const momento = new Date()
      setVista({ nombre: 'analizando', entrada })
      const peticion: PeticionAnalisis =
        entrada.tipo === 'texto' ? { texto: entrada.texto } : { imagen: entrada.foto.imagen }
      const resultado = await pedirAnalisis(peticion, control.signal)
      if (control.signal.aborted) return
      analisisEnCurso.current = null
      if (!resultado.ok) {
        setVista({ nombre: 'error', entrada, codigo: resultado.error })
        return
      }
      if (entrada.tipo === 'texto') {
        void almacen
          .guardarReciente(entrada.texto)
          .then(() => almacen.leerRecientes())
          .then(setRecientes)
          .catch(() => undefined)
      }
      setErrorGuardado(undefined)
      setVista({
        nombre: 'resultado',
        borrador: borradorDeAnalisis(entrada, resultado.datos.analisis, momento),
      })
    },
    [almacen, pedirAnalisis],
  )

  const guardarComida = async (borrador: Borrador) => {
    setGuardando(true)
    setErrorGuardado(undefined)
    const comida = comidaDeBorrador(borrador, {
      id: crypto.randomUUID(),
      platoPorDefecto: textos.resultado.platoSinNombre,
    })
    try {
      await almacen.guardarComida(comida)
      setAviso({ comidaId: comida.id, momento: textos.momentos[comida.momento] })
      irAHoy()
    } catch (error) {
      console.error(error)
      setErrorGuardado(textos.datos.noGuardado)
    } finally {
      setGuardando(false)
    }
  }

  const guardarPerfil = async (nuevo: Perfil) => {
    setGuardando(true)
    setErrorGuardado(undefined)
    try {
      await almacen.guardarPerfil(nuevo)
      setPerfil(nuevo)
      irAHoy()
    } catch (error) {
      console.error(error)
      setErrorGuardado(textos.datos.noGuardado)
    } finally {
      setGuardando(false)
    }
  }

  const deshacer = async (comidaId: string) => {
    try {
      await almacen.borrarComida(comidaId)
    } finally {
      await recargarHoy()
    }
  }

  // Botón «atrás» de Android: vuelve a la pantalla anterior en vez de cerrar la app
  const volver = () => {
    switch (vista.nombre) {
      case 'perfil':
        if (vista.primeraVez) setVista({ nombre: 'bienvenida' })
        else irAHoy()
        return
      case 'camara':
      case 'texto':
      case 'analizando':
      case 'error':
      case 'resultado':
        irAHoy()
        return
      case 'correccion':
        setVista({ nombre: 'resultado', borrador: vista.borrador })
        return
      default:
        void AppNativa.exitApp()
    }
  }
  const alPulsarAtras = useEffectEvent(volver)
  useEffect(() => {
    const escucha = AppNativa.addListener('backButton', () => {
      alPulsarAtras()
    })
    return () => {
      void escucha.then((e) => e.remove())
    }
  }, [])

  const usoDeHoy = uso?.dia === claveDia(fecha) ? uso : undefined
  const aFoto = (foto: FotoPreparada) => void analizar({ tipo: 'foto', foto })

  switch (vista.nombre) {
    case 'cargando':
      return <div className="pantalla" aria-busy="true" />
    case 'fallo':
      return (
        <main className="configuracion">
          <h1 className="titular texto-titulo-1">{textos.app.nombre}</h1>
          <p role="alert">{textos.datos.noLeido}</p>
        </main>
      )
    case 'bienvenida':
      return (
        <Bienvenida
          onEmpezar={() => {
            setVista({ nombre: 'perfil', primeraVez: true })
          }}
        />
      )
    case 'perfil':
      return (
        <PantallaPerfil
          perfil={perfil ?? perfilInicial()}
          primeraVez={vista.primeraVez}
          guardando={guardando}
          error={errorGuardado}
          onGuardar={(nuevo) => void guardarPerfil(nuevo)}
          onVolver={volver}
        />
      )
    case 'hoy':
      return (
        <Hoy
          fecha={fecha}
          perfil={perfil ?? perfilInicial()}
          comidas={comidas}
          total={totales(comidas.map((c) => c.total))}
          uso={usoDeHoy}
          aviso={aviso}
          onAnadir={() => {
            setVista({ nombre: 'camara' })
          }}
          onEscribir={() => {
            setVista({ nombre: 'texto' })
          }}
          onPerfil={() => {
            setVista({ nombre: 'perfil', primeraVez: false })
          }}
          onDeshacer={(id) => void deshacer(id)}
          onCerrarAviso={() => {
            setAviso(undefined)
          }}
        />
      )
    case 'camara':
      return (
        <Camara
          uso={usoDeHoy}
          onCerrar={irAHoy}
          onEscribir={() => {
            setVista({ nombre: 'texto' })
          }}
          onFoto={aFoto}
        />
      )
    case 'texto':
      return (
        <Texto
          recientes={recientes}
          uso={usoDeHoy}
          onVolver={irAHoy}
          onFoto={() => {
            setVista({ nombre: 'camara' })
          }}
          onAnalizar={(texto) => void analizar({ tipo: 'texto', texto })}
        />
      )
    case 'analizando':
      return <Analizando entrada={vista.entrada} onCancelar={irAHoy} />
    case 'error':
      return (
        <ErrorAnalisis
          codigo={vista.codigo}
          entrada={vista.entrada}
          onReintentar={() => void analizar(vista.entrada)}
          onVolverHoy={irAHoy}
          onEscribir={() => {
            setVista({ nombre: 'texto' })
          }}
        />
      )
    case 'resultado': {
      const { borrador } = vista
      return (
        <Resultado
          borrador={borrador}
          guardando={guardando}
          error={errorGuardado}
          onDescartar={irAHoy}
          onCorregir={() => {
            setVista({ nombre: 'correccion', borrador })
          }}
          onGuardar={() => void guardarComida(borrador)}
          onCambiarMomento={(momento) => {
            setVista({ nombre: 'resultado', borrador: { ...borrador, momento } })
          }}
        />
      )
    }
    case 'correccion': {
      const { borrador } = vista
      return (
        <Correccion
          alimentos={borrador.alimentos}
          guardando={guardando}
          error={errorGuardado}
          onCambiar={(alimentos) => {
            setVista({ nombre: 'correccion', borrador: { ...borrador, alimentos } })
          }}
          onRestablecer={() => {
            setVista({ nombre: 'correccion', borrador: restablecer(borrador) })
          }}
          onVolver={() => {
            setVista({ nombre: 'resultado', borrador })
          }}
          onGuardar={() => void guardarComida(borrador)}
          onEstimar={(descripcion) => pedirAnalisis({ texto: descripcion })}
        />
      )
    }
  }
}
