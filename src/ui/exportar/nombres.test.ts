import { describe, expect, it } from 'vitest';
import { nombreArchivo, slug } from './nombres';

describe('nombres de archivo', () => {
  it('quita tildes, eñes y espacios', () => {
    expect(slug('María José Peñafiel')).toBe('maria-jose-penafiel');
    expect(slug('  Ñeque  ')).toBe('neque');
  });
  it('usa un respaldo si no queda nada', () => {
    expect(slug('ـــ')).toBe('persona');
  });
  it('limita el largo sin dejar guiones al final', () => {
    const s = slug('María José de los Ángeles Peñafiel Ordóñez');
    expect(s).toBe('maria-jose-de-los-angeles-penafiel-ordonez');
    expect(slug('a'.repeat(30) + ' ' + 'b'.repeat(30))).toBe('a'.repeat(30));
    expect(s.endsWith('-')).toBe(false);
  });
  it('arma el nombre completo', () => {
    expect(nombreArchivo('Inés', '2026-12-04', 'json')).toBe('caliz-ines-2026-12-04.json');
  });
});
