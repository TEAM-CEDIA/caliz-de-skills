/**
 * Textos de orientación para la tarjeta de resultado (spec §6). Datos puros: sin reloj ni azar.
 *
 * - DESCRIPCION_COMPETENCIA: una línea que explica de qué va cada competencia.
 * - PROXIMO_HECHIZO: para cada competencia y nivel central, un paso práctico y concreto
 *   para llegar al siguiente nivel. Siempre en positivo: describe qué hacer, no qué falta.
 * - CONDUCTA_OBSERVADA: cómo se ve una fortaleza en las decisiones de los escenarios.
 */
import type { Competencia, Nivel } from './bank.schema';

export const DESCRIPCION_COMPETENCIA: Readonly<Record<Competencia, string>> = {
  ai: 'Diseñar, evaluar y operar sistemas con modelos de IA, del prompt a producción.',
  data_eng: 'Mover, modelar y cuidar datos confiables, a tiempo y a escala.',
  data_sci: 'Convertir datos en decisiones con estadística, modelos y buena comunicación.',
  product_eng: 'Construir software de producto mantenible, probado y pensado para quien lo usa.',
  platform: 'Dar a los equipos infraestructura, entrega continua y observabilidad que funcionan solas.',
  product_mgmt: 'Descubrir qué vale la pena construir y diseñar cómo se usa.',
  research: 'Llevar ideas de la literatura a experimentos rigurosos y prototipos útiles.',
};

export const PROXIMO_HECHIZO: Readonly<Record<Competencia, Readonly<Record<Nivel, string>>>> = {
  ai: {
    1: 'Construye un asistente pequeño con una API de LLM y escribe 10 casos de prueba con la respuesta esperada antes de ajustar el prompt.',
    2: 'Arma un set de evaluación de 30 a 50 ejemplos reales de un caso de uso y mide contra él cada cambio de prompt o de modelo.',
    3: 'Añade a un sistema RAG métricas de recuperación (recall@k) y de fidelidad, y decide con ellas el tamaño de chunk y el reranker.',
    4: 'Diseña el ciclo completo de un sistema con IA: evals en CI, monitoreo de deriva y costos en producción y un plan para revertir el modelo.',
    5: 'Convierte tu método de evaluación en una guía del equipo y acompaña a otra persona en su primer despliegue con evals.',
  },
  data_eng: {
    1: 'Escribe un pipeline pequeño que lea un CSV, lo limpie y lo cargue en una base, con un test que valide el esquema de salida.',
    2: 'Haz idempotente un pipeline existente (reprocesar un día da el mismo resultado) y añade chequeos de nulos, duplicados y rangos.',
    3: 'Modela un dominio en capas (staging, intermedia y marts) con tests, documentación y linaje visibles para quien consume.',
    4: 'Acuerda contratos de datos con los equipos productores y crea alertas de frescura y volumen que avisen antes que los consumidores.',
    5: 'Escribe el estándar de modelado y calidad de datos del equipo y revísalo junto a alguien que construye su primer pipeline.',
  },
  data_sci: {
    1: 'Elige un dataset abierto, formula una pregunta concreta y respóndela con un análisis exploratorio y un gráfico bien titulado.',
    2: 'Antes de un modelo complejo, fija una línea base simple, valida con partición temporal o cruzada y reporta el error con su intervalo.',
    3: 'Diseña un experimento A/B por escrito antes de lanzarlo: hipótesis, métrica principal, tamaño de muestra por potencia y regla de decisión.',
    4: 'Lleva un análisis hasta la decisión: estima el efecto con su incertidumbre, revisa los supuestos causales y presenta el trade-off a quien decide.',
    5: 'Impulsa revisiones de pares de análisis en el equipo, con una checklist de sesgos, fugas de datos y supuestos.',
  },
  product_eng: {
    1: 'Construye una funcionalidad pequeña de punta a punta (interfaz, API y datos) con al menos un test automatizado por capa.',
    2: 'Toma una funcionalidad existente y mejora su manejo de errores, su accesibilidad y sus tests; compara el antes y el después.',
    3: 'Escribe un ADR para una decisión técnica real, con opciones, trade-offs y consecuencias, y pide revisión a otra persona.',
    4: 'Lidera la entrega incremental de una épica con feature flags, métricas de uso y un plan de retirada listo de antemano.',
    5: 'Mentoriza revisiones de código centradas en diseño y sostenibilidad y documenta los patrones que el equipo puede reutilizar.',
  },
  platform: {
    1: 'Automatiza el build y los tests de un repositorio con un pipeline de CI y despliega un servicio sencillo en un contenedor.',
    2: 'Describe un entorno con infraestructura como código y añade logs estructurados y un health check al servicio.',
    3: 'Define SLOs para un servicio, instrumenta métricas y trazas y crea alertas basadas en el presupuesto de error.',
    4: 'Diseña una ruta dorada (plantilla de servicio con CI/CD, observabilidad y seguridad) y mide cuánto tarda un equipo en adoptarla.',
    5: 'Convierte un postmortem sin culpas en mejoras de plataforma y comparte el aprendizaje con otros equipos.',
  },
  product_mgmt: {
    1: 'Haz tres entrevistas cortas a personas usuarias con un guion abierto y resume los problemas que se repiten.',
    2: 'Escribe un problem statement con su métrica de éxito y prioriza un backlog con un criterio explícito, como RICE.',
    3: 'Pon a prueba una hipótesis de producto con un prototipo de baja fidelidad antes de construirla y decide con lo aprendido.',
    4: 'Conecta un roadmap trimestral con resultados medibles y revísalo con datos de uso y con el equipo técnico.',
    5: 'Facilita discovery continuo en el equipo: cadencia de entrevistas, mapa de oportunidades y decisiones documentadas.',
  },
  research: {
    1: 'Lee un paper aplicado de tu área y resúmelo en una página: problema, método, evidencia y limitaciones.',
    2: 'Reproduce el resultado principal de un paper con código abierto y anota qué detalles faltaban para lograrlo.',
    3: 'Diseña un experimento con línea base, ablaciones y varias semillas, y regístralo para que otra persona pueda repetirlo.',
    4: 'Lleva un hallazgo de investigación a un prototipo que un equipo de producto pueda evaluar con sus propios datos.',
    5: 'Mentoriza un proyecto de investigación aplicada y ayuda a presentar sus resultados con rigor dentro y fuera del equipo.',
  },
};

/** Cómo se vio la fortaleza en las decisiones. «alto» cuando la banda llega a Llama Azul o más. */
export const CONDUCTA_OBSERVADA: Readonly<Record<Competencia, { alto: string; medio: string }>> = {
  ai: {
    alto: 'Ante sistemas con IA, eliges evaluar con casos reales y prever cómo revertir antes de desplegar.',
    medio: 'Ante sistemas con IA, te inclinas por probar el modelo con ejemplos concretos antes de confiar en él.',
  },
  data_eng: {
    alto: 'Con datos, eliges pipelines reproducibles, con contratos y chequeos de calidad desde el inicio.',
    medio: 'Con datos, cuidas que la carga sea confiable y revisas la calidad antes de entregar.',
  },
  data_sci: {
    alto: 'Al analizar, fijas la métrica y la línea base antes de modelar y comunicas la incertidumbre.',
    medio: 'Al analizar, partes de una pregunta clara y la contrastas con los datos antes de concluir.',
  },
  product_eng: {
    alto: 'Al construir, eliges entregas incrementales, con tests y decisiones técnicas explícitas.',
    medio: 'Al construir, priorizas que la funcionalidad llegue completa y probada a quien la usa.',
  },
  platform: {
    alto: 'En plataforma, eliges automatizar y medir (SLOs, alertas) para que otros equipos avancen solos.',
    medio: 'En plataforma, prefieres automatizar los despliegues y dejar señales para diagnosticar.',
  },
  product_mgmt: {
    alto: 'En producto, validas el problema con personas usuarias y conectas lo que se construye con resultados.',
    medio: 'En producto, empiezas por entender a quien usa la solución antes de decidir qué construir.',
  },
  research: {
    alto: 'Al investigar, eliges diseños con líneas base y ablaciones que otra persona puede repetir.',
    medio: 'Al investigar, buscas evidencia publicada y la compruebas antes de adoptar una idea.',
  },
};

export function proximoHechizoPara(competencia: Competencia, nivel: Nivel): string {
  return PROXIMO_HECHIZO[competencia][nivel];
}
