/**
 * Concordancia con la clave experta (spec §4.3) para `conectar` y `armar`. Como en
 * `ordenar` y `secuenciar`, la evidencia es del nodo: nivel = 1 + 4·a, donde a ∈ [0, 1]
 * es la fracción de la clave que la persona reprodujo (crédito parcial).
 */

/**
 * `conectar`: fracción de opciones unidas al mismo destino que en la clave.
 * Las opciones que la clave no trae no cuentan; sin clave, la concordancia es 0.
 */
export function acuerdoConexiones(conexiones: Readonly<Record<string, string>>, clave: Readonly<Record<string, string>>): number {
  const ids = Object.keys(clave);
  if (ids.length === 0) return 0;
  const iguales = ids.filter((id) => conexiones[id] === clave[id]).length;
  return iguales / ids.length;
}

/** Crédito de un hueco de `armar`: pieza de la clave en su hueco, en otro hueco o ajena a la clave. */
export const CREDITO_HUECO = {
  /** La pieza de la clave, en su hueco. */
  enSuHueco: 1,
  /** Una pieza de la clave, pero en otro hueco: sabe QUÉ va, no DÓNDE. */
  enOtroHueco: 0.5,
  /** Un distractor (pieza que la clave no usa). */
  distractor: 0,
} as const;

/**
 * `armar`: promedio, sobre los huecos, del crédito de la pieza colocada (ver `CREDITO_HUECO`).
 * `huecos` es la clave: id de hueco → id de la pieza esperada. Un hueco vacío vale 0.
 */
export function acuerdoArmado(ranuras: Readonly<Record<string, string>>, huecos: Readonly<Record<string, string>>): number {
  const ids = Object.keys(huecos);
  if (ids.length === 0) return 0;
  const deLaClave = new Set(Object.values(huecos));
  let suma = 0;
  for (const h of ids) {
    const pieza = ranuras[h];
    if (pieza === undefined) continue;
    if (pieza === huecos[h]) suma += CREDITO_HUECO.enSuHueco;
    else if (deLaClave.has(pieza)) suma += CREDITO_HUECO.enOtroHueco;
    else suma += CREDITO_HUECO.distractor;
  }
  return suma / ids.length;
}

/** Nivel de evidencia de una concordancia a ∈ [0, 1]: 1 + 4·a, en [1, 5]. */
export function nivelDesdeAcuerdo(a: number): number {
  return 1 + 4 * Math.min(1, Math.max(0, a));
}
