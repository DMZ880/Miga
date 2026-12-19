import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
  signInAnonymously,
  type Auth,
  type User,
} from 'firebase/auth'
import type { ConfigFirebase } from '../config.ts'

/**
 * Sesión de Firebase Auth anónima e invisible: el usuario no ve ningún registro.
 * La sesión se guarda en IndexedDB, así que el uid se mantiene entre aperturas de la app.
 */
export interface Sesion {
  /** ID token vigente (Firebase lo renueva solo). `forzar` pide uno nuevo. */
  obtenerToken(forzar?: boolean): Promise<string>
}

export function crearSesion(config: ConfigFirebase): Sesion {
  const app = initializeApp(config)
  // initializeAuth sin popupRedirectResolver: no carga iframes de OAuth, que en el WebView
  // de Capacitor no hacen falta para la sesión anónima.
  const auth: Auth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  })

  let usuario: Promise<User> | undefined
  const obtenerUsuario = (): Promise<User> => {
    usuario ??= (async () => {
      await auth.authStateReady()
      return auth.currentUser ?? (await signInAnonymously(auth)).user
    })().catch((error: unknown) => {
      usuario = undefined // permitir reintentar si falló (p. ej. sin conexión)
      throw error
    })
    return usuario
  }

  return {
    async obtenerToken(forzar = false) {
      return (await obtenerUsuario()).getIdToken(forzar)
    },
  }
}
