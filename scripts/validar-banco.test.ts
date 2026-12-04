import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { generarBancoSintetico } from '../src/domain/__fixtures__/bancoSintetico';
import { bancosRotos } from '../src/domain/__fixtures__/bancosRotos';
import { ejecutar, leerArgumentos } from './validar-banco';

const raiz = resolve(import.meta.dirname, '..');
let tmp: string;

function escribirBanco(dir: string, meta: unknown, escenarios: unknown[]) {
  mkdirSync(join(dir, 'escenarios'), { recursive: true });
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(meta));
  escenarios.forEach((e, i) => writeFileSync(join(dir, 'escenarios', `e${String(i).padStart(2, '0')}.json`), JSON.stringify(e)));
}

beforeAll(() => {
  tmp = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'caliz-validar-'));
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('CLI validar-banco', () => {
  it('lee los flags', () => {
    expect(leerArgumentos(['--parcial', '--dir', '/x', '--sesiones', '50'])).toMatchObject({ dir: '/x', parcial: true, sesiones: 50, actualizarExposicion: false });
    expect(() => leerArgumentos(['--sesiones', 'cero'])).toThrow();
  });

  it('banco sintético: --actualizar-exposicion escribe exposure.json y luego pasa (código 0)', () => {
    const dir = join(tmp, 'sintetico');
    const b = generarBancoSintetico();
    escribirBanco(dir, { version: b.version }, b.escenarios);
    const salida: string[] = [];
    expect(ejecutar(['--dir', dir, '--sesiones', '1500'], (t) => salida.push(t))).toBe(1); // falta exposure.json
    expect(ejecutar(['--dir', dir, '--sesiones', '1500', '--actualizar-exposicion'], (t) => salida.push(t))).toBe(0);
    const exp = JSON.parse(readFileSync(join(dir, 'exposure.json'), 'utf8')) as { banco_version: string; exposicion: Record<string, number> };
    expect(exp.banco_version).toBe(b.version);
    expect(Object.keys(exp.exposicion)).toHaveLength(b.escenarios.length);
    expect(salida.at(-1)).toMatch(/RESULTADO: el banco pasa/);
  }, 60_000);

  it('CA1: un banco roto sale con código ≠ 0 y nombra la regla', () => {
    const roto = bancosRotos().find((b) => b.regla === 'R5');
    if (!roto) throw new Error('falta el fixture R5');
    const dir = join(tmp, 'roto');
    escribirBanco(dir, roto.meta, roto.escenarios);
    const salida: string[] = [];
    expect(ejecutar(['--dir', dir, '--sesiones', '200'], (t) => salida.push(t))).toBe(1);
    expect(salida.join('\n')).toMatch(/✘ Regla 5.*\n.*research es la principal en 2 escenarios/);
    // Con --parcial, la cobertura (regla de nivel banco) es aviso…
    expect(ejecutar(['--dir', dir, '--sesiones', '200', '--parcial'], () => {})).toBe(0);
    // …pero una regla de ítem (feedback con juicio) falla igual.
    const juicio = bancosRotos().find((b) => b.nombre === 'feedback con juicio');
    if (!juicio) throw new Error('falta el fixture R7');
    const dir7 = join(tmp, 'juicio');
    escribirBanco(dir7, juicio.meta, juicio.escenarios);
    const s7: string[] = [];
    expect(ejecutar(['--dir', dir7, '--sesiones', '200', '--parcial'], (t) => s7.push(t))).toBe(1);
    expect(s7.join('\n')).toMatch(/«correcta», «bien hecho»/);
  }, 60_000);

  it('código de salida real del proceso: el banco del repo pasa con --parcial y falla sin él', () => {
    const correr = (...args: string[]) =>
      spawnSync(process.execPath, ['--import', 'tsx', 'scripts/validar-banco.ts', ...args, '--sesiones', '200'], { cwd: raiz, encoding: 'utf8' });
    const parcial = correr('--parcial');
    expect(parcial.status, parcial.stderr).toBe(0);
    const completo = correr();
    expect(completo.status).toBe(1);
    expect(completo.stdout).toMatch(/RESULTADO: el banco NO pasa/);
    expect(completo.stdout).toMatch(/✘ Regla 5/);
  }, 60_000);
});
