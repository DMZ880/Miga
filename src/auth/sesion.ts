import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  linkWithCredential,
  signInAnonymously,
  signInWithCredential,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import type { ConfigFirebase } from '../config.ts'

/** Cuenta de Google vinculada a la sesión (para la copia en la nube). */
export interface Cuenta {
  email: string | null
  nombre: string | null
}

export interface EntradaGoogle {
  cuenta: Cuenta
  /**
   * `true` si esa cuenta de Google ya se usaba en Miga (otro móvil o una instalación
   * anterior): la sesión pasa a ser la suya y puede tener una copia que recuperar.
   * `false` si la sesión anónima de este móvil se ha vinculado a Google.
   */
  cambioDeCuenta: boolean
}

/**
 * Sesión de Firebase Auth. Por defecto es anónima e invisible: el usuario no ve ningún
 * registro. Se guarda en IndexedDB, así que el uid se mantiene entre aperturas de la app.
 * Con la copia en la nube, la sesión anónima se vincula a una cuenta de Google.
 */
export interface Sesion {
  /** ID token vigente (Firebase lo renueva solo). `forzar` pide uno nuevo. */
  obtenerToken(forzar?: boolean): Promise<string>
  /** La cuenta de Google de la sesión, o `null` si es anónima. */
  cuenta(): Promise<Cuenta | null>
  /** Entra con el ID token de Google: vincula la sesión anónima o cambia a esa cuenta. */
  entrarConGoogle(idTokenGoogle: string): Promise<EntradaGoogle>
  /** Cierra la sesión de Google. La siguiente petición abre otra sesión anónima. */
  salir(): Promise<void>
}

const GOOGLE = GoogleAuthProvider.PROVIDER_ID

function cuentaDe(usuario: User | null): Cuenta | null {
  const google = usuario?.providerData.find((p) => p.providerId === GOOGLE)
  if (!usuario || !google) return null
  return { email: google.email ?? usuario.email, nombre: google.displayName ?? usuario.displayName }
}

function codigoDe(error: unknown): string | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
    ? error.code
    : undefined
}

export function crearSesion(config: ConfigFirebase): Sesion {
  const app = initializeApp(config)
  // initializeAuth sin popupRedirectResolver: no carga iframes de OAuth. Google se abre con
  // el selector nativo y aquí solo llega su ID token.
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

    async cuenta() {
      await auth.authStateReady()
      return cuentaDe(auth.currentUser)
    },

    async entrarConGoogle(idTokenGoogle) {
      const credencial = GoogleAuthProvider.credential(idTokenGoogle)
      const actual = await obtenerUsuario()
      const yaVinculada = cuentaDe(actual)
      if (!yaVinculada) {
        try {
          const { user } = await linkWithCredential(actual, credencial)
          // El token nuevo dice «google.com»: sin él, el Worker aún lo ve como anónimo
          await user.getIdToken(true)
          usuario = Promise.resolve(user)
          return { cuenta: cuentaDe(user) ?? { email: null, nombre: null }, cambioDeCuenta: false }
        } catch (error) {
          if (codigoDe(error) !== 'auth/credential-already-in-use') throw error
          // Esa cuenta de Google ya tiene su usuario de Miga: se entra con él
        }
      }
      const { user } = await signInWithCredential(auth, credencial)
      usuario = Promise.resolve(user)
      return {
        cuenta: cuentaDe(user) ?? { email: null, nombre: null },
        cambioDeCuenta: user.uid !== actual.uid,
      }
    },

    async salir() {
      await signOut(auth)
      usuario = undefined
    },
  }
}
