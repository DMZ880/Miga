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
const VERSION_BD = 1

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
  comidas: { key: string; value: Comida; indexes: { dia: string } }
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
  cerrar(): void
}

function abrir(nombre: string): Promise<IDBPDatabase<EsquemaMiga>> {
  return openDB<EsquemaMiga>(nombre, VERSION_BD, {
    upgrade(bd, versionAnterior) {
      if (versionAnterior < 1) {
        bd.createObjectStore('ajustes')
        bd.createObjectStore('comidas', { keyPath: 'id' }).createIndex('dia', 'dia')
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
