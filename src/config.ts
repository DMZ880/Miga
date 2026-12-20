// Configuración pública de la app, leída de las variables VITE_ al compilar (ver .env.example).
// Nada de esto es secreto: acaba dentro del bundle. La clave de Gemini nunca va aquí.

export interface ConfigFirebase {
  apiKey: string
  authDomain: string
  projectId: string
  appId: string
}

export interface Config {
  firebase: ConfigFirebase
  /** URL base del Worker, sin barra final. */
  urlWorker: string
  /**
   * ID de cliente web de OAuth de Google (Firebase › Authentication › Google). Opcional:
   * sin él, la app funciona igual pero sin la copia en la nube.
   */
  clienteWebGoogle?: string
}

export type ResultadoConfig = { ok: true; config: Config } | { ok: false; faltan: string[] }

type Entorno = Partial<Record<string, string | boolean | undefined>>

/** Construye la configuración y dice qué variables faltan. */
export function leerConfig(entorno: Entorno): ResultadoConfig {
  const faltan: string[] = []
  const leer = (nombre: string): string => {
    const valor = entorno[nombre]
    if (typeof valor !== 'string' || valor.trim() === '') {
      faltan.push(nombre)
      return ''
    }
    return valor.trim()
  }
  const config: Config = {
    firebase: {
      apiKey: leer('VITE_FIREBASE_API_KEY'),
      authDomain: leer('VITE_FIREBASE_AUTH_DOMAIN'),
      projectId: leer('VITE_FIREBASE_PROJECT_ID'),
      appId: leer('VITE_FIREBASE_APP_ID'),
    },
    urlWorker: leer('VITE_WORKER_URL').replace(/\/+$/, ''),
  }
  const google = entorno.VITE_GOOGLE_WEB_CLIENT_ID
  if (typeof google === 'string' && google.trim() !== '') config.clienteWebGoogle = google.trim()
  return faltan.length > 0 ? { ok: false, faltan } : { ok: true, config }
}
