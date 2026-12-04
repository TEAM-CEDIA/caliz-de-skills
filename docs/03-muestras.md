# Fase 3a — 3 escenarios de muestra

Para validar **tono y dificultad** antes de escribir el banco completo (≥24 escenarios, ≥70 nodos). Los datos están en `bank/escenarios/*.json` y pasan el esquema Zod.

Cómo leerlo: la persona solo ve narrativa, enunciado, opciones y, tras responder, el *feedback*. La **lente**, el **nivel** y la **justificación** son internos (clave del banco). Todos los escenarios están marcados `requiere_validacion_experto`.

## 1. El Oráculo de las Convocatorias

*Contexto: cedia · AI Engineering (principal) · Data Engineering · Product Design & Management*

> Un piloto de asistente con IA responde dudas de investigadores sobre las convocatorias de financiamiento que publica CEDIA. Funciona con RAG sobre las bases en PDF. En la demo ante el comité, alguien pregunta por la fecha de cierre y el Oráculo responde, muy seguro… una fecha que no aparece en ningún documento. El comité no cancela el piloto, pero quiere un plan antes del lunes.

**Tooltips:** *RAG*: Retrieval-Augmented Generation: el modelo responde a partir de fragmentos de documentos que un buscador le entrega.; *chunk*: Fragmento de un documento que se indexa y se recupera por separado.

### `primera-jugada` — Elección única (cartas grandes)

**¿Cuál es la mejor primera jugada?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Armar un set de 40 preguntas reales con su respuesta y su fuente, y medir cuántas respuestas están respaldadas antes de cambiar nada. | AI Engineering · L4 Llama Azul | Accio evidencia: primero el termómetro, después la fiebre. | `tablero-piloto` |
| Cambiar a un modelo más grande y añadir al prompt: «responde solo con información de los documentos». | AI Engineering · L2 Brasa | Hechizo de refuerzo lanzado sobre el prompt; el Oráculo promete portarse. | `tablero-piloto` |
| Ver qué fragmentos recuperó el sistema para esa pregunta: si la tabla de fechas del PDF se perdió al extraer el texto, arreglar la extracción. | Data Engineering · L4 Llama Azul (+AI Engineering 0.5) | Revelio sobre el pipeline: a ver qué se tragó el Oráculo. | `causa-raiz` |
| Volver a indexar todos los PDF esta noche con chunks más pequeños, para que el buscador encuentre más detalle. | Data Engineering · L2 Brasa (+AI Engineering 0.5) | Reindexado exprés: la biblioteca entera vuelve a sus estantes. | `causa-raiz` |

<details><summary>Justificaciones expertas</summary>

- **Armar un set de 40 preguntas reales con su respuesta y su fu…** Sin un set de evaluación no hay forma de saber si un cambio mejora la fidelidad. Medir antes de intervenir es la práctica base para sistemas RAG.
- **Cambiar a un modelo más grande y añadir al prompt: «responde…** Puede reducir alucinaciones, pero sin medición no se comprueba, y no ayuda si el contexto recuperado nunca contuvo la fecha.
- **Ver qué fragmentos recuperó el sistema para esa pregunta: si…** Muchas alucinaciones en RAG nacen en la recuperación: tablas mal extraídas o chunks partidos. Mirar el contexto recuperado separa un fallo de recuperación de uno de generación.
- **Volver a indexar todos los PDF esta noche con chunks más peq…** Reindexar sin diagnóstico cambia el síntoma sin entender la causa; chunks más pequeños pueden incluso partir peor las tablas.

</details>

### `tablero-piloto` — Elige 2

**El set de evaluación está listo. ¿Qué 2 indicadores pones en el tablero del piloto?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Fidelidad: porcentaje de afirmaciones respaldadas por los fragmentos recuperados. | AI Engineering · L4 Llama Azul | Lumos sobre cada afirmación: ¿de qué párrafo salió? | `reparto-esfuerzo` |
| Exactitud: respuestas que coinciden con la respuesta esperada del set. | AI Engineering · L3 Llama | Contra la hoja de respuestas, pregunta por pregunta. | `reparto-esfuerzo` |
| Cuántas veces el Oráculo dice «no lo sé» y deriva a una persona, revisado contra las preguntas que sí tenían respuesta. | Product Design & Management · L4 Llama Azul (+AI Engineering 0.5) | Un Oráculo humilde también es un Oráculo útil. | `reparto-esfuerzo` |
| Satisfacción con pulgar arriba o abajo de los investigadores. | Product Design & Management · L2 Brasa | La voz del público, directa desde las gradas. | `reparto-esfuerzo` |
| Longitud promedio de las respuestas. | AI Engineering · L1 Chispa | Pergaminos medidos al centímetro. | `reparto-esfuerzo` |

<details><summary>Justificaciones expertas</summary>

- **Fidelidad: porcentaje de afirmaciones respaldadas por los fr…** Mide directamente la alucinación respecto al contexto, que es el síntoma observado.
- **Exactitud: respuestas que coinciden con la respuesta esperad…** Útil y simple, pero mezcla fallos de recuperación y de generación; conviene acompañarla de un indicador de fidelidad.
- **Cuántas veces el Oráculo dice «no lo sé» y deriva a una pers…** Equilibra seguridad y utilidad: abstenerse bien es un objetivo de producto, y revisarlo contra respuestas existentes evita que se abstenga de todo.
- **Satisfacción con pulgar arriba o abajo de los investigadores…** Aporta señal de usuario, pero es escasa y sesgada, y una respuesta segura y falsa puede recibir pulgar arriba.
- **Longitud promedio de las respuestas.…** Es fácil de medir, pero no se relaciona con la alucinación observada.

</details>

### `causa-raiz` — Mejor y peor

**Causa encontrada: la tabla de fechas quedó como texto revuelto. Elige la MEJOR y la PEOR medida para que no vuelva a pasar.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Extraer las tablas con un parser de estructura y guardar cada convocatoria como registro con campos (cierre, monto, requisitos) que el Oráculo cite. | Data Engineering · L5 Fénix (+AI Engineering 0.5) | Reparo estructural: cada fecha con su casilla. | `reparto-esfuerzo` |
| Añadir una prueba de calidad en la ingesta: si un PDF no produce las fechas esperadas, se marca para revisión humana. | Data Engineering · L4 Llama Azul | Un guardián en la puerta de la ingesta. | `reparto-esfuerzo` |
| Pedir al área que publica las convocatorias que entregue también los datos clave en un formulario estructurado. | Product Design & Management · L4 Llama Azul (+Data Engineering 0.5) | Directo a la fuente: el pergamino nace ordenado. | `reparto-esfuerzo` |
| Mostrar debajo de cada respuesta: «verifica siempre la fecha en la convocatoria oficial». | Product Design & Management · L2 Brasa | Letra pequeña encantada al pie de cada respuesta. | `reparto-esfuerzo` |
| Corregir a mano ese PDF y volver a cargarlo. | Data Engineering · L2 Brasa | Remiendo artesanal, hecho con cariño. | `reparto-esfuerzo` |

<details><summary>Justificaciones expertas</summary>

- **Extraer las tablas con un parser de estructura y guardar cad…** Convierte el dato crítico en un campo consultable y citable; ataca la causa y habilita respuestas verificables.
- **Añadir una prueba de calidad en la ingesta: si un PDF no pro…** Detecta la regresión antes de que llegue al usuario; no corrige el formato, pero evita fallos silenciosos.
- **Pedir al área que publica las convocatorias que entregue tam…** Corregir el dato en origen es lo más robusto, aunque depende de otra área y tarda más.
- **Mostrar debajo de cada respuesta: «verifica siempre la fecha…** Reduce el riesgo percibido, pero traslada el trabajo al usuario y no mejora el sistema.
- **Corregir a mano ese PDF y volver a cargarlo.…** Arregla el caso visible, pero la próxima convocatoria con tabla vuelve a fallar.

</details>

### `reparto-esfuerzo` — Reparto de 10 puntos (sliders)

**Tienes 10 puntos de esfuerzo para las dos semanas antes del relanzamiento. Repártelos.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Ampliar el set de evaluación y correrlo en cada cambio. | AI Engineering · L4 Llama Azul | Pruebas en cada luna nueva del código. | `fin` |
| Respuestas con cita: cada afirmación enlaza al párrafo de la convocatoria. | AI Engineering · L5 Fénix (+Product Design & Management 0.5) | Cada frase con su nota al pie mágica. | `fin` |
| Acotar el piloto a las 5 dudas más frecuentes y derivar el resto a una persona. | Product Design & Management · L4 Llama Azul | Menos hechizos, mejor ensayados. | `fin` |
| Rediseñar la interfaz con un avatar animado del Oráculo. | Product Design & Management · L1 Chispa | Un Oráculo con capa nueva y mucha presencia escénica. | `fin` |
| Pipeline de ingesta con pruebas de calidad y versión de cada documento. | Data Engineering · L4 Llama Azul (+AI Engineering 0.5) | Cimientos de piedra para la biblioteca del Oráculo. | `fin` |
| Reindexar todo cada noche, por si acaso. | Data Engineering · L2 Brasa | La lechuza nocturna repasa la biblioteca entera. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **Ampliar el set de evaluación y correrlo en cada cambio.…** Hace visibles las regresiones de calidad de forma continua.
- **Respuestas con cita: cada afirmación enlaza al párrafo de la…** Mejora la verificabilidad para el usuario y permite medir fidelidad; combina calidad técnica y confianza de producto.
- **Acotar el piloto a las 5 dudas más frecuentes y derivar el r…** Reduce el riesgo y concentra la evaluación en el valor principal del piloto.
- **Rediseñar la interfaz con un avatar animado del Oráculo.…** Puede mejorar la adopción, pero no toca el problema de confianza que motivó el plan.
- **Pipeline de ingesta con pruebas de calidad y versión de cada…** Evita que los documentos degradados lleguen al índice y permite rastrear qué versión respaldó cada respuesta.
- **Reindexar todo cada noche, por si acaso.…** Mantiene el índice fresco, pero no detecta documentos mal extraídos.

</details>

## 2. Expecto Rollback

*Contexto: industria · Platform Engineering (principal) · Digital Product Engineering*

> Viernes de ofertas en una tienda en línea. A las 19:05 se desplegó la versión 4.2 del servicio de pagos. A las 19:12 la latencia p99 del checkout sube de 300 ms a 4 s y el 8 % de los pagos se cae por tiempo de espera. El tablero arde en rojo y el canal de incidentes se llena de lechuzas… perdón, de mensajes.

**Tooltips:** *p99*: Latencia que no supera el 99 % de las peticiones; mide la experiencia de los usuarios más lentos.; *feature flag*: Interruptor en configuración que activa o desactiva una función sin volver a desplegar.; *rollback*: Volver a la versión anterior de un servicio.; *canary*: Desplegar primero a una pequeña parte del tráfico y ampliar solo si las métricas se mantienen.

### `primera-decision` — Elección única (cartas grandes)

**Coordinas el incidente. ¿Cuál es la mejor primera decisión?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Revertir ya a la versión 4.1 y después investigar con calma. | Platform Engineering · L4 Llama Azul (+Digital Product Engineering 0.5) | ¡Expecto Rollback! El patronus del viernes por la noche. | `donde-mirar` |
| Apagar con el feature flag la función nueva de la 4.2 (cuotas sin interés), el único cambio en el flujo de pago. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Finite Incantatem sobre una sola función. | `despues-del-flag` |
| Duplicar las réplicas del servicio de pagos para absorber la carga del viernes. | Platform Engineering · L2 Brasa | Engorgio sobre el clúster: más brazos para el mismo hechizo. | `donde-mirar` |
| Abrir el código de la 4.2 y encontrar el cambio culpable antes de tocar producción. | Digital Product Engineering · L2 Brasa | Lupa en mano, línea por línea. | `despues-del-flag` |

<details><summary>Justificaciones expertas</summary>

- **Revertir ya a la versión 4.1 y después investigar con calma.…** Restaurar el servicio primero y diagnosticar después reduce el impacto; el despliegue reciente es el sospechoso principal.
- **Apagar con el feature flag la función nueva de la 4.2 (cuota…** Si el cambio está aislado tras un flag, apagarlo es más rápido y quirúrgico que un rollback y conserva el resto de la versión.
- **Duplicar las réplicas del servicio de pagos para absorber la…** La degradación empezó justo tras el despliegue, no con la subida de tráfico; escalar puede no ayudar y retrasa la mitigación.
- **Abrir el código de la 4.2 y encontrar el cambio culpable ant…** Entender la causa es valioso, pero hacerlo antes de mitigar alarga el impacto en los usuarios.

</details>

### `donde-mirar` — Zona en un diagrama

**Con la 4.1 de vuelta, el p99 baja, pero se queda en 900 ms. En el diagrama, ¿dónde miras primero?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| CDN | Platform Engineering · L1 Chispa | Empiezas por la muralla exterior del castillo. | `postincidente` |
| API Gateway | Platform Engineering · L3 Llama | Revisas la puerta principal y su portero. | `postincidente` |
| BD de pedidos | Platform Engineering · L5 Fénix (+Digital Product Engineering 0.5) | Priori Incantatem: ¿qué hechizos dejó lanzados la 4.2? | `postincidente` |
| Proveedor de pagos | Digital Product Engineering · L4 Llama Azul | Lechuza al vecino: ¿también está lento tu lado? | `postincidente` |
| Cola de eventos | Digital Product Engineering · L3 Llama (+Platform Engineering 0.5) | Miras la fila de mensajes que quedó del caos. | `postincidente` |

<details><summary>Justificaciones expertas</summary>

- **CDN…** Las peticiones de pago no se sirven desde caché; es poco probable que el cuello de botella esté aquí.
- **API Gateway…** Límites de conexiones o de tasa pueden quedar saturados tras el pico; razonable, aunque no explica por qué el rollback no lo resolvió todo.
- **BD de pedidos…** Un rollback de código no deshace una migración de esquema: un índice eliminado o una columna nueva sin índice explican una latencia residual.
- **Proveedor de pagos…** En días de ofertas los proveedores externos se degradan; revisar su estado y los tiempos de espera del cliente HTTP es una hipótesis fuerte.
- **Cola de eventos…** Reintentos acumulados durante el incidente pueden seguir drenándose y competir por recursos; plausible pero secundario.

</details>

### `despues-del-flag` — Secuencia en una línea de tiempo

**Con la función apagada, los pagos se recuperan. Ordena los pasos que siguen.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Volver a activar la función de forma gradual, al 5 % de los usuarios. | Digital Product Engineering · L1 Chispa (+Platform Engineering 0.5) | Un sorbo de poción antes de la jarra entera. | `postincidente` |
| Reproducir el fallo en un entorno de pruebas con carga parecida. | Digital Product Engineering · L3 Llama (+Platform Engineering 0.5) | El hechizo, ahora en el aula de prácticas. | `postincidente` |
| Confirmar con métricas que la latencia y los pagos volvieron a lo normal. | Digital Product Engineering · L5 Fénix (+Platform Engineering 0.5) | Lumos sobre el tablero antes de cantar victoria. | `postincidente` |
| Escribir la prueba automática que habría detectado el problema. | Digital Product Engineering · L2 Brasa (+Platform Engineering 0.5) | Un hechizo protector para la próxima versión. | `postincidente` |
| Contar al equipo de atención al cliente qué pasó y qué responder. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Una lechuza a quienes atienden las quejas. | `postincidente` |

**Orden clave:** Confirmar con métricas que la latencia y los pagos volvieron a lo normal. → Contar al equipo de atención al cliente qué pasó y qué responder. → Reproducir el fallo en un entorno de pruebas con carga parecida. → Escribir la prueba automática que habría detectado el problema. → Volver a activar la función de forma gradual

<details><summary>Justificaciones expertas</summary>

- **Volver a activar la función de forma gradual, al 5 % de los …** Va al final: solo cuando el fallo está entendido y cubierto por pruebas.
- **Reproducir el fallo en un entorno de pruebas con carga parec…** Permite entender la causa sin afectar a usuarios; requiere que el servicio ya esté estable.
- **Confirmar con métricas que la latencia y los pagos volvieron…** Primero se verifica que la mitigación funcionó; sin eso, todo lo demás se apoya en una suposición.
- **Escribir la prueba automática que habría detectado el proble…** Se escribe después de reproducir el fallo, para que la prueba capture la causa real.
- **Contar al equipo de atención al cliente qué pasó y qué respo…** Los usuarios afectados ya están escribiendo; comunicar temprano reduce el impacto del incidente.

</details>

### `postincidente` — Elección única (cartas grandes)

**En la revisión postincidente del lunes, ¿qué acción priorizas?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Despliegues canary automáticos: la versión nueva recibe el 5 % del tráfico y se revierte sola si sube la latencia. | Platform Engineering · L5 Fénix (+Digital Product Engineering 0.5) | Un canario con varita: canta antes de que llegue el dragón. | `fin` |
| Congelar los despliegues los viernes y en fechas de ofertas. | Platform Engineering · L2 Brasa | El castillo cierra sus puertas en días de fiesta. | `fin` |
| Migraciones de base de datos compatibles hacia atrás (expandir y luego contraer), separadas del despliegue del código. | Digital Product Engineering · L4 Llama Azul (+Platform Engineering 0.5) | Transfiguración por etapas: primero agregar, después quitar. | `fin` |
| Añadir una segunda aprobación obligatoria del líder técnico a todo cambio en pagos. | Digital Product Engineering · L2 Brasa | Dos sellos de lacre en cada pergamino. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **Despliegues canary automáticos: la versión nueva recibe el 5…** Limita el radio de impacto de cualquier cambio futuro y automatiza la mitigación que aquí fue manual.
- **Congelar los despliegues los viernes y en fechas de ofertas.…** Reduce riesgo a corto plazo, pero no corrige cómo se despliega y acumula cambios más grandes para después.
- **Migraciones de base de datos compatibles hacia atrás (expand…** Hace que revertir el código sea siempre seguro; es la práctica que evita la latencia residual tras un rollback.
- **Añadir una segunda aprobación obligatoria del líder técnico …** Añade fricción sin evidencia de que una revisión humana habría detectado un problema que solo aparece con carga real.

</details>

## 3. El modelo del 94 %

*Contexto: cedia · Applied Research (principal) · Data Science & Analytics*

> Un grupo de una universidad miembro entrenó, en la infraestructura de cómputo de CEDIA, un modelo que predice qué estudiantes abandonarán la carrera. Reportan 94 % de exactitud y quieren anunciarlo en una nota de prensa la próxima semana. Te piden una revisión rápida, «solo para confirmar». Un dato del anexo: en su conjunto de datos, el 6 % de los estudiantes abandonó.

**Tooltips:** *fuga de información*: Cuando el modelo usa datos que no existirían en el momento real de la predicción.; *sensibilidad*: De todos los casos que de verdad abandonan, qué porcentaje detecta el modelo.; *F1*: Métrica que combina precisión y sensibilidad en un solo número.

### `primera-revision` — Mejor y peor

**Elige la MEJOR y la PEOR primera revisión.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Comparar el 94 % con un modelo trivial que dice «nadie abandona» y pedir precisión y sensibilidad para quienes abandonan. | Data Science & Analytics · L5 Fénix (+Applied Research 0.5) | Riddikulus al número bonito: ¿qué haría un modelo perezoso? | `que-pedir` |
| Buscar variables que solo se conocen después del abandono, como «matriculado el semestre siguiente». | Applied Research · L4 Llama Azul (+Data Science & Analytics 0.5) | Detectas viajeros del tiempo entre las variables. | `dos-pruebas` |
| Pedir que repitan el entrenamiento con otra semilla aleatoria para ver si el 94 % se mantiene. | Applied Research · L3 Llama | El mismo experimento, con otra tirada de dados. | `dos-pruebas` |
| Probar un modelo más complejo, como gradient boosting, para ver si supera el 94 %. | Data Science & Analytics · L2 Brasa | A por una varita más poderosa. | `que-pedir` |

<details><summary>Justificaciones expertas</summary>

- **Comparar el 94 % con un modelo trivial que dice «nadie aband…** Con 6 % de abandono, predecir siempre «no abandona» ya da 94 %. La línea base y las métricas por clase son la primera comprobación.
- **Buscar variables que solo se conocen después del abandono, c…** La fuga de información es una causa frecuente de resultados inflados en predicción educativa; revisarla es esencial.
- **Pedir que repitan el entrenamiento con otra semilla aleatori…** Mide la estabilidad, pero un resultado estable puede seguir siendo engañoso si la métrica o los datos están sesgados.
- **Probar un modelo más complejo, como gradient boosting, para …** Optimiza sobre una métrica que todavía no se ha cuestionado; puede inflar aún más un resultado engañoso.

</details>

### `que-pedir` — Ordenar (arrastrar o con teclado)

**El modelo trivial también da 94 %. Ordena, de más a menos útil, lo que le pides al grupo ahora.**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| La curva de precisión y sensibilidad para «abandona» y el umbral que usarían. | Data Science & Analytics · L5 Fénix (+Applied Research 0.5) | Un mapa completo del merodeo entre aciertos y alarmas. | `nota-prensa` |
| La matriz de confusión en una cohorte de años posteriores a la de entrenamiento. | Data Science & Analytics · L4 Llama Azul (+Applied Research 0.5) | El modelo frente a estudiantes que nunca vio. | `nota-prensa` |
| Exactitud balanceada o F1, en lugar de exactitud simple. | Data Science & Analytics · L3 Llama (+Applied Research 0.5) | Una balanza que no se deja engañar por la mayoría. | `nota-prensa` |
| Más épocas de entrenamiento para subir la exactitud. | Data Science & Analytics · L1 Chispa (+Applied Research 0.5) | Más horas de práctica para el mismo hechizo. | `nota-prensa` |

<details><summary>Justificaciones expertas</summary>

- **La curva de precisión y sensibilidad para «abandona» y el um…** Muestra el compromiso real entre detectar casos y generar falsas alarmas, que es lo que importa para intervenir.
- **La matriz de confusión en una cohorte de años posteriores a …** Evalúa la generalización en el escenario de uso real, donde se predice el futuro.
- **Exactitud balanceada o F1, en lugar de exactitud simple.…** Corrige el problema del desbalance en un número, aunque resume información que la curva muestra completa.
- **Más épocas de entrenamiento para subir la exactitud.…** No ataca el problema: la métrica, no el entrenamiento, es lo que hace parecer bueno al modelo.

</details>

### `dos-pruebas` — Elige 2

**Sospechas que el 94 % es optimista. ¿Qué 2 pruebas pides?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Validar con una cohorte posterior a la de entrenamiento. | Applied Research · L5 Fénix (+Data Science & Analytics 0.5) | Giratiempo en reversa: entrenar con el pasado, probar con el futuro. | `nota-prensa` |
| Revisar con la unidad académica qué variables existen en el momento en que se haría la predicción. | Applied Research · L4 Llama Azul | Interrogas a los guardianes del registro académico. | `nota-prensa` |
| Validación cruzada con 10 particiones aleatorias. | Data Science & Analytics · L3 Llama (+Applied Research 0.5) | Diez repasos del mismo libro, en otro orden. | `nota-prensa` |
| Comparar contra el modelo trivial y reportar sensibilidad. | Data Science & Analytics · L4 Llama Azul | El modelo perezoso como vara de medir. | `nota-prensa` |
| Pedir datos de otras universidades antes de seguir analizando. | Applied Research · L2 Brasa | Convocas lechuzas de todo el país. | `nota-prensa` |

<details><summary>Justificaciones expertas</summary>

- **Validar con una cohorte posterior a la de entrenamiento.…** Es el diseño de validación que reproduce el uso real y expone fugas temporales.
- **Revisar con la unidad académica qué variables existen en el …** El conocimiento del dominio es la mejor defensa contra la fuga de información.
- **Validación cruzada con 10 particiones aleatorias.…** Estima la variabilidad, pero con datos temporales las particiones aleatorias pueden mezclar futuro y pasado.
- **Comparar contra el modelo trivial y reportar sensibilidad.…** Revela de inmediato el efecto del desbalance de clases sobre la exactitud.
- **Pedir datos de otras universidades antes de seguir analizand…** Útil más adelante para generalizar, pero retrasa la revisión sin aclarar si el resultado actual es válido.

</details>

### `nota-prensa` — Elección única (cartas grandes)

**La revisión muestra que el modelo detecta 4 de cada 10 estudiantes que abandonan, con bastantes falsas alarmas. ¿Qué recomiendas para la nota de prensa?**

| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |
|---|---|---|---|
| Publicarlo como estudio exploratorio, con la línea base y las limitaciones, sin usar el modelo aún para decidir sobre estudiantes. | Applied Research · L5 Fénix | Honestidad con pergamino y sello: resultados con su letra pequeña. | `fin` |
| Postergar la nota hasta tener un piloto con validación temporal y un protocolo de uso acordado con la universidad. | Applied Research · L4 Llama Azul (+Data Science & Analytics 0.5) | Paciencia de alquimista: la poción aún no reposa. | `fin` |
| Reportar el F1 en lugar de la exactitud y mantener la fecha. | Data Science & Analytics · L3 Llama | Cambias de balanza y sigues con la agenda. | `fin` |
| Ajustar el umbral para que el modelo alerte más y anunciar la sensibilidad mejorada. | Data Science & Analytics · L2 Brasa | Más campanas sonando en la torre. | `fin` |

<details><summary>Justificaciones expertas</summary>

- **Publicarlo como estudio exploratorio, con la línea base y la…** Comunica el aporte sin sobrevender y evita usos con impacto en personas antes de validarlo.
- **Postergar la nota hasta tener un piloto con validación tempo…** Prudente y riguroso; el costo es perder visibilidad a corto plazo.
- **Reportar el F1 en lugar de la exactitud y mantener la fecha.…** Corrige la métrica engañosa, pero no aborda los límites ni el riesgo de uso prematuro.
- **Ajustar el umbral para que el modelo alerte más y anunciar l…** Sube la sensibilidad a costa de muchas más falsas alarmas; presentado solo, sobrevende el resultado.

</details>
