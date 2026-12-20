// Datos locales de la app en IndexedDB (no en localStorage): perfil, comidas y uso del día.
// Sobreviven a cerrar la app; la copia en la nube llega en la Fase 4.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  Alimento,
  Confianza,
  Nutrientes,
  UsoDiario,
} from '../../worker/src/analisis/contrato.ts'
import type { Momento } from '../nutricion/momentos.ts'
import type { Perfil } from '../nutricion/objetivos.ts'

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
  /** Cuándo se guardó (ISO 8601). */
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

interface Ajustes {
  perfil: Perfil
  uso: UsoGuardado
  recientes: string[]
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
  /** Las últimas comidas guardadas, la más reciente primero. */
  comidasRecientes(limite: number): Promise<Comida[]>
  /** Favoritos, el más reciente primero. */
  leerFavoritos(): Promise<Favorito[]>
  guardarFavorito(favorito: Favorito): Promise<void>
  borrarFavorito(id: string): Promise<void>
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
      return (await (await bd).get('ajustes', 'perfil')) as Perfil | undefined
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
