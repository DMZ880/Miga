import type { UsoDiario } from '../analisis/contrato.ts'

/**
 * Lo mínimo que se usa de una base de datos D1. `D1Database` lo cumple, y en los tests
 * lo cumple un adaptador sobre `node:sqlite`, así que la misma SQL se prueba con SQLite real.
 */
export interface BaseDatos {
  prepare(consulta: string): Sentencia
}

export interface Sentencia {
  bind(...valores: unknown[]): Sentencia
  first<T = Record<string, unknown>>(): Promise<T | null>
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- la misma firma que D1
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  run(): Promise<unknown>
}

/** Con `batch`: varias sentencias en una sola transacción (todas o ninguna). */
export interface BaseDatosTransaccional extends BaseDatos {
  batch(sentencias: Sentencia[]): Promise<unknown[]>
}

/** Fecha AAAA-MM-DD de un instante en una zona horaria IANA (p. ej. "Europe/Madrid"). */
export function diaEnZona(instante: Date, zona: string): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instante)
  const parte = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((p) => p.type === tipo)?.value ?? ''
  return `${parte('year')}-${parte('month')}-${parte('day')}`
}

export interface ResultadoConsumo {
  permitido: boolean
  uso: UsoDiario
}

/**
 * Límite de análisis por usuario y día, guardado en D1.
 *
 * El consumo es una sola sentencia atómica: dos peticiones simultáneas del mismo usuario
 * no pueden pasarse del límite.
 */
export class LimiteDiario {
  private readonly bd: BaseDatos
  private readonly limite: number

  constructor(bd: BaseDatos, limite: number) {
    if (!Number.isInteger(limite) || limite < 0) {
      throw new RangeError(`Límite diario no válido: ${String(limite)}`)
    }
    this.bd = bd
    this.limite = limite
  }

  /** Suma un uso si queda cupo. Si no queda, no cambia nada. */
  async consumir(uid: string, dia: string): Promise<ResultadoConsumo> {
    const agotado = { usados: this.limite, limite: this.limite, restantes: 0 }
    if (this.limite === 0) {
      return { permitido: false, uso: agotado }
    }
    const fila = await this.bd
      .prepare(
        `INSERT INTO uso_diario (uid, dia, usos) VALUES (?1, ?2, 1)
         ON CONFLICT (uid, dia) DO UPDATE SET usos = usos + 1 WHERE usos < ?3
         RETURNING usos`,
      )
      .bind(uid, dia, this.limite)
      .first<{ usos: number }>()
    if (!fila) {
      return { permitido: false, uso: agotado }
    }
    const usados = fila.usos
    return {
      permitido: true,
      uso: { usados, limite: this.limite, restantes: Math.max(0, this.limite - usados) },
    }
  }

  /** Devuelve un uso consumido (por ejemplo, si la IA ha fallado y no hubo análisis). */
  async devolver(uid: string, dia: string): Promise<void> {
    await this.bd
      .prepare('UPDATE uso_diario SET usos = usos - 1 WHERE uid = ?1 AND dia = ?2 AND usos > 0')
      .bind(uid, dia)
      .run()
  }

  /** Usos de un usuario en un día, sin consumir. */
  async consultar(uid: string, dia: string): Promise<UsoDiario> {
    const fila = await this.bd
      .prepare('SELECT usos FROM uso_diario WHERE uid = ?1 AND dia = ?2')
      .bind(uid, dia)
      .first<{ usos: number }>()
    const usados = fila?.usos ?? 0
    return { usados, limite: this.limite, restantes: Math.max(0, this.limite - usados) }
  }

  /** Borra los días anteriores a `dia` (AAAA-MM-DD). */
  async borrarAnteriores(dia: string): Promise<void> {
    await this.bd.prepare('DELETE FROM uso_diario WHERE dia < ?1').bind(dia).run()
  }
}
