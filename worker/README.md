# Worker de Miga (backend de IA)

Cloudflare Worker que recibe el análisis de una comida desde la app, comprueba quién lo pide y llama a Gemini. La clave de Gemini solo vive aquí, como secreto del Worker: nunca en la app ni en el repo.

```
App (Capacitor / navegador)
  │  Firebase Auth anónima → ID token
  ▼
POST /analizar  { "texto": "arroz con pollo casero" }
             o   { "imagen": { "tipo": "image/jpeg", "datos": "<base64>" } }
  Authorization: Bearer <ID token>
  │
  ├─ CORS: solo https://localhost (APK) y http://localhost:5173 (npm run dev)
  ├─ Verifica el ID token: firma RS256 con las claves públicas de Google, aud, iss, exp, iat, auth_time
  ├─ Límite diario por usuario en D1 (sentencia atómica; si la IA falla, se devuelve el uso)
  ├─ ProveedorIA → Gemini (Interactions API v1, salida JSON con esquema, store: false)
  └─ Valida el JSON de la IA, contrasta sus cifras y suma el total
```

La foto solo vive en memoria mientras dura la petición: el Worker no la guarda en ningún sitio y a Gemini se le pide `store: false`. Acepta JPEG, PNG o WebP de hasta 1,5 MB (`IMAGEN_MAX_BYTES`) y comprueba la firma de los primeros bytes; la app ya la envía reducida a 1280 px y en JPEG (unos 200–400 KB). Puede ir con una `nota` de hasta 200 caracteres (`NOTA_MAX`) sobre lo que no se ve.

### Contraste de las cifras

[`src/analisis/coherencia.ts`](src/analisis/coherencia.ts) comprueba cada alimento: que las kcal salgan de sus macros (4/4/9, con un margen de 30 kcal o el 25 %, y contando la fibra y el alcohol), que los macros no pesen más que el alimento y que los azúcares no superen los carbohidratos. Si las kcal no cuadran, se recalculan con los macros; lo demás no se toca. En ambos casos el alimento lleva `revisar: true` y la confianza pasa a `baja`. Detecta cifras contradictorias, no una ración mal estimada. Un licor con grasa o azúcar (crema de whisky) puede marcarse de más, porque las kcal del alcohol no figuran entre los macros.

## Respuestas

- `200` `{ analisis: { plato, alimentos[], confianza }, total, uso: { usados, limite, restantes } }`
- Errores: `{ error: { codigo } }` con `no_autorizado` (401), `peticion_no_valida` (400), `limite_diario` (429, incluye `uso`), `origen_no_permitido` (403), `ia_saturada` (503), `ia_no_disponible` (502), `error_interno` (500).
- `GET /uso` → `{ uso: { usados, limite, restantes } }`: los análisis de hoy sin gastar ninguno (con el mismo `Authorization`). La app lo pregunta una vez al día para mostrar lo que queda antes del primer análisis. Un Worker sin esta ruta responde 404 y la app simplemente no lo muestra hasta analizar.
- `GET /copia`, `PUT /copia` y `DELETE /copia`: la copia en la nube de la app, solo con una sesión de Google (si no, `cuenta_necesaria`, 403). `PUT` recibe un objeto JSON con `version` (hasta 8 MB; si no, `copia_demasiado_grande`, 413) y devuelve `{ actualizada, bytes }`; `GET` devuelve `{ copia: { actualizada, bytes, datos } }` o `{ copia: null }`. El Worker no interpreta los datos: los guarda en D1 (tablas `copias` y `copias_partes`) partidos en trozos, en una sola transacción. Ver [`docs/copia.md`](../docs/copia.md).
- `GET /salud` → `{ ok: true }` (sin autenticación, para comprobar el despliegue).

El contrato está en [`src/analisis/contrato.ts`](src/analisis/contrato.ts) y la app importa sus tipos.

## Configuración

| Qué | Dónde | Secreto |
|---|---|---|
| `GEMINI_API_KEY` | `wrangler secret put` | **Sí** |
| `FIREBASE_PROJECT_ID` | `vars` de `wrangler.jsonc` | No |
| `GEMINI_MODELO` (`gemini-3.5-flash-lite`) | `vars` | No |
| `LIMITE_DIARIO` (análisis por usuario y día) | `vars` | No |
| `ZONA_HORARIA` (cuándo empieza el día) | `vars` | No |
| `ORIGENES_PERMITIDOS` (CORS, separados por comas) | `vars` | No |
| Base de datos D1 `miga` | `d1_databases` | No (el id no da acceso) |

Para cambiar el modelo o el límite: edita `vars` y vuelve a desplegar.

## Primer despliegue (manual, una vez)

Todo desde la raíz del repo. Requiere la cuenta gratuita de Cloudflare.

```powershell
npx wrangler login
npx wrangler d1 create miga
```

1. Copia el `database_id` que imprime `d1 create` en `worker/wrangler.jsonc` y pon el id del proyecto de Firebase en `FIREBASE_PROJECT_ID`.
2. Crea la tabla y guarda la clave de Gemini (te la pide por teclado, no queda en el historial):

   ```powershell
   npm run worker:migrar
   npx wrangler secret put GEMINI_API_KEY --config worker/wrangler.jsonc
   ```

3. Despliega y comprueba:

   ```powershell
   npm run worker:deploy
   curl https://miga-api.<tu-subdominio>.workers.dev/salud
   ```

4. Pon esa URL en `VITE_WORKER_URL` (`.env.local` y la variable del repositorio para el APK).

Despliegues siguientes: `npm run worker:deploy`. Si se añade una migración en `worker/migrations/`, antes `npm run worker:migrar`. El despliegue no se hace desde CI (de momento).

## Desarrollo local

```powershell
npx wrangler d1 migrations apply miga --local --config worker/wrangler.jsonc
npm run worker:dev
```

Para la clave en local, crea `worker/.dev.vars` (ignorado por Git) con `GEMINI_API_KEY=...`. El Worker queda en `http://localhost:8787`.

## Tests

Están en `worker/test/` y los ejecuta `npm test` junto a los de la app (Vitest en Node). La SQL del límite diario se prueba contra SQLite real (`node:sqlite`) con las mismas migraciones que D1. La verificación del token usa claves RSA generadas en el test. Gemini se sustituye por un `fetch` falso.

`@cloudflare/vitest-pool-workers` aún exige Vitest 4 y el repo usa Vitest 5: por eso no se usa.

## Cambiar de proveedor de IA

Implementa `ProveedorIA` ([`src/ia/proveedor.ts`](src/ia/proveedor.ts)) como hace [`src/ia/gemini.ts`](src/ia/gemini.ts) y cámbialo en `src/index.ts`. La validación del JSON y el resto del Worker no cambian.
