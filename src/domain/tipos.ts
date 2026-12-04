/**
 * Contrato compartido entre dominio, infraestructura y UI (spec §4–§5).
 * Cambiarlo afecta a todas las capas: hazlo con cuidado y súbele la versión al motor.
 */
import type { Competencia, Nivel } from './bank.schema';

export type { Competencia, Nivel };

/** Lo que la persona eligió en un nodo. Los ids son ids de opción. */
export type Seleccion =
  | { tipo: 'eleccion_unica'; opcion: string }
  | { tipo: 'zona'; opcion: string }
  | { tipo: 'elegir_k'; opciones: string[] }
  | { tipo: 'mejor_peor'; mejor: string; peor: string }
  /** Puntos asignados por opción; suman el presupuesto del nodo. */
  | { tipo: 'presupuesto'; reparto: Record<string, number> }
  /** Orden elegido, de primero a último. */
  | { tipo: 'ordenar'; orden: string[] }
  | { tipo: 'secuenciar'; orden: string[] }
  /** Cada opción (columna izquierda) unida a un destino (columna derecha): id de opción → id de destino. */
  | { tipo: 'conectar'; conexiones: Record<string, string> }
  /** Cada hueco del flujo con una pieza: id de hueco (paso con clave) → id de opción. */
  | { tipo: 'armar'; ranuras: Record<string, string> }
  /** El punto del flujo donde se metió la pieza (id de opción). */
  | { tipo: 'insertar'; opcion: string };

export interface Respuesta {
  escenario_id: string;
  nodo_id: string;
  seleccion: Seleccion;
  duracion_ms: number;
}

export type Evidencia = 'insuficiente' | 'baja' | 'media' | 'alta';

export interface PuntajeCompetencia {
  mu: number;
  sd: number;
  banda: [Nivel, Nivel];
  /** Evidencia efectiva n_j. */
  n: number;
  /** Escenarios distintos que aportaron evidencia. */
  escenarios: number;
  evidencia: Evidencia;
}

export type Puntajes = Record<Competencia, PuntajeCompetencia>;

export interface Puntuacion {
  puntajes: Puntajes;
  /** Proporción intrapersona de cada lente; suma 1. */
  orientacion: Record<Competencia, number>;
  /** Lente dominante. */
  casa: Competencia;
  calidad: { respuestas_rapidas: number };
}

export interface Prueba {
  /** Ids de escenario, en orden de presentación. */
  escenarios: string[];
}

export interface PlanSesion {
  semilla: number;
  banco_version: string;
  pruebas: [Prueba, Prueba, Prueba];
}

export interface ResultadoSesion extends Puntuacion {
  schema: 'caliz.resultado/v1';
  persona: { id: string; nombre: string };
  aviso_version: string;
  banco_version: string;
  motor_version: string;
  semilla: number;
  iniciado_en: string;
  terminado_en: string;
  respuestas: Respuesta[];
}

/** Puerto de persistencia (spec §5). */
export interface ResultsRepository {
  save(r: ResultadoSesion): Promise<void>;
  listByPerson(personaId: string): Promise<ResultadoSesion[]>;
  listTeam(): Promise<ResultadoSesion[]>;
  /** Valida con Zod y RE-PUNTÚA: ignora los puntajes que traiga el JSON. */
  importBundle(json: unknown): Promise<{ importados: number; rechazados: string[] }>;
  exportAll(): Promise<Blob>;
  deletePerson(personaId: string): Promise<void>;
}
