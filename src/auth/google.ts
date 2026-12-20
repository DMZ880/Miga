import { SocialLogin } from '@capgo/capacitor-social-login'

/** El usuario cerró el selector de cuentas de Google: no es un error que haya que enseñar. */
export class GoogleCanceladoError extends Error {
  override name = 'GoogleCanceladoError'
}

let iniciado: { clienteWeb: string; listo: Promise<void> } | undefined

/**
 * Abre el selector de cuentas de Google del sistema (Credential Manager en Android) y
 * devuelve el ID token de Google, que luego se cambia por una sesión de Firebase.
 * `clienteWeb` es el ID de cliente *web* de OAuth (público), también en Android.
 */
export async function tokenDeGoogle(clienteWeb: string): Promise<string> {
  if (iniciado?.clienteWeb !== clienteWeb) {
    const listo = SocialLogin.initialize({
      // Solo hace falta el ID token: sin pedir permisos de las APIs de Google
      google: { webClientId: clienteWeb, skipAuthOnlyAuthorizationAfterSignIn: true },
    }).catch((error: unknown) => {
      iniciado = undefined
      throw error
    })
    iniciado = { clienteWeb, listo }
  }
  await iniciado.listo
  let respuesta
  try {
    respuesta = await SocialLogin.login({ provider: 'google', options: {} })
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      if (error.code === 'USER_CANCELLED')
        throw new GoogleCanceladoError('Cancelado', { cause: error })
    }
    throw error
  }
  const { result } = respuesta
  const idToken = 'idToken' in result ? result.idToken : null
  if (typeof idToken !== 'string' || idToken === '') {
    throw new Error('Google no ha devuelto un ID token')
  }
  return idToken
}

/** Olvida la cuenta elegida, para poder elegir otra la próxima vez. No lanza. */
export async function olvidarGoogle(): Promise<void> {
  if (!iniciado) return
  try {
    await iniciado.listo
    await SocialLogin.logout({ provider: 'google' })
  } catch {
    // Sin sesión de Google que cerrar
  }
}
