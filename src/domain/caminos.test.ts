import { describe, expect, it } from 'vitest';
import { generarBancoSintetico } from './__fixtures__/bancoSintetico';
import { caminos, competenciasObservadas, ErrorCiclo, esNodoDeLente, lenteFija, perfilEscenario } from './caminos';
import type { Escenario } from './bank.schema';

const banco = generarBancoSintetico();
const esc = (id: string) => banco.escenarios.find((e) => e.id === id) as Escenario;
const nodo = (e: Escenario, i: number) => e.nodos[i] as Escenario['nodos'][number];

describe('caminos y oportunidades', () => {
  it('enumera las ramas de eleccion_unica y de mejor_peor', () => {
    expect(caminos(esc('sintetico-00'))).toEqual([
      ['inicio', 'ordenar-a'],
      ['inicio', 'secuenciar-b'],
    ]);
    expect(caminos(esc('sintetico-02'))).toEqual([
      ['mapa', 'mejor-peor', 'alternativa'],
      ['mapa', 'mejor-peor', 'final'],
    ]);
  });

  it('un nodo observa c si 2 opciones o más con peso ≥ 0,5 tienen niveles distintos', () => {
    // sintetico-00: lentes ai y data_eng; product_eng como secundaria de todas.
    const inicio = nodo(esc('sintetico-00'), 0);
    expect([...competenciasObservadas(inicio)].sort()).toEqual(['ai', 'data_eng', 'product_eng']);
    expect(esNodoDeLente(inicio)).toBe(true);
    const ordenar = nodo(esc('sintetico-00'), 1);
    expect(esNodoDeLente(ordenar)).toBe(false);
    expect(lenteFija(ordenar)).toBe('ai');
  });

  it('cobMin es el mínimo sobre caminos', () => {
    const p = perfilEscenario(esc('sintetico-00'));
    expect(p.longitud).toBe(2);
    expect(p.cobMin).toMatchObject({ ai: 1, data_eng: 1, product_eng: 2, data_sci: 0 });
    expect(p.fijaMin.ai).toBe(0); // por la rama de secuenciar no hay nodo fijo de ai
  });

  it('detecta ciclos', () => {
    const e = structuredClone(esc('sintetico-01'));
    nodo(e, 2).siguiente_nodo = 'elegir';
    expect(() => caminos(e)).toThrow(ErrorCiclo);
  });
});
