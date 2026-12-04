# Fase 3a — escenarios de muestra

> Generado con `npm run bank:muestras` desde `bank/escenarios/*.json`; no editar a mano.

Sirven para validar **tono, dificultad y carga de lectura** antes de escribir el banco completo (≥ 24 escenarios, ≥ 70 nodos). Siguen la [guía de redacción](05-guia-redaccion.md): narrativa de 50 palabras o menos en 3 oraciones o menos, enunciados de 15 palabras o menos y opciones de 12 palabras o menos, en español llano con los términos técnicos en inglés.

Cómo leerlo: la persona solo ve narrativa, enunciado, opciones (o piezas y destinos) y, tras responder, el *feedback*. La **lente**, el **nivel**, la **clave** y la **justificación** son internos. Todos los escenarios están marcados `requiere_validacion_experto`.

| Escenario | Formatos (en orden de nodos) | Nodos de lente fija |
|---|---|---|
| El Oráculo de las Convocatorias | `eleccion_unica`, `elegir_k`, `armar`, `presupuesto` | 1 de 4 |
| Expecto Rollback | `eleccion_unica`, `zona`, `secuenciar`, `insertar` | 1 de 4 |
| El modelo del 94 % | `mejor_peor`, `ordenar`, `conectar`, `eleccion_unica` | 2 de 4 |

## 1. El Oráculo de las Convocatorias

*Contexto: cedia · AI Engineering (principal) · Data Engineering · Product Design & Management · narrativa de 39 palabras*

> Un chatbot con RAG responde dudas sobre las convocatorias de CEDIA. En la demo, el Oráculo inventa una fecha de cierre que no está en ningún PDF. El comité mantiene el piloto, pero pide un plan para el lunes.

**Tooltips:** *RAG*: Retrieval-Augmented Generation: el modelo responde con fragmentos (chunks) que un buscador le entrega. · *chunks*: Fragmentos de un documento que se indexan y se recuperan por separado. · *eval set*: Preguntas reales con su respuesta esperada, para medir el sistema antes y después de cada cambio. · *Faithfulness*: Qué parte de lo que dice el modelo está respaldada por los chunks recuperados. · *schema*: Forma esperada de los datos: qué campos hay, de qué tipo y con qué formato.

### `primera-jugada` — Elección única (cartas grandes)

**Coordinas el plan. ¿Qué harías primero?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Armar un eval set con 40 preguntas reales y medir. | AI Engineering · L4 Llama Azul | Accio evidencia: primero el termómetro, después la fiebre. | `tablero-piloto` |
| Cambiar a un modelo más grande y endurecer el prompt. | AI Engineering · L2 Brasa | Hechizo de refuerzo sobre el prompt; el Oráculo promete portarse. | `tablero-piloto` |
| Ver qué chunks recuperó el RAG para esa pregunta. | Data Engineering · L4 Llama Azul (+AI Engineering 0.5) | Revelio sobre el pipeline: a ver qué se tragó el Oráculo. | `pipeline-ingesta` |
| Reindexar todos los PDF esta noche con chunks más pequeños. | Data Engineering · L2 Brasa (+AI Engineering 0.5) | Reindexado exprés: la biblioteca entera vuelve a sus estantes. | `pipeline-ingesta` |

<details><summary>Justificaciones expertas</summary>

- **Armar un eval set con 40 preguntas reales y medir.** Sin un eval set no se sabe si un cambio mejora la fidelidad. Medir antes de intervenir es la práctica base en RAG.
- **Cambiar a un modelo más grande y endurecer el prompt.** Puede bajar las alucinaciones, pero sin medir no se comprueba y no ayuda si el chunk recuperado nunca tuvo la fecha.
- **Ver qué chunks recuperó el RAG para esa pregunta.** Muchas alucinaciones en RAG nacen en la recuperación: tablas mal extraídas o chunks partidos. Mirar el contexto separa un fallo de recuperación de uno de generación.
- **Reindexar todos los PDF esta noche con chunks más pequeños.** Reindexar sin diagnóstico cambia el síntoma sin entender la causa; chunks más pequeños pueden partir peor las tablas.

</details>

### `tablero-piloto` — Elige 2

**El eval set está listo. ¿Qué 2 métricas pones en el dashboard?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Faithfulness: afirmaciones respaldadas por los chunks. | AI Engineering · L4 Llama Azul | Lumos sobre cada afirmación: ¿de qué párrafo salió? | `reparto-esfuerzo` |
| Accuracy contra las respuestas esperadas del eval set. | AI Engineering · L3 Llama | Contra la hoja de respuestas, pregunta por pregunta. | `reparto-esfuerzo` |
| Veces que dice «no sé» y deriva a una persona. | Product Design & Management · L4 Llama Azul (+AI Engineering 0.5) | Un Oráculo humilde también es un Oráculo útil. | `reparto-esfuerzo` |
| Pulgar arriba o abajo de los investigadores. | Product Design & Management · L2 Brasa | La voz del público, directa desde las gradas. | `reparto-esfuerzo` |
| Largo promedio de las respuestas. | AI Engineering · L1 Chispa | Pergaminos medidos al centímetro. | `reparto-esfuerzo` |

<details><summary>Justificaciones expertas</summary>

- **Faithfulness: afirmaciones respaldadas por los chunks.** Mide directamente la alucinación respecto al contexto, que es el síntoma observado.
- **Accuracy contra las respuestas esperadas del eval set.** Útil y simple, pero mezcla fallos de recuperación y de generación; conviene acompañarla de faithfulness.
- **Veces que dice «no sé» y deriva a una persona.** Abstenerse bien es un objetivo de producto. Revisarlo contra preguntas que sí tienen respuesta evita que se abstenga de todo.
- **Pulgar arriba o abajo de los investigadores.** Aporta señal de usuario, pero escasa y sesgada; una respuesta segura y falsa puede recibir pulgar arriba.
- **Largo promedio de las respuestas.** Es fácil de medir, pero no se relaciona con la alucinación observada.

</details>

### `pipeline-ingesta` — Armar el flujo (piezas en huecos)

**La tabla de fechas se perdió al extraer el PDF. ¿Cómo armas la ingesta?**

Lente fija: Data Engineering (+AI Engineering 0.5). Por hueco: 1 si la pieza es la de la clave, 0,5 si es de la clave pero de otro hueco, 0 si es un distractor; nivel = 1 + 4·promedio. El feedback es una línea neutra común.

**Flujo:** PDF de la convocatoria → [hueco 1] → [hueco 2] → [hueco 3] → Índice del RAG

| Pieza (bandeja) | Hueco en la clave | Centralidad | Va a |
|---|---|---|---|
| Parser de tablas | hueco 1 | L5 | `reparto-esfuerzo` |
| Mapear a campos: cierre, monto | hueco 2 | L4 | `reparto-esfuerzo` |
| Validar fechas con un schema | hueco 3 | L3 | `reparto-esfuerzo` |
| Chunks más pequeños | — (distractor) | L2 | `reparto-esfuerzo` |
| Resumir cada PDF con el LLM | — (distractor) | L1 | `reparto-esfuerzo` |

<details><summary>Justificaciones expertas</summary>

- **Parser de tablas** Va primero: un parser que respeta filas y columnas evita que la tabla quede como texto revuelto, que es la causa raíz.
- **Mapear a campos: cierre, monto** Con la tabla ya legible, convertir cada convocatoria en un registro con campos hace que la fecha sea consultable y citable.
- **Validar fechas con un schema** Solo se puede validar lo que ya tiene campos; un quality check antes del índice detiene los PDF que no producen fechas.
- **Chunks más pequeños** Distractor: no recupera la estructura de la tabla, solo cambia cómo se parte un texto que ya está revuelto.
- **Resumir cada PDF con el LLM** Distractor: agrega otra capa que puede alucinar justo el dato crítico.

</details>

### `reparto-esfuerzo` — Reparto de 10 puntos (sliders)

**Tienes 10 puntos de esfuerzo para el relanzamiento. ¿Cómo los repartes?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Correr el eval set en cada cambio. | AI Engineering · L4 Llama Azul | Pruebas en cada luna nueva del código. | `fin` |
| Respuestas con cita al párrafo de la convocatoria. | AI Engineering · L5 Fénix (+Product Design & Management 0.5) | Cada frase con su nota al pie mágica. | `fin` |
| Acotar el piloto a las 5 dudas más frecuentes. | Product Design & Management · L4 Llama Azul | Menos hechizos, mejor ensayados. | `fin` |
| Un avatar animado para el Oráculo. | Product Design & Management · L1 Chispa | Un Oráculo con capa nueva y mucha presencia escénica. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **Correr el eval set en cada cambio.** Hace visibles las regresiones de calidad de forma continua.
- **Respuestas con cita al párrafo de la convocatoria.** Mejora la verificabilidad para el usuario y permite medir fidelidad; combina calidad técnica y confianza de producto.
- **Acotar el piloto a las 5 dudas más frecuentes.** Reduce el riesgo y concentra la evaluación en el valor principal del piloto.
- **Un avatar animado para el Oráculo.** Puede mejorar la adopción, pero no toca el problema de confianza que motivó el plan.

</details>

## 2. Expecto Rollback

*Contexto: industria · Platform Engineering (principal) · Digital Product Engineering · narrativa de 41 palabras*

> Viernes de ofertas: a las 19:05 sale el deploy de pagos v4.2. Siete minutos después, la latency p99 del checkout sube de 300 ms a 4 s. El 8 % de los pagos falla por timeout y el dashboard arde en rojo.

**Tooltips:** *p99*: Latency que no supera el 99 % de las peticiones: mide la experiencia de los usuarios más lentos. · *feature flag*: Interruptor en configuración que activa o desactiva una función sin volver a desplegar. · *rollback*: Volver a la versión anterior de un servicio. · *staging*: Entorno de prueba lo más parecido posible a producción. · *canary*: Desplegar primero a una parte pequeña del tráfico y ampliar solo si las métricas se mantienen.

### `primera-decision` — Elección única (cartas grandes)

**Coordinas el incidente. ¿Qué harías primero?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Hacer rollback a v4.1 ya e investigar después. | Platform Engineering · L4 Llama Azul (+Digital Product Engineering 0.5) | ¡Expecto Rollback! El patronus del viernes por la noche. | `donde-mirar` |
| Apagar el feature flag de cuotas: es lo único nuevo. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Finite Incantatem sobre una sola función. | `despues-del-flag` |
| Duplicar las réplicas de pagos para aguantar la carga. | Platform Engineering · L2 Brasa | Engorgio sobre el clúster: más brazos para el mismo hechizo. | `donde-mirar` |
| Buscar el commit culpable antes de tocar producción. | Digital Product Engineering · L2 Brasa | Lupa en mano, línea por línea. | `despues-del-flag` |

<details><summary>Justificaciones expertas</summary>

- **Hacer rollback a v4.1 ya e investigar después.** Restaurar el servicio primero y diagnosticar después reduce el impacto; el deploy reciente es el sospechoso principal.
- **Apagar el feature flag de cuotas: es lo único nuevo.** Si el cambio está aislado tras un feature flag, apagarlo es más rápido y quirúrgico que un rollback y conserva el resto de la versión.
- **Duplicar las réplicas de pagos para aguantar la carga.** La degradación empezó justo tras el deploy, no con la subida de tráfico; escalar puede no ayudar y retrasa la mitigación.
- **Buscar el commit culpable antes de tocar producción.** Entender la causa es valioso, pero hacerlo antes de mitigar alarga el impacto en los usuarios.

</details>

### `donde-mirar` — Zona en un diagrama

**Con v4.1 de vuelta, el p99 queda en 900 ms. ¿Dónde miras primero?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| CDN | Platform Engineering · L1 Chispa | Empiezas por la muralla exterior del castillo. | `prueba-carga` |
| API Gateway | Platform Engineering · L3 Llama | Revisas la puerta principal y su portero. | `prueba-carga` |
| BD de pedidos | Platform Engineering · L5 Fénix (+Digital Product Engineering 0.5) | Priori Incantatem: ¿qué hechizos dejó lanzados la v4.2? | `prueba-carga` |
| Proveedor de pagos | Digital Product Engineering · L4 Llama Azul | Lechuza al vecino: ¿también está lento tu lado? | `prueba-carga` |
| Cola de eventos | Digital Product Engineering · L3 Llama (+Platform Engineering 0.5) | Miras la fila de mensajes que quedó del caos. | `prueba-carga` |

<details><summary>Justificaciones expertas</summary>

- **CDN** Las peticiones de pago no se sirven desde caché; es poco probable que el cuello de botella esté aquí.
- **API Gateway** Los límites de conexiones o de tasa pueden quedar saturados tras el pico; razonable, aunque no explica por qué el rollback no lo resolvió todo.
- **BD de pedidos** Un rollback de código no deshace una migración de esquema: un índice borrado o una columna nueva sin índice explican una latency residual.
- **Proveedor de pagos** En días de ofertas los proveedores externos se degradan; revisar su estado y los timeouts del cliente HTTP es una hipótesis fuerte.
- **Cola de eventos** Los reintentos acumulados durante el incidente pueden seguir drenándose y competir por recursos; plausible, pero secundario.

</details>

### `despues-del-flag` — Secuencia en una línea de tiempo

**Con el flag apagado, los pagos se recuperan. Ordena los siguientes pasos.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Reactivar la función de a poco, al 5 % de usuarios. | Digital Product Engineering · L1 Chispa (+Platform Engineering 0.5) | Un sorbo de poción antes de la jarra entera. | `prueba-carga` |
| Reproducir el fallo en staging con carga parecida. | Digital Product Engineering · L3 Llama (+Platform Engineering 0.5) | El hechizo, ahora en el aula de prácticas. | `prueba-carga` |
| Confirmar en métricas que latency y pagos volvieron a lo normal. | Digital Product Engineering · L5 Fénix (+Platform Engineering 0.5) | Lumos sobre el dashboard antes de cantar victoria. | `prueba-carga` |
| Escribir el test automático que habría detectado el fallo. | Digital Product Engineering · L2 Brasa (+Platform Engineering 0.5) | Un hechizo protector para la próxima versión. | `prueba-carga` |
| Avisar a atención al cliente qué pasó y qué responder. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Una lechuza a quienes atienden las quejas. | `prueba-carga` |

**Orden clave:** Confirmar en métricas que latency y pagos volvieron a lo normal. → Avisar a atención al cliente qué pasó y qué responder. → Reproducir el fallo en staging con carga parecida. → Escribir el test automático que habría detectado el fallo. → Reactivar la función de a poco, al 5 % de usuarios.

<details><summary>Justificaciones expertas</summary>

- **Reactivar la función de a poco, al 5 % de usuarios.** Va al final: solo cuando el fallo está entendido y cubierto por tests.
- **Reproducir el fallo en staging con carga parecida.** Permite entender la causa sin afectar a usuarios; requiere que el servicio ya esté estable.
- **Confirmar en métricas que latency y pagos volvieron a lo normal.** Primero se verifica que la mitigación funcionó; sin eso, todo lo demás se apoya en una suposición.
- **Escribir el test automático que habría detectado el fallo.** Se escribe después de reproducir el fallo, para que el test capture la causa real.
- **Avisar a atención al cliente qué pasó y qué responder.** Los usuarios afectados ya están escribiendo; comunicar temprano reduce el impacto del incidente.

</details>

### `prueba-carga` — Insertar una pieza en el flujo

**Postmortem del lunes: el fallo solo aparecía con carga real. ¿Dónde metes la load test?**

**Pieza:** Load test del checkout

**Flujo (cada ＋ es una opción):** Pull request → ＋ → Unit tests → ＋ → Deploy a staging → ＋ → Deploy a producción → ＋

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| En cada pull request, antes de los unit tests. | Platform Engineering · L2 Brasa | Un dragón de práctica en cada puerta: lento pero vigilante. | `fin` |
| Tras los unit tests, en un entorno efímero de CI. | Digital Product Engineering · L3 Llama | Cada equipo prueba su caldero antes de servirlo. | `fin` |
| En staging, como gate antes de producción. | Platform Engineering · L5 Fénix (+Digital Product Engineering 0.5) | Un portal de piedra: solo pasa lo que aguanta el viernes. | `fin` |
| En producción, con canary al 5 % y auto-rollback. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Un canario con varita: canta antes de que llegue el dragón. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **En cada pull request, antes de los unit tests.** Detecta temprano, pero una load test en cada PR es lenta y cara; los equipos terminan saltándosela.
- **Tras los unit tests, en un entorno efímero de CI.** Da feedback rápido al equipo dueño del código, pero un entorno efímero rara vez reproduce la carga y los datos reales.
- **En staging, como gate antes de producción.** Es el punto clásico: artefacto final, entorno parecido a producción y un gate que bloquea antes de que llegue al usuario.
- **En producción, con canary al 5 % y auto-rollback.** Prueba con tráfico real y limita el impacto; complementa a staging, pero sin un gate previo algunos usuarios sí sufren el fallo.

</details>

## 3. El modelo del 94 %

*Contexto: cedia · Applied Research (principal) · Data Science & Analytics · narrativa de 37 palabras*

> Una universidad miembro entrenó en CEDIA un modelo que predice la deserción. Reportan 94 % de accuracy y te piden un vistazo antes de la nota de prensa. Dato del anexo: solo el 6 % de sus estudiantes abandonó.

**Tooltips:** *accuracy*: Porcentaje de predicciones que coinciden con lo que de verdad pasó, sobre el total. · *baseline*: Modelo de referencia muy simple, para saber si el modelo real aporta algo. · *data leakage*: Cuando el modelo usa datos que no existirían en el momento real de la predicción. · *precision*: De las alertas del modelo, qué porcentaje es un abandono real. · *recall*: De los estudiantes que de verdad abandonan, qué porcentaje detecta el modelo. · *F1*: Métrica que combina precision y recall en un solo número.

### `primera-revision` — Mejor y peor

**¿Qué revisarías primero? Marca la mejor y la peor revisión.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Comparar contra un baseline que dice «nadie abandona». | Data Science & Analytics · L5 Fénix (+Applied Research 0.5) | Riddikulus al número bonito: ¿qué haría un modelo perezoso? | `que-pedir` |
| Buscar data leakage: variables que se conocen después del abandono. | Applied Research · L4 Llama Azul (+Data Science & Analytics 0.5) | Detectas viajeros del tiempo entre las variables. | `sospechas` |
| Repetir el entrenamiento con otra semilla aleatoria. | Applied Research · L3 Llama | El mismo experimento, con otra tirada de dados. | `sospechas` |
| Probar un modelo más potente, como gradient boosting. | Data Science & Analytics · L2 Brasa | A por una varita más poderosa. | `que-pedir` |

<details><summary>Justificaciones expertas</summary>

- **Comparar contra un baseline que dice «nadie abandona».** Con 6 % de abandono, predecir siempre «no abandona» ya da 94 %. El baseline y las métricas por clase son la primera comprobación.
- **Buscar data leakage: variables que se conocen después del abandono.** El data leakage es una causa frecuente de resultados inflados en predicción educativa; revisarlo es esencial.
- **Repetir el entrenamiento con otra semilla aleatoria.** Mide la estabilidad, pero un resultado estable puede seguir siendo engañoso si la métrica o los datos están sesgados.
- **Probar un modelo más potente, como gradient boosting.** Optimiza sobre una métrica que todavía no se ha cuestionado; puede inflar aún más un resultado engañoso.

</details>

### `que-pedir` — Ordenar (arrastrar o con teclado)

**El baseline también da 94 %. Ordena qué pides, de más a menos útil.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Curva de precision y recall para «abandona». | Data Science & Analytics · L5 Fénix (+Applied Research 0.5) | Un mapa completo entre detecciones y falsas alarmas. | `nota-prensa` |
| Matriz de confusión en una cohorte de años posteriores. | Data Science & Analytics · L4 Llama Azul (+Applied Research 0.5) | El modelo frente a estudiantes que nunca vio. | `nota-prensa` |
| F1 o accuracy balanceada en vez de accuracy simple. | Data Science & Analytics · L3 Llama (+Applied Research 0.5) | Una balanza que no se deja engañar por la mayoría. | `nota-prensa` |
| Más épocas de entrenamiento para subir la accuracy. | Data Science & Analytics · L1 Chispa (+Applied Research 0.5) | Más horas de práctica para el mismo hechizo. | `nota-prensa` |

**Orden clave (nivel descendente):** Curva de precision y recall para «abandona». → Matriz de confusión en una cohorte de años posteriores. → F1 o accuracy balanceada en vez de accuracy simple. → Más épocas de entrenamiento para subir la accuracy.

<details><summary>Justificaciones expertas</summary>

- **Curva de precision y recall para «abandona».** Muestra el compromiso real entre detectar casos y generar falsas alarmas, que es lo que importa para intervenir.
- **Matriz de confusión en una cohorte de años posteriores.** Evalúa la generalización en el escenario de uso real, donde se predice el futuro.
- **F1 o accuracy balanceada en vez de accuracy simple.** Corrige el problema del desbalance en un número, aunque resume información que la curva muestra completa.
- **Más épocas de entrenamiento para subir la accuracy.** No ataca el problema: la métrica, no el entrenamiento, es lo que hace parecer bueno al modelo.

</details>

### `sospechas` — Conectar (dos columnas)

**Sospechas que el 94 % es optimista. Une cada señal con su prueba.**

Lente fija: Applied Research (+Data Science & Analytics 0.5). Nivel = 1 + 4·a, con a = fracción de piezas unidas como en la clave. El feedback es una línea neutra común.

**Destinos (columna derecha):** Comparar con un baseline · Auditar las variables · Validar con años posteriores · Repetir con otras semillas

| Pieza (columna izquierda) | Destino en la clave | Centralidad | Va a |
|---|---|---|---|
| Solo el 6 % de los estudiantes abandona. | Comparar con un baseline | L5 | `nota-prensa` |
| Una variable es «matriculado el semestre siguiente». | Auditar las variables | L4 | `nota-prensa` |
| Train y test salen de los mismos años. | Validar con años posteriores | L4 | `nota-prensa` |
| Con otra partición, el resultado baja a 81 %. | Repetir con otras semillas | L3 | `nota-prensa` |

<details><summary>Justificaciones expertas</summary>

- **Solo el 6 % de los estudiantes abandona.** Con clases tan desbalanceadas, un modelo que nunca alerta ya da 94 %: el baseline lo deja en evidencia.
- **Una variable es «matriculado el semestre siguiente».** Es data leakage: el dato solo existe después del abandono. Se detecta auditando qué variables están disponibles al predecir.
- **Train y test salen de los mismos años.** Mezclar años en train y test no refleja el uso real, que predice cohortes futuras; la validación temporal lo corrige.
- **Con otra partición, el resultado baja a 81 %.** Un resultado que cambia tanto con la partición es inestable; repetir con varias semillas o cross-validation mide esa variación.

</details>

### `nota-prensa` — Elección única (cartas grandes)

**El modelo detecta 4 de cada 10 abandonos, con muchas falsas alarmas. ¿Qué recomiendas?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Publicar como estudio exploratorio, con baseline y limitaciones. | Applied Research · L5 Fénix | Honestidad con pergamino y sello: resultados con su letra pequeña. | `fin` |
| Postergar la nota hasta validar con un piloto real. | Applied Research · L4 Llama Azul (+Data Science & Analytics 0.5) | Paciencia de alquimista: la poción aún no reposa. | `fin` |
| Reportar F1 en vez de accuracy y mantener la fecha. | Data Science & Analytics · L3 Llama | Cambias de balanza y sigues con la agenda. | `fin` |
| Bajar el umbral de alerta y anunciar un recall más alto. | Data Science & Analytics · L2 Brasa | Más campanas sonando en la torre. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **Publicar como estudio exploratorio, con baseline y limitaciones.** Comunica el aporte sin sobrevender y evita usos con impacto en personas antes de validarlo.
- **Postergar la nota hasta validar con un piloto real.** Prudente y riguroso; el costo es perder visibilidad a corto plazo.
- **Reportar F1 en vez de accuracy y mantener la fecha.** Corrige la métrica engañosa, pero no aborda los límites ni el riesgo de un uso prematuro.
- **Bajar el umbral de alerta y anunciar un recall más alto.** Sube el recall a costa de muchas más falsas alarmas; presentado solo, sobrevende el resultado.

</details>
