import { huecosDe, type Banco, type Escenario, type Nodo } from './bank.schema';
import { indexarBanco, type Exposicion } from './banco';
import { barajar, elegirUno, enteroAleatorio, type Prng } from './prng';
import { siguienteNodoId, nodoPorId } from './recorrido';
import { crearSesion, ErrorBlueprint, replanificarPrueba3 } from './seleccion';
import type { PlanSesion, Respuesta, Seleccion } from './tipos';

/**
 * Simulación de sesiones con respuestas al azar (válidas). La usan el validador
 * (factibilidad, duración, exposición) y los tests de propiedad (CA2, CA11).
 */

/** Una selección válida al azar para el nodo. */
export function seleccionAleatoria(nodo: Nodo, rng: Prng): Seleccion {
  const ids = nodo.opciones.map((o) => o.id);
  switch (nodo.tipo_interaccion) {
    case 'eleccion_unica':
    case 'zona':
    case 'insertar':
      return { tipo: nodo.tipo_interaccion, opcion: elegirUno(ids, rng) };
    case 'elegir_k':
      return { tipo: 'elegir_k', opciones: barajar(ids, rng).slice(0, nodo.k ?? 2) };
    case 'mejor_peor': {
      const [mejor, peor] = barajar(ids, rng) as [string, string];
      return { tipo: 'mejor_peor', mejor, peor };
    }
    case 'presupuesto': {
      const total = nodo.presupuesto ?? 10;
      const reparto: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
      for (let i = 0; i < total; i++) {
        const id = elegirUno(ids, rng);
        reparto[id] = (reparto[id] ?? 0) + 1;
      }
      return { tipo: 'presupuesto', reparto };
    }
    case 'ordenar':
    case 'secuenciar':
      return { tipo: nodo.tipo_interaccion, orden: barajar(ids, rng) };
    case 'conectar': {
      const destinos = (nodo.destinos ?? []).map((d) => d.id);
      return { tipo: 'conectar', conexiones: Object.fromEntries(ids.map((id) => [id, elegirUno(destinos, rng)])) };
    }
    case 'armar': {
      const piezas = barajar(ids, rng);
      return { tipo: 'armar', ranuras: Object.fromEntries(huecosDe(nodo).map((h, i) => [h.id, piezas[i] as string])) };
    }
  }
}

/** Recorre un escenario respondiendo al azar. `duracion_ms` también es aleatoria (1–60 s). */
export function recorrerAlAzar(escenario: Escenario, rng: Prng): Respuesta[] {
  const respuestas: Respuesta[] = [];
  let id: string | undefined = escenario.nodo_inicial;
  while (id !== undefined) {
    const nodo = nodoPorId(escenario, id);
    const seleccion = seleccionAleatoria(nodo, rng);
    respuestas.push({ escenario_id: escenario.id, nodo_id: nodo.id, seleccion, duracion_ms: 1000 + enteroAleatorio(rng, 59_000) });
    id = siguienteNodoId(nodo, seleccion);
    if (respuestas.length > 50) throw new Error(`${escenario.id}: recorrido sin fin`);
  }
  return respuestas;
}

export interface SesionSimulada {
  planInicial: PlanSesion;
  plan: PlanSesion;
  respuestas: Respuesta[];
}

/** Sesión completa: plan inicial → P1 y P2 al azar → replanificación de la P3 → P3 al azar. */
export function simularSesion(banco: Banco, semilla: number, rng: Prng, exposicion: Exposicion = {}): SesionSimulada {
  const indice = indexarBanco(banco);
  const escenario = (id: string) => {
    const e = indice.escenario(id);
    if (!e) throw new Error(`escenario ${id} no existe`);
    return e;
  };
  const planInicial = crearSesion(banco, semilla, { exposicion });
  const p12 = [...planInicial.pruebas[0].escenarios, ...planInicial.pruebas[1].escenarios].flatMap((id) =>
    recorrerAlAzar(escenario(id), rng),
  );
  const plan = replanificarPrueba3(banco, planInicial, p12, { exposicion });
  const p3 = plan.pruebas[2].escenarios.flatMap((id) => recorrerAlAzar(escenario(id), rng));
  return { planInicial, plan, respuestas: [...p12, ...p3] };
}

/**
 * Exposición «neutral» por simulación: fracción de `sesiones` (semillas 1..N) en que
 * aparece cada escenario en el plan final, simulando SIN pesos previos. (Iterar con los
 * pesos resultantes hace oscilar la exposición.) `null` si el banco no puede armar sesiones.
 */
export function simularExposicion(banco: Banco, sesiones: number, rng: Prng): Exposicion | null {
  const cuentas = new Map<string, number>(banco.escenarios.map((e) => [e.id, 0]));
  try {
    for (let s = 1; s <= sesiones; s++) {
      for (const id of simularSesion(banco, s, rng).plan.pruebas.flatMap((p) => p.escenarios)) {
        cuentas.set(id, (cuentas.get(id) ?? 0) + 1);
      }
    }
  } catch (e) {
    if (e instanceof ErrorBlueprint) return null;
    throw e;
  }
  return Object.fromEntries([...cuentas].map(([id, k]) => [id, Math.round((k / sesiones) * 1e4) / 1e4]));
}
