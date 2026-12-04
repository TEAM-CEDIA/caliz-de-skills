import { describe, expect, it } from 'vitest';
import { contraste } from '../domain/avatar';
import { COLOR_COMPETENCIA, COLOR_NIVEL, PIEDRA, TINTAS } from './colores';

describe('colores', () => {
  it('cada competencia tiene ≥ 3:1 sobre piedra 900 y 800', () => {
    for (const color of Object.values(COLOR_COMPETENCIA)) {
      expect(contraste(color, PIEDRA[900])).toBeGreaterThanOrEqual(3);
      expect(contraste(color, PIEDRA[800])).toBeGreaterThanOrEqual(3);
    }
  });

  it('los colores de competencia son distintos', () => {
    expect(new Set(Object.values(COLOR_COMPETENCIA)).size).toBe(7);
  });

  it('cada nivel tiene ≥ 3:1 sobre piedra 900', () => {
    for (const color of Object.values(COLOR_NIVEL)) expect(contraste(color, PIEDRA[900])).toBeGreaterThanOrEqual(3);
  });

  it('el texto sobre piedra y la tinta sobre pergamino cumplen 4.5:1', () => {
    expect(contraste(TINTAS.texto, PIEDRA[800])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(TINTAS.textoSuave, PIEDRA[800])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(TINTAS.tinta, TINTAS.pergamino)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(TINTAS.quemado, TINTAS.pergamino)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(TINTAS.tinta, TINTAS.pergaminoSombra)).toBeGreaterThanOrEqual(4.5);
  });
});
