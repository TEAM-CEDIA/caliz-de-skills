import { z } from 'zod';
import { COMPETENCIAS, CompetenciaSchema, NivelSchema, type Banco } from './bank.schema';
import { indexarBanco } from './banco';
import { validarNombre } from './identidad';
import { MOTOR_VERSION, problemaSeleccion, puntuar } from './puntuacion';
import type { Respuesta, ResultadoSesion } from './tipos';

/**
 * Esquema Zod de `ResultadoSesion` (spec §5), coherente con `tipos.ts`, y el ensamblado
 * de un resultado a partir de las respuestas. Los timestamps se reciben: el dominio no
 * lee el reloj (R10).
 */

const Id = z.string().min(1);

export const SeleccionSchema = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('eleccion_unica'), opcion: Id }),
  z.strictObject({ tipo: z.literal('zona'), opcion: Id }),
  z.strictObject({ tipo: z.literal('elegir_k'), opciones: z.array(Id).min(1) }),
  z.strictObject({ tipo: z.literal('mejor_peor'), mejor: Id, peor: Id }),
  z.strictObject({ tipo: z.literal('presupuesto'), reparto: z.record(Id, z.number().int().min(0)) }),
  z.strictObject({ tipo: z.literal('ordenar'), orden: z.array(Id).min(1) }),
  z.strictObject({ tipo: z.literal('secuenciar'), orden: z.array(Id).min(1) }),
  z.strictObject({ tipo: z.literal('conectar'), conexiones: z.record(Id, Id) }),
  z.strictObject({ tipo: z.literal('armar'), ranuras: z.record(Id, Id) }),
  z.strictObject({ tipo: z.literal('insertar'), opcion: Id }),
]);

export const RespuestaSchema = z.strictObject({
  escenario_id: Id,
  nodo_id: Id,
  seleccion: SeleccionSchema,
  duracion_ms: z.number().int().min(0),
});

export const EvidenciaSchema = z.enum(['insuficiente', 'baja', 'media', 'alta']);

export const PuntajeCompetenciaSchema = z.strictObject({
  mu: z.number().min(1).max(5),
  sd: z.number().positive(),
  banda: z.tuple([NivelSchema, NivelSchema]),
  n: z.number().min(0),
  escenarios: z.number().int().min(0),
  evidencia: EvidenciaSchema,
});

const porCompetencia = <T extends z.ZodType>(s: T) =>
  z.strictObject(Object.fromEntries(COMPETENCIAS.map((c) => [c, s])) as Record<(typeof COMPETENCIAS)[number], T>);

export const NombrePersonaSchema = z.string().refine((n) => validarNombre(n).ok, {
  message: 'nombre inválido: 1–40 letras y espacios simples',
});

const Semver = z.string().regex(/^\d+\.\d+\.\d+$/);

/** Campos que dependen solo de la sesión (lo que se re-puntúa al importar). */
export const SesionSchema = z.strictObject({
  schema: z.literal('caliz.resultado/v1'),
  persona: z.strictObject({ id: z.string().regex(/^[0-9a-f]{64}$/, 'SHA-256 en hex'), nombre: NombrePersonaSchema }),
  aviso_version: z.string().min(1),
  banco_version: Semver,
  motor_version: Semver,
  semilla: z.number().int(),
  iniciado_en: z.iso.datetime({ offset: true }),
  terminado_en: z.iso.datetime({ offset: true }),
  respuestas: z.array(RespuestaSchema),
});

export const ResultadoSesionSchema = SesionSchema.extend({
  puntajes: porCompetencia(PuntajeCompetenciaSchema),
  orientacion: porCompetencia(z.number().min(0).max(1)),
  casa: CompetenciaSchema,
  calidad: z.strictObject({ respuestas_rapidas: z.number().int().min(0) }),
});

/**
 * Lo que se acepta al importar: la sesión, con los puntajes opcionales y de forma libre
 * (se ignoran y se recalculan siempre).
 */
export const EntradaResultadoSchema = SesionSchema.extend({
  motor_version: z.string().optional(),
  puntajes: z.unknown().optional(),
  orientacion: z.unknown().optional(),
  casa: z.unknown().optional(),
  calidad: z.unknown().optional(),
});

// Comprobación en compilación: el esquema y el tipo compartido coinciden en ambos sentidos.
type Inferido = z.infer<typeof ResultadoSesionSchema>;
const _deTipoAEsquema = (r: ResultadoSesion): Inferido => r;
const _deEsquemaATipo = (r: Inferido): ResultadoSesion => r;
void _deTipoAEsquema;
void _deEsquemaATipo;

/** Problemas de las respuestas frente al banco (vacío = todas encajan). */
export function problemasRespuestas(banco: Banco, respuestas: readonly Respuesta[]): string[] {
  const indice = indexarBanco(banco);
  const problemas: string[] = [];
  const vistos = new Set<string>();
  respuestas.forEach((r, i) => {
    const clave = `${r.escenario_id}/${r.nodo_id}`;
    if (vistos.has(clave)) problemas.push(`respuesta ${i}: ${clave} respondido dos veces`);
    vistos.add(clave);
    const nodo = indice.nodo(r.escenario_id, r.nodo_id);
    if (!nodo) {
      problemas.push(`respuesta ${i}: ${clave} no existe en el banco ${banco.version}`);
      return;
    }
    const p = problemaSeleccion(nodo, r.seleccion);
    if (p) problemas.push(`respuesta ${i} (${clave}): ${p}`);
  });
  return problemas;
}

export interface DatosResultado {
  persona: { id: string; nombre: string };
  aviso_version: string;
  semilla: number;
  /** ISO 8601; los pasa quien llama (el dominio no lee el reloj). */
  iniciado_en: string;
  terminado_en: string;
  respuestas: Respuesta[];
}

/**
 * Puntúa y ensambla un `ResultadoSesion` con la versión del banco y del motor actuales.
 * Lanza un `Error` con los motivos si el resultado no es válido.
 */
export function construirResultado(banco: Banco, datos: DatosResultado): ResultadoSesion {
  const problemas = problemasRespuestas(banco, datos.respuestas);
  if (problemas.length) throw new Error(`respuestas inválidas: ${problemas.join('; ')}`);
  const resultado: ResultadoSesion = {
    schema: 'caliz.resultado/v1',
    persona: { id: datos.persona.id, nombre: datos.persona.nombre },
    aviso_version: datos.aviso_version,
    banco_version: banco.version,
    motor_version: MOTOR_VERSION,
    semilla: datos.semilla,
    iniciado_en: datos.iniciado_en,
    terminado_en: datos.terminado_en,
    respuestas: datos.respuestas.map((r) => structuredClone(r)),
    ...puntuar(banco, datos.respuestas),
  };
  const r = ResultadoSesionSchema.safeParse(resultado);
  if (!r.success) throw new Error(`resultado inválido:\n${z.prettifyError(r.error)}`);
  return resultado;
}

export type Normalizacion = { ok: true; resultado: ResultadoSesion } | { ok: false; motivo: string };

/**
 * Normaliza un resultado de origen externo (import, JSON del repo, almacenamiento):
 * valida la sesión con Zod, comprueba las respuestas contra el banco e **ignora los
 * puntajes que traiga**: los recalcula con `puntuar` y el motor actual. Conserva la
 * `banco_version` original (la que vio la persona).
 */
export function normalizarResultado(banco: Banco, entrada: unknown): Normalizacion {
  const r = EntradaResultadoSchema.safeParse(entrada);
  if (!r.success) return { ok: false, motivo: z.prettifyError(r.error).replace(/\n/g, ' ') };
  const s = r.data;
  const problemas = problemasRespuestas(banco, s.respuestas);
  if (problemas.length) return { ok: false, motivo: problemas.join('; ') };
  const resultado: ResultadoSesion = {
    schema: s.schema,
    persona: s.persona,
    aviso_version: s.aviso_version,
    banco_version: s.banco_version,
    motor_version: MOTOR_VERSION,
    semilla: s.semilla,
    iniciado_en: s.iniciado_en,
    terminado_en: s.terminado_en,
    respuestas: s.respuestas,
    ...puntuar(banco, s.respuestas),
  };
  return { ok: true, resultado };
}
