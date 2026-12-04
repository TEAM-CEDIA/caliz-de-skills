/**
 * «Guardar en el Cáliz del equipo» (spec §7, fuente 3): la persona abre un issue en el repo
 * público con su sesión en JSON, y el workflow `registrar-resultado.yml` la valida, la
 * re-puntúa y la guarda en `resultados/`. Aquí solo se arma la URL del formulario; no hay
 * token ni llamadas a la API desde el cliente.
 */
import type { ResultadoSesion } from '../domain/tipos';

/** Único lugar con la URL del repo (el workflow y el issue form viven en el propio repo). */
export const REPO_EQUIPO_URL = 'https://github.com/TEAM-CEDIA/caliz-de-skills';

/** Plantilla `.github/ISSUE_TEMPLATE/resultado.yml` y el id de su textarea. */
export const PLANTILLA_ISSUE = 'resultado.yml';
export const CAMPO_ISSUE = 'resultado';
export const PREFIJO_TITULO = 'Resultado: ';

/** Por encima de esto, algunos navegadores y GitHub recortan o rechazan la URL. */
export const LARGO_MAXIMO_URL = 7500;

/**
 * Lo que viaja en el issue: solo la sesión. Sin puntajes, orientación, casa ni calidad,
 * porque el servidor los recalcula siempre desde las respuestas.
 */
export type SesionCompacta = Pick<
  ResultadoSesion,
  | 'schema'
  | 'persona'
  | 'aviso_version'
  | 'banco_version'
  | 'motor_version'
  | 'semilla'
  | 'iniciado_en'
  | 'terminado_en'
  | 'respuestas'
>;

export function sesionCompacta(r: ResultadoSesion): SesionCompacta {
  return {
    schema: r.schema,
    persona: { id: r.persona.id, nombre: r.persona.nombre },
    aviso_version: r.aviso_version,
    banco_version: r.banco_version,
    motor_version: r.motor_version,
    semilla: r.semilla,
    iniciado_en: r.iniciado_en,
    terminado_en: r.terminado_en,
    respuestas: r.respuestas,
  };
}

export interface EnvioEquipo {
  /** URL del formulario de issue. Con `prellenado`, lleva el JSON dentro. */
  url: string;
  prellenado: boolean;
  /** JSON compacto (una línea) para el portapapeles si la URL no cabe. */
  json: string;
}

function urlFormulario(titulo: string, json?: string): string {
  const params = new URLSearchParams({ template: PLANTILLA_ISSUE, title: titulo });
  if (json !== undefined) params.set(CAMPO_ISSUE, json);
  return `${REPO_EQUIPO_URL}/issues/new?${params.toString()}`;
}

/** Arma la URL del issue; si pasa de `LARGO_MAXIMO_URL`, la da sin el JSON. */
export function envioEquipo(r: ResultadoSesion, largoMaximo: number = LARGO_MAXIMO_URL): EnvioEquipo {
  const json = JSON.stringify(sesionCompacta(r));
  const titulo = `${PREFIJO_TITULO}${r.persona.nombre}`;
  const completa = urlFormulario(titulo, json);
  if (completa.length <= largoMaximo) return { url: completa, prellenado: true, json };
  return { url: urlFormulario(titulo), prellenado: false, json };
}
