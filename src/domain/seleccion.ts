import { COMPETENCIAS, type Banco, type Escenario } from './bank.schema';
import type { Exposicion } from './banco';
import { ErrorCiclo, perfilEscenario, porCompetencia, type PerfilEscenario, type PorCompetencia } from './caminos';
import { barajar, enteroAleatorio, mulberry32, type Prng } from './prng';
import { acumularEvidencia } from './puntuacion';
import type { PlanSesion, Prueba, Respuesta } from './tipos';

/**
 * Selección de la sesión (spec §4.2): `crearSesion` arma el plan inicial y
 * `replanificarPrueba3` adapta la Prueba 3 según la evidencia realizada. Ambas son
 * deterministas dada la semilla (y las respuestas).
 */

/** Blueprint de la sesión. */
export const BLUEPRINT = {
  decisiones: 14,
  minEscenarios: 4,
  maxEscenarios: 6,
  /** Oportunidades garantizadas mínimas por competencia. */
  minOportunidades: 3,
  /** Escenarios distintos mínimos que aportan esas oportunidades. */
  minEscenariosPorCompetencia: 2,
  pruebas: 3,
} as const;

/** Intentos voraces antes de pasar a la búsqueda en profundidad. */
export const INTENTOS_VORACES = 200;
/** Tamaño del grupo del que se sortea en cada paso (randomesque). */
export const TOP_ALEATORIO = 3;
/**
 * Ancho del tramo de exposición, como fracción de la exposición media. El desempate
 * «menos usado» compara tramos, no valores exactos: con pesos estáticos, un orden estricto
 * haría que el menos usado en la simulación gane siempre y pase a ser el más usado.
 */
export const ANCHO_TRAMO_EXPOSICION = 0.5;

/** Tramo de exposición de cada escenario del pool (0 = menos usado). */
export function tramosExposicion(ids: readonly string[], exposicion: Exposicion): Map<string, number> {
  const media = ids.reduce((s, id) => s + (exposicion[id] ?? 0), 0) / Math.max(1, ids.length);
  return new Map(ids.map((id) => [id, media > 0 ? Math.floor((exposicion[id] ?? 0) / (ANCHO_TRAMO_EXPOSICION * media)) : 0]));
}

/** Tope de nodos visitados por la búsqueda en profundidad. */
const TOPE_DFS = 2_000_000;
const EPS = 1e-9;

export class ErrorBlueprint extends Error {
  override name = 'ErrorBlueprint';
}

export interface OpcionesSesion {
  /** Pesos de exposición estáticos (`bank/exposure.json`); por defecto, todos empatan. */
  exposicion?: Exposicion;
}

export type Utilizable = PerfilEscenario & { longitud: number };

/** Escenarios con caminos de largo único (los demás violan la regla 3 y no se sortean). */
export function perfilesUtilizables(banco: Banco): Utilizable[] {
  const utilizables: Utilizable[] = [];
  for (const e of banco.escenarios) {
    let p: PerfilEscenario;
    try {
      p = perfilEscenario(e);
    } catch (error) {
      if (error instanceof ErrorCiclo) continue; // viola la regla 2: no se sortea
      throw error;
    }
    if (p.longitud !== null && p.longitud > 0) utilizables.push(p as Utilizable);
  }
  return utilizables;
}

/** Déficit del blueprint de cobertura: 0 = cumple. */
export function deficitCobertura(perfiles: readonly PerfilEscenario[]): number {
  let d = 0;
  for (const c of COMPETENCIAS) {
    let suma = 0;
    let escenarios = 0;
    for (const p of perfiles) {
      suma += p.cobMin[c];
      if (p.cobMin[c] > 0) escenarios++;
    }
    d += Math.max(0, BLUEPRINT.minOportunidades - suma) + Math.max(0, BLUEPRINT.minEscenariosPorCompetencia - escenarios);
  }
  return d;
}

/** ¿El conjunto cumple el blueprint completo (largo, cantidad y cobertura)? */
export function cumpleBlueprint(perfiles: readonly PerfilEscenario[]): boolean {
  const largo = perfiles.reduce((s, p) => s + (p.longitud ?? Number.NaN), 0);
  return (
    largo === BLUEPRINT.decisiones &&
    perfiles.length >= BLUEPRINT.minEscenarios &&
    perfiles.length <= BLUEPRINT.maxEscenarios &&
    deficitCobertura(perfiles) === 0
  );
}

// ── Búsqueda voraz ──────────────────────────────────────────────────────────────────
// Representación compacta (arreglos por índice de competencia): se evalúa miles de veces.

const K = COMPETENCIAS.length;

interface Cand {
  p: Utilizable;
  cob: number[];
  largo: number;
}

interface Estado {
  suma: number[];
  esc: number[];
  largo: number;
  cuenta: number;
}

const compactar = (p: Utilizable): Cand => ({ p, cob: COMPETENCIAS.map((c) => p.cobMin[c]), largo: p.longitud });

function deficitEstado(e: Estado): number {
  let d = 0;
  for (let j = 0; j < K; j++) {
    d += Math.max(0, BLUEPRINT.minOportunidades - (e.suma[j] as number)) + Math.max(0, BLUEPRINT.minEscenariosPorCompetencia - (e.esc[j] as number));
  }
  return d;
}

function sumar(e: Estado, c: Cand): Estado {
  const suma = e.suma.slice();
  const esc = e.esc.slice();
  for (let j = 0; j < K; j++) {
    const v = c.cob[j] as number;
    suma[j] = (suma[j] as number) + v;
    if (v > 0) esc[j] = (esc[j] as number) + 1;
  }
  return { suma, esc, largo: e.largo + c.largo, cuenta: e.cuenta + 1 };
}

/** Suma de los `h` mayores valores. */
function sumaTop(valores: number[], h: number): number {
  valores.sort((a, b) => b - a);
  let s = 0;
  for (let i = 0; i < h && i < valores.length; i++) s += valores[i] as number;
  return s;
}

/**
 * ¿Se puede completar `e` hasta un plan que cumpla el blueprint con escenarios de
 * `restantes` (salvo `excluir`)? Exacto cuando caben 2 escenarios más o menos; si no,
 * cota optimista (si devuelve `false`, seguro que no se puede).
 */
function completable(e: Estado, restantes: readonly Cand[], excluir: Cand | null): boolean {
  const falta = BLUEPRINT.decisiones - e.largo;
  const minMas = BLUEPRINT.minEscenarios - e.cuenta;
  if (falta === 0) return minMas <= 0 && deficitEstado(e) === 0;
  let minLargo = Infinity;
  for (const r of restantes) if (r !== excluir && r.largo < minLargo) minLargo = r.largo;
  const huecos = Math.min(BLUEPRINT.maxEscenarios - e.cuenta, Math.floor(falta / minLargo));
  if (!(huecos >= 1) || huecos < minMas) return false;

  if (huecos <= 2) {
    // Exacto: uno o dos escenarios más que sumen justo lo que falta.
    for (let i = 0; i < restantes.length; i++) {
      const a = restantes[i] as Cand;
      if (a === excluir || a.largo > falta) continue;
      const ea = sumar(e, a);
      if (a.largo === falta) {
        if (ea.cuenta >= BLUEPRINT.minEscenarios && deficitEstado(ea) === 0) return true;
        continue;
      }
      if (huecos < 2) continue;
      for (let k = i + 1; k < restantes.length; k++) {
        const b = restantes[k] as Cand;
        if (b === excluir || a.largo + b.largo !== falta) continue;
        if (deficitEstado(sumar(ea, b)) === 0) return true;
      }
    }
    return false;
  }

  // Cota optimista por competencia y global.
  const necesitaOp = e.suma.map((x) => Math.max(0, BLUEPRINT.minOportunidades - x));
  const necesitaEsc = e.esc.map((x) => Math.max(0, BLUEPRINT.minEscenariosPorCompetencia - x));
  const totalOp = necesitaOp.reduce((a, b) => a + b, 0);
  const totalEsc = necesitaEsc.reduce((a, b) => a + b, 0);
  if (totalOp === 0 && totalEsc === 0) return true;
  const porComp: number[][] = Array.from({ length: K }, () => []);
  const positivos = new Array<number>(K).fill(0);
  const globalOp: number[] = [];
  const globalEsc: number[] = [];
  for (const r of restantes) {
    if (r === excluir) continue;
    let go = 0;
    let ge = 0;
    for (let j = 0; j < K; j++) {
      const v = r.cob[j] as number;
      if (necesitaOp[j]) (porComp[j] as number[]).push(v);
      if (v > 0) {
        positivos[j] = (positivos[j] as number) + 1;
        if (necesitaEsc[j]) ge++;
      }
      go += Math.min(v, necesitaOp[j] as number);
    }
    globalOp.push(go);
    globalEsc.push(ge);
  }
  for (let j = 0; j < K; j++) {
    if (necesitaOp[j] && sumaTop(porComp[j] as number[], huecos) < (necesitaOp[j] as number)) return false;
    if (Math.min(positivos[j] as number, huecos) < (necesitaEsc[j] as number)) return false;
  }
  return sumaTop(globalOp, huecos) >= totalOp && sumaTop(globalEsc, huecos) >= totalEsc;
}

/**
 * Un intento voraz. El puntaje de cada candidato es la reducción del déficit del
 * blueprint por decisión que consume (con 14 decisiones fijas, un escenario largo que
 * cubre mucho no siempre es mejor que uno corto). Se descartan los candidatos tras los que
 * el blueprint ya no se puede completar; se desempata por el menos expuesto y se sortea
 * entre los 3 mejores (randomesque).
 */
export function intentoVoraz(pool: readonly Utilizable[], tramos: ReadonlyMap<string, number>, rng: Prng): Utilizable[] | null {
  let restantes = barajar(pool, rng).map(compactar);
  let estado: Estado = { suma: new Array<number>(K).fill(0), esc: new Array<number>(K).fill(0), largo: 0, cuenta: 0 };
  const elegidos: Utilizable[] = [];
  while (estado.largo < BLUEPRINT.decisiones) {
    const deficitActual = deficitEstado(estado);
    const candidatos: { c: Cand; reduccion: number; exp: number; pos: number }[] = [];
    restantes.forEach((c, pos) => {
      if (estado.largo + c.largo > BLUEPRINT.decisiones || estado.cuenta + 1 > BLUEPRINT.maxEscenarios) return;
      const nuevo = sumar(estado, c);
      if (!completable(nuevo, restantes, c)) return;
      candidatos.push({ c, reduccion: deficitActual - deficitEstado(nuevo), exp: tramos.get(c.p.id) ?? 0, pos });
    });
    if (candidatos.length === 0) return null;
    candidatos.sort((a, b) => b.reduccion - a.reduccion || a.exp - b.exp || a.pos - b.pos);
    const top = candidatos.slice(0, TOP_ALEATORIO);
    const { c } = top[enteroAleatorio(rng, top.length)] as (typeof top)[number];
    elegidos.push(c.p);
    estado = sumar(estado, c);
    restantes = restantes.filter((r) => r !== c);
  }
  return cumpleBlueprint(elegidos) ? elegidos : null;
}

/**
 * Búsqueda en profundidad con poda sobre combinaciones (sin orden) de `pool` que, junto
 * con `fijos`, cumplen el blueprint. Llama a `alEncontrar` con cada una, en el orden del
 * pool; si devuelve `true`, se detiene. Devuelve `false` si se agotó el tope de nodos.
 */
export function enumerarCombinaciones(
  pool: readonly Utilizable[],
  alEncontrar: (combo: Utilizable[]) => boolean,
  fijos: readonly Utilizable[] = [],
): boolean {
  let visitados = 0;
  let detenido = false;
  const compacto = pool.map(compactar);
  const elegidos: Utilizable[] = [...fijos];
  const vacio: Estado = { suma: new Array<number>(K).fill(0), esc: new Array<number>(K).fill(0), largo: 0, cuenta: 0 };
  const recorrer = (desde: number, estado: Estado): void => {
    if (detenido) return;
    if (++visitados > TOPE_DFS) {
      detenido = true;
      return;
    }
    if (estado.largo === BLUEPRINT.decisiones) {
      if (cumpleBlueprint(elegidos) && alEncontrar([...elegidos])) detenido = true;
      return;
    }
    if (estado.cuenta >= BLUEPRINT.maxEscenarios || desde >= compacto.length) return;
    if (!completable(estado, compacto.slice(desde), null)) return;
    for (let i = desde; i < compacto.length && !detenido; i++) {
      const c = compacto[i] as Cand;
      if (estado.largo + c.largo > BLUEPRINT.decisiones) continue;
      elegidos.push(c.p);
      recorrer(i + 1, sumar(estado, c));
      elegidos.pop();
    }
  };
  recorrer(0, fijos.map(compactar).reduce(sumar, vacio));
  return visitados <= TOPE_DFS;
}

/** Primera combinación que cumple el blueprint, en el orden del pool; `null` si no hay. */
export function buscarCombinacion(pool: readonly Utilizable[]): Utilizable[] | null {
  let encontrada: Utilizable[] | null = null;
  enumerarCombinaciones(pool, (combo) => {
    encontrada = combo;
    return true;
  });
  return encontrada;
}

/**
 * Sesiones distintas (conjuntos de escenarios) que cumplen el blueprint, hasta `tope`
 * (regla 8). `exacto` es falso si se cortó por el tope de búsqueda.
 */
export function contarSesionesFactibles(banco: Banco, tope: number): { sesiones: number; exacto: boolean } {
  let sesiones = 0;
  const completo = enumerarCombinaciones(perfilesUtilizables(banco), () => ++sesiones >= tope);
  return { sesiones, exacto: completo || sesiones >= tope };
}

/**
 * Reparte los escenarios en 3 Pruebas no vacías, sin partir ninguno, minimizando la
 * diferencia de decisiones entre la Prueba más larga y la más corta. Desempata por la
 * asignación lexicográficamente menor (los primeros elegidos van antes).
 */
export function repartirEnPruebas(perfiles: readonly Utilizable[]): [Utilizable[], Utilizable[], Utilizable[]] {
  const k = perfiles.length;
  let mejor: number[] | null = null;
  let mejorSpread = Infinity;
  const total = 3 ** k;
  for (let codigo = 0; codigo < total; codigo++) {
    const asignacion: number[] = [];
    let x = codigo;
    for (let i = k - 1; i >= 0; i--) {
      asignacion[i] = x % 3;
      x = Math.floor(x / 3);
    }
    const largos = [0, 0, 0];
    const cuentas = [0, 0, 0];
    asignacion.forEach((g, i) => {
      largos[g] = (largos[g] as number) + (perfiles[i] as Utilizable).longitud;
      cuentas[g] = (cuentas[g] as number) + 1;
    });
    if (cuentas.some((c) => c === 0)) continue;
    const spread = Math.max(...largos) - Math.min(...largos);
    if (spread < mejorSpread) {
      mejorSpread = spread;
      mejor = asignacion;
    }
  }
  if (!mejor) throw new ErrorBlueprint('se necesitan al menos 3 escenarios para formar 3 Pruebas');
  const grupos: [Utilizable[], Utilizable[], Utilizable[]] = [[], [], []];
  mejor.forEach((g, i) => grupos[g as 0 | 1 | 2].push(perfiles[i] as Utilizable));
  return grupos;
}

const aPrueba = (ps: readonly PerfilEscenario[]): Prueba => ({ escenarios: ps.map((p) => p.id) });

/** Plan inicial de la sesión (spec §4.2). Lanza `ErrorBlueprint` si el banco no puede cumplir el blueprint. */
export function crearSesion(banco: Banco, semilla: number, opciones: OpcionesSesion = {}): PlanSesion {
  const pool = perfilesUtilizables(banco);
  const tramos = tramosExposicion(pool.map((p) => p.id), opciones.exposicion ?? {});
  const rng = mulberry32(semilla);
  let elegidos: Utilizable[] | null = null;
  for (let i = 0; i < INTENTOS_VORACES && !elegidos; i++) elegidos = intentoVoraz(pool, tramos, rng);
  elegidos ??= buscarCombinacion(barajar(pool, rng));
  if (!elegidos) {
    throw new ErrorBlueprint(
      `El banco ${banco.version} no puede cumplir el blueprint: ${BLUEPRINT.decisiones} decisiones en ` +
        `${BLUEPRINT.minEscenarios}–${BLUEPRINT.maxEscenarios} escenarios y, para cada competencia, ` +
        `${BLUEPRINT.minOportunidades} oportunidades garantizadas de ${BLUEPRINT.minEscenariosPorCompetencia} escenarios o más ` +
        `(${pool.length} escenarios utilizables).`,
    );
  }
  const [p1, p2, p3] = repartirEnPruebas(elegidos);
  return { semilla, banco_version: banco.version, pruebas: [aPrueba(p1), aPrueba(p2), aPrueba(p3)] };
}

/** Escenarios del plan, en orden. */
export function escenariosDelPlan(plan: PlanSesion): string[] {
  return plan.pruebas.flatMap((p) => p.escenarios);
}

/** Problemas del plan frente al blueprint (vacío = cumple). */
export function problemasPlan(banco: Banco, plan: PlanSesion): string[] {
  const porId = new Map(banco.escenarios.map((e) => [e.id, e]));
  const ids = escenariosDelPlan(plan);
  const desconocido = ids.find((id) => !porId.has(id));
  if (desconocido) return [`escenario desconocido ${desconocido}`];
  const problemas: string[] = [];
  if (new Set(ids).size !== ids.length) problemas.push('escenario repetido');
  if (plan.pruebas.some((p) => p.escenarios.length === 0)) problemas.push('Prueba vacía');
  const perfiles = ids.map((id) => perfilEscenario(porId.get(id) as Escenario));
  const largo = perfiles.reduce((s, p) => s + (p.longitud ?? Number.NaN), 0);
  if (largo !== BLUEPRINT.decisiones) problemas.push(`${largo} decisiones`);
  if (ids.length < BLUEPRINT.minEscenarios || ids.length > BLUEPRINT.maxEscenarios) problemas.push(`${ids.length} escenarios`);
  for (const c of COMPETENCIAS) {
    const suma = perfiles.reduce((s, p) => s + p.cobMin[c], 0);
    const esc = perfiles.filter((p) => p.cobMin[c] > 0).length;
    if (suma < BLUEPRINT.minOportunidades) problemas.push(`${c}: ${suma} oportunidades`);
    if (esc < BLUEPRINT.minEscenariosPorCompetencia) problemas.push(`${c}: ${esc} escenarios`);
  }
  return problemas;
}

/** Puntaje de una Prueba 3 candidata: [Σ_j min(n_j + aporte_j, 3), prioridad de lente fija]. */
function puntajePrueba3(n: PorCompetencia<number>, combo: readonly PerfilEscenario[]): [number, number] {
  let principal = 0;
  let fija = 0;
  for (const c of COMPETENCIAS) {
    const aporte = combo.reduce((s, p) => s + p.cobMin[c], 0);
    const fijos = combo.reduce((s, p) => s + p.fijaMin[c], 0);
    principal += Math.min(n[c] + aporte, BLUEPRINT.minOportunidades);
    fija += (BLUEPRINT.minOportunidades - Math.min(n[c], BLUEPRINT.minOportunidades)) * fijos;
  }
  return [principal, fija];
}

const mejora = (a: [number, number], b: [number, number]) => a[0] > b[0] + EPS || (Math.abs(a[0] - b[0]) <= EPS && a[1] > b[1] + EPS);

/**
 * Prueba 3 adaptativa por regla (spec §4.2, [D10]). Entre las combinaciones de escenarios
 * no usados que mantienen el blueprint y suman las decisiones que faltan, elige la que
 * maximiza Σ_j min(n_j + aporte_j, 3) — `aporte_j` = oportunidades garantizadas — y, a
 * igualdad, la que da más nodos de lente fija a las competencias con menos `n_j`. Si
 * ninguna mejora el plan inicial, lo conserva. Los empates restantes se resuelven por menor
 * exposición y luego por un orden sorteado con la semilla del plan.
 */
export function replanificarPrueba3(
  banco: Banco,
  plan: PlanSesion,
  respuestasP1P2: readonly Respuesta[],
  opciones: OpcionesSesion = {},
): PlanSesion {
  const porId = new Map(perfilesUtilizables(banco).map((p) => [p.id, p]));
  const perfil = (id: string) => {
    const p = porId.get(id);
    if (!p) throw new ErrorBlueprint(`el plan usa el escenario ${id}, que no está (o no es utilizable) en el banco ${banco.version}`);
    return p;
  };
  const [p1, p2, p3] = plan.pruebas;
  const fijos = [...p1.escenarios, ...p2.escenarios].map(perfil);
  const original = p3.escenarios.map(perfil);
  const idsFijos = new Set(fijos.map((p) => p.id));
  const falta = BLUEPRINT.decisiones - fijos.reduce((s, p) => s + p.longitud, 0);
  const minCuenta = Math.max(1, BLUEPRINT.minEscenarios - fijos.length);
  const maxCuenta = BLUEPRINT.maxEscenarios - fijos.length;

  const acc = acumularEvidencia(banco, respuestasP1P2.filter((r) => idsFijos.has(r.escenario_id)));
  const n = porCompetencia((c) => acc[c].n);
  const tramos = tramosExposicion([...porId.keys()], opciones.exposicion ?? {});

  const rng = mulberry32((plan.semilla ^ 0x5bd1e995) >>> 0);
  const pool = barajar(
    [...porId.values()].filter((p) => !idsFijos.has(p.id)),
    rng,
  ).sort((a, b) => (tramos.get(a.id) ?? 0) - (tramos.get(b.id) ?? 0));

  let mejor: { combo: Utilizable[]; puntaje: [number, number] } = { combo: original, puntaje: puntajePrueba3(n, original) };
  const combo: Utilizable[] = [];
  const recorrer = (desde: number, largo: number) => {
    if (largo === falta) {
      if (combo.length >= minCuenta && cumpleBlueprint([...fijos, ...combo])) {
        const puntaje = puntajePrueba3(n, combo);
        if (mejora(puntaje, mejor.puntaje)) mejor = { combo: [...combo], puntaje };
      }
      return;
    }
    if (combo.length >= maxCuenta) return;
    for (let i = desde; i < pool.length; i++) {
      const p = pool[i] as Utilizable;
      if (largo + p.longitud > falta) continue;
      combo.push(p);
      recorrer(i + 1, largo + p.longitud);
      combo.pop();
    }
  };
  recorrer(0, 0);

  if (mejor.combo === original) return plan;
  return { ...plan, pruebas: [p1, p2, aPrueba(mejor.combo)] };
}
