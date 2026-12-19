import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose'

/**
 * Claves públicas con las que Firebase Auth firma los ID tokens (formato JWKS).
 * https://firebase.google.com/docs/auth/admin/verify-id-tokens
 */
export const URL_JWKS_FIREBASE =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'

/** Conjunto de claves remoto, con caché en memoria mientras viva el isolate del Worker. */
export function clavesFirebaseRemotas(): JWTVerifyGetKey {
  return createRemoteJWKSet(new URL(URL_JWKS_FIREBASE), {
    cacheMaxAge: 60 * 60 * 1000, // Google rota las claves cada pocas horas
    timeoutDuration: 5000,
  })
}

/** El token falta, está mal formado, caducado, firmado por otro o es de otro proyecto. */
export class TokenNoValidoError extends Error {
  override name = 'TokenNoValidoError'
}

export interface UsuarioFirebase {
  uid: string
  /** Proveedor con el que inició sesión ("anonymous", "google.com"...). */
  proveedor: string | undefined
}

export interface OpcionesVerificacion {
  proyectoId: string
  claves: JWTVerifyGetKey
  /** Solo para tests: fecha que se toma como "ahora". */
  ahora?: Date
}

/** Margen para pequeñas diferencias de reloj entre Google y Cloudflare. */
const TOLERANCIA_RELOJ_S = 5

/** Extrae el token de una cabecera `Authorization: Bearer <token>`. */
export function tokenDeCabecera(cabecera: string | null): string {
  const coincidencia = /^Bearer\s+(\S+)$/i.exec(cabecera?.trim() ?? '')
  if (!coincidencia?.[1]) {
    throw new TokenNoValidoError('Falta la cabecera Authorization: Bearer')
  }
  return coincidencia[1]
}

/**
 * Verifica un ID token de Firebase Auth siguiendo las reglas de la documentación de Firebase:
 * firma RS256 con una clave de Google, `aud` = id del proyecto,
 * `iss` = https://securetoken.google.com/<proyecto>, `exp` futuro, `iat` y `auth_time` pasados
 * y `sub` (el uid) no vacío.
 */
export async function verificarTokenFirebase(
  token: string,
  { proyectoId, claves, ahora }: OpcionesVerificacion,
): Promise<UsuarioFirebase> {
  if (!proyectoId) {
    throw new Error('Falta el id del proyecto de Firebase')
  }
  let payload
  try {
    ;({ payload } = await jwtVerify(token, claves, {
      algorithms: ['RS256'],
      audience: proyectoId,
      issuer: `https://securetoken.google.com/${proyectoId}`,
      requiredClaims: ['exp', 'iat', 'sub', 'auth_time'],
      clockTolerance: TOLERANCIA_RELOJ_S,
      ...(ahora ? { currentDate: ahora } : {}),
    }))
  } catch (error) {
    // Si no se han podido descargar las claves de Google, el fallo no es del token
    const falloDeClaves = error instanceof errors.JWKSTimeout || error instanceof errors.JWKSInvalid
    if (error instanceof errors.JOSEError && !falloDeClaves) {
      throw new TokenNoValidoError('ID token no válido', { cause: error })
    }
    throw error
  }

  const segundos = Math.floor((ahora ?? new Date()).getTime() / 1000) + TOLERANCIA_RELOJ_S
  const { sub, iat, auth_time: authTime, firebase } = payload
  if (typeof sub !== 'string' || sub.length === 0 || sub.length > 128) {
    throw new TokenNoValidoError('sub debe ser un uid no vacío')
  }
  if (typeof iat !== 'number' || iat > segundos) {
    throw new TokenNoValidoError('iat debe estar en el pasado')
  }
  if (typeof authTime !== 'number' || authTime > segundos) {
    throw new TokenNoValidoError('auth_time debe estar en el pasado')
  }
  const proveedor =
    typeof firebase === 'object' && firebase !== null && 'sign_in_provider' in firebase
      ? firebase.sign_in_provider
      : undefined
  return { uid: sub, proveedor: typeof proveedor === 'string' ? proveedor : undefined }
}
