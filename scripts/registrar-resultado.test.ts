import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { construirBanco } from '../src/domain/banco';
import { personaId } from '../src/domain/identidad';
import { mulberry32 } from '../src/domain/prng';
import { construirResultado } from '../src/domain/resultado.schema';
import { recorrerAlAzar } from '../src/domain/simulacion';
import type { ResultadoSesion } from '../src/domain/tipos';
import { sesionCompacta } from '../src/infra/equipoGithub';
import { ejecutar, evaluarEnvio, extraerJson, leerGuardados, mensajeIssue, PATRON_ARCHIVO, type Guardado } from './registrar-resultado';
import { leerBanco } from './validar-banco';

const raiz = resolve(import.meta.dirname, '..');
const { meta, entradas } = leerBanco(join(raiz, 'bank'));
// El banco real, el mismo que usa el workflow.
const banco = construirBanco(
  meta,
  entradas.map((e) => e.datos),
);

async function resultadoReal(nombre: string, terminado = '2026-12-04T10:30:00.000Z'): Promise<ResultadoSesion> {
  const rng = mulberry32(7);
  return construirResultado(banco, {
    persona: { id: await personaId(nombre), nombre },
    aviso_version: 'aviso-v2',
    semilla: 7,
    iniciado_en: '2026-12-04T10:00:00.000Z',
    terminado_en: terminado,
    respuestas: banco.escenarios.flatMap((e) => recorrerAlAzar(e, rng)),
  });
}

/** El cuerpo que deja GitHub con el issue form (textarea `resultado`, `render: json`). */
function cuerpoIssue(dato: unknown): string {
  return `### resultado\n\n\`\`\`json\n${JSON.stringify(dato)}\n\`\`\`\n`;
}

let tmp: string;
beforeAll(() => {
  tmp = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), 'caliz-registrar-'));
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('extraerJson', () => {
  it('lee el bloque ```json del issue form', () => {
    expect(extraerJson(cuerpoIssue({ a: 1 }))).toEqual({ ok: true, dato: { a: 1 } });
    expect(extraerJson('### resultado\n\n~~~\n[1]\n~~~')).toEqual({ ok: true, dato: [1] });
  });

  it('rechaza un cuerpo sin bloque, vacío o con JSON roto', () => {
    expect(extraerJson('### resultado\n\n_No response_')).toMatchObject({ ok: false, motivo: /bloque de código/ });
    expect(extraerJson('{"schema":"caliz.resultado/v1"}')).toMatchObject({ ok: false });
    expect(extraerJson('```json\n{"a":\n```')).toMatchObject({ ok: false, motivo: /no es JSON válido/ });
    expect(extraerJson(`\`\`\`json\n"${'x'.repeat(70_000)}"\n\`\`\``)).toMatchObject({ ok: false, motivo: /demasiado largo/ });
  });
});

describe('evaluarEnvio', () => {
  it('acepta un cuerpo válido y arma el nombre de archivo con valores validados', async () => {
    const r = await resultadoReal('Ana María');
    const e = await evaluarEnvio(banco, cuerpoIssue(sesionCompacta(r)), []);
    expect(e.estado).toBe('aceptado');
    if (e.estado !== 'aceptado') return;
    expect(e.archivo).toBe(`2026-12-04-${r.persona.id.slice(0, 12)}-${Date.parse(r.terminado_en)}.json`);
    expect(e.archivo).toMatch(PATRON_ARCHIVO);
    expect(e.resultado.puntajes).toEqual(r.puntajes);
    expect(e.resultado.respuestas).toEqual(r.respuestas);
  });

  it('ignora los puntajes manipulados y re-puntúa desde las respuestas', async () => {
    const r = await resultadoReal('Bruno');
    const trucado = structuredClone(r);
    for (const p of Object.values(trucado.puntajes)) Object.assign(p, { mu: 5, sd: 0.01, banda: [5, 5], evidencia: 'alta' });
    trucado.casa = trucado.casa === 'ai' ? 'research' : 'ai';
    const e = await evaluarEnvio(banco, cuerpoIssue(trucado), []);
    expect(e.estado).toBe('aceptado');
    if (e.estado !== 'aceptado') return;
    expect(e.resultado.puntajes).toEqual(r.puntajes);
    expect(e.resultado.casa).toBe(r.casa);
  });

  it('rechaza un nombre inválido', async () => {
    const r = await resultadoReal('Carla');
    for (const nombre of ['<img src=x onerror=alert(1)>', 'R2D2', 'x'.repeat(41), '']) {
      const e = await evaluarEnvio(banco, cuerpoIssue({ ...sesionCompacta(r), persona: { id: r.persona.id, nombre } }), []);
      expect(e).toMatchObject({ estado: 'rechazado', motivo: expect.stringMatching(/nombre/) });
    }
  });

  it('rechaza un id que no sale del nombre, respuestas que no están en el banco y un cuerpo sin bloque', async () => {
    const r = await resultadoReal('Diego');
    const otroId = await personaId('Elena');
    expect(await evaluarEnvio(banco, cuerpoIssue({ ...sesionCompacta(r), persona: { id: otroId, nombre: 'Diego' } }), [])).toMatchObject({
      estado: 'rechazado',
      motivo: /persona\.id/,
    });
    const inventada = { ...sesionCompacta(r), respuestas: [{ ...r.respuestas[0], nodo_id: 'no-existe' }] };
    expect(await evaluarEnvio(banco, cuerpoIssue(inventada), [])).toMatchObject({ estado: 'rechazado', motivo: /no existe/ });
    expect(await evaluarEnvio(banco, cuerpoIssue({ ...sesionCompacta(r), respuestas: [] }), [])).toMatchObject({
      estado: 'rechazado',
      motivo: /no tiene respuestas/,
    });
    expect(await evaluarEnvio(banco, '### resultado\n\n_No response_', [])).toMatchObject({ estado: 'rechazado' });
  });

  it('detecta duplicados por (persona.id, terminado_en), también dentro de arreglos', async () => {
    const r = await resultadoReal('Fabiola');
    const guardados: Guardado[] = [{ archivo: 'equipo-viejo.json', dato: r }];
    expect(await evaluarEnvio(banco, cuerpoIssue(sesionCompacta(r)), guardados)).toEqual({ estado: 'duplicado', archivo: 'equipo-viejo.json' });
    // Otra hora de fin de la misma persona sí entra.
    const otra = await resultadoReal('Fabiola', '2026-12-05T08:00:00.000Z');
    expect((await evaluarEnvio(banco, cuerpoIssue(sesionCompacta(otra)), guardados)).estado).toBe('aceptado');
  });

  it('el mensaje de rechazo neutraliza los cercos de código del motivo', () => {
    const m = mensajeIssue({ estado: 'rechazado', motivo: 'a ```\n@alguien ~~~ b' });
    expect(m.match(/~~~/g)).toHaveLength(2);
    expect(m).not.toContain('```');
  });
});

describe('ejecutar (simulación del workflow)', () => {
  it('acepta, escribe el archivo y luego marca el mismo envío como duplicado', async () => {
    const r = await resultadoReal('Gael');
    const dir = join(tmp, 'resultados');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'roto.json'), '{ no es json');
    const args = { estado: join(tmp, 'estado.json'), mensaje: join(tmp, 'mensaje.md'), banco: join(raiz, 'bank'), resultados: dir };
    const cuerpo = cuerpoIssue(sesionCompacta(r));

    const e1 = await ejecutar(args, cuerpo);
    expect(e1.estado).toBe('aceptado');
    const estado = JSON.parse(readFileSync(args.estado, 'utf8')) as { estado: string; archivo: string };
    expect(estado.estado).toBe('aceptado');
    const guardado = JSON.parse(readFileSync(join(dir, estado.archivo), 'utf8')) as ResultadoSesion;
    expect(guardado.puntajes).toEqual(r.puntajes);
    expect(leerGuardados(dir)).toHaveLength(1);

    expect((await ejecutar(args, cuerpo)).estado).toBe('duplicado');
    expect(readFileSync(args.mensaje, 'utf8')).toMatch(/ya estaba guardado/);
    expect(readdirSync(dir).filter((f) => PATRON_ARCHIVO.test(f))).toHaveLength(1);
  });

  it('CLI con node --import tsx: lee el cuerpo de CUERPO_ISSUE', async () => {
    const r = await resultadoReal('Helena');
    const dir = join(tmp, 'cli');
    const salida = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/registrar-resultado.ts', '--estado', join(dir, 'estado.json'), '--mensaje', join(dir, 'm.md'), '--resultados', dir],
      { cwd: raiz, encoding: 'utf8', env: { ...process.env, CUERPO_ISSUE: cuerpoIssue(sesionCompacta(r)) } },
    );
    expect(salida.status, salida.stderr).toBe(0);
    expect(salida.stdout).toMatch(/^aceptado: \d{4}-\d{2}-\d{2}-[0-9a-f]{12}-\d+\.json/);
    const rechazo = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/registrar-resultado.ts', '--estado', join(dir, 'estado.json'), '--mensaje', join(dir, 'm.md'), '--resultados', dir],
      { cwd: raiz, encoding: 'utf8', env: { ...process.env, CUERPO_ISSUE: 'hola' } },
    );
    expect(rechazo.status).toBe(0);
    expect(JSON.parse(readFileSync(join(dir, 'estado.json'), 'utf8'))).toEqual({ estado: 'rechazado' });
  }, 30_000);
});
