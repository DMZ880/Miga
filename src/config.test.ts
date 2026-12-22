import { describe, expect, it } from 'vitest'
import { avisoSinGoogle, leerConfig } from './config.ts'

const COMPLETO = {
  VITE_FIREBASE_API_KEY: 'AIza-publica',
  VITE_FIREBASE_AUTH_DOMAIN: 'miga.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'miga',
  VITE_FIREBASE_APP_ID: '1:123:web:abc',
  VITE_WORKER_URL: 'https://miga-api.ejemplo.workers.dev/',
}

describe('leerConfig', () => {
  it('lee la configuración y quita la barra final de la URL del Worker', () => {
    expect(leerConfig(COMPLETO)).toEqual({
      ok: true,
      config: {
        firebase: {
          apiKey: 'AIza-publica',
          authDomain: 'miga.firebaseapp.com',
          projectId: 'miga',
          appId: '1:123:web:abc',
        },
        urlWorker: 'https://miga-api.ejemplo.workers.dev',
      },
    })
  })

  it('el cliente de Google es opcional y activa la copia en la nube', () => {
    const conGoogle = leerConfig({
      ...COMPLETO,
      VITE_GOOGLE_WEB_CLIENT_ID: ' 123-abc.apps.googleusercontent.com ',
    })
    expect(conGoogle.ok && conGoogle.config.clienteWebGoogle).toBe(
      '123-abc.apps.googleusercontent.com',
    )
    const sinGoogle = leerConfig({ ...COMPLETO, VITE_GOOGLE_WEB_CLIENT_ID: '' })
    expect(sinGoogle.ok && sinGoogle.config).not.toHaveProperty('clienteWebGoogle')
  })

  it('dice qué variables faltan o están vacías', () => {
    expect(
      leerConfig({ ...COMPLETO, VITE_WORKER_URL: ' ', VITE_FIREBASE_APP_ID: undefined }),
    ).toEqual({ ok: false, faltan: ['VITE_FIREBASE_APP_ID', 'VITE_WORKER_URL'] })
  })
})

describe('avisoSinGoogle', () => {
  it('avisa si falta el ID de cliente o está vacío, y calla si está', () => {
    expect(avisoSinGoogle(COMPLETO)).toContain('VITE_GOOGLE_WEB_CLIENT_ID')
    expect(avisoSinGoogle({ VITE_GOOGLE_WEB_CLIENT_ID: ' ' })).toContain('docs/copia.md')
    expect(
      avisoSinGoogle({ VITE_GOOGLE_WEB_CLIENT_ID: '1-a.apps.googleusercontent.com' }),
    ).toBeUndefined()
  })
})
