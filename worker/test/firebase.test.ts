import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  errors,
  SignJWT,
  type CryptoKey,
  type JWTPayload,
} from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  TokenNoValidoError,
  tokenDeCabecera,
  verificarTokenFirebase,
  type OpcionesVerificacion,
} from '../src/auth/firebase.ts'

const PROYECTO = 'miga-pruebas'
const KID = 'clave-de-prueba'
const AHORA = new Date('2026-12-19T12:00:00Z')
const AHORA_S = Math.floor(AHORA.getTime() / 1000)

let clavePrivada: CryptoKey
let otraClavePrivada: CryptoKey
let opciones: OpcionesVerificacion

beforeAll(async () => {
  const par = await generateKeyPair('RS256')
  clavePrivada = par.privateKey
  otraClavePrivada = (await generateKeyPair('RS256')).privateKey
  const jwk = { ...(await exportJWK(par.publicKey)), kid: KID, alg: 'RS256', use: 'sig' }
  opciones = { proyectoId: PROYECTO, claves: createLocalJWKSet({ keys: [jwk] }), ahora: AHORA }
})

/** Firma un token con las reclamaciones de un ID token de Firebase válido, más los cambios. */
function firmar(
  cambios: Record<string, unknown> = {},
  { clave = clavePrivada, kid = KID }: { clave?: CryptoKey; kid?: string } = {},
): Promise<string> {
  const payload: JWTPayload = {
    iss: `https://securetoken.google.com/${PROYECTO}`,
    aud: PROYECTO,
    sub: 'uid-anonimo-123',
    iat: AHORA_S - 60,
    exp: AHORA_S + 3600,
    auth_time: AHORA_S - 120,
    firebase: { sign_in_provider: 'anonymous', identities: {} },
    ...cambios,
  }
  return new SignJWT(payload).setProtectedHeader({ alg: 'RS256', kid, typ: 'JWT' }).sign(clave)
}

async function rechaza(token: Promise<string> | string): Promise<void> {
  await expect(verificarTokenFirebase(await token, opciones)).rejects.toBeInstanceOf(
    TokenNoValidoError,
  )
}

describe('verificarTokenFirebase', () => {
  it('acepta un token válido y devuelve el uid y el proveedor', async () => {
    await expect(verificarTokenFirebase(await firmar(), opciones)).resolves.toEqual({
      uid: 'uid-anonimo-123',
      proveedor: 'anonymous',
    })
  })

  it('rechaza un token caducado', async () => {
    await rechaza(firmar({ exp: AHORA_S - 10 }))
  })

  it('rechaza un token de otro proyecto (aud)', async () => {
    await rechaza(firmar({ aud: 'otro-proyecto' }))
  })

  it('rechaza un emisor distinto (iss)', async () => {
    await rechaza(firmar({ iss: 'https://securetoken.google.com/otro-proyecto' }))
    await rechaza(firmar({ iss: 'https://accounts.google.com' }))
  })

  it('rechaza iat y auth_time en el futuro', async () => {
    await rechaza(firmar({ iat: AHORA_S + 600 }))
    await rechaza(firmar({ auth_time: AHORA_S + 600 }))
  })

  it('rechaza tokens sin sub, sin auth_time o con sub vacío', async () => {
    await rechaza(firmar({ sub: '' }))
    await rechaza(firmar({ sub: undefined }))
    await rechaza(firmar({ auth_time: undefined }))
  })

  it('rechaza una firma hecha con otra clave aunque use el mismo kid', async () => {
    await rechaza(firmar({}, { clave: otraClavePrivada }))
  })

  it('rechaza un kid que no está entre las claves de Google', async () => {
    await rechaza(firmar({}, { kid: 'kid-desconocido' }))
  })

  it('rechaza tokens sin firmar (alg none) o mal formados', async () => {
    const [cabecera, cuerpo] = (await firmar()).split('.')
    const sinFirma = `${btoa('{"alg":"none","kid":"clave-de-prueba"}').replace(/=+$/, '')}.${String(cuerpo)}.`
    await rechaza(sinFirma)
    await rechaza(`${String(cabecera)}.${String(cuerpo)}.firma-falsa`)
    await rechaza('no-es-un-jwt')
  })

  it('si no se pueden descargar las claves de Google no culpa al token', async () => {
    const claves = () => Promise.reject(new errors.JWKSTimeout())
    await expect(
      verificarTokenFirebase(await firmar(), { ...opciones, claves }),
    ).rejects.toBeInstanceOf(errors.JWKSTimeout)
  })

  it('exige el id del proyecto', async () => {
    await expect(
      verificarTokenFirebase(await firmar(), { ...opciones, proyectoId: '' }),
    ).rejects.toThrow('Falta el id del proyecto')
  })
})

describe('tokenDeCabecera', () => {
  it('extrae el token de Authorization: Bearer', () => {
    expect(tokenDeCabecera('Bearer abc.def.ghi')).toBe('abc.def.ghi')
    expect(tokenDeCabecera('bearer   abc')).toBe('abc')
  })

  it('rechaza cabeceras ausentes o con otro esquema', () => {
    expect(() => tokenDeCabecera(null)).toThrow(TokenNoValidoError)
    expect(() => tokenDeCabecera('Basic abc')).toThrow(TokenNoValidoError)
    expect(() => tokenDeCabecera('Bearer')).toThrow(TokenNoValidoError)
    expect(() => tokenDeCabecera('Bearer a b')).toThrow(TokenNoValidoError)
  })
})
