import { z } from 'zod';
import { BancoSchema, type Banco, type Escenario, type Nodo } from './bank.schema';

/**
 * Carga pura del banco: recibe `bank/meta.json` y los `bank/escenarios/*.json` ya leídos
 * (por Vite en el navegador o por `fs` en los scripts) y los valida con `BancoSchema`.
 * Los escenarios se ordenan por id para que el resultado no dependa del orden de lectura.
 */

const MetaSchema = z.looseObject({ version: BancoSchema.shape.version });

export class ErrorBanco extends Error {
  override name = 'ErrorBanco';
}

export function construirBanco(meta: unknown, escenarios: readonly unknown[]): Banco {
  const m = MetaSchema.safeParse(meta);
  if (!m.success) throw new ErrorBanco(`bank/meta.json inválido:\n${z.prettifyError(m.error)}`);
  const ordenados = [...escenarios].sort((a, b) => idCrudo(a).localeCompare(idCrudo(b)));
  const r = BancoSchema.safeParse({ version: m.data.version, escenarios: ordenados });
  if (!r.success) throw new ErrorBanco(`El banco no cumple el esquema:\n${z.prettifyError(r.error)}`);
  const ids = r.data.escenarios.map((e) => e.id);
  const repetido = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repetido) throw new ErrorBanco(`id de escenario repetido: ${repetido}`);
  return r.data;
}

function idCrudo(e: unknown): string {
  return typeof e === 'object' && e !== null && 'id' in e && typeof e.id === 'string' ? e.id : '';
}

/** Índice de búsqueda rápida escenario → nodo. */
export interface IndiceBanco {
  escenario(id: string): Escenario | undefined;
  nodo(escenarioId: string, nodoId: string): Nodo | undefined;
}

const cacheIndices = new WeakMap<Banco, IndiceBanco>();

export function indexarBanco(banco: Banco): IndiceBanco {
  const previo = cacheIndices.get(banco);
  if (previo) return previo;
  const escenarios = new Map(banco.escenarios.map((e) => [e.id, e]));
  const nodos = new Map<string, Map<string, Nodo>>(
    banco.escenarios.map((e) => [e.id, new Map(e.nodos.map((n) => [n.id, n]))]),
  );
  const indice: IndiceBanco = {
    escenario: (id) => escenarios.get(id),
    nodo: (e, n) => nodos.get(e)?.get(n),
  };
  cacheIndices.set(banco, indice);
  return indice;
}

/**
 * Pesos de exposición estáticos (spec §4.2, «uso de escenarios»): fracción de sesiones
 * simuladas en que aparece cada escenario. Los genera `npm run bank:validate -- --actualizar-exposicion`
 * en `bank/exposure.json`. Un escenario ausente cuenta como 0 (el menos usado).
 */
export type Exposicion = Readonly<Record<string, number>>;

export const ArchivoExposicionSchema = z.strictObject({
  $comment: z.string().optional(),
  banco_version: z.string(),
  sesiones: z.number().int().min(0),
  exposicion: z.record(z.string(), z.number().min(0).max(1)),
});
export type ArchivoExposicion = z.infer<typeof ArchivoExposicionSchema>;

/** Lee `bank/exposure.json`; si no es válido, devuelve una exposición vacía (todos empatan). */
export function leerExposicion(json: unknown): Exposicion {
  const r = ArchivoExposicionSchema.safeParse(json);
  return r.success ? r.data.exposicion : {};
}
