// Datos locales de la app en IndexedDB (no en localStorage): perfil, comidas y uso del día.
// Sobreviven a cerrar la app; con la copia en la nube (Fase 4) se pueden recuperar en otro móvil.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  Alimento,
  Confianza,
  Nutrientes,
  UsoDiario,
} from '../../worker/src/analisis/contrato.ts'
import type { Momento } from '../nutricion/momentos.ts'
import { normalizarPerfil, type Perfil } from '../nutricion/objetivos.ts'

export const NOMBRE_BD = 'miga'
/**
 * Versiones del esquema:
 * 1. Fase 2: `ajustes` y `comidas` (índice `dia`).
 * 2. Fase 3: almacén `favoritos` e índice `creada` en `comidas` (comidas recientes y repetidas).
 *    No toca los datos guardados.
 */
export const VERSION_BD = 2

export interface AlimentoGuardado extends Alimento {
  manual: boolean
}

export interface Comida {
  id: string
  /** Cuándo se comió (ISO 8601): se propone el momento de guardarla y se puede cambiar. */
  creada: string
  /** Día local `AAAA-MM-DD` al que pertenece. */
  dia: string
  momento: Momento
  plato: string
  alimentos: AlimentoGuardado[]
  total: Nutrientes
  confianza: Confianza
  origen: 'foto' | 'texto'
  /** Miniatura JPEG en data URL (unos pocos KB). La foto original no se guarda. */
  miniatura?: string
}

/** Lo que se copia de una comida para repetirla o guardarla como favorita. */
export type Plantilla = Pick<
  Comida,
  'plato' | 'alimentos' | 'total' | 'confianza' | 'origen' | 'miniatura'
>

/** Comida guardada para volver a añadirla con un toque, sin gastar un análisis. */
export interface Favorito extends Plantilla {
  id: string
  /** Cuándo se marcó como favorita (ISO 8601). */
  creado: string
  /** Plato normalizado (src/seguimiento/repetidas.ts) para reconocer la misma comida. */
  firma: string
}

/** Último uso conocido del límite diario (lo devuelve cada análisis). */
export interface UsoGuardado extends UsoDiario {
  dia: string
}

/** Cómo va la copia en la nube de este móvil. */
export interface EstadoCopia {
  /** Última copia subida (ISO 8601). */
  ultima?: string | undefined
  /** Hay cambios que aún no se han subido. */
  pendiente: boolean
}

/** Todo lo que la app guarda y merece la pena recuperar (sin el uso del día). */
export interface DatosLocales {
  perfil: Perfil | undefined
  comidas: Comida[]
  favoritos: Favorito[]
  recientes: string[]
}

interface Ajustes {
  perfil: Perfil
  uso: UsoGuardado
  recientes: string[]
  copia: EstadoCopia
}

/** Cuántas descripciones escritas recientes se recuerdan. */
export const MAX_RECIENTES = 6

interface EsquemaMiga extends DBSchema {
  ajustes: { key: keyof Ajustes; value: Ajustes[keyof Ajustes] }
  comidas: { key: string; value: Comida; indexes: { dia: string; creada: string } }
  favoritos: { key: string; value: Favorito }
}

export interface Almacen {
  leerPerfil(): Promise<Perfil | undefined>
  guardarPerfil(perfil: Perfil): Promise<void>
  leerUso(): Promise<UsoGuardado | undefined>
  guardarUso(uso: UsoGuardado): Promise<void>
  /** Últimas descripciones escritas, la más reciente primero. */
  leerRecientes(): Promise<string[]>
  guardarReciente(texto: string): Promise<void>
  guardarComida(comida: Comida): Promise<void>
  borrarComida(id: string): Promise<void>
  /** Comidas de un día, de la más antigua a la más reciente. */
  comidasDelDia(dia: string): Promise<Comida[]>
  /** Comidas entre dos días (`AAAA-MM-DD`, ambos incluidos), de la más antigua a la más reciente. */
  comidasEntre(desde: string, hasta: string): Promise<Comida[]>
  /** Las últimas comidas, la más reciente primero. */
  comidasRecientes(limite: number): Promise<Comida[]>
  /** Favoritos, el más reciente primero. */
  leerFavoritos(): Promise<Favorito[]>
  guardarFavorito(favorito: Favorito): Promise<void>
  borrarFavorito(id: string): Promise<void>
  /** Todo lo que se copia en la nube. */
  volcar(): Promise<DatosLocales>
  /** Sustituye perfil, comidas, favoritos y recientes en una sola transacción. */
  reemplazar(datos: DatosLocales): Promise<void>
  leerEstadoCopia(): Promise<EstadoCopia>
  guardarEstadoCopia(estado: EstadoCopia): Promise<void>
  cerrar(): void
}

function abrir(nombre: string): Promise<IDBPDatabase<EsquemaMiga>> {
  return openDB<EsquemaMiga>(nombre, VERSION_BD, {
    upgrade(bd, versionAnterior, _versionNueva, tx) {
      if (versionAnterior < 1) {
        bd.createObjectStore('ajustes')
        bd.createObjectStore('comidas', { keyPath: 'id' }).createIndex('dia', 'dia')
      }
      if (versionAnterior < 2) {
        // Migración de la Fase 2: las comidas que ya hay se quedan y entran en el índice nuevo
        tx.objectStore('comidas').createIndex('creada', 'creada')
        bd.createObjectStore('favoritos', { keyPath: 'id' })
      }
    },
  })
}

export function crearAlmacen(nombre = NOMBRE_BD): Almacen {
  const bd = abrir(nombre)
  return {
    async leerPerfil() {
      const perfil = (await (await bd).get('ajustes', 'perfil')) as Perfil | undefined
      return perfil && normalizarPerfil(perfil)
    },
    async guardarPerfil(perfil) {
      await (await bd).put('ajustes', perfil, 'perfil')
    },
    async leerUso() {
      return (await (await bd).get('ajustes', 'uso')) as UsoGuardado | undefined
    },
    async guardarUso(uso) {
      await (await bd).put('ajustes', uso, 'uso')
    },
    async leerRecientes() {
      return ((await (await bd).get('ajustes', 'recientes')) as string[] | undefined) ?? []
    },
    async guardarReciente(texto) {
      const conexion = await bd
      const tx = conexion.transaction('ajustes', 'readwrite')
      const anteriores = ((await tx.store.get('recientes')) as string[] | undefined) ?? []
      const limpio = texto.replace(/\s+/g, ' ').trim()
      const clave = limpio.toLocaleLowerCase('es-ES')
      const recientes = [
        limpio,
        ...anteriores.filter((t) => t.toLocaleLowerCase('es-ES') !== clave),
      ].slice(0, MAX_RECIENTES)
      await tx.store.put(recientes, 'recientes')
      await tx.done
    },
    async guardarComida(comida) {
      await (await bd).put('comidas', comida)
    },
    async borrarComida(id) {
      await (await bd).delete('comidas', id)
    },
    async comidasDelDia(dia) {
      const comidas = await (await bd).getAllFromIndex('comidas', 'dia', dia)
      return comidas.sort((a, b) => a.creada.localeCompare(b.creada))
    },
    async comidasEntre(desde, hasta) {
      const comidas = await (
        await bd
      ).getAllFromIndex('comidas', 'dia', IDBKeyRange.bound(desde, hasta))
      return comidas.sort((a, b) => a.creada.localeCompare(b.creada))
    },
    async comidasRecientes(limite) {
      const comidas: Comida[] = []
      let cursor = await (
        await bd
      )
        .transaction('comidas')
        .store.index('creada')
        .openCursor(null, 'prev')
      while (cursor && comidas.length < limite) {
        comidas.push(cursor.value)
        cursor = await cursor.continue()
      }
      return comidas
    },
    async leerFavoritos() {
      const favoritos = await (await bd).getAll('favoritos')
      return favoritos.sort((a, b) => b.creado.localeCompare(a.creado))
    },
    async guardarFavorito(favorito) {
      await (await bd).put('favoritos', favorito)
    },
    async borrarFavorito(id) {
      await (await bd).delete('favoritos', id)
    },
    async volcar() {
      const tx = (await bd).transaction(['ajustes', 'comidas', 'favoritos'])
      const [perfil, recientes, comidas, favoritos] = await Promise.all([
        tx.objectStore('ajustes').get('perfil') as Promise<Perfil | undefined>,
        tx.objectStore('ajustes').get('recientes') as Promise<string[] | undefined>,
        tx.objectStore('comidas').getAll(),
        tx.objectStore('favoritos').getAll(),
      ])
      await tx.done
      return { perfil, comidas, favoritos, recientes: recientes ?? [] }
    },
    async reemplazar({ perfil, comidas, favoritos, recientes }) {
      const tx = (await bd).transaction(['ajustes', 'comidas', 'favoritos'], 'readwrite')
      const ajustes = tx.objectStore('ajustes')
      const almacenComidas = tx.objectStore('comidas')
      const almacenFavoritos = tx.objectStore('favoritos')
      await Promise.all([
        perfil ? ajustes.put(perfil, 'perfil') : ajustes.delete('perfil'),
        ajustes.put(recientes, 'recientes'),
        almacenComidas.clear(),
        almacenFavoritos.clear(),
      ])
      await Promise.all([
        ...comidas.map((c) => almacenComidas.put(c)),
        ...favoritos.map((f) => almacenFavoritos.put(f)),
      ])
      await tx.done
    },
    async leerEstadoCopia() {
      const estado = (await (await bd).get('ajustes', 'copia')) as EstadoCopia | undefined
      return estado ?? { pendiente: false }
    },
    async guardarEstadoCopia(estado) {
      await (await bd).put('ajustes', estado, 'copia')
    },
    cerrar() {
      void bd.then((conexion) => {
        conexion.close()
      })
    },
  }
}

/** Pide al navegador que no borre los datos si falta espacio (en Android suele concederlo). */
export async function pedirAlmacenamientoPersistente(): Promise<void> {
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist()
  } catch {
    // Sin la API (o denegado): IndexedDB sigue funcionando igual
  }
}
