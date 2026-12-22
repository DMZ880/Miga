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
  type Favorito,
  type Plantilla,
} from './datos/almacen.ts'
import { GestorCopia, observarCambios, type EstadoNube } from './copia/gestor.ts'
import { claveDia } from './datos/fechas.ts'
import { borradorDeAnalisis, comidaDeBorrador, restablecer } from './flujo/borrador.ts'
import { moverComida, type Cuando } from './flujo/cuando.ts'
import type { Borrador, Entrada } from './flujo/tipos.ts'
import { textos } from './i18n/es.ts'
import { aEditable, aGuardar, totales, type AlimentoEditable } from './nutricion/correccion.ts'
import { perfilInicial, type Perfil } from './nutricion/objetivos.ts'
import { Analizando } from './pantallas/Analizando.tsx'
import { Bienvenida } from './pantallas/Bienvenida.tsx'
import { Camara } from './pantallas/Camara.tsx'
import { Correccion } from './pantallas/Correccion.tsx'
import { ErrorAnalisis } from './pantallas/ErrorAnalisis.tsx'
import { DetalleComida } from './pantallas/DetalleComida.tsx'
import { Dia } from './pantallas/Dia.tsx'
import { Favoritos } from './pantallas/Favoritos.tsx'
import { Historial } from './pantallas/Historial.tsx'
import { Hoy } from './pantallas/Hoy.tsx'
import { PantallaPerfil } from './pantallas/Perfil.tsx'
import { Progreso } from './pantallas/Progreso.tsx'
import { Recetas } from './pantallas/Recetas.tsx'
import { Resultado } from './pantallas/Resultado.tsx'
import { Texto } from './pantallas/Texto.tsx'
import { fechaDeClave, lunesDe, sumarDias } from './seguimiento/dias.ts'
import { lugarAlGuardar, lugarDe } from './seguimiento/presentacion.ts'
import {
  desplazarPeriodo,
  periodoDeClave,
  rangoDe,
  ventanaDe,
  type Periodo,
} from './seguimiento/progreso.ts'
import {
  comidaRepetida,
  favoritoDe,
  favoritoDeComida,
  plantillaDe,
  sugerencias,
} from './seguimiento/repetidas.ts'
import { estadoServicios, type Servicios } from './servicios.ts'
import { AvisoEmergente } from './ui/AvisoEmergente.tsx'
import { atenderAtras } from './ui/atras.ts'
import { useVentana } from './datos/ventana.ts'
import { ConfirmarRepetir } from './ui/ConfirmarRepetir.tsx'
import { MenuLateral, type Seccion } from './ui/MenuLateral.tsx'
import { SeccionCopia } from './ui/SeccionCopia.tsx'

/** Cuántas comidas recientes se miran para sugerir las repetidas. */
const COMIDAS_PARA_SUGERIR = 300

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
  | { nombre: 'historial' }
  | { nombre: 'favoritos' }
  | { nombre: 'recetas' }
  | { nombre: 'dia'; dia: string; desde: VueltaDia }
  | { nombre: 'progreso'; periodo: Periodo; inicio: string }
  | { nombre: 'detalle'; comida: Comida; desde: Vuelta }
  | { nombre: 'editar'; comida: Comida; alimentos: AlimentoEditable[]; desde: Vuelta }

/** Adónde vuelve el resumen de un día: al historial o al progreso desde el que se abrió. */
type VueltaDia = { nombre: 'historial' } | { nombre: 'progreso'; periodo: Periodo; inicio: string }

/** Adónde vuelve el detalle de una comida. */
type Vuelta =
  { nombre: 'hoy' } | { nombre: 'historial' } | { nombre: 'dia'; dia: string; desde: VueltaDia }

/** Sección del menú lateral de cada pantalla principal. Llevan la pestaña todas menos Perfil. */
const SECCION_DE_VISTA: Partial<Record<Vista['nombre'], Seccion>> = {
  hoy: 'hoy',
  historial: 'historial',
  progreso: 'progreso',
  favoritos: 'favoritos',
  recetas: 'recetas',
  perfil: 'perfil',
}

/** Lo que hace «Deshacer» en un aviso. */
type Reversion =
  | { tipo: 'borrarComida'; id: string }
  | { tipo: 'restaurarComida'; comida: Comida }
  | { tipo: 'borrarFavorito'; id: string }
  | { tipo: 'restaurarFavorito'; favorito: Favorito }

interface Aviso {
  clave: number
  mensaje: string
  /** Comida recién guardada o repetida: «Hoy» la resalta. */
  comidaNueva?: string
  deshacer?: Reversion
  error?: boolean
}

/**
 * Lee datos del almacén para la pantalla actual. `clave` identifica qué se lee (`null`: nada);
 * `version` cambia tras cada cambio en los datos para volver a leer.
 */
function useCarga<T>(clave: string | null, version: number, cargar: () => Promise<T>) {
  const [estado, setEstado] = useState<{ clave: string; datos: T } | undefined>()
  const leer = useEffectEvent(cargar)
  useEffect(() => {
    if (clave === null) return
    let vigente = true
    leer()
      .then((datos) => {
        if (vigente) setEstado({ clave, datos })
      })
      .catch((error: unknown) => {
        console.error(error)
      })
    return () => {
      vigente = false
    }
  }, [clave, version])
  return estado?.clave === clave ? estado.datos : undefined
}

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
  const [estadoNube, setEstadoNube] = useState<EstadoNube>({ tipo: 'cargando' })
  const [ocupadoCopia, setOcupadoCopia] = useState(false)
  // La copia en la nube se entera de cada cambio porque el almacén avisa al escribir
  const [{ almacen, gestor }] = useState<{ almacen: Almacen; gestor: GestorCopia | null }>(() => {
    const base = crearAlmacen()
    if (!servicios.copia) return { almacen: base, gestor: null }
    const nuevo = new GestorCopia(servicios.copia, base, { alCambiarEstado: setEstadoNube })
    return {
      almacen: observarCambios(base, () => {
        nuevo.marcarCambio()
      }),
      gestor: nuevo,
    }
  })
  const [vista, setVista] = useState<Vista>({ nombre: 'cargando' })
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [fecha, setFecha] = useState(() => new Date())
  const [comidas, setComidas] = useState<Comida[]>([])
  const [uso, setUso] = useState<(UsoDiario & { dia: string }) | undefined>()
  const [recientes, setRecientes] = useState<string[]>([])
  const [favoritos, setFavoritos] = useState<Favorito[]>([])
  const [aviso, setAviso] = useState<Aviso | undefined>()
  /** Comida que se quiere volver a añadir, a la espera de confirmarlo. */
  const [porRepetir, setPorRepetir] = useState<
    { plantilla: Plantilla; error?: string } | undefined
  >()
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState<string | undefined>()
  const [version, setVersion] = useState(0)
  const [lunesHistorial, setLunesHistorial] = useState(() => claveDia(lunesDe(new Date())))
  const analisisEnCurso = useRef<AbortController | null>(null)
  const contadorAvisos = useRef(0)

  const recargarHoy = useCallback(async () => {
    const ahora = new Date()
    setFecha(ahora)
    setComidas(await almacen.comidasDelDia(claveDia(ahora)))
  }, [almacen])

  /** Tras guardar, editar o borrar: vuelve a leer «Hoy» y la pantalla actual. */
  const datosCambiados = useCallback(() => {
    setVersion((v) => v + 1)
    void recargarHoy().catch(console.error)
  }, [recargarHoy])

  const recargarFavoritos = useCallback(async () => {
    setFavoritos(await almacen.leerFavoritos())
  }, [almacen])

  const mostrarAviso = useCallback((nuevo: Omit<Aviso, 'clave'>) => {
    contadorAvisos.current += 1
    setAviso({ ...nuevo, clave: contadorAvisos.current })
  }, [])

  // Historial y Progreso: el periodo que se ve y sus vecinos, para poder deslizar hacia ellos
  const ventana =
    vista.nombre === 'historial'
      ? ventanaDe('semana', lunesHistorial, fecha)
      : vista.nombre === 'progreso'
        ? ventanaDe(vista.periodo, vista.inicio, fecha)
        : null
  const comidasDePeriodo = useVentana(
    ventana
      ? [ventana.actual, ventana.anterior, ventana.siguiente].filter((c) => c !== undefined)
      : [],
    version,
    (clave) => {
      const { rango } = periodoDeClave(clave)
      return almacen.comidasEntre(rango.desde, rango.hasta)
    },
  )
  const diaVisto = vista.nombre === 'dia' ? vista.dia : null
  const comidasDia = useCarga(diaVisto && `dia:${diaVisto}`, version, () =>
    almacen.comidasDelDia(diaVisto ?? ''),
  )
  const comidasParaSugerir = useCarga(
    vista.nombre === 'favoritos' ? 'recientes' : null,
    version,
    () => almacen.comidasRecientes(COMIDAS_PARA_SUGERIR),
  )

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
      almacen.leerFavoritos(),
    ])
      .then(([guardado, usoGuardado, textosRecientes, comidasDeHoy, guardados]) => {
        if (!vigente) return
        setComidas(comidasDeHoy)
        setFavoritos(guardados)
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

  // Copia en la nube: estado al abrir y subida de lo pendiente al pasar a segundo plano
  useEffect(() => {
    if (!gestor) return
    void gestor.iniciar().catch(console.error)
    const escucha = AppNativa.addListener('pause', () => {
      void gestor.subirAhora()
    })
    return () => {
      gestor.detener()
      void escucha.then((e) => e.remove())
    }
  }, [gestor])

  /** Tras recuperar una copia: vuelve a leer todo lo que se muestra. */
  const recargarTodo = useCallback(async () => {
    const [guardado, textosRecientes, guardados] = await Promise.all([
      almacen.leerPerfil(),
      almacen.leerRecientes(),
      almacen.leerFavoritos(),
    ])
    setPerfil(guardado ?? null)
    setRecientes(textosRecientes)
    setFavoritos(guardados)
    setVersion((v) => v + 1)
    await recargarHoy()
    return guardado
  }, [almacen, recargarHoy])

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

  // Lo que queda del límite diario se pregunta al Worker una vez al día (al abrir la app o al
  // pasar la medianoche), para mostrarlo antes del primer análisis. Cada análisis lo actualiza.
  const usoConsultado = useRef<string | null>(null)
  useEffect(() => {
    const dia = claveDia(fecha)
    if (vista.nombre === 'cargando' || usoConsultado.current === dia) return
    usoConsultado.current = dia
    void servicios.consultarUso().then((actual) => {
      if (actual && claveDia(new Date()) === dia) registrarUso(actual)
      // Sin conexión no se sabe: se vuelve a preguntar al cambiar de pantalla
      if (!actual) usoConsultado.current = null
    })
  }, [fecha, vista.nombre, servicios, registrarUso])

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
      mostrarAviso({
        mensaje: textos.hoy.guardadoEn(lugarAlGuardar(comida, new Date())),
        comidaNueva: comida.id,
        deshacer: { tipo: 'borrarComida', id: comida.id },
      })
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

  /**
   * Entra con Google y recupera la copia de esa cuenta (juntándola con lo del móvil).
   * Desde la bienvenida, si la copia trae perfil se va directo a «Hoy».
   */
  const activarCopia = async (desdeBienvenida: boolean) => {
    if (!gestor || ocupadoCopia) return
    setOcupadoCopia(true)
    try {
      const resultado = await gestor.activar()
      if (!resultado.ok) {
        if (resultado.error !== 'cancelado') {
          mostrarAviso({ mensaje: textos.copia.avisos[resultado.error], error: true })
        }
        return
      }
      const guardado = await recargarTodo()
      const a = textos.copia.avisos
      let mensaje: string
      if (resultado.comidasRecuperadas > 0) mensaje = a.recuperada(resultado.comidasRecuperadas)
      else if (resultado.habiaCopia) mensaje = a.recuperadaSinNuevas
      else mensaje = desdeBienvenida ? a.sinCopia : a.activada
      mostrarAviso({ mensaje })
      if (desdeBienvenida) {
        if (guardado) irAHoy()
        else setVista({ nombre: 'perfil', primeraVez: true })
      }
    } catch (error) {
      fallo(error, textos.copia.avisos.otro)
    } finally {
      setOcupadoCopia(false)
    }
  }

  const desconectarCopia = async () => {
    if (!gestor) return
    setOcupadoCopia(true)
    try {
      await gestor.desconectar()
      mostrarAviso({ mensaje: textos.copia.avisos.desconectada })
    } catch (error) {
      fallo(error, textos.copia.avisos.otro)
    } finally {
      setOcupadoCopia(false)
    }
  }

  const borrarCopiaNube = async () => {
    if (!gestor) return
    setOcupadoCopia(true)
    try {
      const borrada = await gestor.borrarNube()
      mostrarAviso(
        borrada
          ? { mensaje: textos.copia.avisos.borrada }
          : { mensaje: textos.copia.avisos.noBorrada, error: true },
      )
    } catch (error) {
      fallo(error, textos.copia.avisos.noBorrada)
    } finally {
      setOcupadoCopia(false)
    }
  }

  const fallo = (error: unknown, mensaje: string = textos.datos.noGuardado) => {
    console.error(error)
    mostrarAviso({ mensaje, error: true })
  }

  const deshacer = async (reversion: Reversion) => {
    try {
      switch (reversion.tipo) {
        case 'borrarComida':
          await almacen.borrarComida(reversion.id)
          break
        case 'restaurarComida': {
          const { comida } = reversion
          await almacen.guardarComida(comida)
          // Si se está viendo esa comida, se ve como ha vuelto a quedar
          setVista((actual) =>
            actual.nombre === 'detalle' && actual.comida.id === comida.id
              ? { ...actual, comida }
              : actual,
          )
          break
        }
        case 'borrarFavorito':
          await almacen.borrarFavorito(reversion.id)
          break
        case 'restaurarFavorito':
          await almacen.guardarFavorito(reversion.favorito)
          break
      }
    } catch (error) {
      fallo(error)
    } finally {
      datosCambiados()
      await recargarFavoritos().catch(console.error)
    }
  }

  /** Pide confirmar qué se añade y cuándo se comió (favorita, repetida o del historial). */
  const pedirRepetir = (plantilla: Plantilla) => {
    setPorRepetir({ plantilla })
  }

  /** Vuelve a añadir una comida ya confirmada, sin analizar. */
  const repetir = async (plantilla: Plantilla, cuando: Cuando) => {
    if (guardando) return
    setGuardando(true)
    const comida = comidaRepetida(plantilla, crypto.randomUUID(), cuando)
    try {
      await almacen.guardarComida(comida)
      setPorRepetir(undefined)
      mostrarAviso({
        mensaje: textos.avisos.anadidoA(lugarAlGuardar(comida, new Date())),
        comidaNueva: comida.id,
        deshacer: { tipo: 'borrarComida', id: comida.id },
      })
      irAHoy()
    } catch (error) {
      console.error(error)
      setPorRepetir({ plantilla, error: textos.datos.noGuardado })
    } finally {
      setGuardando(false)
    }
  }

  const alternarFavorito = async (plantilla: Plantilla) => {
    if (guardando) return
    setGuardando(true)
    const existente = favoritoDeComida(plantilla, favoritos)
    try {
      if (existente) {
        await Promise.all(
          favoritos
            .filter((f) => f.firma === existente.firma)
            .map((f) => almacen.borrarFavorito(f.id)),
        )
        mostrarAviso({
          mensaje: textos.avisos.quitadoFavorito,
          deshacer: { tipo: 'restaurarFavorito', favorito: existente },
        })
      } else {
        const favorito = favoritoDe(plantilla, { id: crypto.randomUUID(), fecha: new Date() })
        await almacen.guardarFavorito(favorito)
        mostrarAviso({
          mensaje: textos.avisos.favorito,
          deshacer: { tipo: 'borrarFavorito', id: favorito.id },
        })
      }
      await recargarFavoritos()
      setVersion((v) => v + 1)
    } catch (error) {
      fallo(error)
    } finally {
      setGuardando(false)
    }
  }

  const volverA = (desde: Vuelta) => {
    setErrorGuardado(undefined)
    if (desde.nombre === 'hoy') irAHoy()
    else setVista(desde)
  }

  const volverDeDia = (dia: string, desde: VueltaDia) => {
    if (desde.nombre === 'historial') {
      // El historial se queda en la semana del día que se estaba viendo
      setLunesHistorial(claveDia(lunesDe(fechaDeClave(dia))))
    }
    setVista(desde)
  }

  const abrirProgreso = (periodo: Periodo, fechaDelPeriodo: Date) => {
    setVista({ nombre: 'progreso', periodo, inicio: rangoDe(periodo, fechaDelPeriodo).desde })
  }

  const abrirComida = (comida: Comida, desde: Vuelta) => {
    setErrorGuardado(undefined)
    setVista({ nombre: 'detalle', comida, desde })
  }

  /** Cambia el día, la hora o el tipo de una comida guardada. */
  const cambiarCuando = async (comida: Comida, cuando: Cuando, desde: Vuelta) => {
    const cambiada = moverComida(comida, cuando)
    setGuardando(true)
    setErrorGuardado(undefined)
    try {
      await almacen.guardarComida(cambiada)
      setVista({ nombre: 'detalle', comida: cambiada, desde })
      mostrarAviso({
        mensaje:
          cambiada.dia === comida.dia
            ? textos.avisos.cambios
            : textos.avisos.movidaA(lugarDe(cambiada, new Date())),
        deshacer: { tipo: 'restaurarComida', comida },
      })
      datosCambiados()
    } catch (error) {
      console.error(error)
      setErrorGuardado(textos.datos.noGuardado)
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (comida: Comida, desde: Vuelta) => {
    setGuardando(true)
    setErrorGuardado(undefined)
    try {
      await almacen.borrarComida(comida.id)
      mostrarAviso({
        mensaje: textos.avisos.eliminada,
        deshacer: { tipo: 'restaurarComida', comida },
      })
      volverA(desde)
      datosCambiados()
    } catch (error) {
      console.error(error)
      setErrorGuardado(textos.datos.noBorrado)
    } finally {
      setGuardando(false)
    }
  }

  const guardarEdicion = async (
    comida: Comida,
    alimentos: readonly AlimentoEditable[],
    desde: Vuelta,
  ) => {
    setGuardando(true)
    setErrorGuardado(undefined)
    const editada: Comida = {
      ...comida,
      alimentos: alimentos.map(aGuardar),
      total: totales(alimentos),
    }
    try {
      await almacen.guardarComida(editada)
      // Si es favorita, el favorito pasa a tener la corrección
      const favorito = favoritoDeComida(comida, favoritos)
      if (favorito) {
        await almacen.guardarFavorito({ ...favorito, ...plantillaDe(editada) })
        await recargarFavoritos()
      }
      setVista({ nombre: 'detalle', comida: editada, desde })
      mostrarAviso({
        mensaje: textos.avisos.cambios,
        deshacer: { tipo: 'restaurarComida', comida },
      })
      datosCambiados()
    } catch (error) {
      console.error(error)
      setErrorGuardado(textos.datos.noGuardado)
    } finally {
      setGuardando(false)
    }
  }

  const editar = (comida: Comida, desde: Vuelta) => {
    setErrorGuardado(undefined)
    setVista({
      nombre: 'editar',
      comida,
      alimentos: comida.alimentos.map((a) => aEditable(a, a.manual)),
      desde,
    })
  }

  const irA = (seccion: Seccion) => {
    setErrorGuardado(undefined)
    switch (seccion) {
      case 'hoy':
        irAHoy()
        return
      case 'historial':
        setLunesHistorial(claveDia(lunesDe(new Date())))
        setVista({ nombre: 'historial' })
        datosCambiados()
        return
      case 'progreso':
        abrirProgreso('semana', new Date())
        return
      case 'favoritos':
        setVista({ nombre: 'favoritos' })
        datosCambiados()
        return
      case 'recetas':
        setVista({ nombre: 'recetas' })
        return
      case 'perfil':
        setVista({ nombre: 'perfil', primeraVez: false })
        return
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
      case 'historial':
      case 'favoritos':
      case 'recetas':
        irAHoy()
        return
      case 'dia':
        volverDeDia(vista.dia, vista.desde)
        return
      case 'progreso':
        setVista({ nombre: 'historial' })
        return
      case 'detalle':
        volverA(vista.desde)
        return
      case 'editar':
        setVista({ nombre: 'detalle', comida: vista.comida, desde: vista.desde })
        return
      default:
        void AppNativa.exitApp()
    }
  }
  const alPulsarAtras = useEffectEvent(volver)
  useEffect(() => {
    const escucha = AppNativa.addListener('backButton', () => {
      // Si el menú lateral está abierto, «atrás» solo lo cierra
      if (atenderAtras()) return
      alPulsarAtras()
    })
    return () => {
      void escucha.then((e) => e.remove())
    }
  }, [])

  // La app puede volver al día siguiente sin haberse cerrado: «Hoy» pasa a ser el día nuevo
  const alVolver = useEffectEvent(() => {
    if (claveDia(new Date()) !== claveDia(fecha)) datosCambiados()
  })
  useEffect(() => {
    const escucha = AppNativa.addListener('resume', () => {
      alVolver()
    })
    return () => {
      void escucha.then((e) => e.remove())
    }
  }, [])

  const usoDeHoy = uso?.dia === claveDia(fecha) ? uso : undefined
  const reversion = aviso?.deshacer
  const nodoAviso = aviso && (
    <AvisoEmergente
      key={aviso.clave}
      mensaje={aviso.mensaje}
      icono={aviso.error ? 'info' : 'hecho'}
      {...(reversion
        ? {
            accion: {
              texto: textos.avisos.deshacer,
              onPulsar: () => void deshacer(reversion),
            },
          }
        : {})}
      onCerrar={() => {
        setAviso(undefined)
      }}
    />
  )
  const aFoto = (foto: FotoPreparada) => void analizar({ tipo: 'foto', foto })

  const pintarVista = () => {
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
            ocupado={ocupadoCopia}
            aviso={nodoAviso}
            onRecuperar={gestor ? () => void activarCopia(true) : undefined}
            onEmpezar={() => {
              setVista({ nombre: 'perfil', primeraVez: true })
            }}
          />
        )
      case 'perfil':
        return (
          <PantallaPerfil
            // Si al activar la copia llega otro perfil, el formulario empieza con él
            key={JSON.stringify(perfil)}
            perfil={perfil ?? perfilInicial()}
            primeraVez={vista.primeraVez}
            guardando={guardando}
            error={errorGuardado}
            aviso={nodoAviso}
            copia={
              gestor && (
                <SeccionCopia
                  estado={estadoNube}
                  ocupado={ocupadoCopia}
                  ahora={new Date()}
                  onActivar={() => void activarCopia(false)}
                  onCopiarAhora={() => void gestor.subirAhora()}
                  onDesconectar={() => void desconectarCopia()}
                  onBorrar={() => void borrarCopiaNube()}
                />
              )
            }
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
            comidaNueva={aviso?.comidaNueva}
            aviso={nodoAviso}
            onAnadir={() => {
              setVista({ nombre: 'camara' })
            }}
            onEscribir={() => {
              setVista({ nombre: 'texto' })
            }}
            onPerfil={() => {
              setVista({ nombre: 'perfil', primeraVez: false })
            }}
            onAbrir={(comida) => {
              abrirComida(comida, { nombre: 'hoy' })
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
            favoritos={favoritos}
            onAnadirFavorito={pedirRepetir}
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
            onCambiarCuando={(cuando) => {
              setVista({ nombre: 'resultado', borrador: { ...borrador, ...cuando } })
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
      case 'historial':
        return (
          <Historial
            hoy={fecha}
            ventana={ventana ?? ventanaDe('semana', lunesHistorial, fecha)}
            comidasDe={comidasDePeriodo}
            perfil={perfil ?? perfilInicial()}
            aviso={nodoAviso}
            onSemana={(desplazamiento) => {
              setLunesHistorial(
                claveDia(sumarDias(fechaDeClave(lunesHistorial), desplazamiento * 7)),
              )
            }}
            onVerDia={(dia) => {
              setVista({ nombre: 'dia', dia, desde: { nombre: 'historial' } })
            }}
            onProgreso={() => {
              abrirProgreso('semana', fechaDeClave(lunesHistorial))
            }}
            onAbrir={(comida) => {
              abrirComida(comida, { nombre: 'historial' })
            }}
            onRepetir={pedirRepetir}
          />
        )
      case 'dia': {
        const { dia, desde } = vista
        return (
          <Dia
            dia={dia}
            hoy={fecha}
            comidas={comidasDia}
            perfil={perfil ?? perfilInicial()}
            aviso={nodoAviso}
            etiquetaVolver={
              desde.nombre === 'progreso' ? textos.dia.volverProgreso : textos.dia.volver
            }
            onVolver={() => {
              volverDeDia(dia, desde)
            }}
            onCambiarDia={(desplazamiento) => {
              setVista({
                nombre: 'dia',
                dia: claveDia(sumarDias(fechaDeClave(dia), desplazamiento)),
                desde,
              })
            }}
            onAbrir={(comida) => {
              abrirComida(comida, { nombre: 'dia', dia, desde })
            }}
            onRepetir={pedirRepetir}
          />
        )
      }
      case 'progreso': {
        const { periodo, inicio } = vista
        const rango = rangoDe(periodo, fechaDeClave(inicio))
        return (
          <Progreso
            periodo={periodo}
            ventana={ventana ?? ventanaDe(periodo, inicio, fecha)}
            hoy={fecha}
            comidasDe={comidasDePeriodo}
            perfil={perfil ?? perfilInicial()}
            aviso={nodoAviso}
            onVolver={() => {
              setVista({ nombre: 'historial' })
            }}
            onPeriodo={(nuevo) => {
              // Al cambiar de semana a mes (o al revés) se queda en el periodo que contiene
              // el día de hoy si se estaba viendo el actual, o el inicio del que se veía
              const referencia = rango.hasta >= claveDia(fecha) ? fecha : fechaDeClave(inicio)
              abrirProgreso(nuevo, referencia)
            }}
            onDesplazar={(desplazamiento) => {
              abrirProgreso(periodo, desplazarPeriodo(periodo, rango.desde, desplazamiento))
            }}
            onVerDia={(dia) => {
              setVista({ nombre: 'dia', dia, desde: { nombre: 'progreso', periodo, inicio } })
            }}
          />
        )
      }
      case 'favoritos':
        return (
          <Favoritos
            favoritos={favoritos}
            sugerencias={comidasParaSugerir && sugerencias(comidasParaSugerir, favoritos)}
            ocupado={guardando}
            aviso={nodoAviso}
            onAnadir={pedirRepetir}
            onQuitarFavorito={(favorito) => void alternarFavorito(favorito)}
            onMarcarFavorito={(plantilla) => void alternarFavorito(plantilla)}
          />
        )
      case 'recetas':
        return <Recetas perfil={perfil ?? perfilInicial()} aviso={nodoAviso} />
      case 'detalle': {
        const { comida, desde } = vista
        return (
          <DetalleComida
            comida={comida}
            favorita={favoritoDeComida(comida, favoritos) !== undefined}
            ocupado={guardando}
            error={errorGuardado}
            aviso={nodoAviso}
            onVolver={() => {
              volverA(desde)
            }}
            onCambiarCuando={(cuando) => void cambiarCuando(comida, cuando, desde)}
            onFavorita={() => void alternarFavorito(comida)}
            onEliminar={() => void eliminar(comida, desde)}
            onCorregir={() => {
              editar(comida, desde)
            }}
            onRepetir={() => {
              pedirRepetir(comida)
            }}
          />
        )
      }
      case 'editar': {
        const { comida, desde } = vista
        return (
          <Correccion
            alimentos={vista.alimentos}
            guardando={guardando}
            error={errorGuardado}
            onCambiar={(alimentos) => {
              setVista({ ...vista, alimentos })
            }}
            onRestablecer={() => {
              editar(comida, desde)
            }}
            onVolver={() => {
              setVista({ nombre: 'detalle', comida, desde })
            }}
            onGuardar={() => void guardarEdicion(comida, vista.alimentos, desde)}
            onEstimar={(descripcion) => pedirAnalisis({ texto: descripcion })}
          />
        )
      }
    }
  }

  return (
    <>
      <MenuLateral
        activa={SECCION_DE_VISTA[vista.nombre]}
        conPestana={vista.nombre !== 'perfil' && vista.nombre in SECCION_DE_VISTA}
        onIr={irA}
      />
      {pintarVista()}
      {porRepetir && (
        <ConfirmarRepetir
          plantilla={porRepetir.plantilla}
          ocupado={guardando}
          error={porRepetir.error}
          onCancelar={() => {
            setPorRepetir(undefined)
          }}
          onAnadir={(cuando) => void repetir(porRepetir.plantilla, cuando)}
        />
      )}
    </>
  )
}
