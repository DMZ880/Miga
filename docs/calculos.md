# Cálculos nutricionales de Miga: base científica

## Resumen

| Parámetro | Valor actual en la app | Valor recomendado | Fuente (enlace) |
|---|---|---|---|
| Gasto en reposo | Mifflin-St Jeor, denominado basal | Conservar la fórmula y explicar su incertidumbre | [1], [2], [3], [4] |
| Actividad | 1,2 / 1,375 / 1,55 / 1,725 / 1,9 | 1,40 / 1,53 / 1,76 / 1,90 / 2,25 según el día completo | [6], [7] |
| Pérdida | −15 % | −15 % con un máximo de 500 kcal/día y revisión del ritmo | [8], [9] |
| Mantenimiento y ganancia | ×1 y ×1,10 | ×1 y ×1,05 con entrenamiento de fuerza | [10] |
| Límites de energía | 1200–4500 kcal/día | Revisar por debajo de 1200 en mujeres o 1500 en hombres y por encima de 4500 en ambos | [8], [1] |
| Proteína al perder / mantener / ganar | 2,0 / 1,6 / 1,8 g/kg de peso total, límites de 40–300 g | 1,4 / 1,0 / 1,6 g/kg al día, con revisión individual si hay obesidad | [11], [12], [13], [14] |
| Grasas | 30 % | Conservar el 30 % dentro del 20–35 % | [15] |
| Hidratos | Resto, hasta 0 g | Resto dentro del 45–60 % y comprobar 130 g/día | [15], [16], [17] |
| Fibra | Sin objetivo en este módulo | 25 g/día | [15] |
| Datos ausentes | 1800 / 2100 / 2400 kcal y 140 g de proteína | Sin objetivo automático | [1], [18] |
| Casos especiales | Edad admitida de 14 a 100 años, sin cribado clínico en este módulo | Cribado previo y registro sin metas cuando proceda | [18], [19], [20], [21], [22] |
| Sexo | Mujer u hombre | Permitir omitirlo y consultar un intervalo opcional | [23] |

La columna actual procede de `src/nutricion/objetivos.ts` en la revisión `cb7e349` de Miga. Las referencias enlazan con las fuentes originales. Los valores elegidos dentro de un intervalo, los redondeos y los bloqueos son propuestas de diseño. La certeza valora la aplicabilidad de la evidencia a la población de Miga, sin una evaluación GRADE formal. Los ejemplos son operaciones con datos ficticios.

## Decisiones adoptadas en Miga

Aprobadas por el propietario el 2026-12-21 a partir de esta investigación. El código está en `src/nutricion/objetivos.ts` y sus tests en `src/nutricion/objetivos.test.ts`. Donde la app se aparta de la recomendación de abajo, se indica el motivo.

| Parámetro | Valor en la app | Diferencia con la propuesta y motivo |
|---|---|---|
| Gasto en reposo | Mifflin-St Jeor con el peso real | Igual |
| Actividad | 1,40 / 1,55 / 1,70 / 1,85 / 2,00 | Se toma el **extremo bajo** de cada tramo de FAO [6] en vez de los ejemplos centrales (1,53 / 1,76 / 2,25): Mifflin estima el gasto en reposo, algo superior al basal con el que se definió el PAL, y es preferible no sobrestimar a quien quiere perder peso |
| Perder | −15 % del gasto, como mucho 500 kcal/día | Igual. Se permite con cualquier IMC de 18,5 o más (no solo desde 25): el tope de 500 kcal y el suelo por sexo ya lo limitan |
| Mantener | Gasto diario | Igual |
| Ganar | +5 % solo si se entrena fuerza; sin fuerza, mantenimiento y un aviso | Igual |
| Suelo y techo | 1200 kcal (mujer) / 1500 (hombre) y 4500 | Fuera de esos márgenes no se sugiere nada y se recomienda consultar a un profesional; no se recorta al límite |
| Proteína | Perder 1,4 · mantener 1,0 (1,6 con fuerza) · ganar 1,6 g/kg | Con IMC de 30 o más se calcula con el **peso ajustado** (fórmula 2 de abajo) y se muestra un aviso, en vez de dejar la proteína pendiente de revisión: dejaría sin objetivo a demasiada gente |
| Grasas | 30 % de las kcal | Igual |
| Hidratos | El resto | Igual. La comprobación del 45–60 % queda pendiente |
| Fibra | 25 g/día | Igual; se muestra en «Hoy» |
| Sin datos | Sin objetivo: se registran comidas y se ven totales | Igual. Los perfiles guardados sin datos pierden el objetivo al actualizar. Si solo falta alguno, se guardan los demás y la app dice cuál falta |
| Menores de 18 | Sin objetivo | Igual. Se pueden introducir desde los 14 años para poder explicar por qué |
| Valor fuera de rango | — | No se guarda ni se descarta: el campo lo señala hasta que se corrige o se deja vacío. Una altura en metros (1,72) se convierte sola a centímetros |
| IMC < 18,5 | Sin objetivo | Igual |
| 65 años o más | Objetivo con aviso | Solo aviso, sin limitar el objetivo |
| Embarazo o lactancia, TCA, enfermedad renal | Una pregunta con casillas; si se marca alguna, sin objetivo | Igual. La pregunta es una casilla que despliega las opciones; al desmarcarla se quitan |
| Sexo | Mujer u hombre | «Prefiero no indicarlo» queda para la versión 1.1 |

## 1. Gasto energético en reposo

**Evidencia.** Mifflin-St Jeor se desarrolló con calorimetría indirecta en 498 personas sanas de 19 a 78 años, con normopeso u obesidad [1]. Estima el gasto en reposo. El metabolismo basal exige condiciones de medida más estrictas. La revisión de Frankenfield encontró más estimaciones dentro del ±10 % del valor medido que con Harris-Benedict, Owen o las ecuaciones OMS/FAO/UNU [2].

| Alternativa | Qué cambia para Miga |
|---|---|
| Harris-Benedict revisada | Usa los datos disponibles. La ecuación revisada de Roza y Shizgal y la versión original son distintas [5]. El buen resultado de la original en obesidad grave [4] no demuestra la superioridad de la revisada. |
| Katch-McArdle | Requiere masa libre de grasa [5]. Miga no la mide. Estimarla a partir del peso añadiría incertidumbre. La comparación de [5] se hizo tras un ictus y no permite clasificar estas fórmulas en adultos sanos. |
| OMS/FAO/UNU | Las ecuaciones por edad y sexo son útiles en poblaciones [6]. En sobrepeso y obesidad conjunta destacó la variante de peso y talla [3]. En obesidad grave, el sesgo medio fue de −12,44 kcal/día para OMS y −18,9 para Harris-Benedict original, con riesgo de sesgo alto en muchos estudios [4]. |

**Recomendación y rango.** Conservar Mifflin con el peso real. En los grupos con IMC de 30 a 39,9 y de 40 o más, aproximadamente el 75 % de las predicciones quedaron dentro del ±10 % [3]. Es un criterio de evaluación del reposo, no un intervalo garantizado para el gasto diario. Un sesgo medio pequeño puede ocultar errores individuales grandes. Ventaja cuantitativa de Harris revisada o Katch en la población concreta de Miga: NO VERIFICADO por falta de comparación equivalente.

**Nivel de certeza: medio.** Hay revisiones concordantes para el uso inicial, con resultados distintos según el IMC.

## 2. Actividad habitual

**Evidencia.** El nivel de actividad física (PAL) relaciona gasto diario y metabolismo basal. FAO/OMS/UNU distingue vida sedentaria o ligera (1,40–1,69), activa o moderada (1,70–1,99) y vigorosa (2,00–2,40). Sus ejemplos de jornadas completas dan 1,53, 1,76 y 2,25 [6]. La revisión de Prince encontró correlaciones generalmente bajas o moderadas y errores en ambos sentidos [7]. Descuento fijo para compensar una presunta sobreestimación uniforme: **NO VERIFICADO**.

**Recomendación y rango.** Dividir las dos primeras bandas para conservar las cinco opciones de Miga. Tomar 1,40 en el extremo inferior y 1,90 como punto alto de la banda activa, además de los tres ejemplos de FAO [6]. Las descripciones figuran en «Textos para la app». Preguntar por una semana habitual, incluido el fin de semana. No sumar otra vez las calorías del entrenamiento. El paso de PAL basal a un multiplicador de reposo es aproximado y puede elevar la estimación [1], [6].

**Nivel de certeza: medio.** Las bandas tienen respaldo institucional. Los cinco puntos concretos no se han validado juntos.

## 3. Pérdida de peso

**Evidencia.** Para adultos con sobrepeso u obesidad, AHA/ACC/TOS contempla restar 500 o 750 kcal/día o pautar 1200–1500 kcal/día en mujeres y 1500–1800 en hombres, adaptando la decisión al peso [8]. Restar siempre lo mismo exige proporcionalmente más a quien gasta menos. En deportistas de élite con fuerza, Garthe comparó objetivos semanales del 0,7 % y el 1,4 % y favoreció el lento para preservar masa magra y fuerza [9].

**Recomendación y rango.** Ofrecer déficit automático solo con IMC ≥25 y tras el cribado [8], [20]. Mantener el 15 % actual y limitar la resta a 500 kcal/día, extremo conservador de [8]. Tomar el 0,7 % semanal como señal de revisión si se supera de forma sostenida, sin exigir alcanzarlo [9]. Para 80 kg equivale a 0,56 kg/semana. No intensificar automáticamente el déficit.

Si el resultado baja de 1200 kcal en mujeres o 1500 en hombres, suspender la sugerencia y recomendar valoración [8]. Suelo fisiológico por sexo, déficit máximo seguro y ritmo porcentual universal para población general: **NO VERIFICADO**. Las pautas clínicas incluyen seguimiento y los datos deportivos proceden de una población distinta.

**Nivel de certeza: medio.** La eficacia de restringir energía tiene mejor respaldo que el porcentaje elegido y el umbral semanal.

## 4. Ganancia de peso y masa muscular

**Evidencia.** En personas entrenadas, un superávit mayor aumentó sobre todo los pliegues cutáneos. Helms y colaboradores proponen un 5–20 % sobre mantenimiento o ganar un 0,25–0,5 % del peso por semana, acercándose al extremo bajo con más experiencia [10].

**Recomendación y rango.** Empezar por el 5 % con entrenamiento de fuerza y revisar la tendencia hacia el 0,25 % semanal. Para 80 kg, el intervalo publicado equivale a 0,20–0,40 kg/semana [10]. Con 2400 kcal de mantenimiento, el aumento inicial es de 120 kcal/día. No prometer que el peso ganado será músculo. Sin entrenamiento, ofrecer mantenimiento y valoración si se desea ganar peso. Superávit óptimo en población sedentaria: NO VERIFICADO.

**Nivel de certeza: bajo.** Es un ensayo breve en personas entrenadas y la respuesta depende del estímulo de fuerza.

## 5. Proteína y elección del peso de cálculo

**Evidencia.** La ingesta de referencia poblacional de EFSA es 0,83 g/kg/día [11]. La ISSN sitúa a la mayoría de quienes entrenan en 1,4–2,0 g/kg/día [12]. Durante la pérdida de peso con sobrepeso u obesidad, Kokura encontró mayor riesgo de perder músculo por debajo de 1,0 g/kg/día y posible beneficio por encima de 1,3. La mejora de fuerza no fue significativa [13]. Son poblaciones y desenlaces diferentes.

**Recomendación y rango.** Para mantener sin entrenamiento, elegir 1,0 g/kg/día como cifra práctica por encima de la referencia [11]. Al perder, elegir 1,4 [13]. Para mantener con fuerza o ganar con fuerza, elegir 1,6 dentro del intervalo deportivo [12]. La actividad laboral por sí sola no demuestra entrenamiento de fuerza.

- Con IMC de 18,5 a menos de 30, usar peso real para la proteína, sujeto a las exclusiones del apartado 9 [20].
- Desde IMC 30, solicitar revisión profesional antes de fijar proteína. El umbral identifica obesidad [20]. Validación clínica de un cambio de denominador justo en ese punto: **NO VERIFICADO**. El peso total puede sobredimensionar la propuesta y el de referencia ignora parte de la masa magra adicional. No se dispone de masa libre de grasa medida.
- Para revisión profesional, proponer el peso ajustado de la sección de fórmulas. ESPEN/UEG recoge la corrección del 33 % del exceso en patología digestiva [14]. Fijar la referencia en IMC 25 y aplicar los coeficientes anteriores al peso ajustado es una extrapolación de diseño [13], [14], [20]. Equivalencia con las dosis estudiadas por kilo real: **NO VERIFICADO**. Mantener el peso real en Mifflin [1].

**Nivel de certeza: medio.** La certeza baja para el ajuste en obesidad sin enfermedad digestiva.

## 6. Grasas

**Evidencia.** EFSA y las tablas de referencia norteamericanas coinciden en el 20–35 % de la energía adulta [15], [16]. La grasa aporta unas 9 kcal/g según Atwater [17].

**Recomendación y rango.** Mantener el 30 %. El extremo inferior en gramos depende de la energía. A 2000 kcal, el 20–35 % supone 44,4–77,8 g/día y el objetivo central de Miga da 66,7 g [15], [17]. Mínimo fijo universal en gramos de grasa total: NO VERIFICADO. El porcentaje por sí solo tampoco asegura el aporte de ácidos grasos esenciales.

**Nivel de certeza: alto.** Hay acuerdo sobre el intervalo poblacional.

## 7. Hidratos de carbono

**Evidencia.** EFSA propone el 45–60 % de la energía [15]. Las tablas norteamericanas admiten el 45–65 % y recogen 130 g/día como ingesta recomendada adulta [16]. Es una referencia nutricional, no un umbral de peligro.

**Recomendación y rango.** Seguir el intervalo europeo por su pertinencia para España y usar 130 g como comprobación adicional [15], [16]. A 2000 kcal, corresponden 225–300 g/día usando 4 kcal/g [17]. Calcular el resto tras proteína y grasa. Si queda fuera del intervalo o por debajo de la referencia, revisar el reparto antes de mostrarlo. Evitar convertir un resto negativo en una meta de cero.

**Nivel de certeza: alto.** Se aplica a las referencias poblacionales. Ajustar la dieta terapéutica corresponde al profesional.

## 8. Fibra

**Evidencia.** EFSA considera adecuados 25 g/día para el funcionamiento intestinal normal [15]. La referencia norteamericana se deriva de 14 g por 1000 kcal de ingesta habitual mediana en cada grupo [16]. A 2000 kcal esa densidad equivale a 28 g.

**Recomendación y rango.** Mostrar 25 g/día como referencia europea estable [15]. Los 25–28 g del ejemplo reflejan dos criterios a esa energía concreta. No son límites inferior y superior. Máximo universal aplicable a la app: **NO VERIFICADO**. Contabilizar la fibra aparte del reparto energético simplificado.

**Nivel de certeza: alto.** La referencia se refiere a adultos sanos.

## 9. Cuándo avisar o suspender el cálculo

**Evidencia, recomendación y rango de uso.** Los bloqueos siguientes son decisiones de Miga. Las guías clínicas orientan el manejo y no regulan directamente esta aplicación. Antes de calcular, preguntar por las situaciones que no se deducen del perfil. Permitir omitir las preguntas y registrar comidas sin objetivo.

| Situación | Fundamento | Acción propuesta |
|---|---|---|
| Menores de 18 años | El planificador del NIDDK excluye a menores [18]. La muestra de Mifflin empieza a los 19 [1]. | Sin metas automáticas. Remitir a pediatría. A los 18 advertir de la extrapolación. |
| Desde los 65 años | ESPEN aconseja evitar restricciones en general y reservar la pérdida para obesidad con problemas relacionados y ejercicio [19]. | Avisar sobre pérdida de músculo y desnutrición. Ofrecer solo mantenimiento si no hay fragilidad ni pérdida involuntaria. A partir de 79 años, fuera de la muestra de [1], pedir valoración. Se propone usar los 65 años como umbral operativo de Miga. |
| Embarazo o lactancia | El NIDDK excluye ambas situaciones [18]. Cambian las referencias nutricionales [16]. | Sin cálculo estándar. Consultar con matrona o equipo de nutrición. |
| IMC inferior a 18,5 | Clasificación de bajo peso de la OMS [20]. Por sí sola no determina la causa. | Suspender todas las metas y recomendar evaluación, incluida la pérdida involuntaria. |
| Trastorno de la conducta alimentaria actual, sospechado o previo | NICE recomienda valorar y derivar ante sospecha. Durante el tratamiento del trastorno por atracón, hacer dieta puede desencadenar episodios [21]. | Desactivar metas, alertas de exceso y mensajes de compensación. Ofrecer ocultar las cifras y consultar con el equipo tratante. |
| Enfermedad renal | KDIGO propone 0,8 g/kg/día en adultos con enfermedad renal crónica G3–G5 y evitar más de 1,3 si hay riesgo de progresión [22]. | Suspender el cálculo estándar de energía y macros. Remitir a nefrología o nutrición renal. No extender esa dosis a diálisis ni a cualquier diagnóstico renal. |

**Nivel de certeza: medio.** Las exclusiones del planificador y las advertencias clínicas son explícitas. La traducción a bloqueos de producto es prudencial.

## 10. Cuando las dos opciones de sexo no encajan

**Evidencia.** Mifflin usa dos constantes [1]. La Academy of Nutrition and Dietetics describe varias estrategias para personas trans, entre ellas individualizar según la trayectoria hormonal o presentar el intervalo entre ambos valores [23]. Es orientación institucional, sin una ecuación específica validada para todas las personas trans, no binarias o intersexuales.

**Recomendación y rango.** Permitir «Prefiero no indicarlo». Si la persona solicita una estimación y aporta el resto de datos, mostrar solo el intervalo informativo de mantenimiento calculado con ambos extremos. No asignar una identidad, promediar automáticamente ni aplicar un déficit con un suelo elegido por inferencia. Si no desea ver el intervalo, dejar el registro sin metas. Tercera constante o momento universal para cambiar de fórmula tras iniciar tratamiento hormonal: **NO VERIFICADO**.

**Nivel de certeza: bajo.** Las opciones de evaluación están documentadas, pero falta validación predictiva específica.

## Cambios propuestos para el código

Propuestas documentales para `src/nutricion/objetivos.ts`. El orden de los objetivos es perder, mantener y ganar. Los pasos de los controles y los límites heredados son decisiones de interfaz sin valor clínico demostrado.

- **KCAL_BASE** — eliminar. Sin datos válidos, objetivo ausente [1].
- **PROTEINA_BASE** — eliminar. Sin peso válido, objetivo ausente [11].
- **LIMITE_KCAL** — mínimo de revisión de 1200 para mujeres y 1500 para hombres [8], máximo de revisión de 4500 y paso manual de 50 heredados. Fuera de límites, no sugerir ni recortar. Máximo clínico de 4500: NO VERIFICADO.
- **LIMITE_PROTEINA** — sin cambios en el control manual (40–300 g, paso de 5 g). Si el cálculo queda fuera, solicitar revisión sin forzarlo al extremo. Respaldo clínico de esos límites: **NO VERIFICADO** [11], [12].
- **FACTOR_ACTIVIDAD** — sedentaria 1,40, ligera 1,53, moderada 1,76, alta 1,90 y muy alta 2,25 [6].
- **AJUSTE_OBJETIVO** — 0,85 / 1 / 1,05, con tope de déficit de 500 kcal/día y ganancia condicionada a fuerza [8], [10].
- **PROTEINA_POR_KILO** — 1,4 / 1,0 / 1,6 g/kg/día. En mantenimiento con fuerza, 1,6. Con obesidad, dejar pendiente de revisión [11]–[14].
- **PROPORCION_GRASAS** — sin cambios (0,30) [15].

### Fórmulas y comprobaciones

Usar magnitudes sin redondear para validar. Mostrar kcal y gramos al entero más próximo. Los pasos manuales no deben aumentar el déficit automático. Si faltan datos, hay una exclusión o falla una comprobación, no sustituir el resultado por el valor mínimo.

1. **IMC** = peso real en kg / talla en metros² [20]. Para 100 kg y 1,70 m, 100 / 1,70² = 34,60 kg/m².
2. **Peso de referencia** = 25 × talla en metros². **Peso ajustado** = referencia + 0,33 × (peso real − referencia) [14], [20]. En el ejemplo, 25 × 1,70² = 72,25 kg y 72,25 + 0,33 × (100 − 72,25) = 81,4075 kg. **Proteína** = coeficiente × peso de cálculo. Al perder, 1,4 × 81,4075 ≈ 114 g/día frente a 140 g con peso real. Es una simulación para consulta, sin asignación automática [13], [14].
3. **Reposo** = 10 × kg reales + 6,25 × cm − 5 × años + constante (−161 mujer, +5 hombre) [1]. **Gasto diario** = reposo × factor [6]. Para una mujer de 40 años, 80 kg, 170 cm y actividad ligera, 800 + 1062,5 − 200 − 161 = 1501,5 kcal. Gasto = 1501,5 × 1,53 = 2297,295 kcal/día. Con los mismos datos sin elegir constante, el intervalo de mantenimiento va de 2297 a 2551 kcal/día (1667,5 × 1,53 en el extremo superior) [23].
4. **Energía objetivo** = gasto − mínimo entre 0,15 × gasto y 500 para perder, gasto para mantener o gasto × 1,05 para ganar [8], [10]. En el caso anterior, con IMC 27,68 y sin exclusiones, perder da 2297,295 − 344,59425 ≈ 1953 kcal/día. Si el gasto fuese 4000, se restarían 500 en vez de 600 y quedarían 3500 kcal.
5. **Grasa** = energía × 0,30 / 9. **Intervalo de grasa** = energía × 0,20 / 9 a energía × 0,35 / 9. **Hidratos** = (energía − 4 × g de proteína − 9 × g de grasa) / 4 [15]–[17]. Para el ejemplo de pérdida, la proteína es 80 × 1,4 = 112 g, la grasa 65,09 g y los hidratos 229,72 g (47,06 %). El reparto cumple las comprobaciones. Con un reparto incompatible, dejar los macros pendientes de revisión.
6. **Cambio semanal** = 100 × (peso medio de esta semana − peso medio de la anterior) / peso medio de la anterior. Pasar de 80 a 79,6 kg da −0,5 %. Usar la tendencia de semanas comparables como orientación, sin ajustar por una sola medición [9], [10].

## Textos para la app

- **Sedentaria** — Pasas casi todo el día sentado, te desplazas en vehículo y caminas muy poco.
- **Ligera** — Trabajas sobre todo sentado, pero sueles caminar, hacer recados a pie o moverte en casa.
- **Moderada** — Caminas bastante a diario o combinas un trabajo de oficina con desplazamientos activos y ejercicio habitual.
- **Alta** — Pasas gran parte de la jornada en movimiento, cargas peso con frecuencia o entrenas intensamente de forma habitual.
- **Muy alta** — Haces trabajo físico duro durante horas o mantienes un volumen de entrenamiento muy elevado casi a diario.

Estimamos la energía que gastas en reposo a partir de tus datos y la ajustamos según cómo te mueves durante el día [1], [6]. Cuenta también el trabajo, los desplazamientos y las tareas de casa. Según tu objetivo, podemos reducir un poco la energía o aumentarla si entrenas fuerza [8], [10]. La cifra es orientativa. Si faltan datos o necesitas una pauta individual, puedes seguir registrando comidas sin fijar una meta.

## Bibliografía

Se conservan los títulos originales para facilitar la búsqueda. Cada enlace numerado remite a la publicación o ficha institucional consultada.

1. Mifflin MD y cols. (1990). A new predictive equation for resting energy expenditure in healthy individuals. American Journal of Clinical Nutrition. DOI 10.1093/ajcn/51.2.241. [Consultar fuente 1](https://pubmed.ncbi.nlm.nih.gov/2305711/). Consulta del 2026-12-21.
2. Frankenfield D, Roth-Yousey L y Compher C (2005). Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. Journal of the American Dietetic Association. DOI 10.1016/j.jada.2005.02.005. [Consultar fuente 2](https://pubmed.ncbi.nlm.nih.gov/15883556/?dopt=Abstract). Consulta del 2026-12-21.
3. Madden AM, Mulrooney HM y Shah S (2016). Estimation of energy expenditure using prediction equations in overweight and obese adults: a systematic review. Journal of Human Nutrition and Dietetics. DOI 10.1111/jhn.12355. [Consultar fuente 3](https://pubmed.ncbi.nlm.nih.gov/26923904/). Consulta del 2026-12-21.
4. Campos TAM y cols. (2024). Adequacy of basal metabolic rate prediction equations in individuals with severe obesity: A systematic review and meta-analysis. Obesity Reviews. DOI 10.1111/obr.13739. [Consultar fuente 4](https://pubmed.ncbi.nlm.nih.gov/38548479/). Consulta del 2026-12-21.
5. Ryan AS, Novitskaya M y Treuth AL (2022). Predictive Equations Overestimate Resting Metabolic Rate in Survivors of Chronic Stroke. Archives of Physical Medicine and Rehabilitation. DOI 10.1016/j.apmr.2022.01.155. [Consultar fuente 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC9246861/). Consulta del 2026-12-21.
6. FAO, OMS y UNU (2004). Human energy requirements. Capítulo 5, Energy requirements of adults. FAO. [Consultar fuente 6](https://www.fao.org/4/y5686e/y5686e07.htm). Consulta del 2026-12-21.
7. Prince SA y cols. (2008). A comparison of direct versus self-report measures for assessing physical activity in adults: a systematic review. International Journal of Behavioral Nutrition and Physical Activity. DOI 10.1186/1479-5868-5-56. [Consultar fuente 7](https://pubmed.ncbi.nlm.nih.gov/18990237/). Consulta del 2026-12-21.
8. Jensen MD y cols. (2013, publicación electrónica). 2013 AHA/ACC/TOS Guideline for the Management of Overweight and Obesity in Adults. Circulation. DOI 10.1161/01.cir.0000437739.71477.ee. [Consultar fuente 8](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/). Consulta del 2026-12-21.
9. Garthe I y cols. (2011). Effect of Two Different Weight-Loss Rates on Body Composition and Strength and Power-Related Performance in Elite Athletes. International Journal of Sport Nutrition and Exercise Metabolism. DOI 10.1123/ijsnem.21.2.97. [Consultar fuente 9](https://pubmed.ncbi.nlm.nih.gov/21558571/). Consulta del 2026-12-21.
10. Helms ER y cols. (2023). Effect of Small and Large Energy Surpluses on Strength, Muscle, and Skinfold Thickness in Resistance-Trained Individuals: A Parallel Groups Design. Sports Medicine - Open. DOI 10.1186/s40798-023-00651-y. [Consultar fuente 10](https://pmc.ncbi.nlm.nih.gov/articles/PMC10620361/). Consulta del 2026-12-21.
11. EFSA (2012). EFSA sets population reference intakes for protein. Autoridad Europea de Seguridad Alimentaria. [Consultar fuente 11](https://www.efsa.europa.eu/en/press/news/120209). Consulta del 2026-12-21.
12. Jäger R y cols. (2017). International Society of Sports Nutrition Position Stand: protein and exercise. Journal of the International Society of Sports Nutrition. DOI 10.1186/s12970-017-0177-8. [Consultar fuente 12](https://link.springer.com/article/10.1186/S12970-017-0177-8). Consulta del 2026-12-21.
13. Kokura Y, Ueshima J, Saino Y y Maeda K (2024). Enhanced protein intake on maintaining muscle mass, strength, and physical function in adults with overweight/obesity: A systematic review and meta-analysis. Clinical Nutrition ESPEN. DOI 10.1016/j.clnesp.2024.06.030. [Consultar fuente 13](https://pubmed.ncbi.nlm.nih.gov/39002131/). Consulta del 2026-12-21.
14. Bischoff SC y cols. (2022). European guideline on obesity care in patients with gastrointestinal and liver diseases – Joint European Society for Clinical Nutrition and Metabolism / United European Gastroenterology guideline. United European Gastroenterology Journal. DOI 10.1002/ueg2.12280. [Consultar fuente 14](https://pmc.ncbi.nlm.nih.gov/articles/PMC9486502/). Consulta del 2026-12-21.
15. EFSA (2010). EFSA sets European dietary reference values for nutrient intakes. Autoridad Europea de Seguridad Alimentaria. [Consultar fuente 15](https://www.efsa.europa.eu/en/press/news/nda100326). Consulta del 2026-12-21.
16. Health Canada (2026, actualización). Dietary reference intakes tables: Reference values for macronutrients. Gobierno de Canadá. [Consultar fuente 16](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html). Consulta del 2026-12-21.
17. FAO (2003). Food energy – methods of analysis and conversion factors. Capítulo 3, Calculation of the energy content of foods – energy conversion factors. FAO. [Consultar fuente 17](https://www.fao.org/4/y5022e/y5022e04.htm). Consulta del 2026-12-21.
18. NIDDK (2017, revisión). About the Body Weight Planner. National Institutes of Health. [Consultar fuente 18](https://www.niddk.nih.gov/health-information/weight-management/body-weight-planner). Consulta del 2026-12-21.
19. Volkert D y cols. (2022). ESPEN practical guideline: Clinical nutrition and hydration in geriatrics. Clinical Nutrition. DOI 10.1016/j.clnu.2022.01.024. [Consultar fuente 19](https://pubmed.ncbi.nlm.nih.gov/35306388/). Consulta del 2026-12-21.
20. OMS, Oficina Regional para Asia Sudoriental (2023). Know Your Cardiovascular Disease Risk: Take Action! OMS, tabla de IMC. [Consultar fuente 20](https://cdn.who.int/media/docs/default-source/searo/ncd/booklet-know-your-cardiovascular-disease-risk-take-action.pdf#page=13). Consulta del 2026-12-21.
21. NICE (2017). Eating disorders: recognition and treatment. Guía NG69, recomendaciones. National Institute for Health and Care Excellence. [Consultar fuente 21](https://www.nice.org.uk/guidance/ng69/chapter/recommendations). Consulta del 2026-12-21.
22. KDIGO CKD Work Group (2024). KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney International. DOI 10.1016/j.kint.2023.10.018. [Consultar fuente 22](https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=93). Consulta del 2026-12-21.
23. Linsenmeyer W (2024). How to Approach Sex-Specific Nutrition Recommendations for Transgender People. Academy of Nutrition and Dietetics. [Consultar fuente 23](https://www.eatright.org/health/wellness/healthful-habits/how-to-approach-sex-specific-nutrition-recommendations-for-transgender-people). Consulta del 2026-12-21.

[1]: https://pubmed.ncbi.nlm.nih.gov/2305711/
[2]: https://pubmed.ncbi.nlm.nih.gov/15883556/?dopt=Abstract
[3]: https://pubmed.ncbi.nlm.nih.gov/26923904/
[4]: https://pubmed.ncbi.nlm.nih.gov/38548479/
[5]: https://pmc.ncbi.nlm.nih.gov/articles/PMC9246861/
[6]: https://www.fao.org/4/y5686e/y5686e07.htm
[7]: https://pubmed.ncbi.nlm.nih.gov/18990237/
[8]: https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/
[9]: https://pubmed.ncbi.nlm.nih.gov/21558571/
[10]: https://pmc.ncbi.nlm.nih.gov/articles/PMC10620361/
[11]: https://www.efsa.europa.eu/en/press/news/120209
[12]: https://link.springer.com/article/10.1186/S12970-017-0177-8
[13]: https://pubmed.ncbi.nlm.nih.gov/39002131/
[14]: https://pmc.ncbi.nlm.nih.gov/articles/PMC9486502/
[15]: https://www.efsa.europa.eu/en/press/news/nda100326
[16]: https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html
[17]: https://www.fao.org/4/y5022e/y5022e04.htm
[18]: https://www.niddk.nih.gov/health-information/weight-management/body-weight-planner
[19]: https://pubmed.ncbi.nlm.nih.gov/35306388/
[20]: https://cdn.who.int/media/docs/default-source/searo/ncd/booklet-know-your-cardiovascular-disease-risk-take-action.pdf#page=13
[21]: https://www.nice.org.uk/guidance/ng69/chapter/recommendations
[22]: https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=93
[23]: https://www.eatright.org/health/wellness/healthful-habits/how-to-approach-sex-specific-nutrition-recommendations-for-transgender-people
