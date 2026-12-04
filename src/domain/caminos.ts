import { COMPETENCIAS, lente, type Banco, type Competencia, type Escenario, type Nodo } from './bank.schema';

/**
 * Caminos y oportunidades (spec §4.2).
 *
 * - Un **camino** es la secuencia de nodos que recorre una persona desde `nodo_inicial`
 *   hasta que el escenario termina, según lo que elija.
 * - El nodo *n* **observa** la competencia *c* (es una «oportunidad» de *c*) si 2 opciones
 *   o más tienen `pesos[c] ≥ 0,5` con niveles distintos.
 * - `cobMin(e)[c]` es el mínimo, sobre todos los caminos, de oportunidades de *c*: la
 *   cobertura garantizada respondas lo que respondas.
 */

export type PorCompetencia<T> = Record<Competencia, T>;

export function porCompetencia<T>(f: (c: Competencia) => T): PorCompetencia<T> {
  return Object.fromEntries(COMPETENCIAS.map((c) => [c, f(c)])) as PorCompetencia<T>;
}

/** Tipos que ramifican por opción (eleccion_unica, zona y mejor_peor según la «mejor»). */
export function ramificaPorOpcion(nodo: Nodo): boolean {
  return nodo.tipo_interaccion === 'eleccion_unica' || nodo.tipo_interaccion === 'zona' || nodo.tipo_interaccion === 'mejor_peor';
}

/**
 * Sucesores posibles de un nodo: los mismos que daría `siguienteNodoId` para alguna
 * respuesta. `undefined` = fin del escenario. Sin repetidos, en orden de aparición.
 */
export function sucesores(nodo: Nodo): (string | undefined)[] {
  const lista = ramificaPorOpcion(nodo)
    ? nodo.opciones.map((o) => o.siguiente_nodo ?? nodo.siguiente_nodo)
    : [nodo.siguiente_nodo];
  return [...new Set(lista)];
}

export class ErrorCiclo extends Error {
  override name = 'ErrorCiclo';
}

/** Todos los caminos (ids de nodo) desde `nodo_inicial`. Lanza `ErrorCiclo` si hay ciclos. */
export function caminos(escenario: Escenario): string[][] {
  const nodos = new Map(escenario.nodos.map((n) => [n.id, n]));
  const resultado: string[][] = [];
  const recorrer = (id: string, camino: string[]) => {
    if (camino.includes(id)) throw new ErrorCiclo(`${escenario.id}: ciclo en ${[...camino, id].join(' → ')}`);
    const nodo = nodos.get(id);
    if (!nodo) throw new Error(`${escenario.id}: siguiente_nodo ${id} no existe`);
    const actual = [...camino, id];
    for (const s of sucesores(nodo)) {
      if (s === undefined) resultado.push(actual);
      else recorrer(s, actual);
    }
  };
  recorrer(escenario.nodo_inicial, []);
  return resultado;
}

/** Competencias que observa un nodo (sus «oportunidades»). */
export function competenciasObservadas(nodo: Nodo): Set<Competencia> {
  const observadas = new Set<Competencia>();
  for (const c of COMPETENCIAS) {
    const niveles = new Set(nodo.opciones.filter((o) => (o.pesos[c] ?? 0) >= 0.5).map((o) => o.nivel));
    if (niveles.size >= 2) observadas.add(c);
  }
  return observadas;
}

/** Nodo de lente: sus opciones tienen 2 lentes distintas o más. Si no, es de lente fija. */
export function esNodoDeLente(nodo: Nodo): boolean {
  return new Set(nodo.opciones.map(lente)).size >= 2;
}

/** Lente de un nodo de lente fija; `undefined` si es nodo de lente. */
export function lenteFija(nodo: Nodo): Competencia | undefined {
  const lentes = new Set(nodo.opciones.map(lente));
  return lentes.size === 1 ? [...lentes][0] : undefined;
}

/** Perfil de un escenario para armar sesiones. */
export interface PerfilEscenario {
  id: string;
  /** Largo común de todos los caminos; `null` si los caminos miden distinto (viola la regla 3). */
  longitud: number | null;
  /** Oportunidades garantizadas por competencia. */
  cobMin: PorCompetencia<number>;
  /** Nodos de lente fija garantizados por competencia (mínimo sobre caminos). Prioridad en la Prueba 3. */
  fijaMin: PorCompetencia<number>;
  /** Primera de `competencias_objetivo`. */
  principal: Competencia;
}

const cachePerfiles = new WeakMap<Escenario, PerfilEscenario>();

export function perfilEscenario(escenario: Escenario): PerfilEscenario {
  const previo = cachePerfiles.get(escenario);
  if (previo) return previo;
  const nodos = new Map(escenario.nodos.map((n) => [n.id, n]));
  const lista = caminos(escenario);
  const largos = new Set(lista.map((c) => c.length));
  const contar = (f: (n: Nodo) => boolean) =>
    Math.min(...lista.map((camino) => camino.filter((id) => f(nodos.get(id) as Nodo)).length));
  const perfil: PerfilEscenario = {
    id: escenario.id,
    longitud: largos.size === 1 ? (lista[0]?.length ?? null) : null,
    cobMin: porCompetencia((c) => contar((n) => competenciasObservadas(n).has(c))),
    fijaMin: porCompetencia((c) => contar((n) => lenteFija(n) === c && competenciasObservadas(n).has(c))),
    principal: escenario.competencias_objetivo[0] as Competencia,
  };
  cachePerfiles.set(escenario, perfil);
  return perfil;
}

/** Perfiles de los escenarios utilizables (caminos de largo único). */
export function perfilesBanco(banco: Banco): PerfilEscenario[] {
  return banco.escenarios.map(perfilEscenario);
}
