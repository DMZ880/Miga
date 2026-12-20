import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { BaseDatosTransaccional, Sentencia } from '../src/limite/limite-diario.ts'

/**
 * Adaptador de `node:sqlite` con la misma forma que la parte de D1 que usa el Worker.
 * D1 es SQLite, así que la SQL del Worker se prueba contra un motor real.
 */
class SentenciaNode implements Sentencia {
  private readonly bd: DatabaseSync
  private readonly consulta: string
  private readonly valores: SQLInputValue[]

  constructor(bd: DatabaseSync, consulta: string, valores: SQLInputValue[] = []) {
    this.bd = bd
    this.consulta = consulta
    this.valores = valores
  }

  bind(...valores: unknown[]): Sentencia {
    return new SentenciaNode(this.bd, this.consulta, valores as SQLInputValue[])
  }

  first<T = Record<string, unknown>>(): Promise<T | null> {
    const fila = this.bd.prepare(this.consulta).get(...this.valores)
    return Promise.resolve((fila ?? null) as T | null)
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- la misma firma que D1
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
    return Promise.resolve({ results: this.bd.prepare(this.consulta).all(...this.valores) as T[] })
  }

  run(): Promise<unknown> {
    return Promise.resolve(this.bd.prepare(this.consulta).run(...this.valores))
  }
}

export class D1EnMemoria implements BaseDatosTransaccional {
  readonly bd = new DatabaseSync(':memory:')

  prepare(consulta: string): Sentencia {
    return new SentenciaNode(this.bd, consulta)
  }

  /** Como `D1Database.batch`: todas las sentencias en una transacción. */
  async batch(sentencias: Sentencia[]): Promise<unknown[]> {
    this.bd.exec('BEGIN')
    try {
      const resultados: unknown[] = []
      for (const sentencia of sentencias) resultados.push(await sentencia.run())
      this.bd.exec('COMMIT')
      return resultados
    } catch (error) {
      this.bd.exec('ROLLBACK')
      throw error
    }
  }

  /** Aplica en orden las migraciones de worker/migrations, como `wrangler d1 migrations apply`. */
  static conMigraciones(): D1EnMemoria {
    const d1 = new D1EnMemoria()
    const carpeta = new URL('../migrations/', import.meta.url)
    for (const archivo of readdirSync(carpeta)
      .filter((a) => a.endsWith('.sql'))
      .sort()) {
      d1.bd.exec(readFileSync(new URL(archivo, carpeta), 'utf8'))
    }
    return d1
  }
}
