import { describe, expect, it } from 'vitest';
import practica from '../../bank/practica.json';
import { PracticaSchema } from './practica.schema';

describe('bank/practica.json', () => {
  it('cumple PracticaSchema', () => {
    const r = PracticaSchema.safeParse(practica);
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues)).toBe(true);
  });

  it('es un nodo corto y de una sola decisión', () => {
    const p = PracticaSchema.parse(practica);
    expect(p.nodo.siguiente_nodo).toBeUndefined();
    expect(p.nodo.opciones.every((o) => !o.siguiente_nodo)).toBe(true);
    expect(p.narrativa.split(/\s+/).length).toBeLessThanOrEqual(80);
  });

  it('el feedback no juzga la calidad (R6)', () => {
    const p = PracticaSchema.parse(practica);
    const prohibidas = /\b(correct[oa]|incorrect[oa]|error|mal|bien hecho|equivocad[oa])\b/i;
    expect(p.nodo.opciones.filter((o) => prohibidas.test(o.feedback))).toEqual([]);
  });
});
