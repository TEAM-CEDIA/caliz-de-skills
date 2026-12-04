import type { Escenario, Nodo, TipoInteraccion } from './bank.schema';
import { nodoPorId } from './recorrido';

/**
 * Estimación de duración (regla 9 del §3, CA7). Supuestos, a calibrar en el piloto:
 *
 * - Lectura a 200 palabras por minuto: la narrativa una vez por escenario y, en cada nodo
 *   recorrido, el enunciado más el texto de todas las opciones.
 * - Sobrecarga por formato (`SOBRECARGA_FORMATO_S`): tiempo de decidir y manipular más allá
 *   de leer, incluida la línea de feedback. Los formatos de reparto u orden cuestan más.
 * - Sobrecarga fija (`SOBRECARGA_FIJA_S`): aviso, nombre, nodo de práctica y transiciones
 *   entre Pruebas.
 */
export const PALABRAS_POR_MINUTO = 200;

export const SOBRECARGA_FORMATO_S: Readonly<Record<TipoInteraccion, number>> = {
  eleccion_unica: 4,
  zona: 5,
  elegir_k: 6,
  mejor_peor: 7,
  presupuesto: 10,
  ordenar: 8,
  secuenciar: 8,
  conectar: 8,
  armar: 9,
  insertar: 5,
};

export const SOBRECARGA_FIJA_S = 45;

/** Límite de la regla 9: percentil 95 ≤ 10,5 minutos. */
export const LIMITE_P95_S = 10.5 * 60;

export function contarPalabras(texto: string): number {
  return texto.split(/\s+/u).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
}

/**
 * Oraciones de un texto: cortes tras «.», «!», «?» o «…» seguidos de espacio o del final.
 * Un punto dentro de un número o versión («v4.2», «19.05») no corta.
 */
export function contarOraciones(texto: string): number {
  return texto.split(/(?<=[.!?…])\s+/u).filter((o) => /[\p{L}\p{N}]/u.test(o)).length;
}

const segundosLectura = (palabras: number) => (palabras * 60) / PALABRAS_POR_MINUTO;

/**
 * Segundos de un nodo: lectura de enunciado + opciones (+ destinos, pieza y pasos del flujo
 * en los tipos nuevos), más su sobrecarga de formato.
 */
export function segundosNodo(nodo: Nodo): number {
  const extra = [...(nodo.destinos ?? []).map((d) => d.etiqueta), ...(nodo.flujo ?? []).map((p) => p.etiqueta ?? ''), nodo.pieza ?? ''];
  const palabras =
    contarPalabras(nodo.enunciado) +
    nodo.opciones.reduce((s, o) => s + contarPalabras(o.texto), 0) +
    extra.reduce((s, t) => s + contarPalabras(t), 0);
  return segundosLectura(palabras) + SOBRECARGA_FORMATO_S[nodo.tipo_interaccion];
}

/** Segundos de la narrativa de un escenario. */
export function segundosNarrativa(escenario: Escenario): number {
  return segundosLectura(contarPalabras(escenario.narrativa));
}

/** Segundos de un escenario recorrido por un camino concreto (ids de nodo). */
export function segundosEscenario(escenario: Escenario, camino: readonly string[]): number {
  return segundosNarrativa(escenario) + camino.reduce((s, id) => s + segundosNodo(nodoPorId(escenario, id)), 0);
}

/** Percentil p (0–100) por el método del rango más cercano. */
export function percentil(valores: readonly number[], p: number): number {
  if (valores.length === 0) return Number.NaN;
  const orden = [...valores].sort((a, b) => a - b);
  const i = Math.min(orden.length - 1, Math.max(0, Math.ceil((p / 100) * orden.length) - 1));
  return orden[i] as number;
}
