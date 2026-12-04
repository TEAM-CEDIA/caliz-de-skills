/**
 * Lógica pura de las interacciones (sin React ni DOM), para poder probarla en Node.
 * Nada de esto puntúa: solo prepara lo que la persona ve y valida lo que elige.
 */
import type { Diagrama, Nodo, Opcion } from '../../../domain/bank.schema';
import type { Seleccion } from '../../../domain/tipos';

/* ---------- Azar con semilla (estable para e2e) ---------- */

/** Hash FNV-1a de 32 bits de una cadena. */
export function hashCadena(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** PRNG mulberry32: devuelve números en [0, 1). */
export function mulberry32(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates con semilla de texto. No muta la entrada. */
export function barajarConSemilla<T>(items: readonly T[], semilla: string): T[] {
  const azar = mulberry32(hashCadena(semilla));
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    const tmp = copia[i] as T;
    copia[i] = copia[j] as T;
    copia[j] = tmp;
  }
  return copia;
}

function mismoOrden(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Clave del nodo: `clave_orden` o, en `ordenar`, el nivel descendente (orden estable). */
export function claveOrden(nodo: Nodo): string[] {
  if (nodo.clave_orden) return [...nodo.clave_orden];
  return nodo.opciones
    .map((o, i) => ({ o, i }))
    .sort((x, y) => y.o.nivel - x.o.nivel || x.i - y.i)
    .map(({ o }) => o.id);
}

/**
 * Orden inicial de `ordenar` / `secuenciar`: barajado con el id del nodo como semilla.
 * Nunca coincide con la clave ni con el orden de los datos (se rota si hiciera falta),
 * para que no regale la respuesta ni dependa del autor del JSON.
 */
export function ordenInicial(nodo: Nodo): string[] {
  const ids = nodo.opciones.map((o) => o.id);
  const clave = claveOrden(nodo);
  let orden = barajarConSemilla(ids, nodo.id);
  for (let intento = 0; intento < ids.length && (mismoOrden(orden, clave) || mismoOrden(orden, ids)); intento++) {
    orden = [...orden.slice(1), ...orden.slice(0, 1)];
  }
  return orden;
}

/** Mueve el elemento de `desde` a `hasta` (índices). No muta la entrada. */
export function mover<T>(items: readonly T[], desde: number, hasta: number): T[] {
  const copia = [...items];
  if (desde < 0 || desde >= copia.length) return copia;
  const destino = Math.max(0, Math.min(copia.length - 1, hasta));
  const [item] = copia.splice(desde, 1);
  copia.splice(destino, 0, item as T);
  return copia;
}

/* ---------- elegir_k ---------- */

export const kDe = (nodo: Nodo): number => nodo.k ?? 2;

/**
 * Activa o desactiva una opción. Si ya hay `k` elegidas, no agrega otra:
 * devuelve `lleno = true` para que la UI lo explique.
 */
export function alternarEleccion(
  elegidas: readonly string[],
  id: string,
  k: number,
): { elegidas: string[]; lleno: boolean } {
  if (elegidas.includes(id)) return { elegidas: elegidas.filter((x) => x !== id), lleno: false };
  if (elegidas.length >= k) return { elegidas: [...elegidas], lleno: true };
  return { elegidas: [...elegidas, id], lleno: false };
}

/* ---------- presupuesto ---------- */

export type Reparto = Record<string, number>;

export const presupuestoDe = (nodo: Nodo): number => nodo.presupuesto ?? 10;

export function repartoVacio(nodo: Nodo): Reparto {
  return Object.fromEntries(nodo.opciones.map((o) => [o.id, 0]));
}

export function totalReparto(reparto: Reparto): number {
  return Object.values(reparto).reduce((s, v) => s + v, 0);
}

/**
 * Asigna `valor` puntos a `id` con enteros, sin negativos y sin gastar de más:
 * el máximo es lo que ya tiene más lo que queda por repartir.
 */
export function asignarPuntos(reparto: Reparto, id: string, valor: number, total: number): Reparto {
  const actual = reparto[id] ?? 0;
  const restante = Math.max(0, total - totalReparto(reparto));
  const tope = actual + restante;
  const entero = Number.isFinite(valor) ? Math.round(valor) : actual;
  return { ...reparto, [id]: Math.max(0, Math.min(tope, entero)) };
}

/** Opción con más puntos; en empate, la primera en el orden del nodo. */
export function opcionConMasPuntos(nodo: Nodo, reparto: Reparto): Opcion | undefined {
  let mejor: Opcion | undefined;
  for (const o of nodo.opciones) {
    if (!mejor || (reparto[o.id] ?? 0) > (reparto[mejor.id] ?? 0)) mejor = o;
  }
  return mejor;
}

/* ---------- mejor_peor ---------- */

export interface EstadoMejorPeor {
  mejor?: string;
  peor?: string;
}

/** Elige la mejor o la peor. Si coincide con la otra, la otra se libera (nunca son la misma). */
export function elegirMejorPeor(estado: EstadoMejorPeor, rol: 'mejor' | 'peor', id: string): EstadoMejorPeor {
  const mejor = rol === 'mejor' ? id : estado.mejor === id ? undefined : estado.mejor;
  const peor = rol === 'peor' ? id : estado.peor === id ? undefined : estado.peor;
  return { ...(mejor !== undefined && { mejor }), ...(peor !== undefined && { peor }) };
}

/* ---------- feedback ---------- */

export const LINEA_ORDEN = 'Orden registrado: el Cáliz toma nota.';
export const LINEA_SECUENCIA = 'Secuencia registrada: el Cáliz toma nota.';

/**
 * Líneas de feedback tras confirmar. Comentan la lente, nunca la calidad (R6),
 * y no revelan niveles, lentes ni justificaciones.
 */
export function feedbackDe(nodo: Nodo, seleccion: Seleccion): string[] {
  const porId = (id: string) => nodo.opciones.find((o) => o.id === id);
  switch (seleccion.tipo) {
    case 'eleccion_unica':
    case 'zona': {
      const o = porId(seleccion.opcion);
      return o ? [o.feedback] : [];
    }
    case 'elegir_k':
      return nodo.opciones.filter((o) => seleccion.opciones.includes(o.id)).map((o) => o.feedback);
    case 'mejor_peor': {
      const o = porId(seleccion.mejor);
      return o ? [o.feedback] : [];
    }
    case 'presupuesto': {
      const o = opcionConMasPuntos(nodo, seleccion.reparto);
      return o ? [o.feedback] : [];
    }
    case 'ordenar':
      return [LINEA_ORDEN];
    case 'secuenciar':
      return [LINEA_SECUENCIA];
  }
}

const TITULOS_FEEDBACK = [
  '¡Decisión sellada!',
  'El Cáliz chisporrotea',
  'Tinta fresca en el pergamino',
  '¡Hechizo lanzado!',
  'Las llamas crepitan',
] as const;

/** Título lúdico del panel de feedback, estable por nodo. */
export function tituloFeedback(nodo: Nodo): string {
  return TITULOS_FEEDBACK[hashCadena(nodo.id) % TITULOS_FEEDBACK.length] ?? TITULOS_FEEDBACK[0];
}

/* ---------- zona: geometría del diagrama ---------- */

type Caja = Diagrama['cajas'][number];
export interface Punto {
  x: number;
  y: number;
}

export function centro(c: Caja): Punto {
  return { x: c.x + c.w / 2, y: c.y + c.h / 2 };
}

/** Punto donde el rayo del centro de `c` hacia `hacia` cruza el borde de la caja. */
export function puntoEnBorde(c: Caja, hacia: Punto): Punto {
  const m = centro(c);
  const dx = hacia.x - m.x;
  const dy = hacia.y - m.y;
  if (dx === 0 && dy === 0) return m;
  const escalaX = dx === 0 ? Infinity : c.w / 2 / Math.abs(dx);
  const escalaY = dy === 0 ? Infinity : c.h / 2 / Math.abs(dy);
  const t = Math.min(escalaX, escalaY);
  return { x: m.x + dx * t, y: m.y + dy * t };
}

/** Segmento de una flecha entre dos cajas, de borde a borde, con un pequeño margen. */
export function segmentoFlecha(de: Caja, a: Caja, margen = 4): { x1: number; y1: number; x2: number; y2: number } {
  const p1 = puntoEnBorde(de, centro(a));
  const p2 = puntoEnBorde(a, centro(de));
  const largo = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
  const ux = (p2.x - p1.x) / largo;
  const uy = (p2.y - p1.y) / largo;
  return { x1: p1.x + ux * margen, y1: p1.y + uy * margen, x2: p2.x - ux * margen, y2: p2.y - uy * margen };
}

/** Parte una etiqueta en líneas que caben en `anchoMax` (estimación por carácter). */
export function partirEtiqueta(texto: string, anchoMax: number, tamFuente: number): string[] {
  const porLinea = Math.max(4, Math.floor(anchoMax / (tamFuente * 0.56)));
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const candidata = actual ? `${actual} ${palabra}` : palabra;
    if (candidata.length <= porLinea || !actual) actual = candidata;
    else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}
