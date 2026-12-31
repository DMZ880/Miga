# Pasta, arroz y legumbre: en seco o cocido

> **Resumen.** Medido con la IA real del 24 al 30 de diciembre de 2026. La regla corrige el fallo de los envases: la frase «media bolsa de macarrones» acierta 15 de 15 veces, frente a 6 de 15 con la versión desplegada, y el error en kcal de las cinco recetas con envases baja del 17 % al 9 %. Deja un defecto conocido: en 9 de 15 platos servidos da el peso en seco («80 g») en vez del cocido, aunque con casi las mismas kcal. Por eso no cumple uno de los cuatro criterios fijados antes de medir. Aun así mejora a la versión desplegada, y se recomienda desplegarla. Se probaron otras cinco redacciones para quitar ese defecto y ninguna ha demostrado ser mejor: esta es la definitiva.

## Qué se cambia

La IA sabía que media bolsa de macarrones son 250 g, pero les ponía las kcal de la pasta ya cocida: unas 365 en vez de 873. Lo encontró el [informe de los ingredientes](precision-ingredientes.md#la-pasta-en-seco-contada-como-cocida). Para corregirlo se añade una regla a las instrucciones de la IA (`worker/src/ia/proveedor.ts`):

> Pasta, arroz, legumbres y similares: si se venden en seco y la cantidad se da por el envase (bolsa, paquete, caja), o si la persona da el peso en seco, usa el peso y los valores en seco, aunque diga que ya están cocidos. Si es un plato servido, un peso en cocido o un producto que no se vende en seco (en conserva, congelado), usa los del alimento cocido. Termina el nombre de ese alimento, no el del plato, con «(en seco)» o «(cocido)».

No cambia el formato de la respuesta ni ninguna otra regla.

## Método

- **Tres versiones.** La antigua (`36accba`, la desplegada), la nueva (`631e116`) y la nueva con el arreglo (sin commit). Todas con `gemini-3.5-flash-lite` y la configuración de producción.
- **Dos grupos de textos distintos.** Diez para ajustar la redacción y 23 para validarla. Ninguno repite las recetas ni las fotos de los informes anteriores.
- **Valores reales de la etiqueta.** Cada producto lleva su enlace en [Fuentes](#fuentes). Para la comida sin marca («200 g de arroz cocido») se usa la tabla del USDA.
- **Validación de una sola vez.** Los 23 textos y los criterios se guardaron con su huella antes de medir. Se midieron cinco veces con cada versión, 345 análisis en rondas completas y con las versiones mezcladas al azar: tres rondas el día 26 y dos el 27. La regla no se tocó después de empezar.

### Cómo se decide si acierta

Los productos en seco tienen de 308 a 361 kcal por 100 g y los cocidos, de 83 a 174. Si la respuesta da 230 o más, ha usado valores en seco; si da menos, de cocido.

- **En los textos en seco, es fallo** usar valores de cocido y quedarse por debajo del 75 % de las kcal reales. Si la IA convierte bien el peso (250 g en seco a 600 g cocidos), no es fallo.
- **En los textos cocidos, es fallo** usar valores en seco.

La excepción de la conversión se añadió después de ver el grupo de ajuste y antes de medir la validación.

## Elección de la regla

Se probaron cuatro redacciones con el grupo de ajuste, tres veces cada texto. La segunda se quedó en 14 de 30 análisis porque se agotó la cuota diaria.

| Redacción                 | Fallos en envases en seco | Error medio en kcal | Fallos en textos cocidos |
| ------------------------- | ------------------------: | ------------------: | -----------------------: |
| Sin regla (versión nueva) |                   4 de 12 |                30 % |                  0 de 15 |
| Primera                   |                   0 de 12 |                13 % |                  1 de 15 |
| Segunda (incompleta)      |                    2 de 5 |                32 % |                   0 de 7 |
| **Tercera (elegida)**     |                   0 de 12 |                21 % |                  1 de 15 |
| Cuarta                    |                   0 de 12 |                10 % |                  2 de 15 |

La primera y la cuarta contaban a veces un arroz congelado como si fuera en seco, con unas 265 kcal de más. El único fallo de la tercera fue un plato de espaguetis dado como «80 g en seco», con las kcal bien. Se tomó por un fallo menor, y la validación ha demostrado que es frecuente.

## Validación

| Criterio fijado antes de medir                                           | Resultado          | ¿Cumple? |
| ------------------------------------------------------------------------ | ------------------ | -------- |
| Envases en seco: 4 fallos de 40 como mucho                               | 3                  | Sí       |
| Gramos en seco: 1 fallo de 15 como mucho                                 | 0                  | Sí       |
| Textos cocidos: 2 fallos de 55 como mucho, y ningún texto con más de uno | 9, en dos textos   | **No**   |
| Error en kcal de los envases menor que sin el arreglo                    | 20 % frente a 33 % | Sí       |

**Fallos por tipo de texto**

| Tipo                                               |  Antigua |    Nueva | Nueva con arreglo |
| -------------------------------------------------- | -------: | -------: | ----------------: |
| En seco, por envase                                | 12 de 40 | 19 de 40 |       **3 de 40** |
| En seco, por gramos                                |  0 de 15 |  0 de 15 |           0 de 15 |
| Plato servido                                      |  0 de 15 |  0 de 15 |       **9 de 15** |
| Gramos en cocido                                   |  0 de 10 |  0 de 10 |           0 de 10 |
| Envase ya cocido (bote, vasito, congelado, ñoquis) |  0 de 30 |  0 de 30 |           0 de 30 |

**Error medio en kcal del ingrediente principal**, con la mediana entre paréntesis

| Tipo                |     Antigua |       Nueva | Nueva con arreglo |
| ------------------- | ----------: | ----------: | ----------------: |
| En seco, por envase | 29 % (21 %) | 33 % (25 %) |        20 % (1 %) |
| En seco, por gramos |   1 % (1 %) |   3 % (1 %) |         2 % (1 %) |
| Gramos en cocido    |   2 % (1 %) |   2 % (2 %) |         2 % (2 %) |
| Envase ya cocido    | 16 % (12 %) | 18 % (13 %) |       18 % (13 %) |

Los tres fallos que le quedan al arreglo en los envases son del medidor, no de la IA. En el cuscús sumó «Verduras variadas para cuscús» como si fuera cuscús. Repasados a mano, los fallos son 12 (antigua), 17 (nueva) y 0 (con arreglo). El criterio se cumple igual con las dos cuentas.

### Qué empeora: los platos servidos

| Texto                                            | Nueva                   | Nueva con arreglo               |
| ------------------------------------------------ | ----------------------- | ------------------------------- |
| «un plato de macarrones con tomate»              | 200 g cocidos, 276 kcal | 80 g en seco, 291 kcal (5 de 5) |
| «un plato de lentejas estofadas con verduras»    | 250 g cocidos, 285 kcal | 80 g en seco, 282 kcal (4 de 5) |
| «un plato de arroz blanco con dos huevos fritos» | 200 g cocidos, 260 kcal | 200 g cocidos, 260 kcal         |

- **Las kcal no cambian apenas**, porque 80 g en seco son unos 200 g cocidos. El nombre lo avisa: «Macarrones (en seco)».
- **El peso ya no es el del plato.** Si alguien pesa su plato y corrige los 80 g por 250, la app multiplica las kcal y pasa de 291 a unas 910.
- **También cambia un caso dudoso.** «100 g de macarrones con tomate frito» no dice si es en seco. Las versiones de antes lo tomaban por cocido (unas 130 kcal de pasta) y la nueva con arreglo, por seco (271). No cuenta como fallo, pero las kcal se doblan.

### Qué sigue fallando: el tamaño del paquete

El 20 % de error que queda viene de suponer mal cuánto trae el paquete, algo que esta regla no toca:

| Texto                                        |            Real |                   Nueva con arreglo |
| -------------------------------------------- | --------------: | ----------------------------------: |
| Medio paquete de arroz para risotto (500 g)  | 250 g, 855 kcal | 500 g en 4 de 5; 1581 kcal de media |
| Un cuarto de caja de cuscús (1 kg)           | 250 g, 865 kcal |           125 g en 5 de 5; 444 kcal |
| Un cuarto de paquete de arroz basmati (1 kg) | 250 g, 888 kcal |   63 g en 1 de 5; 753 kcal de media |

En el risotto sale peor que sin el arreglo: la versión nueva se equivocó de peso 1 de 5 veces y la antigua, ninguna. Con un solo texto no se sabe si es casualidad.

### Texto a texto

En cada casilla: fallos, peso medio y kcal medias del ingrediente principal, según el medidor. Los textos están en [Fuentes](#fuentes).

| Caso | Real            | Antigua                   | Nueva                      | Nueva con arreglo          |
| ---- | --------------- | ------------------------- | -------------------------- | -------------------------- |
| v01  | 250 g, 878 kcal | 0 de 5 · 250 g · 890 kcal | 3 de 5 · 340 g · 601 kcal  | 0 de 5 · 250 g · 890 kcal  |
| v02  | 125 g, 439 kcal | 0 de 5 · 125 g · 443 kcal | 0 de 5 · 125 g · 443 kcal  | 0 de 5 · 125 g · 444 kcal  |
| v03  | 250 g, 903 kcal | 3 de 5 · 350 g · 499 kcal | 5 de 5 · 230 g · 333 kcal  | 0 de 5 · 250 g · 889 kcal  |
| v04  | 250 g, 888 kcal | 4 de 5 · 213 g · 318 kcal | 4 de 5 · 350 g · 455 kcal  | 0 de 5 · 213 g · 753 kcal  |
| v05  | 250 g, 855 kcal | 1 de 5 · 250 g · 768 kcal | 0 de 5 · 300 g · 1052 kcal | 0 de 5 · 450 g · 1581 kcal |
| v06  | 250 g, 870 kcal | 0 de 5 · 250 g · 886 kcal | 1 de 5 · 270 g · 780 kcal  | 0 de 5 · 250 g · 883 kcal  |
| v07  | 250 g, 770 kcal | 4 de 5 · 320 g · 336 kcal | 1 de 5 · 645 g · 579 kcal  | 0 de 5 · 250 g · 849 kcal  |
| v08  | 250 g, 865 kcal | 0 de 5 · 125 g · 450 kcal | 5 de 5 · 255 g · 365 kcal  | 3 de 5 · 225 g · 476 kcal  |
| v09  | 120 g, 416 kcal | 0 de 5 · 120 g · 416 kcal | 0 de 5 · 120 g · 416 kcal  | 0 de 5 · 120 g · 417 kcal  |
| v10  | 75 g, 255 kcal  | 0 de 5 · 75 g · 261 kcal  | 0 de 5 · 105 g · 271 kcal  | 0 de 5 · 75 g · 265 kcal   |
| v11  | 80 g, 281 kcal  | 0 de 5 · 80 g · 281 kcal  | 0 de 5 · 80 g · 280 kcal   | 0 de 5 · 80 g · 284 kcal   |
| v12  | –               | 0 de 5 · 210 g · 328 kcal | 0 de 5 · 200 g · 276 kcal  | 5 de 5 · 80 g · 291 kcal   |
| v13  | –               | 0 de 5 · 200 g · 260 kcal | 0 de 5 · 200 g · 260 kcal  | 0 de 5 · 200 g · 260 kcal  |
| v14  | –               | 0 de 5 · 250 g · 290 kcal | 0 de 5 · 250 g · 285 kcal  | 4 de 5 · 114 g · 282 kcal  |
| v15  | 200 g, 260 kcal | 0 de 5 · 200 g · 260 kcal | 0 de 5 · 200 g · 260 kcal  | 0 de 5 · 200 g · 260 kcal  |
| v16  | 250 g, 395 kcal | 0 de 5 · 250 g · 380 kcal | 0 de 5 · 250 g · 376 kcal  | 0 de 5 · 250 g · 379 kcal  |
| v17  | 200 g, 180 kcal | 0 de 5 · 200 g · 194 kcal | 0 de 5 · 200 g · 186 kcal  | 0 de 5 · 200 g · 178 kcal  |
| v18  | 210 g, 187 kcal | 0 de 5 · 220 g · 204 kcal | 0 de 5 · 200 g · 182 kcal  | 0 de 5 · 216 g · 202 kcal  |
| v19  | 125 g, 185 kcal | 0 de 5 · 125 g · 178 kcal | 0 de 5 · 125 g · 161 kcal  | 0 de 5 · 125 g · 162 kcal  |
| v20  | 125 g, 189 kcal | 0 de 5 · 125 g · 183 kcal | 0 de 5 · 125 g · 159 kcal  | 0 de 5 · 125 g · 166 kcal  |
| v21  | 250 g, 435 kcal | 0 de 5 · 250 g · 371 kcal | 0 de 5 · 250 g · 365 kcal  | 0 de 5 · 250 g · 363 kcal  |
| v22  | 200 g, 202 kcal | 0 de 5 · 250 g · 308 kcal | 0 de 5 · 250 g · 314 kcal  | 0 de 5 · 250 g · 312 kcal  |
| v23  | –               | 0 de 5 · 71 g · 110 kcal  | 0 de 5 · 88 g · 130 kcal   | 0 de 5 · 76 g · 271 kcal   |

## Comprobaciones finales

Son los textos y las fotos de los informes anteriores. No se usaron para ajustar la regla.

### La frase de la pasta

«una lata de Atún en aceite de girasol Dia, con media bolsa de Macarrones Dia Al Diante», 15 veces con cada versión. Real: 873 kcal la pasta y 968 el total.

| Versión               | Acierta la pasta | Total medio | Error medio |
| --------------------- | ---------------: | ----------: | ----------: |
| Antigua               |          6 de 15 |    720 kcal |        31 % |
| Nueva                 |          1 de 15 |    559 kcal |        43 % |
| **Nueva con arreglo** |     **15 de 15** |   1029 kcal |         6 % |

### Las cinco recetas

Error medio en kcal, cinco veces cada texto.

| Texto          | Antigua | Nueva | Nueva con arreglo |
| -------------- | ------: | ----: | ----------------: |
| A, con envases |    17 % |  16 % |           **9 %** |
| B, con gramos  |     7 % |   7 % |               7 % |

Toda la mejora está en los macarrones, que pasan de −42 % a +1 %. Las otras cuatro recetas quedan a cinco puntos o menos de donde estaban.

### Las 25 fotos

Cada foto, tres veces: 75 análisis. Se comparan con las respuestas guardadas el día 24.

| Error medio | Antigua |   Nueva | Nueva con arreglo | Con arreglo menos nueva, en puntos (intervalo del 95 %) |
| ----------- | ------: | ------: | ----------------: | ------------------------------------------------------: |
| Kcal        |  41,7 % |  43,4 % |            44,3 % |                                   +0,9 (de −3,0 a +5,5) |
| Proteínas   |  33,5 % |  29,9 % |            34,9 % |                                  +5,1 (de +0,6 a +12,1) |
| Hidratos    |  43,6 % |  43,0 % |            44,4 % |                                   +1,3 (de −5,1 a +7,4) |
| Grasas      | 146,6 % | 157,3 % |           143,5 % |                                 −13,8 (de −28,4 a −1,3) |

- En ninguna foto ha dicho «en seco» ni ha usado valores en seco.
- En kcal e hidratos no se ve diferencia. Respecto a la nueva sin regla, empeoran las proteínas (5 puntos) y mejoran las grasas (14). Respecto a la desplegada, los cuatro valores quedan a unos 3 puntos como mucho.
- La IA pone a veces «(cocido)» en alimentos que no lo necesitan, como la patata o el brócoli. No afecta a las cifras.

## Intento de arreglar los platos servidos

El día 28 se probaron tres redacciones más, dos veces cada texto, con los ya usados y cuatro platos nuevos. Las tres ponen lo cocido como norma y lo seco como excepción.

| Redacción | Envases en seco: fallos | Platos servidos: fallos | Envase ya cocido: fallos | Frase de la pasta |
| --------- | ----------------------: | ----------------------: | -----------------------: | ----------------: |
| Quinta    |                 0 de 10 |                 0 de 20 |                  0 de 10 |          11 de 15 |
| Sexta     |                 0 de 10 |                 0 de 16 |                   2 de 6 |         sin medir |
| Séptima   |                 0 de 10 |                 0 de 16 |                   0 de 6 |         sin medir |

- **Las tres arreglan los platos servidos.** La sexta falla con el arroz congelado y la séptima toma en seco «100 g de macarrones» sin más.
- **La quinta estropea lo principal.** Con ella la frase de la pasta falla 4 de 15 veces, y cada fallo son unas 500 kcal de menos. El defecto de los platos servidos apenas mueve las kcal, así que no compensa.
- En las cinco recetas, la quinta se equivoca un 6 % con envases y un 6 % con gramos. En 64 análisis de fotos no se nota diferencia.

### Última tanda

El día 30 se midieron las dos últimas redacciones, tres veces cada una, con 15 textos: ocho listas cortas de envases como la que falló con la quinta, y siete de los casos difíciles. El orden y los criterios se fijaron el 28, antes de medir. Para seguir adelante, una redacción podía fallar como mucho 1 de 24 envases y 1 de 18 textos cocidos.

| Redacción | Envases en seco: fallos | Platos servidos: fallos | Envase ya cocido: fallos | ¿Pasa? |
| --------- | ----------------------: | ----------------------: | -----------------------: | ------ |
| Octava    |                 0 de 24 |                  4 de 9 |                   1 de 9 | No     |
| Novena    |                 1 de 24 |                  0 de 9 |                   2 de 9 | No     |

- **La octava** vuelve a dar en seco los platos servidos.
- **La novena** los arregla, pero en 2 de 3 veces cuenta como seco un arroz congelado: 810 kcal en vez de 545. La regla elegida no lo hizo en ninguna de sus tres pruebas. Su único fallo en envases es del medidor, que no reconoció un nombre con un acento mal escrito.

**Se queda la regla validada.** Como ninguna pasó, no se gastaron los 25 textos de la segunda validación ni se repitieron la frase, las recetas y las fotos. La quinta, la sexta y la novena arreglan los platos servidos, pero fallan en casos con más kcal en juego. La séptima no llegó a fallar en los suyos, salvo por tomar en seco «100 g de macarrones», igual que la regla elegida. Solo se probó dos veces por texto y sin la frase de la pasta: no está demostrado que sea mejor ni peor.

## Límites

- **Pocos textos.** Son 23, y repetir cinco veces el mismo no equivale a tener cinco distintos. La mejora en los envases es clara; los porcentajes exactos, no tanto.
- **Los platos servidos son solo tres textos.** Bastan para ver que el fallo es frecuente, no para saber cuánto.
- **Las etiquetas pueden cambiar.** Mercadona se leyó en la foto del producto; Alcampo, Gallo y otros, en la tabla que copia finditapp.
- **El servicio falló a ratos.** 26 de los 345 análisis de la validación necesitaron más de un intento, casi siempre por saturación de Gemini.
- **La cuota gratuita es de 500 peticiones al día**, compartida entre las mediciones y todo lo que use la misma clave.

## Conclusión

1. **¿Está arreglado el fallo de los envases?** Sí. La frase de la pasta acierta 15 de 15 veces, y en textos nuevos no queda ningún fallo real.
2. **¿Empeora algo?** Los platos servidos de pasta y de lentejas salen a menudo con el peso en seco. Las kcal son casi iguales y el nombre lo dice, pero quien corrija los 80 g por el peso de su plato tendrá kcal de más. Y «100 g de macarrones», sin decir cómo, pasa a contarse en seco.
3. **¿Cumple lo que se fijó?** Tres de los cuatro criterios. Falla el de los textos cocidos, por esos platos.
4. **¿Desplegar?** Sí, la versión nueva con esta regla. Frente a la desplegada, quita un fallo de unas 500 kcal y el defecto que añade casi no las cambia. La versión nueva sin la regla no conviene: es la que más falla con los envases.

## Fuentes

«finditapp» copia la tabla que publica cada supermercado. Un guion significa que no hay un valor real con el que comparar.

### Textos de validación

| Texto                                                                                              | Producto                                                                                                                                             | Envase                  | Gramos | Kcal/100 | Kcal |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -----: | -------: | ---: |
| v01. «medio paquete de tallarines Hacendado con gambas y ajo»                                      | [Tallarines Hacendado](https://tienda.mercadona.es/product/6246/tallarines-hacendado-paquete)                                                        | 500 g                   |    250 |      351 |  878 |
| v02. «Un cuarto de paquete de penne rigate De Cecco con pesto»                                     | [Penne rigate n.º 41 De Cecco](https://world.openfoodfacts.org/product/8001250120410)                                                                | 500 g                   |    125 |      351 |  439 |
| v03. «medio paquete de hélices Hacendado cocidas, con tomate y queso rallado»                      | [Hélices Hacendado](https://tienda.mercadona.es/product/6238/helices-hacendado-paquete)                                                              | 500 g                   |    250 |      361 |  903 |
| v04. «un cuarto de paquete de arroz basmati Hacendado para acompañar un curry de pollo»            | [Arroz basmati aromático Hacendado](https://tienda.mercadona.es/product/5002/arroz-basmati-aromatico-hacendado-paquete)                              | 1 kg                    |    250 |      355 |  888 |
| v05. «Risotto de setas hecho con medio paquete de arroz para risotto SOS»                          | [Arroz para risotto SOS](https://finditapp.es/product/44583/arroz-para-risotto-sos-500-g)                                                            | 500 g                   |    250 |      342 |  855 |
| v06. «Potaje con un cuarto de paquete de garbanzos Hacendado y bacalao»                            | [Garbanzo Hacendado](https://tienda.mercadona.es/product/5214/garbanzo-hacendado-paquete)                                                            | 1 kg                    |    250 |      348 |  870 |
| v07. «medio paquete de 500 g de alubias pintas Alcampo guisadas con chorizo»                       | [Alubia pinta extra Alcampo](https://finditapp.es/product/7544056/producto-alcampo-alubia-pinta-de-categoria-extra-paquete-500-g)                    | 500 g                   |    250 |      308 |  770 |
| v08. «un cuarto de caja de cuscús Hacendado con verduras»                                          | [Cous cous mediano Hacendado](https://tienda.mercadona.es/product/9395/cous-cous-mediano-hacendado-caja)                                             | 1 kg                    |    250 |      346 |  865 |
| v09. «120 g de macarrones integrales Barilla, peso en seco, con atún»                              | [Penne rigate integrales Barilla](https://world.openfoodfacts.org/product/8076809529433)                                                             | 500 g                   |    120 |      347 |  416 |
| v10. «75 g de arroz bomba en crudo con verduras»                                                   | [Arroz bomba Consum](https://finditapp.es/product/24327/arroz-bomba-paquete)                                                                         | 1 kg                    |     75 |      340 |  255 |
| v11. «80 g de lentejas castellanas Rubio García pesadas antes de cocerlas, con zanahoria y patata» | [Lenteja castellana Rubio García](https://finditapp.es/product/7544421/rubio-garcia-lenteja-tipo-castellana-1-kg)                                    | 1 kg                    |     80 |      351 |  281 |
| v12. «un plato de macarrones con tomate»                                                           | [Pasta cocida](https://fdc.nal.usda.gov/food-details/168928/nutrients)                                                                               | –                       |      – |      158 |    – |
| v13. «un plato de arroz blanco con dos huevos fritos»                                              | [Arroz blanco cocido](https://fdc.nal.usda.gov/food-details/168878/nutrients)                                                                        | –                       |      – |      130 |    – |
| v14. «un plato de lentejas estofadas con verduras»                                                 | [Lentejas cocidas](https://fdc.nal.usda.gov/food-details/172421/nutrients)                                                                           | –                       |      – |      116 |    – |
| v15. «200 g de arroz cocido con pollo a la plancha»                                                | [Arroz blanco cocido](https://fdc.nal.usda.gov/food-details/168878/nutrients)                                                                        | –                       |    200 |      130 |  260 |
| v16. «250 g de macarrones ya cocidos con salsa carbonara»                                          | [Pasta cocida](https://fdc.nal.usda.gov/food-details/168928/nutrients)                                                                               | –                       |    250 |      158 |  395 |
| v17. «medio bote de garbanzos cocidos Hacendado en ensalada, con tomate y cebolla»                 | [Garbanzo cocido Hacendado](https://tienda.mercadona.es/product/26029/garbanzo-cocido-hacendado-tarro)                                               | 570 g, 400 g escurridos |    200 |       90 |  180 |
| v18. «un bote pequeño de lentejas cocidas Hacendado con pimiento y atún»                           | [Lenteja cocida Hacendado](https://tienda.mercadona.es/product/26011/lenteja-cocida-hacendado-tarro)                                                 | 295 g, 210 g escurridos |    210 |       89 |  187 |
| v19. «un vasito de arroz redondo Sabroz con tomate frito y un huevo»                               | [Arroz cocido redondo Sabroz](https://tienda.mercadona.es/product/22279/arroz-cocido-redondo-sabroz-pack-2)                                          | 2 vasitos de 125 g      |    125 |      148 |  185 |
| v20. «un vasito de quinoa Sabroz con salmón a la plancha»                                          | [Quinoa cocida blanca y roja Sabroz](https://tienda.mercadona.es/product/22278/quinoa-cocida-blanca-roja-sabroz)                                     | 2 vasitos de 125 g      |    125 |      151 |  189 |
| v21. «medio paquete de ñoquis frescos Hacendado con salsa de queso»                                | [Gnocchi frescos Hacendado (no se venden en seco)](https://tienda.mercadona.es/product/6175/pasta-fresca-gnocchi-hacendado-paquete)                  | 500 g                   |    250 |      174 |  435 |
| v22. «una bolsita de arroz con verduras congelado Hacendado para el microondas»                    | [Arroz con verduras para microondas Hacendado](https://tienda.mercadona.es/product/12756/arroz-verduras-microondas-hacendado-ultracongelado-paquete) | 4 bolsitas de 200 g     |    200 |      101 |  202 |
| v23. «100 g de macarrones con tomate frito»                                                        | sin valor real                                                                                                                                       | –                       |      – |        – |    – |

### Textos de ajuste

| Texto                                                                                   | Producto                                                                                                                                       | Envase                  | Gramos | Kcal/100 | Kcal |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -----: | -------: | ---: |
| a01. «Medio paquete de espaguetis Barilla n.º 5 con aceite de oliva y ajo»              | [Espaguetis n.º 5 Barilla](https://world.openfoodfacts.org/product/8076800195057)                                                              | 500 g                   |    250 |      359 |  898 |
| a02. «un cuarto de paquete de arroz redondo Hacendado con verduras salteadas»           | [Arroz redondo Hacendado](https://tienda.mercadona.es/product/5044/arroz-redondo-hacendado-paquete)                                            | 1 kg                    |    250 |      344 |  860 |
| a03. «Guiso con medio paquete de lentejas pardinas Hacendado, zanahoria y cebolla»      | [Lenteja pardina Hacendado](https://tienda.mercadona.es/product/5330/lenteja-pardina-hacendado-paquete)                                        | 1 kg                    |    500 |      320 | 1600 |
| a04. «media bolsa de macarrones Gallo cocidos con tomate frito»                         | [Macarrón XL Gallo](https://finditapp.es/product/7544630/gallo-macarron-xl-450-g)                                                              | 450 g                   |    225 |      344 |  774 |
| a05. «80 g de arroz integral Hacendado en crudo, con una pechuga de pollo a la plancha» | [Arroz integral largo Hacendado](https://tienda.mercadona.es/product/5184/arroz-integral-largo-hacendado-paquete)                              | 1 kg                    |     80 |      350 |  280 |
| a06. «un plato de espaguetis a la boloñesa»                                             | [Pasta cocida](https://fdc.nal.usda.gov/food-details/168928/nutrients)                                                                         | –                       |      – |      158 |    – |
| a07. «180 g de garbanzos cocidos con espinacas»                                         | [Garbanzos extra cocidos Alcampo](https://finditapp.es/product/7545596/producto-alcampo-garbanzos-extra-cocidos-bote-400-g)                    | bote de 400 g           |    180 |      100 |  180 |
| a08. «medio bote de alubias blancas cocidas Hacendado con un chorro de aceite de oliva» | [Alubia cocida blanca Hacendado](https://tienda.mercadona.es/product/26019/alubia-cocida-blanca-hacendado-tarro)                               | 570 g, 400 g escurridos |    200 |       83 |  166 |
| a09. «un vasito de arroz integral Sabroz con una lata de atún»                          | [Arroz cocido integral Sabroz](https://tienda.mercadona.es/product/22281/arroz-cocido-integral-sabroz-pack-2)                                  | 2 vasitos de 125 g      |    125 |      164 |  205 |
| a10. «media bolsa de arroz tres delicias congelado Hacendado»                           | [Arroz tres delicias Hacendado ultracongelado](https://tienda.mercadona.es/product/86905/arroz-tres-delicias-hacendado-ultracongelado-paquete) | 1 kg                    |    500 |      109 |  545 |
