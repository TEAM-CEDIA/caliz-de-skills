/**
 * Distancia de Kendall normalizada (spec §4.3), para `ordenar` y `secuenciar`.
 *
 * La clave asigna un rango a cada elemento; elementos con el mismo rango son
 * intercambiables (empates). La distancia es la fracción de pares **comparables**
 * (de rango distinto) que el orden elegido invierte: 0 = idéntico a la clave,
 * 1 = exactamente al revés. Si no hay pares comparables, la distancia es 0.
 */
export function distanciaKendall(orden: readonly string[], rango: ReadonlyMap<string, number>): number {
  if (new Set(orden).size !== orden.length) throw new Error('distanciaKendall: el orden tiene repetidos');
  let comparables = 0;
  let discordantes = 0;
  for (let i = 0; i < orden.length; i++) {
    const ri = rango.get(orden[i] as string);
    if (ri === undefined) throw new Error(`distanciaKendall: ${orden[i]} no está en la clave`);
    for (let j = i + 1; j < orden.length; j++) {
      const rj = rango.get(orden[j] as string);
      if (rj === undefined) throw new Error(`distanciaKendall: ${orden[j]} no está en la clave`);
      if (ri === rj) continue;
      comparables++;
      if (ri > rj) discordantes++;
    }
  }
  return comparables === 0 ? 0 : discordantes / comparables;
}

/** Rango desde una clave de orden estricta (secuenciar): posición en la lista. */
export function rangoDesdeClave(clave: readonly string[]): Map<string, number> {
  return new Map(clave.map((id, i) => [id, i]));
}

/**
 * Rango desde niveles (ordenar sin `clave_orden`): nivel descendente; niveles iguales
 * comparten rango y son intercambiables.
 */
export function rangoDesdeNiveles(opciones: readonly { id: string; nivel: number }[]): Map<string, number> {
  return new Map(opciones.map((o) => [o.id, -o.nivel]));
}

/** Nivel de evidencia de un orden: 1 + 4·(1 − d), en [1, 5]. */
export function nivelDesdeDistancia(d: number): number {
  return 1 + 4 * (1 - d);
}
