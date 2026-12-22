// Qué se copia en la nube y cómo se junta con lo que ya hay en el móvil.
import { NIVELES_CONFIANZA } from '../../worker/src/analisis/contrato.ts'
import { MAX_RECIENTES, type Comida, type DatosLocales, type Favorito } from '../datos/almacen.ts'
import { MOMENTOS } from '../nutricion/momentos.ts'
import { datosValidos, normalizarPerfil, OBJETIVOS, type Perfil } from '../nutricion/objetivos.ts'

/** Versión del formato. Si cambia, `leerCopia` tiene que seguir entendiendo las anteriores. */
export const VERSION_COPIA = 1

export type { DatosLocales }

/** Lo que se sube. Las fotos (miniaturas) no salen del móvil. */
export interface DatosCopia {
  version: typeof VERSION_COPIA
  /** Cuándo se preparó (ISO 8601). */
  creada: string
  perfil: Perfil | null
  comidas: Comida[]
  favoritos: Favorito[]
  recientes: string[]
}

function sinMiniatura<T extends { miniatura?: string }>(elemento: T): T {
  const copia = { ...elemento }
  delete copia.miniatura
  return copia
}

export function prepararCopia(local: DatosLocales, ahora: Date): DatosCopia {
  return {
    version: VERSION_COPIA,
    creada: ahora.toISOString(),
    perfil: local.perfil ?? null,
    comidas: local.comidas.map(sinMiniatura),
    favoritos: local.favoritos.map(sinMiniatura),
    recientes: local.recientes,
  }
}

type Objeto = Record<string, unknown>

const esObjeto = (v: unknown): v is Objeto =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const esTexto = (v: unknown): v is string => typeof v === 'string'
const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const DIA = /^\d{4}-\d{2}-\d{2}$/
const NUTRIENTES = ['kcal', 'proteinas', 'carbohidratos', 'grasas', 'fibra', 'azucares'] as const

function esNutrientes(v: unknown): boolean {
  return esObjeto(v) && NUTRIENTES.every((n) => esNumero(v[n]))
}

function esAlimento(v: unknown): boolean {
  return esObjeto(v) && esTexto(v.nombre) && esNumero(v.gramos) && esNutrientes(v)
}

/** Lo común a una comida y a un favorito. */
function esPlantilla(v: Objeto): boolean {
  return (
    esTexto(v.plato) &&
    Array.isArray(v.alimentos) &&
    v.alimentos.every(esAlimento) &&
    esNutrientes(v.total) &&
    (NIVELES_CONFIANZA as readonly unknown[]).includes(v.confianza) &&
    (v.origen === 'foto' || v.origen === 'texto')
  )
}

function esComida(v: unknown): v is Comida {
  return (
    esObjeto(v) &&
    esTexto(v.id) &&
    esTexto(v.creada) &&
    esTexto(v.dia) &&
    DIA.test(v.dia) &&
    (MOMENTOS as readonly unknown[]).includes(v.momento) &&
    esPlantilla(v)
  )
}

function esFavorito(v: unknown): v is Favorito {
  return esObjeto(v) && esTexto(v.id) && esTexto(v.creado) && esTexto(v.firma) && esPlantilla(v)
}

function esPerfil(v: unknown): v is Perfil {
  return (
    esObjeto(v) &&
    (OBJETIVOS as readonly unknown[]).includes(v.objetivo) &&
    (v.kcalObjetivo === undefined || esNumero(v.kcalObjetivo)) &&
    (v.proteinaObjetivo === undefined || esNumero(v.proteinaObjetivo))
  )
}

/**
 * Comprueba una copia bajada de la nube. Lo que no tenga la forma esperada se descarta
 * elemento a elemento (una comida rara no impide recuperar las demás). `null` si no es
 * una copia de Miga que esta versión entienda.
 */
export function leerCopia(valor: unknown): DatosCopia | null {
  if (!esObjeto(valor) || valor.version !== VERSION_COPIA) return null
  const lista = (v: unknown): unknown[] => (Array.isArray(v) ? (v as unknown[]) : [])
  return {
    version: VERSION_COPIA,
    creada: esTexto(valor.creada) ? valor.creada : '',
    perfil: esPerfil(valor.perfil) ? valor.perfil : null,
    comidas: lista(valor.comidas).filter(esComida),
    favoritos: lista(valor.favoritos).filter(esFavorito),
    recientes: lista(valor.recientes).filter(esTexto),
  }
}

export interface Fusion {
  datos: DatosLocales
  /** Comidas de la copia que no estaban en el móvil. */
  comidasNuevas: number
}

/** Con todos los datos corporales o con una situación especial: no le falta nada por rellenar. */
function estaCompleto({ datos, situaciones = [] }: Perfil): boolean {
  return situaciones.length > 0 || datosValidos(datos)
}

/**
 * Gana el perfil del móvil, salvo que esté a medias y el de la copia no: tras reinstalar se
 * puede pasar la bienvenida sin rellenar nada y activar la copia después, y ese perfil vacío
 * no debe borrar el bueno. El apodo del móvil se conserva.
 */
function elegirPerfil(local: Perfil | undefined, nube: Perfil | null): Perfil | undefined {
  if (!local) return nube ?? undefined
  if (!nube || estaCompleto(normalizarPerfil(local))) return local
  const deLaNube = normalizarPerfil(nube)
  if (!estaCompleto(deLaNube)) return local
  return { ...deLaNube, ...(local.apodo ? { apodo: local.apodo } : {}) }
}

/**
 * Junta la copia con lo que ya hay en el móvil sin perder nada: se quedan todas las
 * comidas y favoritos de los dos lados. Si algo está en los dos, gana el del móvil
 * (puede tener la miniatura). Con el perfil, igual, salvo que el del móvil esté a medias.
 */
export function fusionar(local: DatosLocales, nube: DatosCopia): Fusion {
  const idsComidas = new Set(local.comidas.map((c) => c.id))
  const nuevas = nube.comidas.filter((c) => !idsComidas.has(c.id))
  const idsFavoritos = new Set(local.favoritos.map((f) => f.id))
  const firmas = new Set(local.favoritos.map((f) => f.firma))
  const favoritosNuevos = nube.favoritos.filter(
    (f) => !idsFavoritos.has(f.id) && !firmas.has(f.firma),
  )
  const recientes: string[] = []
  for (const texto of [...local.recientes, ...nube.recientes]) {
    const clave = texto.toLocaleLowerCase('es-ES')
    if (!recientes.some((r) => r.toLocaleLowerCase('es-ES') === clave)) recientes.push(texto)
  }
  return {
    datos: {
      perfil: elegirPerfil(local.perfil, nube.perfil),
      comidas: [...local.comidas, ...nuevas],
      favoritos: [...local.favoritos, ...favoritosNuevos],
      recientes: recientes.slice(0, MAX_RECIENTES),
    },
    comidasNuevas: nuevas.length,
  }
}
