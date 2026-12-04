import { COMPETENCIAS, huecosDe, lente, type Banco, type Competencia, type Nivel, type Nodo, type Opcion, type Pesos, type TipoInteraccion } from './bank.schema';
import { indexarBanco } from './banco';
import { esNodoDeLente, porCompetencia, type PorCompetencia } from './caminos';
import { acuerdoArmado, acuerdoConexiones, nivelDesdeAcuerdo } from './concordancia';
import { distanciaKendall, nivelDesdeDistancia, rangoDesdeClave, rangoDesdeNiveles } from './kendall';
import type { Evidencia, PuntajeCompetencia, Puntuacion, Respuesta, Seleccion } from './tipos';

/**
 * Puntuación (spec §4.3). Función pura y versionada (R10): sin reloj ni azar, y
 * recalculable desde el JSON de respuestas. Cambiar cualquier constante de este archivo
 * obliga a subir `MOTOR_VERSION`.
 */
export const MOTOR_VERSION = '1.1.0';

/** Media a priori del nivel. Tras el piloto pasará a ser la media de la cohorte. */
export const MU0 = 3;
/** Desvío de una evidencia individual. */
export const SIGMA = 1;
/** Desvío a priori. */
export const TAU0 = 0.75;

/** Umbrales del indicador de evidencia. */
export const UMBRALES_EVIDENCIA = {
  /** n < 2 o menos de 2 escenarios → insuficiente. */
  insuficienteN: 2,
  insuficienteEscenarios: 2,
  /** n < 3 → baja. */
  bajaN: 3,
  /** n < 5 → media; n ≥ 5 con 3 escenarios o más → alta. */
  mediaN: 5,
  altaEscenarios: 3,
} as const;

/**
 * Respuesta «muy rápida» por formato, en ms (spec §4.3, [Riesgos]: Wise & Kong 2005).
 * Por debajo de estos tiempos no alcanza para leer el enunciado y las opciones; se
 * MARCA en `calidad`, nunca se excluye. Los formatos de manipulación (repartir, ordenar)
 * exigen más tiempo que un clic.
 */
export const UMBRAL_RAPIDA_MS: Readonly<Record<TipoInteraccion, number>> = {
  eleccion_unica: 3000,
  zona: 3000,
  elegir_k: 4000,
  mejor_peor: 4000,
  presupuesto: 6000,
  ordenar: 6000,
  secuenciar: 6000,
  conectar: 6000,
  armar: 6000,
  insertar: 3000,
};

/** Decimales con los que se guardan mu, sd, n y la orientación. */
export const DECIMALES = 4;

const EPS = 1e-9;

/** Una evidencia de nivel: «con estos pesos, la persona mostró este nivel, con este crédito». */
export interface EvidenciaNivel {
  escenario_id: string;
  nodo_id: string;
  pesos: Pesos;
  nivel: number;
  credito: number;
}

/** Lo que aporta una respuesta: evidencias de nivel y orientación (`null` en nodos de lente fija). */
export interface AporteRespuesta {
  evidencias: EvidenciaNivel[];
  orientacion: Partial<Record<Competencia, number>> | null;
}

export class ErrorRespuesta extends Error {
  override name = 'ErrorRespuesta';
}

/**
 * Comprueba que la selección sea coherente con el nodo. Devuelve el motivo del problema
 * o `null` si es válida.
 */
export function problemaSeleccion(nodo: Nodo, seleccion: Seleccion): string | null {
  if (seleccion.tipo !== nodo.tipo_interaccion) {
    return `el nodo es ${nodo.tipo_interaccion} y la selección es ${seleccion.tipo}`;
  }
  const ids = new Set(nodo.opciones.map((o) => o.id));
  const existe = (id: string) => ids.has(id);
  switch (seleccion.tipo) {
    case 'eleccion_unica':
    case 'zona':
    case 'insertar':
      return existe(seleccion.opcion) ? null : `opción desconocida ${seleccion.opcion}`;
    case 'elegir_k': {
      const k = nodo.k ?? 2;
      if (seleccion.opciones.length !== k) return `se esperaban ${k} opciones y llegaron ${seleccion.opciones.length}`;
      if (new Set(seleccion.opciones).size !== k) return 'opciones repetidas';
      const mala = seleccion.opciones.find((id) => !existe(id));
      return mala ? `opción desconocida ${mala}` : null;
    }
    case 'mejor_peor':
      if (!existe(seleccion.mejor)) return `opción desconocida ${seleccion.mejor}`;
      if (!existe(seleccion.peor)) return `opción desconocida ${seleccion.peor}`;
      return seleccion.mejor === seleccion.peor ? 'la mejor y la peor son la misma opción' : null;
    case 'presupuesto': {
      const total = nodo.presupuesto ?? 10;
      const entradas = Object.entries(seleccion.reparto);
      const mala = entradas.find(([id]) => !existe(id));
      if (mala) return `opción desconocida ${mala[0]}`;
      if (entradas.some(([, p]) => !Number.isInteger(p) || p < 0)) return 'los puntos deben ser enteros ≥ 0';
      const suma = entradas.reduce((s, [, p]) => s + p, 0);
      return suma === total ? null : `el reparto suma ${suma} y el presupuesto es ${total}`;
    }
    case 'ordenar':
    case 'secuenciar': {
      const o = seleccion.orden;
      const ok = o.length === ids.size && new Set(o).size === o.length && o.every(existe);
      return ok ? null : 'el orden debe ser una permutación de las opciones';
    }
    case 'conectar': {
      const destinos = new Set((nodo.destinos ?? []).map((d) => d.id));
      const entradas = Object.entries(seleccion.conexiones);
      const mala = entradas.find(([id]) => !existe(id));
      if (mala) return `opción desconocida ${mala[0]}`;
      const sinDestino = entradas.find(([, d]) => !destinos.has(d));
      if (sinDestino) return `destino desconocido ${sinDestino[1]}`;
      return entradas.length === ids.size ? null : `hay que conectar las ${ids.size} opciones y llegaron ${entradas.length}`;
    }
    case 'armar': {
      const huecos = new Set(huecosDe(nodo).map((h) => h.id));
      const entradas = Object.entries(seleccion.ranuras);
      const ajeno = entradas.find(([h]) => !huecos.has(h));
      if (ajeno) return `hueco desconocido ${ajeno[0]}`;
      const mala = entradas.find(([, id]) => !existe(id));
      if (mala) return `opción desconocida ${mala[1]}`;
      if (new Set(entradas.map(([, id]) => id)).size !== entradas.length) return 'una pieza no puede ir en dos huecos';
      return entradas.length === huecos.size ? null : `hay que llenar los ${huecos.size} huecos y llegaron ${entradas.length}`;
    }
  }
}

function opcion(nodo: Nodo, id: string): Opcion {
  const o = nodo.opciones.find((x) => x.id === id);
  if (!o) throw new ErrorRespuesta(`${nodo.id}: opción desconocida ${id}`);
  return o;
}

/** Evidencias y orientación de una respuesta (tabla del spec §4.3). */
export function aporteRespuesta(escenarioId: string, nodo: Nodo, seleccion: Seleccion): AporteRespuesta {
  const problema = problemaSeleccion(nodo, seleccion);
  if (problema) throw new ErrorRespuesta(`${escenarioId}/${nodo.id}: ${problema}`);
  const deLente = esNodoDeLente(nodo);
  const ev = (o: Opcion | { pesos: Pesos }, nivel: number, credito: number): EvidenciaNivel => ({
    escenario_id: escenarioId,
    nodo_id: nodo.id,
    pesos: o.pesos,
    nivel,
    credito,
  });
  const orientar = (pares: [Opcion, number][]) => {
    if (!deLente) return null;
    const r: Partial<Record<Competencia, number>> = {};
    for (const [o, f] of pares) r[lente(o)] = (r[lente(o)] ?? 0) + f;
    return r;
  };

  switch (seleccion.tipo) {
    case 'eleccion_unica':
    case 'zona':
    case 'insertar': {
      const o = opcion(nodo, seleccion.opcion);
      return { evidencias: [ev(o, o.nivel, 1)], orientacion: orientar([[o, 1]]) };
    }
    case 'elegir_k': {
      const k = seleccion.opciones.length;
      const elegidas = seleccion.opciones.map((id) => opcion(nodo, id));
      return {
        evidencias: elegidas.map((o) => ev(o, o.nivel, 1 / k)),
        orientacion: orientar(elegidas.map((o) => [o, 1 / k])),
      };
    }
    case 'mejor_peor': {
      const mejor = opcion(nodo, seleccion.mejor);
      const peor = opcion(nodo, seleccion.peor);
      return {
        evidencias: [ev(mejor, mejor.nivel, 0.5), ev(peor, 6 - peor.nivel, 0.5)],
        orientacion: orientar([[mejor, 1]]),
      };
    }
    case 'presupuesto': {
      const total = nodo.presupuesto ?? 10;
      const pares = nodo.opciones
        .map((o): [Opcion, number] => [o, (seleccion.reparto[o.id] ?? 0) / total])
        .filter(([, f]) => f > 0);
      return { evidencias: pares.map(([o, f]) => ev(o, o.nivel, f)), orientacion: orientar(pares) };
    }
    case 'ordenar':
    case 'secuenciar': {
      const rango =
        nodo.clave_orden !== undefined ? rangoDesdeClave(nodo.clave_orden) : rangoDesdeNiveles(nodo.opciones);
      const d = distanciaKendall(seleccion.orden, rango);
      const primera = nodo.opciones[0] as Opcion;
      // ordenar y secuenciar son de lente fija con pesos idénticos: la evidencia es del nodo.
      return { evidencias: [ev(primera, nivelDesdeDistancia(d), 1)], orientacion: deLente ? orientar([]) : null };
    }
    case 'conectar':
    case 'armar': {
      // Lente fija con pesos idénticos (como ordenar): nivel = 1 + 4·a, a = concordancia con la clave.
      const a =
        seleccion.tipo === 'conectar'
          ? acuerdoConexiones(seleccion.conexiones, nodo.clave_conexion ?? {})
          : acuerdoArmado(seleccion.ranuras, Object.fromEntries(huecosDe(nodo).map((h) => [h.id, h.clave])));
      const primera = nodo.opciones[0] as Opcion;
      return { evidencias: [ev(primera, nivelDesdeAcuerdo(a), 1)], orientacion: deLente ? orientar([]) : null };
    }
  }
}

/** Acumulado por competencia antes de la contracción. */
export interface Acumulado {
  /** Evidencia efectiva n_j = Σ crédito · w. */
  n: number;
  /** Σ crédito · w · nivel. */
  suma: number;
  /** Escenarios distintos que aportaron evidencia (crédito · w > 0). */
  escenarios: Set<string>;
}

function resolverNodo(banco: Banco, r: Respuesta): Nodo {
  const nodo = indexarBanco(banco).nodo(r.escenario_id, r.nodo_id);
  if (!nodo) throw new ErrorRespuesta(`el nodo ${r.escenario_id}/${r.nodo_id} no existe en el banco ${banco.version}`);
  return nodo;
}

/** Evidencia realizada por competencia (la usa también la Prueba 3 adaptativa). */
export function acumularEvidencia(banco: Banco, respuestas: readonly Respuesta[]): PorCompetencia<Acumulado> {
  const acc = porCompetencia<Acumulado>(() => ({ n: 0, suma: 0, escenarios: new Set() }));
  for (const r of respuestas) {
    const { evidencias } = aporteRespuesta(r.escenario_id, resolverNodo(banco, r), r.seleccion);
    for (const e of evidencias) {
      for (const [c, w] of Object.entries(e.pesos) as [Competencia, number][]) {
        const peso = e.credito * w;
        if (peso <= 0) continue;
        acc[c].n += peso;
        acc[c].suma += peso * e.nivel;
        acc[c].escenarios.add(e.escenario_id);
      }
    }
  }
  return acc;
}

const redondear = (x: number) => {
  const f = 10 ** DECIMALES;
  const r = Math.round(x * f) / f;
  return Object.is(r, -0) ? 0 : r;
};

const aNivel = (x: number): Nivel => Math.min(5, Math.max(1, Math.round(x))) as Nivel;

export function clasificarEvidencia(n: number, escenarios: number): Evidencia {
  const u = UMBRALES_EVIDENCIA;
  if (n < u.insuficienteN - EPS || escenarios < u.insuficienteEscenarios) return 'insuficiente';
  if (n < u.bajaN - EPS) return 'baja';
  if (n < u.mediaN - EPS || escenarios < u.altaEscenarios) return 'media';
  return 'alta';
}

/**
 * Contracción normal-normal (estimador de Kelley): con n = 0 da μ = μ₀ y sd = τ₀.
 * La banda se calcula con μ y sd sin redondear.
 */
export function contraer(n: number, nivelMedio: number, escenarios: number): PuntajeCompetencia {
  const precision = n / SIGMA ** 2 + 1 / TAU0 ** 2;
  const mu = n > 0 ? ((n / SIGMA ** 2) * nivelMedio + MU0 / TAU0 ** 2) / precision : MU0;
  const sd = precision ** -0.5;
  return {
    mu: redondear(mu),
    sd: redondear(sd),
    banda: [aNivel(mu - sd), aNivel(mu + sd)],
    n: redondear(n),
    escenarios,
    evidencia: clasificarEvidencia(n, escenarios),
  };
}

/** Puntuación completa de una sesión (spec §4.3). Lanza `ErrorRespuesta` si alguna respuesta no encaja en el banco. */
export function puntuar(banco: Banco, respuestas: readonly Respuesta[]): Puntuacion {
  const acc = acumularEvidencia(banco, respuestas);
  const puntajes = porCompetencia((c) => {
    const a = acc[c];
    return contraer(a.n, a.n > 0 ? a.suma / a.n : MU0, a.escenarios.size);
  });

  // Orientación: proporción intrapersona sobre los nodos de lente respondidos.
  const fracciones = porCompetencia(() => 0);
  let nodosDeLente = 0;
  let rapidas = 0;
  for (const r of respuestas) {
    const nodo = resolverNodo(banco, r);
    const { orientacion } = aporteRespuesta(r.escenario_id, nodo, r.seleccion);
    if (orientacion) {
      nodosDeLente++;
      for (const [c, f] of Object.entries(orientacion) as [Competencia, number][]) fracciones[c] += f;
    }
    if (r.duracion_ms < UMBRAL_RAPIDA_MS[nodo.tipo_interaccion]) rapidas++;
  }
  // Sin nodos de lente no hay orientación observada: todo 0 (no se inventa una preferencia).
  const orientacion = porCompetencia((c) => (nodosDeLente > 0 ? redondear(fracciones[c] / nodosDeLente) : 0));

  let casa: Competencia = COMPETENCIAS[0];
  for (const c of COMPETENCIAS) if (fracciones[c] > fracciones[casa] + EPS) casa = c;

  return { puntajes, orientacion, casa, calidad: { respuestas_rapidas: rapidas } };
}
