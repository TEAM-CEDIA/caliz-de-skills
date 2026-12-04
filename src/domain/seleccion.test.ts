import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { generarBancoSintetico } from './__fixtures__/bancoSintetico';
import { COMPETENCIAS, type Banco } from './bank.schema';
import { indexarBanco } from './banco';
import { competenciasObservadas } from './caminos';
import { mulberry32 } from './prng';
import {
  BLUEPRINT,
  buscarCombinacion,
  cumpleBlueprint,
  contarSesionesFactibles,
  crearSesion,
  ErrorBlueprint,
  escenariosDelPlan,
  perfilesUtilizables,
  problemasPlan,
  replanificarPrueba3,
} from './seleccion';
import { recorrerAlAzar, simularExposicion, simularSesion } from './simulacion';
import type { PlanSesion, Respuesta } from './tipos';

const banco = generarBancoSintetico();

/** Oportunidades realizadas: nodos respondidos que observan c, y de cuántos escenarios. */
function oportunidadesRealizadas(b: Banco, respuestas: readonly Respuesta[]) {
  const indice = indexarBanco(b);
  return Object.fromEntries(
    COMPETENCIAS.map((c) => {
      const obs = respuestas.filter((r) => competenciasObservadas(indice.nodo(r.escenario_id, r.nodo_id) as never).has(c));
      return [c, { n: obs.length, escenarios: new Set(obs.map((r) => r.escenario_id)).size }];
    }),
  );
}

function comprobarPlan(plan: PlanSesion) {
  expect(problemasPlan(banco, plan)).toEqual([]);
  expect(plan.pruebas).toHaveLength(3);
  for (const p of plan.pruebas) expect(p.escenarios.length).toBeGreaterThan(0);
  const ids = escenariosDelPlan(plan);
  expect(ids.length).toBeGreaterThanOrEqual(BLUEPRINT.minEscenarios);
  expect(ids.length).toBeLessThanOrEqual(BLUEPRINT.maxEscenarios);
}

describe('crearSesion', () => {
  it('es determinista dada la semilla', () => {
    expect(crearSesion(banco, 123)).toEqual(crearSesion(banco, 123));
    expect(crearSesion(banco, 123).banco_version).toBe(banco.version);
  });

  it('reparte en 3 Pruebas parejas sin partir escenarios', () => {
    for (let s = 0; s < 200; s++) {
      const plan = crearSesion(banco, s);
      comprobarPlan(plan);
      const porId = new Map(perfilesUtilizables(banco).map((p) => [p.id, p.longitud]));
      const largos = plan.pruebas.map((p) => p.escenarios.reduce((t, id) => t + (porId.get(id) ?? 0), 0));
      expect(Math.max(...largos) - Math.min(...largos)).toBeLessThanOrEqual(2);
    }
  });

  it('lanza un error claro si el banco no puede cumplir el blueprint', () => {
    const pobre: Banco = { ...banco, escenarios: banco.escenarios.slice(0, 3) };
    expect(() => crearSesion(pobre, 1)).toThrow(ErrorBlueprint);
    expect(() => crearSesion(pobre, 1)).toThrow(/no puede cumplir el blueprint/);
  });

  it('la búsqueda en profundidad encuentra una combinación válida o ninguna', () => {
    const pool = perfilesUtilizables(banco);
    const combo = buscarCombinacion(pool);
    expect(combo && cumpleBlueprint(combo)).toBe(true);
    expect(buscarCombinacion(pool.slice(0, 3))).toBeNull();
    expect(contarSesionesFactibles(banco, 500)).toEqual({ sesiones: 500, exacto: true });
  });
});

describe('CA2: 1000 sesiones simuladas, con replanificación de la Prueba 3', () => {
  it('14 decisiones, 4–6 escenarios, 3 Pruebas y ≥ 3 oportunidades de ≥ 2 escenarios por competencia', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 32 - 1 }), fc.integer({ min: 0, max: 2 ** 32 - 1 }), (semilla, semillaResp) => {
        const s = simularSesion(banco, semilla, mulberry32(semillaResp));
        comprobarPlan(s.planInicial);
        comprobarPlan(s.plan);
        expect(s.plan.pruebas[0]).toEqual(s.planInicial.pruebas[0]);
        expect(s.plan.pruebas[1]).toEqual(s.planInicial.pruebas[1]);
        expect(s.respuestas).toHaveLength(BLUEPRINT.decisiones);
        for (const [, o] of Object.entries(oportunidadesRealizadas(banco, s.respuestas))) {
          expect(o.n).toBeGreaterThanOrEqual(BLUEPRINT.minOportunidades);
          expect(o.escenarios).toBeGreaterThanOrEqual(BLUEPRINT.minEscenariosPorCompetencia);
        }
      }),
      { numRuns: 1000 },
    );
  });
});

describe('replanificarPrueba3', () => {
  const respuestasP12 = (plan: PlanSesion, semilla: number) => {
    const rng = mulberry32(semilla);
    const indice = indexarBanco(banco);
    return [...plan.pruebas[0].escenarios, ...plan.pruebas[1].escenarios].flatMap((id) => recorrerAlAzar(indice.escenario(id) as never, rng));
  };

  it('es determinista dada la semilla y las respuestas, y conserva P1 y P2', () => {
    const plan = crearSesion(banco, 77);
    const resp = respuestasP12(plan, 5);
    const a = replanificarPrueba3(banco, plan, resp);
    expect(replanificarPrueba3(banco, plan, structuredClone(resp))).toEqual(a);
    expect(a.pruebas.slice(0, 2)).toEqual(plan.pruebas.slice(0, 2));
    expect(a.semilla).toBe(plan.semilla);
  });

  it('cambia la Prueba 3 hacia las competencias con menos evidencia, o conserva el plan', () => {
    let cambios = 0;
    for (let s = 0; s < 200; s++) {
      const plan = crearSesion(banco, s);
      const nuevo = replanificarPrueba3(banco, plan, respuestasP12(plan, s));
      if (nuevo !== plan) cambios++;
      comprobarPlan(nuevo);
      const p3 = new Set(nuevo.pruebas[2].escenarios);
      for (const id of escenariosDelPlan(plan).slice(0, -plan.pruebas[2].escenarios.length)) expect(p3.has(id)).toBe(false);
    }
    expect(cambios).toBeGreaterThan(0);
  });

  it('sin mejora posible conserva el plan inicial (misma referencia)', () => {
    // Evidencia saturada: n_j ≥ 3 en todas → Σ min(n_j + aporte, 3) = 21 para cualquier P3,
    // y la prioridad de lente fija vale 0.
    const plan = crearSesion(banco, 9);
    const indice = indexarBanco(banco);
    const muchas = banco.escenarios.flatMap((e) => recorrerAlAzar(indice.escenario(e.id) as never, mulberry32(1)));
    const fijos = new Set([...plan.pruebas[0].escenarios, ...plan.pruebas[1].escenarios]);
    // Solo cuentan las de P1 y P2: se las damos todas repetidas para saturar.
    const resp = muchas.filter((r) => fijos.has(r.escenario_id));
    const saturadas = Array.from({ length: 10 }, () => resp).flat();
    expect(replanificarPrueba3(banco, plan, saturadas)).toBe(plan);
  });

  it('rechaza planes con escenarios ajenos al banco', () => {
    const plan = crearSesion(banco, 1);
    const ajeno: PlanSesion = { ...plan, pruebas: [{ escenarios: ['no-existe'] }, plan.pruebas[1], plan.pruebas[2]] };
    expect(() => replanificarPrueba3(banco, ajeno, [])).toThrow(ErrorBlueprint);
  });
});

describe('CA11: exposición en 10 000 sesiones', () => {
  it('ningún escenario supera 2× la exposición media (con los pesos estáticos de la simulación neutral)', () => {
    const exposicion = simularExposicion(banco, 2000, mulberry32(11));
    expect(exposicion).not.toBeNull();
    const cuentas = new Map(banco.escenarios.map((e) => [e.id, 0]));
    const rng = mulberry32(2024);
    for (let s = 0; s < 10_000; s++) {
      const { plan } = simularSesion(banco, 100_000 + s, rng, exposicion ?? {});
      for (const id of escenariosDelPlan(plan)) cuentas.set(id, (cuentas.get(id) ?? 0) + 1);
    }
    const valores = [...cuentas.values()];
    const media = valores.reduce((a, b) => a + b, 0) / valores.length;
    expect(Math.max(...valores)).toBeLessThanOrEqual(2 * media);
  }, 120_000);
});
