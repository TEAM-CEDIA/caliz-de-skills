import { describe, expect, it } from 'vitest';
import { distanciaKendall, nivelDesdeDistancia, rangoDesdeClave, rangoDesdeNiveles } from './kendall';

describe('distancia de Kendall normalizada', () => {
  const clave = rangoDesdeClave(['a', 'b', 'c', 'd']);

  it('0 si coincide con la clave y 1 si está al revés', () => {
    expect(distanciaKendall(['a', 'b', 'c', 'd'], clave)).toBe(0);
    expect(distanciaKendall(['d', 'c', 'b', 'a'], clave)).toBe(1);
  });

  it('un intercambio adyacente en 4 elementos invierte 1 de 6 pares', () => {
    expect(distanciaKendall(['b', 'a', 'c', 'd'], clave)).toBeCloseTo(1 / 6, 12);
    expect(nivelDesdeDistancia(1 / 6)).toBeCloseTo(1 + 4 * (5 / 6), 12);
  });

  it('niveles empatados son intercambiables y no cuentan como pares', () => {
    const rango = rangoDesdeNiveles([
      { id: 'x', nivel: 5 },
      { id: 'y', nivel: 4 },
      { id: 'z', nivel: 4 },
      { id: 'w', nivel: 1 },
    ]);
    expect(distanciaKendall(['x', 'y', 'z', 'w'], rango)).toBe(0);
    expect(distanciaKendall(['x', 'z', 'y', 'w'], rango)).toBe(0);
    // 5 pares comparables; al revés, todos invertidos.
    expect(distanciaKendall(['w', 'z', 'y', 'x'], rango)).toBe(1);
    expect(distanciaKendall(['y', 'x', 'z', 'w'], rango)).toBeCloseTo(1 / 5, 12);
  });

  it('el nivel va de 1 (d = 1) a 5 (d = 0)', () => {
    expect(nivelDesdeDistancia(0)).toBe(5);
    expect(nivelDesdeDistancia(1)).toBe(1);
  });

  it('rechaza órdenes con repetidos o ids ajenos', () => {
    expect(() => distanciaKendall(['a', 'a', 'b', 'c'], clave)).toThrow();
    expect(() => distanciaKendall(['a', 'b', 'c', 'q'], clave)).toThrow();
  });
});
