import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // No se puede cambiar una vez publicada en Play Store
  appId: 'io.github.dmz880.miga',
  appName: 'Miga',
  webDir: 'dist',
  plugins: {
    // Solo «Iniciar sesión con Google» (copia en la nube): el resto de proveedores no se
    // empaqueta en el APK
    SocialLogin: {
      providers: { google: true, facebook: false, apple: false, twitter: false },
      logLevel: 1,
    },
  },
}

export default config
