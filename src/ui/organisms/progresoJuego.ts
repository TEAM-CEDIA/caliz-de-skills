/** Lógica pura del recorrido de la partida: cuántas decisiones tiene el plan. */
import type { Banco, Escenario, Nodo } from '../../domain/bank.schema';
import type { PlanSesion } from '../../domain/tipos';

const RAMIFICA = new Set(['eleccion_unica', 'zona', 'mejor_peor']);

function sucesores(nodo: Nodo): string[] {
  const ids = RAMIFICA.has(nodo.tipo_interaccion)
    ? nodo.opciones.map((o) => o.siguiente_nodo ?? nodo.siguiente_nodo)
    : [nodo.siguiente_nodo];
  return [...new Set(ids.filter((x): x is string => Boolean(x)))];
}

/**
 * Decisiones de un camino del escenario. El validador exige que todos los caminos
 * midan lo mismo; si no fuera así, se toma el más largo para no pasarse del total.
 */
export function longitudCamino(escenario: Escenario): number {
  const porId = new Map(escenario.nodos.map((n) => [n.id, n]));
  const profundidad = (id: string, visitados: ReadonlySet<string>): number => {
    const nodo = porId.get(id);
    if (!nodo || visitados.has(id)) return 0;
    const siguiente = new Set(visitados).add(id);
    return 1 + Math.max(0, ...sucesores(nodo).map((s) => profundidad(s, siguiente)));
  };
  return profundidad(escenario.nodo_inicial, new Set());
}

/** Total de decisiones del plan (normalmente 14). */
export function totalDecisiones(banco: Banco, plan: PlanSesion): number {
  const porId = new Map(banco.escenarios.map((e) => [e.id, e]));
  return plan.pruebas
    .flatMap((p) => p.escenarios)
    .reduce((s, id) => {
      const e = porId.get(id);
      return s + (e ? longitudCamino(e) : 0);
    }, 0);
}
