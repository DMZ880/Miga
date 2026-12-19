import { describe, expect, it } from 'vitest'
import { leerConfig } from './config.ts'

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

  it('dice qué variables faltan o están vacías', () => {
    expect(
      leerConfig({ ...COMPLETO, VITE_WORKER_URL: ' ', VITE_FIREBASE_APP_ID: undefined }),
    ).toEqual({ ok: false, faltan: ['VITE_FIREBASE_APP_ID', 'VITE_WORKER_URL'] })
  })
})
