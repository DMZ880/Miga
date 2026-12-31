# Brief: Miga

> Alcance estimado: Mediano (con camino a producción) · Fecha: 2026-12-18 · Estado: Confirmado

## Resumen
Miga (antes FitEat) es una app móvil de control nutricional. Analiza una comida a partir de una foto o una descripción escrita y estima calorías y macronutrientes con IA. Permite corregir los valores, guardar las comidas y seguir el progreso frente a unos objetivos. Empieza para uso personal y de amigos, pero se construye de forma profesional para publicarse en Play Store más adelante.

## Objetivo y criterio de éxito
- **Objetivo:** una app de nutrición rápida y fiable: hacer una foto, recibir el análisis y guardar la comida en pocos pasos.
- **Sabremos que funciona cuando:**
  - Cualquiera instala el APK y analiza su primera comida **sin configurar ninguna clave**.
  - De la foto a la comida guardada se llega en 3 toques o menos.
  - Los datos no se pierden al cerrar la app y se pueden recuperar al cambiar de móvil (con la copia opcional).
  - El código vive en GitHub y cada fase genera un APK instalable.

## Usuarios
- **Usuario final (cualquiera):** registra comidas, ve su resumen diario y su progreso. Al principio, tú y tus amigos; más adelante, público general en Play Store.
- No hay roles ni panel de administración.

## Alcance

### ✅ Sí entra (MVP)
- **Análisis con IA por foto y por texto** (por ejemplo, "arroz con pollo casero"): alimentos detectados, cantidad aproximada, calorías, proteínas, carbohidratos, grasas, fibra, azúcares y nivel de confianza, siempre indicando que los valores son aproximados.
- **Corrección manual:** editar cantidades, quitar alimentos o añadir ingredientes a mano.
- **Historial diario** de comidas y **resumen del día** frente al objetivo.
- **Perfil y objetivos:** calorías diarias, proteína objetivo, perder, mantener o ganar peso.
- **Gráficos de progreso** (semana y mes).
- **Favoritos y comidas repetidas**, para volver a añadirlas sin gastar análisis, confirmando antes qué se añade y cuándo se comió.
- **Uso sin registro**, con **copia opcional** mediante "Iniciar sesión con Google".
- **Límite diario de análisis por usuario**, para controlar costes.
- **Recetas recomendadas** para perder, mantener o ganar peso: solo la referencia y el enlace a la web original.
- Textos en español, preparados para traducirse.

### ❌ No entra (excluido a propósito)
- **Pagos y suscripciones:** sin versión premium ni cobros.
- **Pedir al usuario una clave de API:** la IA se llama siempre desde un backend propio.
- **Registro obligatorio:** la app se usa al instante.
- **Reutilizar tal cual el código antiguo (ZIP v7):** se usa solo como referencia de funcionalidad. Su código fuente está desactualizado y la versión buena solo existe compilada.

### 🤔 A barajar (futuro, no se construye ahora)
- **Escáner de código de barras** para productos envasados (por ejemplo, con Open Food Facts).
- **Health Connect:** sincronizar peso, pasos y calorías quemadas.
- Contrastar las estimaciones de la IA con una base de datos nutricional (por ejemplo, USDA FoodData Central).
- Modelo de financiación para Play Store (ver preguntas abiertas).

## Cómo se desarrolla
| Aspecto | Decisión |
|---|---|
| Plataforma | Android primero (APK y luego Play Store). Capacitor deja abierta una versión iOS |
| Stack | React + TypeScript + Vite + Capacitor, con componentes pequeños y separados por funcionalidad |
| Datos / persistencia | Local primero, en una base de datos del móvil (SQLite o IndexedDB, no `localStorage`). Copia opcional en la nube al iniciar sesión |
| Autenticación | Anónima e invisible para el usuario por defecto. Google opcional para copia y cambio de móvil |
| IA | Google Gemini (modelo Flash actual), llamado desde el backend y nunca con la clave dentro de la app. Proveedor fácil de cambiar |
| Backend | Firebase Auth anónima (invisible para el usuario) + Cloudflare Worker (`POST /analizar`) que comprueba la sesión, aplica el límite diario por usuario en D1 y llama a Gemini con la clave guardada en el Worker. Decidido en la Fase 0 |
| Despliegue | GitHub y GitHub Actions para compilar el APK automáticamente. Firma de release para Play Store en la fase final |
| Diseño / estilo | **Rediseño completo** con la dirección «Miga y corteza» (evolución de «Hogaza», aprobada el 21 de diciembre de 2026 antes de la Fase 5): terracota y harina, Bricolage Grotesque para todo, bandas a todo lo ancho con filo de corteza, esquinas pequeñas y menú lateral en lugar de barra inferior, modo claro y oscuro con contraste WCAG AA y textos que respetan el tamaño de letra del sistema. Sistema de diseño en `docs/diseno.md` y tokens en `src/diseno/` |
| Idioma | Español, con textos separados (i18n) para añadir inglés después |
| Nombre | **Miga** (antes FitEat). `com.miga.app` ya lo usa otra app en Play Store: el identificador Android es `io.github.dmz880.miga` (confirmado en la Fase 0; no se puede cambiar tras publicar) |
| Tests y calidad | Checks de CI generados con tu skill y definidos en `.github/workflows/ci.yml` (check `checks`: formato, lint, tipos, tests, build, sin llamadas directas a Gemini y APK si cambia la parte nativa), obligatorios en cada PR. Además: TypeScript estricto, ESLint y Prettier, tests unitarios de la lógica (cálculos, límites, guardado) y pruebas en móvil real en cada fase |

## Restricciones
- **Presupuesto:** gratis mientras sea para ti y tus amigos (capas gratuitas de Gemini y Firebase).
- **Datos de salud:** de cara a Play Store hará falta una política de privacidad, la opción de borrar todos los datos y no guardar las fotos en el servidor.
- **Plazo:** sin fecha fija.

## Supuestos (decididos por Claude, revisables)
- **Cuentas:** como pediste que lo decidiera yo, sin registro y con copia opcional con Google. Es lo más cómodo para el usuario y lo que mejor encaja con Play Store.
- **Backend (resuelto en la Fase 0):** Firebase AI Logic solo permitía límites por minuto y no un límite diario por usuario, así que se eligió Firebase Auth anónima + Cloudflare Worker con D1, sin tarjeta y sin claves en la app.
- **Probable causa del error "algo salió mal" del v7:** la app llamaba a `gemini-2.0-flash`, un modelo que Google ha ido retirando. Se comprobará, aunque en la nueva versión no importa porque el modelo se elige en el backend.
- **El ZIP v7 queda como referencia**, no como base del código.

## Preguntas abiertas (no bloquean el inicio)
- **Financiación al llegar a Play Store:** límite gratuito generoso, anuncios discretos o aportación voluntaria. Se decide con datos reales de uso.
- **Capa gratuita de Gemini:** Google puede usar esos datos para mejorar sus modelos. Antes de publicar, decidir si se pasa a la capa de pago, que no hace ese uso.

## Plan por fases
- **Fase previa – Repositorio y checks:** crear el repositorio en GitHub, proteger `main` para que solo se integre mediante PR con checks en verde y generar los checks con tu skill. → entregable: repositorio listo, donde cualquier PR pasa por los checks.

A partir de aquí, cada fase se entrega mediante una o varias PR.

0. **Arranque:** proyecto React + TS + Capacitor vacío pero compilable, GitHub Actions que genera el APK, proyecto Firebase y prueba de una llamada a Gemini desde el backend. → entregable: APK "hola mundo" instalable y llamada de IA funcionando.
1. **Diseño:** nueva identidad visual (colores, tipografía, logo e iconos) y prototipo de las pantallas clave. → entregable: diseño aprobado por ti antes de programar pantallas.
2. **Núcleo:** pantalla de bienvenida, perfil y objetivos, análisis por foto y por texto, corrección manual y guardado. → entregable: APK con el flujo foto → análisis → guardar.
3. **Seguimiento:** historial, resumen diario y favoritos o comidas repetidas. → entregable: APK de uso diario completo.
   - *Decidido en la Fase 3:* los favoritos se guardan aparte de las comidas (borrar una comida no borra su favorito) y se reconocen por el nombre del plato sin mayúsculas, tildes ni espacios de más. Repetir una comida o un favorito crea una comida nueva sin gastar análisis (desde las correcciones tras la prueba, con confirmación previa). Un día pasado cuenta como «objetivo cumplido» si queda a menos de un 5 % del objetivo de kcal. La base de datos local pasa a la versión 2 con una migración que conserva los datos de la Fase 2. El gráfico semanal del historial queda para la Fase 4.
4. **Progreso y nube:** gráficos, límite diario de análisis y copia opcional con Google. → entregable: APK candidato a versión 1.0.
   - *Decidido en la Fase 4:* se entrega en dos PR. La primera trae la pantalla «Progreso» (semana y mes, abierta desde el historial para no añadir una quinta pestaña), el gráfico semanal del historial y el límite diario visible desde el principio del día (`GET /uso` en el Worker; se muestra en «Hoy», la cámara y «Describir con texto»). Las medias solo cuentan los días ya terminados con comidas apuntadas. La segunda PR trae la copia con Google, guardada en el propio Worker con D1 (sin Firestore): sin fotos, automática tras cada cambio, y al entrar con una cuenta que ya tenía copia se junta con lo del móvil sin perder nada. No es sincronización entre dos móviles a la vez. El inicio de sesión usa `@capgo/capacitor-social-login` (solo Google) y el APK de Actions se firma con una clave de depuración fija para que Google lo acepte. Configuración en `docs/copia.md`.
   - *Decidido antes de la Fase 5 (ronda de mejoras):* los cálculos de objetivos se rehacen con base científica documentada en `docs/calculos.md` (sección «Decisiones adoptadas»). Sin datos corporales no hay objetivo: se registran comidas y se ven los totales. El perfil añade un apodo para saludar, la pregunta de entrenamiento de fuerza y una pregunta de situaciones (embarazo o lactancia, TCA, enfermedad renal) que desactiva los objetivos. «Hoy» muestra también la fibra. Se añade al alcance una lista de recetas enlazadas (solo enlaces a la web original, sin copiar contenido).
   - *Decidido en las correcciones tras la prueba en el móvil:* una comida guarda **cuándo se comió**, no cuándo se registró. Antes de guardar, al repetir y desde el detalle se eligen el día (hoy, ayer u otro anterior, nunca futuro), la hora y el tipo; por defecto, ahora. Al cambiar la hora se propone el tipo que corresponde, salvo que se haya elegido a mano. Repetir o añadir un favorito pide siempre confirmación, y eliminar una comida también; los dos conservan «Deshacer». El formato guardado y el de la copia en la nube no cambian. Los menús del sistema se sustituyen por hojas con el diseño de Miga. Las recetas tienen su propia sección en el menú, «Recetas recomendadas»: 30 en español y 9 en inglés, precargadas y filtradas por objetivo, que se abren en el navegador. Con una situación especial se avisa y no se propone perder peso; con TCA tampoco se muestran kcal (`docs/recetas.md`).
   - **Segunda ronda de correcciones (antes de la Fase 5), en la rama `fix/correcciones-prueba-2`.** Una fase por sesión; al terminar la última, APK para probar en el móvil y decidir si se sigue con la Fase 5.
     1. **Modo claro y oscuro (hecha):** elegir Automático, Claro u Oscuro en Perfil, después de «¿Cómo se calcula?».
     2. **Menú lateral (hecha):** quitar el botón de tres rayas. En su lugar, una pestaña con flechas pegada al borde derecho, en la parte de arriba para no estorbar, que se abre al tocarla o al arrastrarla; se cierra también arrastrando. Animación al cerrarse (tocar fuera, «atrás», cerrar o elegir sección), igual que al abrirse. Ojo con el gesto «atrás» de Android en ese borde.
     3. **Historial y Progreso (hecha):** al cambiar de semana o de mes, el contenido se desliza hacia el lado que toca en vez de cambiar de golpe; también deslizando el dedo. Sin animación con «reducir movimiento».
     4. **Perfil sin cajas (hecha):** quitar las tarjetas y recuadros redondeados; el contenido va directamente sobre la pantalla, separado por líneas y espacio. El patrón está en `docs/diseno.md` («Pantalla sin cajas») para la fase 5.
     5. **Resto de la app sin cajas y cierre (hecha):** el mismo criterio en las demás pantallas (tarjetas, avisos, selectores y campos), el logo del propietario en la app, el icono y la pantalla de arranque, repaso completo en claro y oscuro, a 320 y 360 px y con letra grande, y APK.
5. **Preparar Play Store:** accesibilidad, rendimiento, política de privacidad, borrado de datos, firma de release y prueba cerrada con amigos. → entregable: versión lista para publicar.

## Forma de trabajar
- **Flujo de Git: commits y Pull Requests.** Ningún cambio va directo a `main`:
  1. Cada tarea o cambio se hace en su propia rama (por ejemplo, `feat/analisis-foto` o `fix/guardado-historial`).
  2. Los commits son pequeños y tienen mensajes claros.
  3. Al terminar, se abre una **PR** hacia `main` con la descripción del cambio.
  4. La PR solo se integra cuando **pasan todos los checks** del repositorio y tú la has revisado. Claude nunca hace el merge por su cuenta.
- **Excepción "yolo" para cambios minúsculos:** si un cambio es mínimo y pasar los checks no aporta nada, se integra **sin esperar a los checks**.
  - **Cuándo vale:** erratas, textos o traducciones, comentarios, documentación (README, BRIEF) o un ajuste visual trivial (un color, un margen).
  - **Cuándo nunca vale:** lógica de la app, dependencias, configuración de build o CI, backend, Firebase, reglas de seguridad o cualquier cosa que toque datos del usuario. Ante la duda, se hace el flujo normal.
  - **Cómo se decide:** Claude lo propone diciendo "esto es un yolo" y tú lo apruebas. Sigue yendo en su rama y su PR, para que quede registrado, pero se integra sin esperar a los checks.
  - Si se activa la protección de `main` que exige checks, el merge yolo necesitará tu permiso de administrador para saltársela.
- **Checks del repositorio antes de desarrollar:** los checks de CI se generan con **la skill que estás preparando**. No se escribe código de la app hasta que estén en marcha.
- **Revisión:** por fases cortas. Cada fase termina con un APK que pruebas en tu móvil.
- **Autonomía de Claude:** decide lo técnico y te consulta lo importante (diseño, costes, cambios de alcance).
- **Control de versiones:** GitHub desde el primer día, para que no se vuelva a perder el código.
- **Entre sesiones:** este `BRIEF.md` irá en la raíz del repositorio y sirve de contrato. Si algo de "No entra" o "A barajar" se quiere añadir, se pregunta antes y se actualiza el brief.
