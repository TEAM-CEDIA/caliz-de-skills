import { describe, expect, it } from 'vitest';
import { esTerminoIngles, segmentarConGlosario, terminosPresentes } from './glosario.logica';

const glosario = [
  { termino: 'RAG', definicion: 'Recuperación + generación.' },
  { termino: 'chunk', definicion: 'Fragmento.' },
  { termino: 'feature flag', definicion: 'Interruptor.' },
  { termino: 'flag', definicion: 'Bandera.' },
];

describe('segmentarConGlosario', () => {
  it('marca solo la primera aparición y conserva el texto', () => {
    const s = segmentarConGlosario('Usa RAG. Luego más RAG con chunks y un chunk.', glosario);
    expect(s.map((x) => x.texto).join('')).toBe('Usa RAG. Luego más RAG con chunks y un chunk.');
    expect(s.filter((x) => x.entrada).map((x) => x.texto)).toEqual(['RAG', 'chunk']);
  });

  it('respeta límites de palabra y prefiere el término más largo', () => {
    const s = segmentarConGlosario('Apagar con el Feature Flag la función.', glosario);
    expect(s.filter((x) => x.entrada).map((x) => x.entrada?.termino)).toEqual(['feature flag']);
    expect(segmentarConGlosario('fragmentación', glosario).some((x) => x.entrada)).toBe(false);
  });

  it('sin glosario devuelve el texto entero', () => {
    expect(segmentarConGlosario('hola', [])).toEqual([{ texto: 'hola' }]);
  });

  it('encuentra los términos presentes en varios textos', () => {
    expect(terminosPresentes(['sin nada', 'un chunk'], glosario).map((e) => e.termino)).toEqual(['chunk']);
  });
});

describe('esTerminoIngles', () => {
  it('distingue jerga inglesa de términos en español', () => {
    expect(['p99', 'rollback', 'feature flag', 'RAG', 'F1', 'canary'].every(esTerminoIngles)).toBe(true);
    expect(['sensibilidad', 'fuga de información'].some(esTerminoIngles)).toBe(false);
  });
});
