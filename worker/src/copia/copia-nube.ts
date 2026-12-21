import type { BaseDatosTransaccional } from '../limite/limite-diario.ts'

/** Tamaño máximo de una copia (JSON en UTF-8). Sin fotos, da para años de comidas. */
export const COPIA_MAX_BYTES = 8 * 1024 * 1024

/**
 * Caracteres por trozo. Una fila de D1 admite 2 MB; con 500 000 caracteres no se pasa
 * aunque todos ocupen 3 bytes en UTF-8.
 */
export const CARACTERES_POR_PARTE = 500_000

export interface CopiaGuardada {
  /** El JSON tal y como lo mandó la app. */
  datos: string
  /** Cuándo se guardó (ISO 8601). */
  actualizada: string
  bytes: number
}

/** Parte un texto en trozos de `tamano` caracteres sin cortar un par sustituto UTF-16. */
export function partir(texto: string, tamano: number): string[] {
  const partes: string[] = []
  let inicio = 0
  while (inicio < texto.length) {
    let fin = Math.min(texto.length, inicio + tamano)
    const codigo = texto.charCodeAt(fin - 1)
    if (fin < texto.length && codigo >= 0xd800 && codigo <= 0xdbff) fin -= 1
    partes.push(texto.slice(inicio, fin))
    inicio = fin
  }
  return partes
}

/**
 * Una copia por usuario en D1. Guardarla sustituye la anterior en una sola transacción:
 * nunca queda una copia a medias.
 */
export class CopiaNube {
  private readonly bd: BaseDatosTransaccional
  private readonly caracteresPorParte: number

  constructor(bd: BaseDatosTransaccional, caracteresPorParte = CARACTERES_POR_PARTE) {
    this.bd = bd
    this.caracteresPorParte = caracteresPorParte
  }

  async guardar(uid: string, datos: string, ahora: Date): Promise<CopiaGuardada> {
    const partes = partir(datos, this.caracteresPorParte)
    const bytes = new TextEncoder().encode(datos).length
    const actualizada = ahora.toISOString()
    await this.bd.batch([
      this.bd.prepare('DELETE FROM copias_partes WHERE uid = ?1').bind(uid),
      ...partes.map((trozo, i) =>
        this.bd
          .prepare('INSERT INTO copias_partes (uid, parte, datos) VALUES (?1, ?2, ?3)')
          .bind(uid, i, trozo),
      ),
      this.bd
        .prepare(
          `INSERT INTO copias (uid, actualizada, partes, bytes) VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT (uid) DO UPDATE SET actualizada = ?2, partes = ?3, bytes = ?4`,
        )
        .bind(uid, actualizada, partes.length, bytes),
    ])
    return { datos, actualizada, bytes }
  }

  async leer(uid: string): Promise<CopiaGuardada | null> {
    const cabecera = await this.bd
      .prepare('SELECT actualizada, partes, bytes FROM copias WHERE uid = ?1')
      .bind(uid)
      .first<{ actualizada: string; partes: number; bytes: number }>()
    if (!cabecera) return null
    const { results } = await this.bd
      .prepare('SELECT datos FROM copias_partes WHERE uid = ?1 ORDER BY parte')
      .bind(uid)
      .all<{ datos: string }>()
    if (results.length !== cabecera.partes) {
      throw new Error(`Copia incompleta: ${String(results.length)} de ${String(cabecera.partes)}`)
    }
    return {
      datos: results.map((fila) => fila.datos).join(''),
      actualizada: cabecera.actualizada,
      bytes: cabecera.bytes,
    }
  }

  async borrar(uid: string): Promise<void> {
    await this.bd.batch([
      this.bd.prepare('DELETE FROM copias_partes WHERE uid = ?1').bind(uid),
      this.bd.prepare('DELETE FROM copias WHERE uid = ?1').bind(uid),
    ])
  }
}
