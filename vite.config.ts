import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'worker/test/**/*.test.ts'],
    // tokens.test.ts lee tokens.css con ?raw: sin esto Vitest devuelve el CSS vacío
    css: { include: [/\/diseno\/tokens\.css/] },
  },
})
