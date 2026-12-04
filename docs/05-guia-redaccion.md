# Guía de redacción del banco

Cómo escribir escenarios cortos y fáciles de leer para el banco completo (≥ 24 escenarios). Los límites de la tabla los comprueba el validador (`npm run bank:validate`, regla 7). El resto son criterios de revisión.

## 1. Límites

| Pieza | Límite | Lo comprueba |
|---|---|---|
| Narrativa | ≤ 50 palabras, en ≤ 3 oraciones cortas | Validador, regla 7 |
| Enunciado | ≤ 15 palabras y **una sola** pregunta | Validador, regla 7 |
| Opción | ≤ 12 palabras, una idea, sin subordinadas encadenadas | Validador, regla 7 |
| Pieza de `armar`, destino de `conectar`, paso de un flujo | ≤ 5 palabras (≤ 32 caracteres en destinos y pasos) | Esquema y revisión |
| Feedback | 1 línea (≤ 140 caracteres) sobre la **lente**, nunca sobre la calidad | Esquema y validador, regla 7 |
| Glosario | Solo términos que alguien de otra de las 7 áreas podría no conocer | Revisión |

Una oración termina en «.», «?», «!» o «…». Para no pasarte, parte la oración en dos o mueve el detalle a una opción.

## 2. La pregunta

- La instrucción es de **conocimiento**: «¿Qué harías primero?», «¿Dónde miras primero?», «¿Cómo armas…?». No preguntes «¿qué sueles hacer?».
- Cada nodo tiene **al menos 2 opciones defendibles** (nivel ≥ 3) y todas son plausibles: cada una tiene su trade-off.
- Las opciones tienen el mismo largo y el mismo tono. La más sólida no puede ser la más larga ni la única con matices.
- Una opción es **una acción**: verbo + objeto + (como mucho) un complemento. Si necesitas «para que…, aunque…», sobra una idea.
- El contexto va en la narrativa y en el enunciado, no repetido en cada opción.

## 3. Spanglish: cómo hablamos en el equipo

Escribe en español llano y deja en inglés las palabras técnicas que los ingenieros **dicen** en inglés.

- **En inglés:** deploy, rollback, pipeline, dataset, feature flag, latency, timeout, prompt, RAG, chunks, eval set, baseline, canary, staging, dashboard, commit, pull request, unit tests, load test, schema, accuracy, precision, recall, F1, data leakage, cross-validation.
- **En español:** lo que el equipo dice en español: usuarios, equipo, pruebas, métricas, piloto, entrenamiento, umbral, réplicas, base de datos.
- **Verbos:** verbo en español + sustantivo en inglés: «hacer deploy», «hacer rollback», «correr el eval set». Evita los híbridos conjugados («deployeamos»).
- **Artículo y plural:** el del equivalente en español y plural con «-s»: «el pipeline», «la latency» (la latencia), «la load test» (la prueba), «los chunks», «los dashboards».
- **Sin cursiva** ni comillas para los términos: el glosario los marca con `lang="en"` para los lectores de pantalla.
- **Una sola forma por término** en todo el banco: si es «load test», no alternes con «prueba de carga».
- **Glosario:** define lo periférico (p99, canary, data leakage, recall). No definas lo que justamente se está midiendo para la competencia principal del escenario (R8).

## 4. Feedback

- Una línea lúdica sobre la **lente** elegida: «Revelio sobre el pipeline: a ver qué se tragó el Oráculo».
- Nunca dice si estuvo bien o mal. El validador rechaza «correcto», «error», «mal», «óptimo», «bien hecho», «la mejor opción» y similares.
- Dos opciones de la misma lente con distinto nivel llevan feedback de la misma valencia.
- En los tipos con clave (`ordenar`, `secuenciar`, `conectar`, `armar`) la persona ve una línea neutra común. Escribe igual el feedback de cada opción: queda en la vista de revisión.

## 5. Formatos: cuándo usar cada uno

Cada escenario necesita **al menos un formato manipulativo**, es decir, que no sea de cartas (regla 6). En todo el banco, `eleccion_unica` queda entre el 30 % y el 50 % de los nodos.

| Formato | Úsalo para | Tamaño recomendado |
|---|---|---|
| `eleccion_unica` | La primera jugada, con ramificación | 4 opciones: 2 lentes × 2 niveles |
| `elegir_k` | Combinar dos acciones | 5 opciones, k = 2 |
| `mejor_peor` | Dilemas donde descartar también dice algo | 4–5 opciones |
| `presupuesto` | Repartir esfuerzo entre frentes | 4 opciones (2 lentes × 2) o 6 (3 × 2) |
| `ordenar` / `secuenciar` | Prioridades o pasos con un orden claro | 4–5 elementos de ≤ 10 palabras |
| `zona` | Señalar un componente en un diagrama | ≤ 7 cajas, etiquetas de ≤ 3 palabras |
| `conectar` | Síntoma → causa, señal → prueba, componente → responsable | 3–4 piezas y 3–4 destinos; varias piezas pueden compartir destino |
| `armar` | Construir un pipeline o una arquitectura lineal | 3–5 pasos, 2–4 huecos y 1–2 distractores plausibles |
| `insertar` | «¿Dónde metes X?» en un flujo (gate, quality check, load test) | 3–5 pasos y 3–4 puntos, cada uno con su lente y nivel |

Reglas propias de los formatos nuevos:

- **`conectar`:** la clave debe ser inequívoca. Si una pieza encaja en dos destinos, reescríbela o pasa el caso a `elegir_k`. Usa al menos 2 destinos distintos en la clave.
- **`armar`:** debe haber **un solo orden defendible**. Si hay dos, usa `insertar` u `ordenar`. Los huecos no llevan etiqueta (delatarían la pieza). Una pieza de la clave en otro hueco recibe medio crédito.
- **`insertar`:** cada punto es una opción completa (texto ≤ 12 palabras, lente, nivel, feedback y justificación). Al menos 2 puntos deben ser defendibles; puede ramificar como `zona`.

## 6. Antes y después

Ejemplos de la reescritura del banco de muestra (0.1.0 → 0.2.0):

| | Antes | Después |
|---|---|---|
| Narrativa | «Viernes de ofertas en una tienda en línea. A las 19:05 se desplegó la versión 4.2 del servicio de pagos. A las 19:12 la latencia p99 del checkout sube de 300 ms a 4 s y el 8 % de los pagos se cae por tiempo de espera. El tablero arde en rojo y el canal de incidentes se llena de lechuzas… perdón, de mensajes.» (64 palabras, 5 oraciones) | «Viernes de ofertas: a las 19:05 sale el deploy de pagos v4.2. Siete minutos después, la latency p99 del checkout sube de 300 ms a 4 s. El 8 % de los pagos falla por timeout y el dashboard arde en rojo.» (41 palabras, 3 oraciones) |
| Enunciado | «Con la 4.1 de vuelta, el p99 baja, pero se queda en 900 ms. En el diagrama, ¿dónde miras primero?» (20) | «Con v4.1 de vuelta, el p99 queda en 900 ms. ¿Dónde miras primero?» (13) |
| Opción | «Ver qué fragmentos recuperó el sistema para esa pregunta: si la tabla de fechas del PDF se perdió al extraer el texto, arreglar la extracción.» (25) | «Ver qué chunks recuperó el RAG para esa pregunta.» (9) |
| Opción | «Apagar con el feature flag la función nueva de la 4.2 (cuotas sin interés), el único cambio en el flujo de pago.» (22) | «Apagar el feature flag de cuotas: es lo único nuevo.» (10) |
| Formato | `mejor_peor` con 5 cartas de 15–25 palabras sobre cómo evitar que la tabla se pierda | `armar`: PDF → [hueco] → [hueco] → [hueco] → Índice del RAG, con 5 piezas de 3–5 palabras |
| Formato | `eleccion_unica` postincidente con 4 cartas de hasta 19 palabras | `insertar`: ¿dónde metes la load test en el pipeline? 4 puntos (PR, CI, staging, canary en producción) |
| Formato | `elegir_k`: «¿Qué 2 pruebas pides?» con 5 cartas | `conectar`: une cada señal («Solo el 6 % abandona») con su prueba («Comparar con un baseline») |

## 7. Lista de revisión antes de subir un escenario

1. `npm run bank:validate -- --parcial` pasa sin errores (reglas 1–4 y 7).
2. `npm run bank:muestras` regenera `docs/03-muestras.md`; léelo como lo leería la persona: ¿se entiende en una pasada?
3. Cada nodo tiene ≥ 2 opciones defendibles y una justificación experta por opción.
4. Ningún término en inglés aparece en dos formas, y el glosario cubre lo periférico.
5. El escenario tiene al menos un formato manipulativo y todos sus caminos miden lo mismo (2–4 decisiones).
6. Marca `requiere_validacion_experto` hasta que alguien del área lo revise.
