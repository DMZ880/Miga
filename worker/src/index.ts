import { crearManejador } from './app.ts'
import { clavesFirebaseRemotas, verificarTokenFirebase } from './auth/firebase.ts'
import { CopiaNube } from './copia/copia-nube.ts'
import { leerOrigenes } from './cors.ts'
import { ProveedorGemini } from './ia/gemini.ts'
import { diaEnZona, LimiteDiario } from './limite/limite-diario.ts'

/** Bindings y variables de worker/wrangler.jsonc, y el secreto GEMINI_API_KEY. */
export interface Env {
  DB: D1Database
  /** Secreto: `wrangler secret put GEMINI_API_KEY`. Nunca en el repo. */
  GEMINI_API_KEY: string
  FIREBASE_PROJECT_ID: string
  GEMINI_MODELO: string
  LIMITE_DIARIO: string
  ZONA_HORARIA: string
  ORIGENES_PERMITIDOS: string
}

/** Días de uso que se conservan antes de borrarlos con el cron diario. */
const DIAS_CONSERVADOS = 7

// Fuera del manejador: la caché de claves dura lo que viva el isolate
const clavesFirebase = clavesFirebaseRemotas()

function limiteDe(env: Env): LimiteDiario {
  return new LimiteDiario(env.DB, Number.parseInt(env.LIMITE_DIARIO, 10))
}

function gemini(env: Env): ProveedorGemini {
  return new ProveedorGemini({ claveApi: env.GEMINI_API_KEY, modelo: env.GEMINI_MODELO })
}

export default {
  async fetch(peticion, env): Promise<Response> {
    const manejar = crearManejador({
      verificarToken: (token) =>
        verificarTokenFirebase(token, {
          proyectoId: env.FIREBASE_PROJECT_ID,
          claves: clavesFirebase,
        }),
      limite: limiteDe(env),
      copia: new CopiaNube(env.DB),
      // Se crea al analizar: si falta la clave, falla ese análisis (502) y no todo el Worker
      ia: {
        analizarTexto: (texto) => gemini(env).analizarTexto(texto),
        analizarImagen: (imagen) => gemini(env).analizarImagen(imagen),
      },
      origenesPermitidos: leerOrigenes(env.ORIGENES_PERMITIDOS),
      zonaHoraria: env.ZONA_HORARIA,
    })
    return manejar(peticion)
  },

  async scheduled(evento, env): Promise<void> {
    const limite = new Date(evento.scheduledTime - DIAS_CONSERVADOS * 24 * 60 * 60 * 1000)
    await limiteDe(env).borrarAnteriores(diaEnZona(limite, env.ZONA_HORARIA))
  },
} satisfies ExportedHandler<Env>
