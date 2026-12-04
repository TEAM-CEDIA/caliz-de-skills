import { describe, expect, it } from 'vitest';
import practica from '../../bank/practica.json';
import { PracticaSchema } from './practica.schema';
import { problemasLegibilidad, terminosDeJuicio } from './validador';

describe('bank/practica.json', () => {
  it('cumple PracticaSchema', () => {
    const r = PracticaSchema.safeParse(practica);
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues)).toBe(true);
  });

  it('es un nodo corto y de una sola decisión', () => {
    const p = PracticaSchema.parse(practica);
    expect(p.nodo.siguiente_nodo).toBeUndefined();
    expect(p.nodo.opciones.every((o) => !o.siguiente_nodo)).toBe(true);
  });

  it('cumple los límites de legibilidad de la regla 7 (≤ 50 palabras, ≤ 3 oraciones, enunciado ≤ 15, opción ≤ 12)', () => {
    const p = PracticaSchema.parse(practica);
    expect(problemasLegibilidad('practica', p.narrativa, [p.nodo])).toEqual([]);
  });

  it('el feedback no juzga la calidad (R6)', () => {
    const p = PracticaSchema.parse(practica);
    expect(p.nodo.opciones.flatMap((o) => terminosDeJuicio(o.feedback))).toEqual([]);
  });
});
