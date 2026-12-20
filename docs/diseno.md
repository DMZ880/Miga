# Sistema de diseño de Miga · dirección «Hogaza»

Aprobado por el propietario en la Fase 1 (19 de diciembre de 2026). Es la referencia para programar las pantallas a partir de la Fase 2.

## Principios

- **Casera y cálida.** Colores de corteza y miga, titulares con alma (Fraunces) y una lectura de números muy clara (Inter).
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
| `src/diseno/marca/` | Logo e iconos de la app en SVG |
| `public/favicon.svg` | Icono para la web |
| `android/app/src/main/res/drawable/ic_launcher_*.xml` | Icono adaptativo de Android, con versión monocroma para Android 13+ |

Si cambias un token, cámbialo en `tokens.ts` y en `tokens.css`. El test falla si no coinciden o si un color deja de cumplir el contraste.

## Color

Modo claro por defecto. El oscuro se activa según el sistema y se puede forzar con `data-tema="oscuro"` (o `"claro"`) en `<html>`.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `fondo` | `#FBF6EE` | `#1A130E` | Fondo de pantalla |
| `superficie` | `#FFFFFF` | `#251B14` | Tarjetas, listas, barra inferior |
| `superficie2` | `#F3E8D8` | `#33271E` | Pistas de barras, chips, avisos |
| `borde` | `#E6D8C4` | `#3D3026` | Bordes de 1 px |
| `texto` | `#2B1D14` | `#F6EDE2` | Texto principal (15,1:1 y 15,9:1) |
| `texto2` | `#6B5443` | `#C9B4A0` | Texto secundario (6,6:1 y 9,2:1) |
| `primario` | `#A8401B` | `#F2905F` | Botón principal, enlaces, anillo (5,7:1 y 7,8:1) |
| `sobrePrimario` | `#FFFFFF` | `#1A130E` | Texto sobre el primario |
| `primarioSuave` | `#F7E4D9` | `#3F2519` | Fondo de opción seleccionada |
| `miel` | `#E9B44C` | `#E9B44C` | Detalles decorativos, nunca texto |
| `exito` | `#5C6B2A` | `#A9BC63` | Confianza alta, objetivo cumplido |
| `aviso` | `#B37800` | `#E9B44C` | Confianza media (solo puntos y gráficos) |
| `error` | `#B3261E` | `#FFB4AB` | Errores y confianza baja |
| `colorCamara` | `#14100D` | `#14100D` | La cámara es siempre oscura |

**Cámara** (`coloresCamara`, variables `--miga-camara-*`, iguales en claro y en oscuro): `superficie` `#2A1F17` (visor y botones), `borde` `#4A3A2E`, `texto` `#F6EDE2`, `texto2` `#C9B4A0` y `disparador` `#F2905F` (centro del botón de disparar).

**Macros** (gráficos, al menos 3:1 sobre fondo y superficie):

| Macro | Claro | Oscuro |
|---|---|---|
| Proteínas | `#A8401B` | `#F2905F` |
| Carbohidratos | `#B37800` | `#E9B44C` |
| Grasas | `#6E7F33` | `#A9BC63` |
| Fibra | `#3F7A6A` | `#6FC2A8` |
| Azúcares | `#C0577A` | `#EE8FAE` |

## Tipografía

- **Titulares:** Fraunces, peso 650, eje `SOFT` al 100 (`font-variation-settings: var(--miga-ajustes-titulares)`).
- **Texto y números:** Inter. Los valores nutricionales llevan `font-variant-numeric: tabular-nums`.
- Las dos son libres (licencia OFL). **En la Fase 2 se empaquetan con la app** (`@fontsource-variable/fraunces` y `@fontsource-variable/inter`) para no depender de internet. Los nombres de familia de los tokens ya cuentan con ello.

| Estilo | Tamaño / interlineado | Peso | Uso |
|---|---|---|---|
| `titulo1` | 30 / 36 | 650 | Título de pantalla |
| `titulo2` | 24 / 30 | 650 | Nombre del plato en el resultado |
| `titulo3` | 19 / 24 | 650 | Secciones («Comidas de hoy») |
| `cifraGrande` | 40 / 44 | 700 | Kcal restantes, total del plato |
| `cifra` | 26 / 32 | 700 | Totales en la corrección |
| `boton` | 17 / 24 | 700 | Botones |
| `cuerpo` | 16 / 24 | 400 | Párrafos |
| `cuerpoCompacto` | 15 / 20 | 400 | Filas de listas |
| `pequeno` | 13 / 18 | 400 | Fechas, unidades, ayudas |
| `mini` | 12 / 16 | 500 | Etiquetas de la barra inferior (mínimo de la app) |

Los tamaños están en px de referencia y en CSS van en `rem`.

## Espacios, radios y tamaños

- **Espacios** (múltiplos de 4): 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64 → `--miga-espacio-1` a `--miga-espacio-16`. Margen lateral de pantalla: 20.
- **Radios:** `xs` 8 · `s` 14 (casillas de macros) · `campo` 16 · `m` 18 (filas) · `boton` 20 · `l` 24 (tarjetas) · `pastilla`.
- **Tamaños:** zona táctil mínima 48 · botón principal 56 de alto · iconos 24.
- **Movimiento:** 150 y 250 ms con `cubic-bezier(0.2, 0, 0, 1)`. Con «reducir movimiento» pasan a 0.

## Iconos

Trazo de 1,75 px, extremos y uniones redondeados, sin relleno, en `currentColor`, sobre una cuadrícula de 24. Los trazados están en `src/diseno/iconos.ts`. En la Fase 2 se pintan con un componente `<Icono nombre="camara" />` que crea un `<path>` por trazado.

Iconos disponibles: `hoy`, `historial`, `favoritos`, `perfil`, `camara`, `escribir`, `galeria`, `flash`, `analisis`, `comida`, `repetir`, `quitar`, `perder`, `mantener`, `ganar`, `volver`, `avanzar`, `desplegar`, `cerrar`, `hecho` e `info`.

Un botón que solo tiene icono lleva siempre `aria-label`.

## Logo e icono de la app

- **Logotipo:** «miga» en minúsculas, en Fraunces 650 con `SOFT` 100 y tracking de −1 px, seguido del símbolo de la miga (`marca/miga.svg`) en color primario.
- **Icono de la app:** una rebanada de pan color harina con migas, sobre fondo terracota (`marca/icono-app.svg`). En Android es un icono adaptativo vectorial escalado al 82 % para quedar dentro de la zona segura, con versión monocroma para los iconos temáticos de Android 13+.
- **Pendiente:** el PNG de 512 px para la ficha de Play Store (Fase 5) y la pantalla de arranque (splash), que sigue siendo la de Capacitor.

## Patrones de interfaz (del prototipo)

- **Botón principal:** 56 de alto, radio 20, fondo `primario`, texto `sobrePrimario`. Uno por pantalla.
- **Botón secundario:** mismo tamaño, fondo `superficie` y borde.
- **Tarjeta:** `superficie`, borde de 1 px, radio 24, relleno de 16–20.
- **Fila de comida:** icono en un cuadrado `superficie2`, momento y hora en `pequeno`, plato en `cuerpoCompacto` 600 y las kcal a la derecha con cifras tabulares.
- **Anillo del día:** 128 px con trazo de 12; muestra el porcentaje del objetivo y, al lado, las kcal restantes.
- **Barra de macro:** 8 de alto, pista `superficie2`, nombre y «valor / objetivo g».
- **Aviso «Valores aproximados»:** bloque `superficie2` con el icono `info` en primario. Va siempre en el resultado del análisis.
- **Confianza:** chip con un punto `exito`, `aviso` o `error` y el texto «Confianza alta», «media» o «baja».
- **Selector (objetivo, modo Foto/Escribir):** opción seleccionada con fondo `primarioSuave` y borde `primario` de 2 px.
- **Paso a paso (−/+):** botones redondos de 44–52 px. Las cantidades cambian de 10 en 10 g (5 g en aceites).
- **Barra inferior:** Hoy, Historial, Favoritos y Perfil. La activa va en negrita, con una pastilla `superficie2` detrás del icono.
- **Aviso emergente:** fondo `texto`, texto `fondo` y la acción «Deshacer» en `miel` (en claro) o `primario` (en oscuro).
- **Gráfico de kcal por día** (Fase 4): barras `primario` de 9 rem de alto, con la línea del objetivo discontinua en `texto2` y su cifra encima. Los días sin comidas son una raya de 3 px en `borde` y los que aún no han llegado no se dibujan. El eje llega a 1,25 veces el objetivo o al día más alto, redondeado a centenas. En la semana, cada barra es un botón que abre el resumen de ese día y debajo van la inicial y el número del día; en el mes las barras no se tocan (son demasiado estrechas) y solo se rotulan el 1, el 8, el 15, el 22 y el 29. Hoy va en negrita.

## Pantallas y flujo

1. **Bienvenida:** qué hace la app, «Empezar», «Ya usaba Miga: recuperar mi copia» (solo si la copia está configurada; si la copia trae perfil, va directo a «Hoy») y el aviso de valores aproximados.
2. **Perfil y objetivos:** perder, mantener o ganar peso (ajusta la sugerencia de kcal), calorías y proteína diarias. Fuera de la primera vez, también cuántos análisis con IA quedan hoy y la tarjeta «Copia en la nube»: «Activar con Google» o, ya conectada, la cuenta, la última copia, «Hacer copia ahora», «Desconectar» y «Borrar la copia de la nube» (en `error`, con confirmación en la propia tarjeta).
3. **Hoy:** anillo de kcal, macros, comidas del día, «Añadir comida» (cámara) y un acceso a «Escribir».
4. **Cámara:** siempre oscura, guía de encuadre, cambio a «Escribir», galería y repetir favorito. Al disparar empieza el análisis.
5. **Analizando:** estado automático, sin toques.
6. **Describir con texto:** campo de texto, recientes y favoritos. Un favorito no gasta análisis.
7. **Resultado:** plato, confianza, momento del día, aviso, kcal, proteínas, carbohidratos, grasas, fibra y azúcares, alimentos con su cantidad, «Corregir» y «Guardar».
8. **Corrección manual:** cambiar gramos, quitar alimentos y añadir ingredientes, con los totales al momento.
9. **Hoy tras guardar:** la comida nueva y el aviso «Guardado en Comida · Deshacer».
10. **Historial:** semanas con ← →, el gráfico de kcal de la semana con «Ver progreso», días desplegables (kcal frente al objetivo, número de comidas y «quedan X kcal», «objetivo cumplido» si queda a menos de un 5 %, o «X kcal por debajo / por encima») y «Repetir» en cada comida.
11. **Día:** el mismo resumen que «Hoy» (anillo y macros) para cualquier día, con ← → para cambiar de día. Se abre con «Ver el resumen del día».
12. **Detalle de una comida:** se abre al tocarla en «Hoy», el historial o un día. Cambiar el momento, «Corregir» (la misma corrección manual), estrella de favorita, «Repetir hoy» y borrar con «Deshacer».
13. **Favoritos:** tus favoritos y sugerencias (las más repetidas y luego las más recientes). Un toque la añade a hoy sin gastar análisis; la estrella la guarda o la quita. Los favoritos también salen en «Describir con texto».
14. **Progreso** (Fase 4): se abre desde el historial. «Semana» o «Mes» con ← →, el gráfico de kcal, tres cifras (media diaria de kcal, proteína media y días en el objetivo) y las barras de macros de media al día. Las medias cuentan los días ya terminados con comidas; si aún no hay ninguno, el de hoy.

Las pantallas principales (Hoy, Historial y Favoritos) llevan la barra inferior; el aviso emergente se coloca siempre justo encima del pie y de la barra.

El prototipo navegable (lienzo «Miga · Identidad visual», privado del propietario) tiene estas pantallas en claro y en oscuro.

## Textos y números

- Los textos van en `src/i18n/es.ts`, nunca escritos dentro de los componentes.
- Los números se formatean con `Intl.NumberFormat('es-ES')`: `1240` (sin punto en cifras de cuatro dígitos), decimales con coma y un espacio antes del porcentaje (`41 %`).
