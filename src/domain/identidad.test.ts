import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { avatarDesdeHash, contraste } from './avatar';
import { crearVerificadorFrase, LARGO_MAXIMO_NOMBRE, normalizarNombre, personaId, sha256Hex, validarNombre } from './identidad';

describe('CA3: normalización e identidad', () => {
  it('«  Ana   María » ≡ «ana maría» y «Ｊｕａｎ» ≡ «juan»', async () => {
    expect(normalizarNombre('  Ana   María ')).toBe('ana maría');
    expect(normalizarNombre('Ｊｕａｎ')).toBe('juan');
    expect(await personaId('  Ana   María ')).toBe(await personaId('ana maría'));
    expect(await personaId('Ｊｕａｎ')).toBe(await personaId('juan'));
    expect(await personaId('juan')).not.toBe(await personaId('juana'));
  });

  it('acepta letras con marcas y rechaza dígitos, símbolos y más de 40 caracteres', () => {
    expect(validarNombre('  José   Ñandú ')).toEqual({ ok: true, visible: 'José Ñandú', normalizado: 'josé ñandú' });
    expect(validarNombre('Zoë')).toMatchObject({ ok: true });
    expect(validarNombre('   ')).toEqual({ ok: false, motivo: 'vacio' });
    for (const malo of ['Ana2', 'R2D2', 'ana_maría', 'ana-maría', 'ana.', '<b>ana</b>', 'ana 😀', "o'neil"]) {
      expect(validarNombre(malo), malo).toEqual({ ok: false, motivo: 'caracteres' });
    }
    expect(validarNombre('a'.repeat(LARGO_MAXIMO_NOMBRE)).ok).toBe(true);
    expect(validarNombre('a'.repeat(LARGO_MAXIMO_NOMBRE + 1))).toEqual({ ok: false, motivo: 'largo' });
  });

  it('propiedad: el mismo nombre normalizado da el mismo id y el mismo avatar', async () => {
    const nombre = fc.stringMatching(/^[A-Za-zÁÉÍÓÚáéíóúÑñ]{1,10}( [A-Za-zÁÉÍÓÚáéíóúÑñ]{1,10}){0,2}$/);
    await fc.assert(
      fc.asyncProperty(nombre, fc.nat({ max: 3 }), fc.nat({ max: 3 }), async (n, izq, der) => {
        const variante = `${' '.repeat(izq)}${n.toUpperCase().replace(/ /g, '   ')}${' '.repeat(der)}`;
        const [a, b] = await Promise.all([personaId(n), personaId(variante)]);
        expect(b).toBe(a);
        expect(avatarDesdeHash(b)).toEqual(avatarDesdeHash(a));
      }),
      { numRuns: 100 },
    );
  });

  it('verificador de frase maestra: compara el hash de la frase normalizada', async () => {
    const hash = await sha256Hex(normalizarNombre('frase de prueba'));
    const verificar = crearVerificadorFrase(hash);
    expect(await verificar('  Frase   de PRUEBA ')).toBe(true);
    expect(await verificar('otra frase')).toBe(false);
  });
});

describe('CA3: avatar', () => {
  const hashes = fc.stringMatching(/^[0-9a-f]{64}$/);

  it('es espejado, determinista y con contraste ≥ 3:1 con el fondo', () => {
    fc.assert(
      fc.property(hashes, (h) => {
        const a = avatarDesdeHash(h);
        expect(avatarDesdeHash(h)).toEqual(a);
        expect(a.celdas).toHaveLength(5);
        for (const fila of a.celdas) {
          expect(fila).toHaveLength(5);
          expect(fila[0]).toBe(fila[4]);
          expect(fila[1]).toBe(fila[3]);
        }
        expect(contraste(a.color, a.fondo)).toBeGreaterThanOrEqual(3);
      }),
      { numRuns: 2000 },
    );
  });

  it('rechaza hashes mal formados', () => {
    expect(() => avatarDesdeHash('xyz')).toThrow();
  });
});
