# Copia en la nube con Google

La copia es opcional. Sin ella, Miga funciona igual: los datos se quedan en el móvil.

## Cómo funciona

```
App ── selector de cuentas de Google (Credential Manager) ──► ID token de Google
    ── Firebase Auth: vincula la sesión anónima a esa cuenta (o entra en la suya, si ya existía)
    ── PUT /copia (Worker) ──► D1: un JSON por usuario, partido en trozos
```

- **Qué se copia:** perfil (datos corporales y situaciones especiales incluidos) y objetivos, comidas, favoritos y descripciones recientes. **Las fotos no van en la copia.** El contador de análisis del día tampoco.
- **Cuándo:** 10 segundos después del último cambio y al pasar la app a segundo plano. Si falla (por ejemplo, sin conexión), queda pendiente y se reintenta al volver a abrir la app. También se puede hacer a mano desde Perfil.
- **Al entrar con Google:**
  - **Primera vez con esa cuenta:** la sesión anónima del móvil se vincula a Google. Mantiene el mismo usuario y se sube lo que hay en el móvil.
  - **Cuenta que ya se usaba** (otro móvil o una reinstalación): se entra con su usuario, se baja su copia y **se junta con lo que haya en el móvil sin perder nada**. Si algo está en los dos lados, gana lo del móvil; el perfil también, salvo que en el móvil esté a medias y en la copia, completo. Después se sube el resultado.
  - Si no se puede leer la copia de la cuenta, se sale de Google para no pisarla con los datos del móvil.
- **No es sincronización entre dos móviles a la vez.** Cada móvil sube todo lo que tiene; si usas dos a la vez, gana el último que suba. Sirve para tener una copia y para cambiar de móvil.
- **Desconectar:** cierra la sesión de Google. La copia sigue en la nube y los datos siguen en el móvil.
- **Borrar la copia de la nube:** la borra del Worker y desconecta. Los datos del móvil se quedan.
- Solo las cuentas de Google pueden guardar una copia. El Worker responde 403 a una sesión anónima.

Código: `src/copia/` (formato, fusión, cliente y gestor), `src/auth/` (sesión y Google) y `worker/src/copia/`.

## Configuración (una vez)

### 1. Firebase: activar Google

1. Consola de Firebase › **Authentication** › **Sign-in method** › **Google** › Activar. Elige el correo de asistencia y guarda.
2. En esa misma pantalla, despliega **Configuración del SDK web** y copia el **ID de cliente web** (acaba en `.apps.googleusercontent.com`). Es público.

### 2. Firebase: registrar la app Android y su huella

Google solo deja iniciar sesión a un APK cuyo **SHA-1** conoce.

1. Consola de Firebase › **Configuración del proyecto** › **Tus apps** › **Añadir app** › Android, con el paquete `io.github.dmz880.miga`. No hace falta descargar `google-services.json`.
2. En esa app, **Añadir huella digital** con el SHA-1 de la clave de depuración:

   ```powershell
   & "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -storepass android -alias androiddebugkey
   ```

   Al guardar, Firebase crea el cliente OAuth de Android en Google Cloud.

### 3. GitHub: la misma clave para el APK de Actions

Sin esto, cada APK de Actions se firma con una clave nueva y Google lo rechaza. Se sube tu clave de depuración como secreto (es solo de depuración; la de Play Store será otra, en la Fase 5):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")) | gh secret set ANDROID_DEBUG_KEYSTORE_BASE64
```

```powershell
gh variable set VITE_GOOGLE_WEB_CLIENT_ID --body "<ID de cliente web>"
```

Para compilar en tu PC (`npm run build`, `npm run dev` o un APK local), añade también la línea `VITE_GOOGLE_WEB_CLIENT_ID=<ID de cliente web>` a `.env.local`; el valor lo da `gh variable get VITE_GOOGLE_WEB_CLIENT_ID`. Sin ella la app funciona, pero sin «Activar con Google» ni «Ya usaba Miga: recuperar mi copia»; `npm run build` termina con un aviso si falta. En el navegador, Google exige además que `http://localhost:5173` figure en **Orígenes de JavaScript autorizados** del cliente web (Google Cloud › Credenciales).

#### APK local y APK de Actions

| | APK local (`gradlew assembleDebug`) | APK de Actions (`apk.yml`) |
|---|---|---|
| ID de cliente de Google | `.env.local` | Variable `VITE_GOOGLE_WEB_CLIENT_ID` del repositorio |
| Clave con la que se firma | `~/.android/debug.keystore` de ese PC | Secreto `ANDROID_DEBUG_KEYSTORE_BASE64` |

Con el paso anterior las dos claves son la misma: Google acepta los dos APK y uno se instala encima del otro sin perder datos. En otro PC, o si Android Studio vuelve a crear `debug.keystore`, la firma cambia: Google rechaza ese APK (hay que registrar su SHA-1) y Android obliga a desinstalar la app anterior, **lo que borra las comidas guardadas en el móvil**. Antes de instalar, compara la huella SHA-1 de cada APK:

```powershell
& (Get-ChildItem "$env:LOCALAPPDATA\Android\Sdk\build-tools\*\apksigner.bat" | Select-Object -Last 1).FullName verify --print-certs miga.apk
```

### 4. Worker: tablas nuevas y despliegue

```powershell
npm run worker:migrar
```

```powershell
npm run worker:deploy
```

### 5. Pantalla de consentimiento de OAuth

Si en Google Cloud › **Pantalla de consentimiento de OAuth** el estado es «Prueba», solo pueden entrar las cuentas añadidas como **usuarios de prueba**. Añade la tuya y las de tus amigos, o publícala (para `email` y `profile` no hace falta verificación).

## Si no aparece «Activar con Google»

La app se compiló sin `VITE_GOOGLE_WEB_CLIENT_ID`: añádelo a `.env.local` (o a las variables del repositorio) y vuelve a compilar.

## Si falla el inicio de sesión en Android

Casi siempre es la combinación de **paquete + SHA-1 + ID de cliente web**:

- El `VITE_GOOGLE_WEB_CLIENT_ID` es el del cliente **web**, no el de Android.
- El SHA-1 registrado es el de la clave que firmó el APK instalado. En el log de Actions, el paso «Clave de depuración fija» imprime el SHA-1 usado.
- Con `adb logcat`, filtra por `GoogleProvider`: el plugin escribe el paquete y el SHA-1 con los que firma.
