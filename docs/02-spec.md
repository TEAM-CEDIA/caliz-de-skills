# Spec v0.3 — El Cáliz de Skills

> **Estado:** v0.2 aprobada el 2026-12-04 con los cambios del §11. La v0.3 (§12) suma 3 formatos manipulativos (`conectar`, `armar` e `insertar`, motor 1.1.0) y límites de legibilidad; queda pendiente de aprobación. Las Fases 3 y 4 están en marcha.
>
> **Base de evidencia:** [`docs/01-investigacion.md`](01-investigacion.md). Las referencias `[D#]` apuntan a sus «Decisiones de diseño» y `[Riesgos]`, `[Modelo]` y `[Escala]` a sus secciones. Las notas completas, con citas, están en `research_notes/`.

## 1. Objetivo

Construir un diagnóstico **orientativo y de bajo riesgo** para el equipo de IA + Transformación Digital de CEDIA:

- **Formato:** unos 10 minutos (máximo 12) y 14 decisiones de solo selección sobre escenarios.
- **Nivel:** estima, para cada persona, una **banda de nivel (1–5) con indicador de evidencia** en cada una de las 7 competencias.
- **Orientación:** estima por separado la proporción de veces que la persona elige cada lente.

**Para qué sirve:** el mapa de skills, las células de trabajo y los planes de formación.

**Fuera de alcance:**
- Seleccionar, evaluar desempeño, hacer rankings o tomar decisiones automatizadas (LOPDP, art. 20).
- IRT, modelos de diagnóstico cognitivo (CDM) y CAT/MST en la v1. Requieren unas 500 respuestas o más [D8, D10].

## 2. Restricciones

| # | Restricción | Origen |
|---|---|---|
| R1 | Solo selección. El único texto libre es el nombre: tras normalizarlo, de 1 a 40 caracteres y con el patrón `^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$`. Siempre se renderiza como texto. | Brief |
| R2 | La instrucción es de **conocimiento** («¿Cuál es la mejor decisión?»). Tiene igual validez y menos fingimiento. | [D2] |
| R3 | Cada opción es una acción con **una lente (peso 1) y un nivel**. Los pesos secundarios valen 0,5 o menos y solo pueden ir en `competencias_objetivo`. | [D4, Modelo] |
| R4 | Las opciones son plausibles, tienen trade-offs y se escriben con igual longitud y tono: L1 aplica la regla literal; L3 elige un plan y asume costos; L5 ve el sistema y sus efectos de segundo orden. Al menos 2 opciones por nodo con nivel ≥ 3. | [D5, D6] |
| R5 | La velocidad nunca puntúa: no hay marcador, vidas ni ranking. El temporizador viene **apagado por defecto**, se puede ocultar y nunca envía la respuesta solo. | [D11], WCAG 2.2.1 |
| R6 | El feedback inmediato comenta la **lente** elegida, nunca la calidad. Dos opciones de la misma lente con distinto nivel llevan feedback de la misma valencia. El validador rechaza «correcto», «incorrecto», «error», «mal» y otros similares. | [D11] |
| R7 | Antes de la Prueba 1 hay **1 nodo de práctica sin puntuar** que enseña los formatos y baja la ansiedad. | [Riesgos], ITC/ATP 1.22 |
| R8 | La jerga periférica va en un tooltip y se marca con `lang="en"`. La jerga que forma parte del constructo no se define. | [Riesgos], WCAG 3.1.2 |
| R9 | Accesibilidad: WCAG 2.1 AA como mínimo (meta 2.2 AA), teclado completo, alternativa a cada arrastre (botones subir/bajar; «tomar y colocar» con toque o Enter en conectar y armar; radios nativos en insertar), objetivos de al menos 24×24 px y `prefers-reduced-motion`. | Brief, [Riesgos], WCAG 2.5.7 |
| R10 | La puntuación es una función **pura y versionada**: sin reloj ni azar y recalculable desde el JSON de respuestas. | Brief, Norma 6.8 |
| R11 | Sin analítica ni peticiones a terceros. Las fuentes van autoalojadas (Cinzel e IM Fell English, OFL). | Brief |
| R12 | Los assets son originales. Ningún término acuñado por la saga se usa como etiqueta fija de la UI (ver §6). Los guiños puntuales de hechizos sí se permiten. | Brief, [Escala → Nombres] |

## 3. Modelo de datos del banco (`src/domain/bank.schema.ts`)

Zod es la fuente de verdad. El JSON Schema se genera con `z.toJSONSchema()` en `bank/schema.json`. El banco vive en `bank/escenarios/*.json` con versión semver.

```ts
type Competencia = 'ai' | 'data_eng' | 'data_sci' | 'product_eng' | 'platform' | 'product_mgmt' | 'research';
type Pesos = Record<Competencia, number>;     // [0,1]; exactamente una = 1 (la lente); las demás ≤ 0,5
type Nivel = 1 | 2 | 3 | 4 | 5;
type TipoInteraccion = 'eleccion_unica' | 'elegir_k' | 'ordenar' | 'presupuesto' | 'zona' | 'mejor_peor' | 'secuenciar'
                     | 'conectar' | 'armar' | 'insertar';          // v0.3

interface Banco { version: string; escenarios: Escenario[] }

interface Escenario {
  id: string; version: string; titulo: string;
  narrativa: string;                         // ≤ 50 palabras en ≤ 3 oraciones (regla 7)
  contexto: 'cedia' | 'industria';
  competencias_objetivo: Competencia[];      // 2–3; la primera es la principal
  nodo_inicial: string;
  nodos: Nodo[];
  glosario?: { termino: string; definicion: string }[];
  requiere_validacion_experto: boolean;
}

interface Nodo {
  id: string; tipo_interaccion: TipoInteraccion;
  enunciado: string;                         // ≤ 15 palabras, una sola pregunta (regla 7)
  opciones: Opcion[];                        // 3–6
  k?: number;                                // elegir_k (por defecto 2)
  presupuesto?: number;                      // presupuesto (por defecto 10 puntos)
  clave_orden?: string[];                    // secuenciar (obligatoria); en ordenar, por defecto el nivel descendente
  diagrama?: { ancho: number; alto: number;  // zona: SVG dibujado desde datos, sin assets
               cajas: { id: string; etiqueta: string; x: number; y: number; w: number; h: number; opcion_id?: string }[];
               flechas: { de: string; a: string; etiqueta?: string }[] };
  destinos?: { id: string; etiqueta: string }[];   // conectar: columna derecha (2–5)
  clave_conexion?: Record<string, string>;   // conectar: id de opción → id de destino (varias opciones pueden ir al mismo)
  flujo?: PasoFlujo[];                       // armar e insertar: pipeline lineal de 3–7 pasos
  pieza?: string;                            // insertar: la pieza que se mete en el flujo
  siguiente_nodo?: string;
  requiere_validacion_experto?: boolean;
}

interface PasoFlujo {
  id: string;
  etiqueta?: string;                         // paso fijo (obligatoria salvo en los huecos de armar)
  clave?: string;                            // armar: el paso es un HUECO sin etiqueta; clave = id de la pieza que va ahí
  opcion_id?: string;                        // insertar: meter la pieza justo DESPUÉS de este paso es esa opción
}

interface Opcion {
  id: string;
  texto: string;                             // ≤ 12 palabras, una idea (regla 7)
  pesos: Pesos;                              // lente = la competencia con peso 1
  nivel: Nivel;                              // solidez de la decisión dentro de su lente (en los tipos con clave, centralidad)
  siguiente_nodo?: string;                   // ramificación: solo en eleccion_unica, zona, insertar y mejor_peor (según la «mejor»)
  feedback: string;                          // una línea lúdica, sin juicio de calidad
  justificacion: string;                     // razón experta, para el informe
}
```

**Definiciones derivadas.**

- **Nodo de lente:** sus opciones tienen 2 lentes distintas o más. Aportan **orientación** y nivel.
- **Nodo de lente fija:** todas sus opciones comparten la lente. Aportan solo **nivel**.
  - Los **tipos con clave** (`ordenar`, `secuenciar`, `conectar` y `armar`) siempre son de lente fija y sus opciones tienen pesos idénticos [D3]: la evidencia es del nodo y sale de la concordancia con la clave experta. En ellos el `nivel` de cada opción no puntúa (salvo en `ordenar` sin `clave_orden`); documenta qué tan central es la pieza y mantiene la regla 4.
- **Tipos manipulativos (v0.3).** Más manos y menos lectura; cada arrastre tiene alternativa por toque y teclado (R9):
  - `conectar`: dos columnas; se une cada pieza de la izquierda (síntoma, señal, componente) con un destino de la derecha (causa, prueba, responsable). Se arrastra la pieza hasta el destino (se dibuja el hilo) o se toca la pieza y luego el destino; con teclado, Enter en la pieza y Enter en el destino.
  - `armar`: un pipeline con huecos y una bandeja con más piezas que huecos (distractores). Se arrastra o se toca y coloca; una pieza puesta se puede mover a otro hueco o devolver a la bandeja.
  - `insertar` («repara el flujo»): un pipeline completo y una pieza (p. ej. una load test o un quality check) que se mete en un punto. Cada punto es una opción con su propia lente y nivel, como en `zona`, y puede ramificar. Se arrastra la pieza a un ＋ o se elige el punto como radio nativo.

**Reglas del validador** (`npm run bank:validate`; el script sale con código distinto de 0 si falla cualquiera):

1. El esquema Zod se cumple y los ids son únicos. En cada opción, exactamente un peso vale 1 y los demás valen 0,5 o menos, y solo dentro de `competencias_objetivo`.
2. Todo `siguiente_nodo` existe, no hay ciclos y la ramificación tiene profundidad 2 como máximo.
3. **Todos los caminos de un escenario miden lo mismo** (2–4 decisiones), para que la sesión sume exactamente 14.
4. Cada nodo tiene al menos 2 opciones con nivel ≥ 3 y al menos 2 niveles distintos. En los nodos de lente, cada lente aparece con al menos 2 niveles cuando haya 4 opciones o más, para no confundir lente con nivel [D9].
5. Cobertura del banco:
   - 24 escenarios o más y 70 nodos o más;
   - cada competencia es la principal en 3 escenarios o más;
   - el 30 % de los nodos o más son de lente fija, como reserva para la Prueba 3.
6. Mezcla de formatos [D3] (v0.3):
   - `eleccion_unica` está entre el 30 % y el 50 % de los nodos (antes 40–60 %: con 10 formatos y la meta de menos texto, la carta deja de ser la mayoría);
   - cada uno de los otros 9 tipos aparece al menos 3 veces;
   - cada escenario tiene al menos un nodo **manipulativo**, es decir, que no sea de cartas (`eleccion_unica`, `elegir_k`, `mejor_peor`).
7. Legibilidad (v0.3; ver [guía de redacción](05-guia-redaccion.md)):
   - la narrativa tiene 50 palabras o menos, en 3 oraciones o menos;
   - cada enunciado tiene 15 palabras o menos y cada opción, 12 o menos;
   - el feedback no contiene términos de juicio (R6).
8. Factibilidad: existen 500 sesiones distintas o más que cumplen el blueprint del §4.2.
9. Duración: en el percentil 95 de las sesiones, la lectura (a 200 palabras por minuto) más la sobrecarga por formato suman 10,5 minutos o menos.
10. Reporte: se listan los ítems con `requiere_validacion_experto`.

## 4. Algoritmos de dominio (`src/domain/`, puros, con tests)

### 4.1 Normalización, id y avatar

- **Normalización:** `normalizar(n) = colapsarEspacios(trim(n.normalize('NFKC'))).toLowerCase()`.
- **Id:** `personaId = hex(SHA-256(UTF-8(normalizado)))`, calculado con Web Crypto.
- **Avatar:**
  - Grilla de 5×5 espejada. Las 15 celdas libres, de 5 filas × 3 columnas, salen de los bits del hash en los bytes 0–1.
  - El tono sale de los bytes 2–3 (0–359°). La saturación va del 55 % al 75 %.
  - La luminosidad se ajusta hasta lograr un contraste de 3:1 o más con el fondo (WCAG 1.4.11).
  - Se dibuja en SVG con `<rect>`, sin `innerHTML`.

### 4.2 Selección de la sesión

**Oportunidad.** El nodo *n* observa la competencia *c* si 2 opciones o más tienen `pesos[c] ≥ 0,5` y niveles distintos.

**Cobertura garantizada.** `cobMin(e)[c]` es el **mínimo de oportunidades de *c* sobre todos los caminos** del escenario *e*. Así, el blueprint se cumple respondas lo que respondas.

**Blueprint.**
- Σ longitudes = 14.
- Entre 4 y 6 escenarios.
- Para cada competencia *c*: Σ cobMin[c] ≥ 3, provenientes de **2 escenarios distintos o más** [Hallazgos, testlets].
- Como 7 × 3 = 21 > 14, cada nodo observa en promedio 1,5 competencias o más.

**Plan inicial: `crearSesion(banco, semilla) → PlanSesion`.** Usa un PRNG mulberry32 con semilla.

1. Baraja los escenarios.
2. Arma la sesión de forma voraz. El puntaje de cada candidato es la reducción del déficit del blueprint, con desempate a favor del escenario **menos usado**. Se elige al azar entre los 3 mejores (*randomesque*).
3. Si en 200 intentos no lo logra, aplica una búsqueda en profundidad con poda.
4. Reparte los escenarios en 3 Pruebas parejas, sin partir ningún escenario.

**Prueba 3 adaptativa por regla [D10].** Funciona con `replanificarPrueba3(banco, plan, respuestasP1P2) → PlanSesion`.

1. Calcula la evidencia realizada `n_j` (§4.3).
2. Entre las combinaciones para la Prueba 3 que **mantienen el blueprint** y suman las decisiones que faltan, elige la que maximiza Σ_j min(n_j + aporte, 3), dando prioridad a los escenarios de lente fija en las competencias con menos `n_j`.
3. Si ninguna combinación mejora el plan inicial, se conserva el plan inicial.

La regla es determinista dada la semilla y las respuestas, y se documenta y simula (Norma 4.3; ITC/ATP 2.8–2.9).

**Uso de escenarios.** Con la opción (a) no hay estado global del uso de cada escenario. El desempate «menos usado» toma entonces pesos de exposición estáticos, calculados por simulación al validar el banco, y se registra en `bank/exposure.json`.

### 4.3 Puntuación: `puntuar(banco, respuestas) → Puntajes`

Cada respuesta genera **evidencias de nivel** `{pesos, nivel, crédito}` y una **orientación**: lentes con fracción, o `null` en los nodos de lente fija.

| Tipo | Evidencia de nivel | Orientación (solo en nodos de lente) |
|---|---|---|
| eleccion_unica, zona | la opción elegida, con crédito 1 | la lente elegida |
| elegir_k | cada opción elegida, con crédito 1/k | cada lente elegida, con 1/k |
| mejor_peor | la mejor (pesos, nivel, 0,5) y la peor (pesos, 6 − nivel, 0,5) | la lente de la mejor |
| presupuesto | cada opción, con crédito pᵢ/P | las lentes, en proporción pᵢ/P |
| ordenar, secuenciar | pesos del nodo; nivel = 1 + 4·(1 − d), donde d es la distancia de Kendall normalizada a la clave (crédito parcial) | `null` |
| insertar (v0.3) | el punto elegido, con crédito 1 (como zona) | la lente del punto |
| conectar (v0.3) | pesos del nodo; nivel = 1 + 4·a, donde a es la fracción de piezas unidas al destino de la clave (crédito parcial) | `null` |
| armar (v0.3) | pesos del nodo; nivel = 1 + 4·a, donde a promedia por hueco 1 (la pieza de la clave), 0,5 (una pieza de la clave en otro hueco: sabe *qué* va, no *dónde*) o 0 (un distractor) | `null` |

**Acumulación por competencia *j*** [Modelo]. Es una contracción normal-normal, en el espíritu del estimador de Kelley:

```
n_j  = Σ_e crédito_e · w_e,j                         // evidencia efectiva
L̄_j  = Σ_e crédito_e · w_e,j · nivel_e / n_j
P_j  = n_j/σ² + 1/τ₀²
μ_j  = (n_j/σ² · L̄_j + μ₀/τ₀²) / P_j                  // μ₀ = 3, σ = 1,0, τ₀ = 0,75 (supuestos)
sd_j = P_j^(-1/2)
banda_j = [round(μ_j − sd_j), round(μ_j + sd_j)] ⊂ [1,5]
evidencia_j:
  insuficiente  si n_j < 2 o viene de < 2 escenarios
  baja          si n_j < 3
  media         si 3 ≤ n_j < 5
  alta          si n_j ≥ 5 y viene de ≥ 3 escenarios
orientación_j = Σ fracciones de lente j / nº de nodos de lente    // proporción intrapersona; suma 1
```

**Ejemplo:** n = 3 y L̄ = 4,5 dan μ = 3,94, sd = 0,46 y banda L3–L4, con evidencia «media».

**Motor 1.1.0 (v0.3).** Suma las tres filas nuevas de la tabla; las constantes μ₀, σ, τ₀ y los umbrales no cambian, así que un resultado con solo los 7 tipos originales puntúa igual que con el motor 1.0.0. Las respuestas muy rápidas se marcan desde 6 s en `conectar` y `armar` y desde 3 s en `insertar`.

**Reglas de interpretación:**
- Elegir otra lente **no baja** el nivel; solo deja de aportar evidencia. Si falta evidencia, se dice «aún sin evidencia», no «nivel bajo».
- μ₀, σ, τ₀ y los umbrales forman parte de `motor_version`; cambiarlos sube la versión. Tras el piloto, μ₀ pasa a ser la media de la cohorte.
- Las respuestas muy rápidas, con umbral por formato, se **marcan** en `calidad` pero no se excluyen [Riesgos].

## 5. Puerto de persistencia

```ts
interface ResultadoSesion {
  schema: 'caliz.resultado/v1';
  persona: { id: string; nombre: string };
  aviso_version: string;                              // versión del aviso breve que la persona vio
  banco_version: string; motor_version: string; semilla: number;
  iniciado_en: string; terminado_en: string;
  respuestas: { escenario_id: string; nodo_id: string; seleccion: Seleccion; duracion_ms: number }[];
  puntajes: Record<Competencia, { mu: number; sd: number; banda: [Nivel, Nivel]; n: number;
                                  escenarios: number; evidencia: 'insuficiente' | 'baja' | 'media' | 'alta' }>;
  orientacion: Record<Competencia, number>;
  casa: Competencia;
  calidad: { respuestas_rapidas: number };
}

interface ResultsRepository {
  save(r: ResultadoSesion): Promise<void>;
  listByPerson(personaId: string): Promise<ResultadoSesion[]>;
  listTeam(): Promise<ResultadoSesion[]>;            // el último resultado por persona
  importBundle(json: unknown): Promise<ImportReport>; // valida con Zod y RE-PUNTÚA desde las respuestas
  exportAll(): Promise<Blob>;
  deletePerson(personaId: string): Promise<void>;    // derecho de supresión (LOPDP)
}
```

**Adaptadores:** `InMemory` (tests), `LocalStorage` con exportación e importación de JSON (MVP) y `Http` (opción b). Al importar, los puntajes **siempre se recalculan**; los que vengan en el JSON se ignoran. El envío al repo del equipo (§7) no es un adaptador: el cliente solo abre un issue form y es el workflow `registrar-resultado.yml` el que escribe en `resultados/`, que `RepositorioEquipo` ya lee.

## 6. Experiencia y presentación (resumen para la Fase 4)

**Flujo:** portada → aviso LOPDP y nombre → avatar → práctica → 3 Pruebas → resultados → vista de equipo. Lo visual se mantiene según el brief.

**Casa = orientación dominante** («tu lente natural»). Se presenta como preferencia, no como dominio. Agrega las 14 decisiones, así que es más estable que el nivel máximo [D9].

**Nombres de competencia:** se muestran en inglés, tal cual en la presentación del equipo: AI Engineering, Data Engineering, Data Science & Analytics, Digital Product Engineering, Platform Engineering, Product Design & Management y Applied Research. No se traducen.

**Nombres de nivel** (decididos):

| Nivel | Nombre | Verbo |
|---|---|---|
| L1 | Chispa | Explorando |
| L2 | Brasa | Aplicando |
| L3 | Llama | Consolidando |
| L4 | Llama Azul | Liderando |
| L5 | Fénix | Referente |

Son originales, neutros en género y siguen la metáfora del cáliz; ninguna etiqueta humilla, porque toda llama empieza en chispa [D12].

**Tarjeta de resultado** (estilo carta de stats):
- avatar, casa, radar de 7 ejes con la banda sombreada y 7 barras de stat con el icono de evidencia;
- dos fortalezas observadas, con la conducta concreta, y un «próximo hechizo»: el siguiente paso de formación;
- se descarga en PNG y en JSON.

**Vista de equipo** [D12], protegida con la frase maestra (§7):
- Muestra **todas las tarjetas** disponibles, en orden alfabético y sin ranking ni totales.
- Incluye un heatmap persona × competencia, con la opacidad según la evidencia y las celdas «sin evidencia» rayadas, y una vista agregada competencias × bandas.

**Aviso breve** (LOPDP, en lenguaje llano):
- No se pide ningún dato personal: el nombre puede ser un alias.
- Qué se guarda: ese nombre, las respuestas, los tiempos por decisión y los puntajes, solo en este navegador o en el JSON que la persona descarga; o, si ella lo decide, en el repositorio público del equipo (§7).
- Quién lo ve: quien tenga la frase maestra en este dispositivo, o la persona a quien se envíe el JSON. Si la persona guarda su resultado en el Cáliz del equipo, su alias y sus respuestas quedan públicos en GitHub.
- No hay decisiones automatizadas. Un botón borra los resultados propios.

## 7. Decisión tomada: consolidación, acceso y hosting

**Consolidación: (a) local.** Los resultados se guardan dentro de la app como JSON (`LocalStorage`). La vista de equipo junta tres fuentes, sin backend:
1. los resultados guardados en este navegador, lo que basta si el equipo juega en un dispositivo compartido;
2. los JSON que el líder importe (arrastrar y soltar);
3. los JSON que se suban al repo en `resultados/`, que se empaquetan en el build y quedan visibles en cualquier dispositivo. Llegan solos: el botón «Guardar en el Cáliz del equipo» de la pantalla de resultados abre un issue form del repo con la sesión en JSON (sin puntajes), y el workflow `registrar-resultado.yml` lo valida, lo re-puntúa, lo deduplica, lo guarda en `resultados/` y vuelve a publicar Pages. Solo se procesan sin revisión los issues de OWNER, MEMBER o COLLABORATOR; los demás esperan la etiqueta `aprobado` de alguien con escritura. Detalle en `docs/04-despliegue.md` §3.

Con la frase maestra, la vista de equipo muestra todos los resultados de las tres fuentes, no solo los de este navegador. Al importar o cargar, los puntajes **siempre se recalculan**. El puerto `ResultsRepository` y el contrato HTTP se mantienen para pasar a (b) Keycloak si algún día hace falta.

**Frase maestra.** La vista de equipo se abre con una frase maestra. En el código solo va su SHA-256, calculado tras normalizarla igual que los nombres (§4), nunca el texto plano. Es una barrera blanda: el repo es público y todo corre en el cliente, lo que se acepta porque no hay datos sensibles.

**Repo:** público. Las claves del banco viajan en el bundle; se acepta por ser un diagnóstico de bajo riesgo.

**Hosting: GitHub Pages**, desplegado con GitHub Actions desde `main`.
- La CSP va en `<meta http-equiv>`, sin `frame-ancestors` ni HSTS, que Pages no permite.
- La imagen Docker con nginx sin root (§8) se mantiene como alternativa para infraestructura de CEDIA y la valida el CI (CA10).

## 8. Arquitectura y dependencias

Sin cambios respecto al brief:
- SPA con Vite, React, TypeScript strict y Zod.
- Atomic Design en `src/ui/{atoms,molecules,organisms,templates,pages}`.
- `src/domain` es puro y no importa nada de la UI; los adaptadores van en `src/infra`.

**Dependencias fijadas** (versiones exactas, sin `^`), verificadas en npm el 2026-12-04:

| Paquete | Versión | Nota |
|---|---|---|
| vite | 8.4.1 | |
| react, react-dom | 19.3.1 | |
| typescript | **6.0.3** | typescript-eslint 8.74 exige `<6.1` |
| zod | 4.6.7 | |
| vitest | 5.1.2 | |
| fast-check | 4.11.0 | |
| @playwright/test | 1.65.2 | |
| @axe-core/playwright | 4.14.1 | |
| eslint | **9.39.5** | eslint-plugin-jsx-a11y 6.10.2 no admite ESLint 10 |
| typescript-eslint | 8.74.0 | |
| @dnd-kit/core | 6.3.1 | |
| @dnd-kit/sortable | 10.0.0 | |

Los *peers* de `@vitejs/plugin-react` 6.3.1 se confirman en la Fase 4.

**Docker:** build multi-stage sobre `nginxinc/nginx-unprivileged` con digest fijado, ejecutado con `--read-only` y `tmpfs` en `/tmp`. La CSP va en cabecera:

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self';
connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

## 9. Criterios de aceptación (los tests salen de aquí)

| # | Criterio | Verificación |
|---|---|---|
| CA1 | El banco cumple todas las reglas del §3. El script falla si una competencia queda por debajo de la cobertura mínima. | `bank:validate` en CI, más un test con un banco roto |
| CA2 | En 1000 sesiones simuladas, con semillas y respuestas aleatorias e **incluida la replanificación de la Prueba 3**, siempre hay 14 decisiones, de 4 a 6 escenarios y 3 Pruebas. Ninguna competencia tiene menos de 3 oportunidades ni menos de 2 escenarios. | Test de propiedad con fast-check |
| CA3 | El mismo nombre normalizado produce el mismo `personaId` y el mismo avatar. «  Ana   María » ≡ «ana maría» y «Ｊｕａｎ» ≡ «juan». Se rechazan dígitos, símbolos y más de 40 caracteres. | Tests unitarios y de propiedad |
| CA4 | `puntuar(banco, r.respuestas)` da exactamente `r.puntajes`, tanto en exportaciones como en vectores dorados (incluido el ejemplo 3,94 / 0,46). No hay reloj ni azar en `src/domain`. | Tests unitarios y regla de lint |
| CA5 | El flujo e2e portada → nombre → práctica → 14 decisiones → resultados funciona con ratón (con arrastres reales en conectar, armar e insertar) y **solo con teclado**; axe se pasa en cada formato. | Playwright |
| CA6 | axe no reporta violaciones *serious* ni *critical* en ninguna pantalla. `tsc --noEmit` y `eslint --max-warnings 0` quedan limpios. | CI |
| CA7 | La sesión dura 12 minutos o menos: el percentil 95 estimado es de 10,5 minutos o menos (regla 9), y luego se mide en el piloto. | Validador y piloto |
| CA8 | Cero peticiones a otros orígenes. Se prohíben `dangerouslySetInnerHTML` e `innerHTML`. La CSP está presente en las respuestas de nginx. | Playwright y lint |
| CA9 | Con `prefers-reduced-motion: reduce` no se montan las partículas ni los vuelos. | Playwright |
| CA10 | El contenedor corre sin root y con `--read-only`, y `/` responde 200. | Smoke test en CI |
| CA11 | En 10 000 sesiones simuladas, ningún escenario supera 2 veces la exposición media. | Test de propiedad |

## 10. Plan tras la aprobación

1. **Fase 3a:** 3 escenarios de muestra (CEDIA e industria, con formatos variados) más el esquema y el validador, para validar tono y dificultad.
2. **En paralelo:**
   - dominio, validador y tests (CA1–CA4 y CA11);
   - andamiaje, Docker, nginx y CI (CA6, CA8 y CA10);
   - portada con el cáliz en SVG/canvas (CA9).
3. **Fase 3b:** banco completo, con 24 escenarios o más y 70 nodos o más, y su revisión por expertos del equipo.
4. **Fase 4:** integración, e2e, a11y y despliegue en GitHub Pages.

## 11. Decisiones confirmadas (2026-12-04)

| Tema | Decisión |
|---|---|
| Spec | Aprobada. |
| Nombres de competencia | En inglés, tal cual en la presentación del equipo. |
| Nombres de nivel | Chispa → Brasa → Llama → Llama Azul → Fénix. |
| Casa | Orientación dominante, presentada como preferencia. |
| Consolidación | (a) local, con JSON dentro de la app; sin backend (§7). |
| Acceso al equipo | Frase maestra; solo su hash va en el código. |
| Hosting | GitHub Pages; Docker como alternativa. |
| Repo | Público, en la org de CEDIA. |
| LOPDP | No se piden datos personales; queda un aviso breve. Ya no hace falta confirmar con el área legal. |

## 12. Cambios v0.3 (2026-12-04, pendientes de aprobación)

| Tema | Cambio | Por qué |
|---|---|---|
| Formatos | `conectar`, `armar` e `insertar` (§3, §4.3). Motor 1.1.0. | Las preguntas se sentían pesadas y con demasiado texto en cartas. |
| Regla 6 | `eleccion_unica` entre 30 % y 50 %; al menos un nodo manipulativo por escenario. | Con 10 formatos, la carta deja de ser la base dominante. |
| Regla 7 | Narrativa ≤ 50 palabras en ≤ 3 oraciones; enunciado ≤ 15; opción ≤ 12. | Bajar la carga cognitiva; guía en [`05-guia-redaccion.md`](05-guia-redaccion.md). |
| Banco de muestra | Los 3 escenarios y la práctica, reescritos (banco 0.2.0); vista legible generada con `npm run bank:muestras`. | Validar el tono nuevo antes de escribir el banco completo. |
| Compatibilidad | Los resultados guardados con el banco 0.1.0 responden nodos que cambiaron o ya no existen: al cargarlos se descartan. | El banco de muestra no es definitivo; no hay resultados en `resultados/`. |
