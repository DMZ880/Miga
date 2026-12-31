# Sistema de diseño de Miga · dirección «Miga y corteza»

Evolución de «Hogaza» (Fase 1, 19 de diciembre de 2026), aprobada por el propietario el 21 de diciembre de 2026 antes de la Fase 5. Se eligió entre tres propuestas (A «Obrador», B «Papel de horno» y C «Miga y corteza») en el lienzo privado «Miga · comparación de tipografías», página «Rediseño de «Hoy»».

## Dirección

«Hogaza» funcionaba, pero tanto radio grande, tanta pastilla y tanta tarjeta flotante la hacían parecer una plantilla. «Miga y corteza» conserva la paleta de pan y la calidez, y cambia la forma:

- **Bandas, no tarjetas.** Lo que resume (el día en «Hoy», el gráfico del historial y del progreso, los totales de un plato) ocupa todo el ancho sobre `superficie2` (harina) y termina en un **filo de corteza** de 3 px en `primario`. Es el gesto propio de la app.
- **Listas sobre el fondo.** Las comidas, los días del historial y los alimentos de la corrección son filas del propio fondo separadas por líneas de 1 px, sin cajas.
- **Sin cajas.** Nada va dentro de un recuadro redondeado: ni tarjetas, ni avisos, ni campos, ni opciones. El contenido está sobre la pantalla y lo separan barras y líneas. Solo van rellenos el botón principal (radio 8) y las bandas; solo es redondo lo que lo es de verdad (el anillo, el disparador de la cámara).
- **Una sola letra con carácter:** Bricolage Grotesque, gruesa en titulares y cifras, abierta y algo más pesada en lo pequeño para que se lea bien.

## Principios

- **Casera y cálida.** Colores de corteza y miga, titulares con carácter y números muy claros, todo en Bricolage Grotesque.
- **Lo importante, grande.** En «Hoy» mandan las kcal restantes y el botón «Añadir comida». Las cifras usan cifras tabulares para que no bailen.
- **De la foto a la comida guardada en 3 toques:** «Añadir comida» (abre la cámara), disparar (el análisis empieza solo) y «Guardar». Corregir es opcional.
- **Honestidad.** El resultado siempre muestra «Valores aproximados» y el nivel de confianza.
- **Accesible.** Contraste WCAG AA en claro y en oscuro, textos en `rem` para respetar el tamaño de letra del sistema, zonas táctiles de al menos 48 px y nada que dependa solo del color: cada macro lleva su nombre.

## Dónde está cada cosa

| Archivo | Qué contiene |
|---|---|
| `src/diseno/tokens.ts` | Fuente de verdad: colores claro y oscuro, tipografía, espacios, radios, tamaños, iconos y movimiento |
| `src/diseno/tokens.css` | Los mismos tokens como variables CSS `--miga-*` (se importa en `main.tsx`) |
| `src/diseno/tokens.test.ts` | Comprueba que el CSS coincide con el TS y que todos los pares de color cumplen el contraste |
| `src/diseno/contraste.ts` | Cálculo del contraste WCAG |
| `src/diseno/iconos.ts` | Trazados de los iconos (cuadrícula de 24) |
| `src/diseno/marca/logo-miga.png` | Logo original (1184 × 1050, transparente). Es la fuente: no se edita a mano |
| `scripts/generar-logo.mjs` | Genera desde él todo lo demás: `node scripts/generar-logo.mjs` |
| `src/diseno/marca/logo.webp` | Logo dentro de la app (`src/ui/Logo.tsx`) |
| `public/favicon.png` | Icono para la web |
| `android/app/src/main/res/drawable-xxxhdpi/ic_launcher_*.webp` | Icono adaptativo de Android, con versión monocroma para Android 13+ |
| `android/app/src/main/res/drawable-xxhdpi/` y `drawable-night-xxhdpi/` | Logo de la pantalla de arranque, en claro y en oscuro |
| `android/app/src/main/res/values/colores.xml` y `values-night/` | Fondo de la app y del icono, para lo que pinta Android |

Si cambias un token, cámbialo en `tokens.ts` y en `tokens.css`. El test falla si no coinciden o si un color deja de cumplir el contraste.

## Color

Modo claro por defecto. El oscuro se activa según el sistema y se puede forzar con `data-tema="oscuro"` (o `"claro"`) en `<html>`. La persona lo elige en Perfil › «Modo claro u oscuro» (Automático, Claro u Oscuro): se aplica al momento, también a las barras de Android (iconos y fondo, `TemaPlugin.java`), y se recuerda en ese móvil (`src/diseno/tema.ts`); no va en la copia en la nube.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `fondo` | `#FBF6EE` | `#1A130E` | Fondo de pantalla |
| `superficie2` | `#F3E8D8` | `#33271E` | Bandas a todo lo ancho, barras entre secciones, pistas de barras |
| `borde` | `#E6D8C4` | `#3D3026` | Líneas de 1 px entre filas |
| `texto` | `#2B1D14` | `#F6EDE2` | Texto principal (15,1:1 y 15,9:1) |
| `texto2` | `#5E4838` | `#C9B4A0` | Texto secundario (7,9:1 y 9,2:1) |
| `primario` | `#8C3414` | `#E8834F` | Botón principal, enlaces, anillo, filo de las bandas (7,5:1 y 6,8:1) |
| `sobrePrimario` | `#FFFFFF` | `#1A130E` | Texto sobre el primario |
| `primarioSuave` | `#F7E4D9` | `#3F2519` | Fondo de opción seleccionada |
| `miel` | `#E9B44C` | `#E9B44C` | Fondo del icono de la app y acción del aviso emergente, nunca texto sobre fondo claro |
| `exito` | `#5C6B2A` | `#A9BC63` | Confianza alta, objetivo cumplido |
| `aviso` | `#B37800` | `#E9B44C` | Confianza media (solo puntos y gráficos) |
| `error` | `#B3261E` | `#FFB4AB` | Errores y confianza baja |
| `colorCamara` | `#14100D` | `#14100D` | La cámara es siempre oscura |

**Cámara** (`coloresCamara`, variables `--miga-camara-*`, iguales en claro y en oscuro): `superficie` `#2A1F17` (visor), `borde` `#4A3A2E`, `texto` `#F6EDE2`, `texto2` `#C9B4A0` y `disparador` `#F2905F` (centro del botón de disparar, lo elegido y el botón de la cámara del sistema).

El primario se oscureció en este rediseño (antes `#A8401B` y `#F2905F`): los botones pesan más y el texto blanco sobre el principal pasa de 6,2:1 a 8:1. `texto2` también se oscureció un poco para que fechas y unidades se lean mejor.

**Macros** (gráficos, al menos 3:1 sobre el fondo y sobre la banda):

| Macro | Claro | Oscuro |
|---|---|---|
| Proteínas | `#8C3414` | `#E8834F` |
| Carbohidratos | `#B37800` | `#E9B44C` |
| Grasas | `#6E7F33` | `#A9BC63` |
| Fibra | `#3F7A6A` | `#6FC2A8` |
| Azúcares | `#C0577A` | `#EE8FAE` |

## Tipografía

- **Bricolage Grotesque** para todo, empaquetada con la app (`@fontsource-variable/bricolage-grotesque`, archivo `opsz.css`: ejes de peso y de tamaño óptico). Es libre (licencia OFL). Con `font-optical-sizing: auto`, a tamaños pequeños la letra se abre y gana contraste.
- **Titulares** en 700–750 con tracking −0,015 em; **cifras** en 750–800 con `font-variant-numeric: tabular-nums`.
- **Letra grande del sistema:** nada se sale de la pantalla a 320 px con la letra al 200 %. Los grupos de botones, los selectores y los avisos pasan de línea cuando no caben. Los anchos mínimos que dependen del texto llevan `ch` además de `rem`: el WebView de Android agranda la letra, pero no los `rem`.
- **Legibilidad de lo pequeño:** nada baja de 13 px y todo lo que mide menos de 16 px va como mínimo en peso 450 (fechas, horas y unidades en 500). El test de tokens lo comprueba.
- Se quitó el eje `SOFT` de Fraunces (`--miga-ajustes-titulares` ya no existe).

| Estilo | Tamaño / interlineado | Peso | Uso |
|---|---|---|---|
| `titulo1` | 34 / 40 | 750 | Título de pantalla |
| `titulo2` | 24 / 30 | 700 | Nombre del plato en el resultado |
| `titulo3` | 20 / 26 | 700 | Secciones («Comidas de hoy») |
| `cifraGrande` | 44 / 48 | 800 | Kcal restantes, total del plato |
| `cifra` | 26 / 32 | 750 | Totales en la corrección |
| `boton` | 17 / 24 | 700 | Botones |
| `cuerpo` | 16 / 24 | 400 | Párrafos, nombre del plato en las filas |
| `cuerpoCompacto` | 15 / 22 | 450 | Textos de apoyo |
| `pequeno` | 14 / 20 | 500 | Fechas, horas, unidades, ayudas |
| `mini` | 13 / 18 | 500 | Nombres de los macros y del gráfico (mínimo de la app) |

Los tamaños están en px de referencia y en CSS van en `rem`.

## Espacios, radios y tamaños

- **Espacios** (múltiplos de 4): 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64 → `--miga-espacio-1` a `--miga-espacio-16`. Margen lateral de pantalla: 20.
- **Radios:** `xs` 2 (barras de los gráficos y casilla de verificación) · `boton` 8 (botón relleno) · `circulo` (solo el disparador de la cámara). No hay más porque no hay cajas que redondear.
- **Tamaños:** zona táctil mínima 48 · botón principal 56 de alto · iconos 24.
- **Movimiento:** 150 y 250 ms con `cubic-bezier(0.2, 0, 0, 1)`. Con «reducir movimiento» pasan a 0.

## Iconos

Trazo de 1,75 px, extremos y uniones redondeados, sin relleno, en `currentColor`, sobre una cuadrícula de 24. Los trazados están en `src/diseno/iconos.ts`. En la Fase 2 se pintan con un componente `<Icono nombre="camara" />` que crea un `<path>` por trazado.

Iconos disponibles: `hoy`, `historial`, `progreso`, `favoritos`, `perfil`, `recetas`, `tirar`, `camara`, `escribir`, `galeria`, `flash`, `analisis`, `comida`, `repetir`, `anadir`, `quitar`, `perder`, `mantener`, `ganar`, `volver`, `avanzar`, `desplegar`, `externo`, `cerrar`, `hecho` e `info`.

Un botón que solo tiene icono lleva siempre `aria-label`.

## Logo e icono de la app

El logo es del propietario: una rebanada de pan mordida con «MI» en negro. **No se rediseña, no se recorta y nunca lleva fondo blanco.** Todas las versiones salen de `logo-miga.png` con `node scripts/generar-logo.mjs`, que además ennegrece las motas grises que dejó el recorte en el contorno.

- **En la app** (`Logo`): grande en la bienvenida y pequeño, junto a «Miga», en la cabecera del menú.
- **En oscuro:** las letras y el contorno son negros y sobresalen del pan, así que llevan alrededor un filo fino color harina (`#F3E8D8`). En la app lo pone el CSS (`--filo-logo`, 1 px a cualquier tamaño); en el favicon y en la pantalla de arranque oscura va en la imagen. El dibujo no cambia.
- **Icono de Android:** el logo entero dentro del círculo seguro de 66 dp, sobre `miel`, donde destacan tanto el pan como el negro. La versión monocroma (Android 13+) es la silueta con las letras caladas; donde las letras se salen del pan, un borde fino las cierra.
- **Pantalla de arranque:** el logo sobre `fondo`, claro u oscuro según el modo elegido en Perfil: Android lo recuerda desde la versión 12 (`TemaPlugin.java`). En versiones anteriores sigue el modo del móvil, porque se enseña antes de que arranque la app. Después, y hasta que se pinta la app, se ve ese mismo color.
- **Pendiente:** el PNG de 512 px para la ficha de Play Store (Fase 5 del proyecto).

## Patrones de interfaz

### Pantalla sin cajas

Es la única forma de componer una pantalla: el contenido va plasmado en ella, separado por barras, líneas y espacio. **Cada línea dice algo distinto:**

| Línea | Significa |
|---|---|
| Barra de 8 px en `superficie2`, de lado a lado | Empieza otro trozo de pantalla |
| Línea de 1 px en `borde` | Separa filas o sostiene un grupo de opciones |
| Línea de 1 px en `texto2` | Aquí se escribe o se cambia un valor |
| Filo de 3–4 px en `primario` | Lo elegido, el campo activo o el final de la banda |
| Línea de 3 px en `error`, con icono y mensaje | Valor que hay que corregir |

- **Sección** (`src/ui/Seccion.tsx`): trozo de lado a lado con relleno de 24 × 20, el título en `titulo3` y, si hace falta, una línea de ayuda. Con `tono="banda"` se pinta como banda. El pie de la pantalla lleva una línea fina encima.
- **Banda** (`.banda`): bloque de lado a lado sobre `superficie2` con un filo inferior de 3 px en `primario`, para lo que resume: el día en «Hoy» (sube hasta arriba, bajo la barra de estado) y en «Día», el gráfico del historial y del progreso, los totales de un plato, el objetivo diario en Perfil y, fija arriba, los totales de la corrección. Una por pantalla.
- **Nota** (`src/ui/Nota.tsx`): icono `info` y texto sobre el propio fondo. «Valores aproximados» (`AvisoAproximado`) es una nota y va siempre en el resultado del análisis.
- **Lo que se despliega** («¿Cómo se calcula?», las situaciones especiales, los días del historial) abre y cierra en 250 ms. En un WebView antiguo aparece sin animación.

### Botones y acciones

- **Principal:** el único relleno. 56 de alto, radio 8, fondo `primario`, texto `sobrePrimario`. Uno por pantalla. Al pulsarlo baja 1 px y se oscurece.
- **Secundario:** mismo alto, sin relleno, texto `primario`. Acompaña al principal en el pie («Corregir», «Cancelar», «Escribir»).
- **Acciones** (`.acciones` con `Boton variante="fila"`): filas de lado a lado de 56 de alto con icono y texto en `primario` (`error` si borra), separadas por líneas. Las descripciones recientes y los favoritos de «Describir con texto» son filas iguales con el texto en `texto`.
- **De texto:** suelto, para lo menos importante. **De icono:** 48 × 48, sin fondo.
- **Eliminar:** botón de texto con icono en `error`; en la confirmación, relleno `error` con texto `sobrePrimario`, y el foco empieza en «Cancelar».

### Campos y opciones

- **Campo** (`.campo__control`): sin fondo ni borde, sobre su línea, que engorda a 3 px al entrar. El menú de opciones y el campo grande de «Describir con texto» son iguales.
- **Fila de campo** (`.campo-fila`): etiqueta a la izquierda y valor a la derecha, en 20 px y peso 700, con el mensaje debajo. Con opciones en vez de valor (`.campo-fila--opciones`), estas pasan debajo de la etiqueta si no caben.
- **Selector** (`src/ui/Selector.tsx`): las opciones comparten una línea fina. La elegida lleva un filo de corteza que crece desde el centro (250 ms), más peso y color `primario`. `SelectorModo` es el de «Foto / Escribir».
- **Paso a paso** (`src/ui/PasoAPaso.tsx`): la cifra a la izquierda, sobre su línea y con la unidad pegada; a la derecha, − y + en `primario`, separados por un filo. `grande` (Perfil): cifra en `cifraGrande` y botones de 52 px; normal (gramos y hora): 20 px y botones de 48. Con letra grande, en el `grande`, − y + bajan a otra línea. Las cantidades cambian de 10 en 10 g (5 g en aceites).
- **Casilla** (`.casilla`): cuadrado de 24 con radio 2 y borde de 2 px en `texto2`; marcada, relleno `primario` con la marca en `sobrePrimario`.
- **Menú de opciones** (`src/ui/Desplegable.tsx`): campo con flecha que abre una hoja con filas de 56 de alto (nombre y explicación); la elegida va en `primarioSuave` con una marca. Nunca se usa `<select>`.

### Datos

- **Resumen del día:** anillo de 112 px con trazo de 14 y extremos rectos (pista `borde`, progreso `primario`; crece con la letra), el porcentaje dentro y, al lado, las kcal restantes en `cifraGrande`. Debajo, los macros. Si faltan datos para calcular los límites, una nota dice cuáles, con el botón «Completar mi perfil».
- **Macros en columnas** (`src/ui/CifrasMacros.tsx`): cada uno bajo un filo de 4 px de su color, con su nombre y sus gramos. Con meta («86 / 120 g») van de dos en dos y el filo se llena según la meta; sin meta (los totales de un plato), de tres en tres y con el filo entero. Con letra grande, en una columna.
- **Fila de comida:** línea `borde` debajo. Miniatura cuadrada de 44 o icono a ras del margen, momento y hora en `pequeno`, plato en `cuerpo` 600 y las kcal a la derecha con cifras tabulares. Si no lleva el botón de repetir, una flecha indica que se abre. La recién guardada se tiñe de `primarioSuave` de lado a lado.
- **Fila de receta:** como la de comida, sin miniatura. Título completo en `cuerpo` 600 (no se corta), tipo y kcal por ración, y la web de origen, con «En inglés» si hace falta. Toda la fila es un enlace y el icono `externo` en `primario` indica que sale de la app; el lector de pantalla añade «Se abre en el navegador».
- **Medias del progreso:** una fila por dato, con el nombre a la izquierda y la cifra a la derecha.
- **Barra de macro** (Progreso): 6 de alto, radio 2, pista `superficie2`, nombre y «valor / objetivo g».
- **Confianza** (`NivelConfianza`): un punto cuadrado `exito`, `aviso` o `error` y el texto «Confianza alta», «media» o «baja».
- **Gráfico de kcal por día:** barras `primario` de 9 rem de alto, con la línea del objetivo discontinua en `texto2` y su cifra encima. Los días sin comidas son una raya de 3 px en `borde` y los que aún no han llegado no se dibujan. El eje llega a 1,25 veces el objetivo o al día más alto, redondeado a centenas. En la semana, cada barra es un botón que abre el resumen de ese día y debajo van la inicial y el número del día; en el mes las barras no se tocan (son demasiado estrechas) y solo se rotulan el 1, el 8, el 15, el 22 y el 29. Hoy va en negrita.

### Lo que aparece encima

- **Hoja** (`src/ui/Hoja.tsx`): panel que sube desde abajo, de lado a lado (como mucho 36 rem), sobre `fondo`, con filo de corteza de 3 px arriba, título, botón de cerrar y botones fijos abajo. Sirve para menús y confirmaciones en lugar de los del sistema. Es un `<dialog>` modal como el menú lateral: se cierra con Escape, tocando el velo, con el botón de cerrar o con el «atrás» de Android, y devuelve el foco a quien la abrió.
- **Cuándo se comió** (`SelectorCuando` y `EditorCuando`): fila de lado a lado «Comida · Hoy · 14:05 · Cambiar» que abre una hoja con el día («Hoy», «Ayer» u «Otro día», que despliega un calendario propio, con el elegido sobre un filo), la hora (− y + de hora en hora y de 5 en 5 minutos, o escrita) y el tipo. Una hora de hoy que aún no ha llegado no se puede guardar: se avisa y se ofrece «Fue ayer».
- **Aviso emergente:** franja de lado a lado pegada encima del pie, fondo `texto`, texto `fondo` y la acción «Deshacer» en `miel` (en claro) o `primario` (en oscuro). Si la comida queda en otro día, lo dice («Guardado en Comida de ayer»).

### Cámara

Siempre oscura y con sus propios colores. Los botones y la indicación de arriba van sobre una franja oscura translúcida de lado a lado, para que se lean con cualquier foto; la linterna encendida lleva un filo. Galería es solo el icono.

## Navegación: menú lateral

Ya no hay barra inferior ni botón de tres rayas. Las secciones (Hoy, Historial, Progreso, Favoritos, Recetas recomendadas y Perfil) están en un **menú lateral** que sale con una **pestaña** pegada al borde derecho, arriba, en Hoy, Historial, Progreso, Favoritos y Recetas recomendadas. Las demás pantallas llevan «volver». Al Perfil se llega solo desde el menú (y desde «Completar mi perfil» en «Hoy» si faltan datos).

- **Pestaña:** el filo de corteza del panel, ensanchado: `primario`, 20 de ancho por 56 de alto, cortada en diagonal arriba y abajo, con dos flechas (icono `tirar`) en `sobrePrimario`. Mide lo mismo que el margen lateral, así que nunca tapa el contenido. La zona que se toca es de 48 × 56. Va a 12 del borde superior y se desplaza con la pantalla: no flota sobre las listas. Los títulos que quedan a su altura llevan `.junto-a-pestana`.
- **Panel:** se despliega **desde la derecha y por encima** de la pantalla, sin moverla, con la pestaña enganchada a su filo (las flechas se dan la vuelta). Ancho `min(20rem, 86vw)`, fondo `fondo`, filo izquierdo de 3 px en `primario`, cabecera `superficie2` con el logo, «Miga» y el botón de cerrar. Detrás, un velo oscuro al 55 %.
- Cada sección es una fila de 56 de alto con icono y nombre; la actual va con fondo `primarioSuave`, texto `primario` y `aria-current="page"`. Perfil va separado por una línea.
- **Abrir:** tocar la pestaña o arrastrarla hacia la izquierda. **Cerrar:** arrastrar hacia la derecha, tocar el velo o la pestaña, el botón de cerrar, Escape o el «atrás» de Android (`src/ui/atras.ts`: lo que esté abierto encima atiende el «atrás» antes de que la app cambie de pantalla).
- **Arrastre** (`src/ui/arrastre.ts`, con tests): el panel y el velo siguen al dedo. Al soltar deprisa (0,4 px/ms o más) manda el sentido; despacio, cambia de estado si se ha recorrido al menos un 35 %. Un toque o un movimiento vertical no arrastran.
- **Movimiento:** 250 ms al abrir y al cerrar, siempre (también al elegir una sección: la pantalla nueva aparece debajo mientras el panel se va); menos si ya está a medio camino. Con «reducir movimiento», sin animación, aunque sigue al dedo.
- Es un `<dialog>` modal (`src/ui/MenuLateral.tsx`), uno solo para toda la app, puesto en `App.tsx`: el foco queda atrapado dentro y el resto de la pantalla inerte; empieza en la sección actual y vuelve a la pestaña al cerrar. La pestaña lleva `aria-label`, `aria-haspopup="dialog"` y `aria-expanded`.
- **Gesto «atrás» de Android:** el borde derecho también es «atrás», así que se reserva solo el rectángulo de la pestaña (`src/ui/zona-gesto.ts` y `ZonaGestoPlugin.java`). En el resto del borde, con el menú abierto y en las pantallas sin pestaña, «atrás» funciona como siempre.

## Pasar de semana o de mes

En Historial y Progreso, al cambiar de periodo el contenido **se desliza hacia el lado que toca**: lo anterior entra por la izquierda y lo siguiente, por la derecha. Se mueven el nombre del periodo y todo lo que depende de él; el título, la pestaña del menú, «Semana / Mes» y los botones ← → se quedan quietos.

- **Con los botones:** 250 ms. Cada pulsación cuenta al momento; si se pulsa varias veces seguidas, las semanas pasan una tras otra desde donde se vean, sin esperar a que acabe la anterior.
- **Con el dedo**, sobre el contenido o el nombre: lo sigue a la par. Al soltar deciden las mismas medidas que en el menú (0,4 px/ms o un 35 % del ancho). Más allá del periodo actual se resiste (cede como mucho un cuarto de pantalla) y vuelve. Los 24 px de cada borde se dejan al gesto «atrás» de Android, y lo vertical, a desplazar la pantalla.
- **«Semana» ↔ «Mes»:** no hay un lado natural, así que uno se funde con el otro en el mismo sitio (250 ms).
- **Alto:** pasa poco a poco del de un periodo al del otro.
- **Datos** (`src/datos/ventana.ts`): se leen a la vez el periodo que se ve y sus vecinos. Si el que entra aún no está leído, se sigue viendo el que sale hasta que llega.
- **Sin animación** al entrar en la pantalla, al volver de un día o de una comida, al cambiar los datos y con «reducir movimiento» (aunque sigue al dedo).
- **Accesibilidad:** las páginas vecinas son `inert`. El nombre se anuncia una vez, desde un texto aparte con `aria-live`. En el periodo actual → lleva `aria-disabled` en vez de `disabled`, para no perder el foco.
- **Código:** `useDeslizar.ts` (movimiento y gesto), `Pista.tsx` (por donde pasan las páginas), `NavegadorPeriodo.tsx` (← nombre →) y `deslizar.ts` (cálculos, con tests), en `src/ui/`.

## Pantallas y flujo

1. **Bienvenida:** el logo, qué hace la app, «Empezar», «Ya usaba Miga: recuperar mi copia» (solo si la copia está configurada; si la copia trae perfil, va directo a «Hoy») y el aviso de valores aproximados.
2. **Perfil y objetivos:** perder, mantener o ganar peso (ajusta la sugerencia de kcal), calorías y proteína diarias. Después de «¿Cómo se calcula?», el modo claro u oscuro. Fuera de la primera vez, también la sección «Copia en la nube»: «Activar con Google» o, ya conectada, la cuenta, la última copia, «Hacer copia ahora», «Desconectar» y «Borrar la copia de la nube» (en `error`, con confirmación en la propia sección).
3. **Hoy:** saludo, fecha y pestaña del menú; la banda con el anillo de kcal, los macros, el aviso si faltan datos en el perfil y los análisis con IA que quedan hoy; las comidas del día sobre el fondo; «Añadir comida» (cámara) y «Escribir».
4. **Cámara:** siempre oscura, guía de encuadre, cambio a «Escribir», galería y una nota opcional (lápiz a la derecha del disparador) para contar lo que no se ve, como el aceite. Al disparar empieza el análisis.
5. **Analizando:** estado automático, sin toques.
6. **Describir con texto:** campo de texto, recientes y favoritos. Un favorito no gasta análisis y se confirma antes de añadirlo.
7. **Resultado:** plato, confianza, cuándo se comió (día, hora y tipo), aviso, kcal, proteínas, carbohidratos, grasas, fibra y azúcares, alimentos con su cantidad (en `error`, «Revísalo: sus cifras no cuadraban» si el servidor lo ha marcado), «Corregir» y «Guardar».
8. **Corrección manual:** cambiar gramos, quitar alimentos y añadir ingredientes, con los totales al momento.
9. **Hoy tras guardar:** la comida nueva y el aviso «Guardado en Comida · Deshacer».
10. **Historial:** semanas con ← → o deslizando, el gráfico de kcal de la semana con «Ver progreso», días desplegables (kcal frente al objetivo, número de comidas y «quedan X kcal», «objetivo cumplido» si queda a menos de un 5 %, o «X kcal por debajo / por encima») y «Repetir» en cada comida.
11. **Día:** el mismo resumen que «Hoy» (anillo y macros) para cualquier día, con ← → para cambiar de día. Se abre con «Ver el resumen del día».
12. **Detalle de una comida:** se abre al tocarla en «Hoy», el historial o un día. Cambiar el día, la hora y el tipo, «Corregir» (la misma corrección manual), estrella de favorita, «Repetir» y «Eliminar» (con confirmación y «Deshacer»).
13. **Favoritos:** tus favoritos y sugerencias (las más repetidas y luego las más recientes). Al tocar una se confirman el plato, sus kcal y cuándo se comió, y se añade sin gastar análisis; la estrella la guarda o la quita. Los favoritos también salen en «Describir con texto».
14. **Progreso** (Fase 4): se abre desde el menú lateral o desde el historial. «Semana» o «Mes» con ← → o deslizando, el gráfico de kcal, tres filas (media diaria de kcal, proteína media y días en el objetivo) y las barras de macros de media al día. Las medias cuentan los días ya terminados con comidas; si aún no hay ninguno, el de hoy.
15. **Recetas recomendadas:** se abre desde el menú lateral. Filtro «Perder peso», «Mantener» y «Ganar peso», que empieza en el objetivo del perfil, y una lista de enlaces a la web de origen. Con una situación especial lleva un aviso encima del filtro; con TCA no hay «Perder peso» ni kcal (`docs/recetas.md`).

Las secciones principales llevan la pestaña del menú lateral arriba a la derecha; el aviso emergente se coloca siempre justo encima del pie.

El prototipo de la Fase 1 está en el lienzo «Miga · Identidad visual» y la propuesta elegida de ese rediseño en «Miga · comparación de tipografías» (ambos privados del propietario).

## Textos y números

- Los textos van en `src/i18n/es.ts`, nunca escritos dentro de los componentes.
- Los números se formatean con `Intl.NumberFormat('es-ES')`: `1240` (sin punto en cifras de cuatro dígitos), decimales con coma y un espacio antes del porcentaje (`41 %`).
