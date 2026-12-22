import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { avisoSinGoogle } from './src/config.ts'

/** Avisa al final de `npm run build` si la app sale sin la copia con Google. No lo impide. */
function avisarSinGoogle(): Plugin {
  let avisar: () => void = () => undefined
  return {
    name: 'miga:avisar-sin-google',
    apply: 'build',
    configResolved({ mode, envDir, logger }) {
      const aviso = avisoSinGoogle(loadEnv(mode, envDir || process.cwd()))
      if (aviso) {
        avisar = () => {
          logger.warn(`\n\x1b[33m${aviso}\x1b[0m\n`)
        }
      }
    },
    closeBundle() {
      avisar()
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), avisarSinGoogle()],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'worker/test/**/*.test.ts'],
    // tokens.test.ts lee tokens.css con ?raw: sin esto Vitest devuelve el CSS vacío
    css: { include: [/\/diseno\/tokens\.css/] },
  },
})
