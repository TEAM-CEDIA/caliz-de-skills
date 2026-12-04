/**
 * PRNG con semilla (spec §4.2): mulberry32. El dominio nunca usa Math.random (R10);
 * todo el azar sale de aquí y es reproducible dada la semilla.
 */

/** Generador: devuelve un número en [0, 1). */
export type Prng = () => number;

/** mulberry32 de 32 bits. La semilla se reduce a entero sin signo. */
export function mulberry32(semilla: number): Prng {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero uniforme en [0, max). */
export function enteroAleatorio(rng: Prng, max: number): number {
  return Math.floor(rng() * max);
}

/** Copia barajada (Fisher–Yates). No modifica la entrada. */
export function barajar<T>(lista: readonly T[], rng: Prng): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = enteroAleatorio(rng, i + 1);
    const a = copia[i] as T;
    copia[i] = copia[j] as T;
    copia[j] = a;
  }
  return copia;
}

/** Elemento al azar de una lista no vacía. */
export function elegirUno<T>(lista: readonly T[], rng: Prng): T {
  if (lista.length === 0) throw new Error('elegirUno: lista vacía');
  return lista[enteroAleatorio(rng, lista.length)] as T;
}
