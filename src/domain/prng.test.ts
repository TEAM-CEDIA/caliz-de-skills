import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { barajar, mulberry32 } from './prng';

describe('mulberry32', () => {
  it('es determinista dada la semilla', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const xs = Array.from({ length: 50 }, () => a());
    expect(Array.from({ length: 50 }, () => b())).toEqual(xs);
    expect(mulberry32(43)()).not.toBe(mulberry32(42)());
  });

  it('da valores en [0, 1) con media razonable', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 32 - 1 }), (semilla) => {
        const r = mulberry32(semilla);
        let suma = 0;
        for (let i = 0; i < 2000; i++) {
          const x = r();
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(1);
          suma += x;
        }
        expect(suma / 2000).toBeGreaterThan(0.4);
        expect(suma / 2000).toBeLessThan(0.6);
      }),
      { numRuns: 50 },
    );
  });

  it('barajar devuelve una permutación sin tocar la entrada', () => {
    const lista = [1, 2, 3, 4, 5, 6];
    const b = barajar(lista, mulberry32(7));
    expect(lista).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...b].sort()).toEqual(lista);
  });
});
