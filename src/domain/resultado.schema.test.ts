import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { generarBancoSintetico } from './__fixtures__/bancoSintetico';
import { personaId } from './identidad';
import { mulberry32 } from './prng';
import { MOTOR_VERSION, puntuar } from './puntuacion';
import { construirResultado, normalizarResultado, ResultadoSesionSchema } from './resultado.schema';
import { simularSesion } from './simulacion';

const banco = generarBancoSintetico();

async function resultado(semilla: number, nombre = 'Ana María') {
  const { respuestas } = simularSesion(banco, semilla, mulberry32(semilla));
  return construirResultado(banco, {
    persona: { id: await personaId(nombre), nombre },
    aviso_version: '1',
    semilla,
    iniciado_en: '2026-12-04T10:00:00.000Z',
    terminado_en: `2026-12-04T10:${String(10 + (semilla % 40)).padStart(2, '0')}:00.000Z`,
    respuestas,
  });
}

describe('construirResultado', () => {
  it('ensambla un ResultadoSesion válido con las versiones actuales', async () => {
    const r = await resultado(1);
    expect(ResultadoSesionSchema.parse(r)).toEqual(r);
    expect(r).toMatchObject({ schema: 'caliz.resultado/v1', banco_version: banco.version, motor_version: MOTOR_VERSION, semilla: 1 });
    expect(r.respuestas).toHaveLength(14);
  });

  it('rechaza nombres inválidos y respuestas que no encajan en el banco', async () => {
    const id = await personaId('ana');
    const base = { persona: { id, nombre: 'ana' }, aviso_version: '1', semilla: 1, iniciado_en: '2026-12-04T10:00:00Z', terminado_en: '2026-12-04T10:10:00Z' };
    expect(() => construirResultado(banco, { ...base, persona: { id, nombre: 'R2D2' }, respuestas: [] })).toThrow(/nombre/);
    expect(() =>
      construirResultado(banco, { ...base, respuestas: [{ escenario_id: 'x', nodo_id: 'y', seleccion: { tipo: 'zona', opcion: 'z' }, duracion_ms: 1 }] }),
    ).toThrow(/no existe/);
  });
});

describe('CA4: reproducibilidad de exportaciones', () => {
  it('puntuar(banco, r.respuestas) es exactamente r.puntajes tras exportar a JSON', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 1e6 }), async (semilla) => {
        const r = await resultado(semilla);
        const exportado = JSON.parse(JSON.stringify(r)) as typeof r;
        const p = puntuar(banco, exportado.respuestas);
        expect(p.puntajes).toEqual(exportado.puntajes);
        expect(p.orientacion).toEqual(exportado.orientacion);
        expect(p.casa).toBe(exportado.casa);
        expect(p.calidad).toEqual(exportado.calidad);
      }),
      { numRuns: 100 },
    );
  });

  it('al normalizar se ignoran los puntajes que traiga el JSON', async () => {
    const r = await resultado(3);
    const manipulado = { ...structuredClone(r), puntajes: { ai: { mu: 5 } }, casa: 'research', motor_version: '0.0.1' };
    const n = normalizarResultado(banco, manipulado);
    expect(n.ok).toBe(true);
    if (n.ok) expect(n.resultado).toEqual(r);
    const sinPuntajes = normalizarResultado(banco, { ...structuredClone(r), puntajes: undefined, orientacion: undefined });
    expect(sinPuntajes.ok && sinPuntajes.resultado.puntajes).toEqual(r.puntajes);
  });

  it('rechaza con motivo los resultados inválidos', async () => {
    const r = await resultado(4);
    expect(normalizarResultado(banco, { ...r, schema: 'otro' })).toMatchObject({ ok: false });
    expect(normalizarResultado(banco, { ...r, persona: { ...r.persona, nombre: '<script>' } })).toMatchObject({ ok: false });
    const duplicada = { ...r, respuestas: [...r.respuestas, r.respuestas[0]] };
    const n = normalizarResultado(banco, duplicada);
    expect(n.ok).toBe(false);
    if (!n.ok) expect(n.motivo).toMatch(/dos veces/);
  });
});
