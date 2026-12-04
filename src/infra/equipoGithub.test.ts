import { describe, expect, it } from 'vitest';
import { generarBancoSintetico } from '../domain/__fixtures__/bancoSintetico';
import { personaId } from '../domain/identidad';
import { mulberry32 } from '../domain/prng';
import { construirResultado, normalizarResultado } from '../domain/resultado.schema';
import { simularSesion } from '../domain/simulacion';
import { CAMPO_ISSUE, envioEquipo, LARGO_MAXIMO_URL, PLANTILLA_ISSUE, REPO_EQUIPO_URL, sesionCompacta } from './equipoGithub';

const banco = generarBancoSintetico();

async function resultado() {
  const { respuestas } = simularSesion(banco, 3, mulberry32(3));
  return construirResultado(banco, {
    persona: { id: await personaId('Ana María'), nombre: 'Ana María' },
    aviso_version: 'aviso-v2',
    semilla: 3,
    iniciado_en: '2026-12-04T09:00:00.000Z',
    terminado_en: '2026-12-04T09:12:00.000Z',
    respuestas,
  });
}

describe('envío al Cáliz del equipo', () => {
  it('la sesión compacta no lleva puntajes y se re-puntúa igual', async () => {
    const r = await resultado();
    const c = sesionCompacta(r);
    expect(Object.keys(c).sort()).toEqual(
      ['aviso_version', 'banco_version', 'iniciado_en', 'motor_version', 'persona', 'respuestas', 'schema', 'semilla', 'terminado_en'].sort(),
    );
    const n = normalizarResultado(banco, JSON.parse(JSON.stringify(c)));
    expect(n.ok && n.resultado.puntajes).toEqual(r.puntajes);
  });

  it('una sesión completa cabe en la URL del formulario, con el JSON prellenado', async () => {
    const r = await resultado();
    const e = envioEquipo(r);
    expect(e.prellenado).toBe(true);
    expect(e.url.length).toBeLessThanOrEqual(LARGO_MAXIMO_URL);
    const url = new URL(e.url);
    expect(`${url.origin}${url.pathname}`).toBe(`${REPO_EQUIPO_URL}/issues/new`);
    expect(url.searchParams.get('template')).toBe(PLANTILLA_ISSUE);
    expect(url.searchParams.get('title')).toBe('Resultado: Ana María');
    expect(JSON.parse(url.searchParams.get(CAMPO_ISSUE) ?? '')).toEqual(sesionCompacta(r));
  });

  it('si la URL no cabe, abre el formulario sin prellenar y deja el JSON para copiar', async () => {
    const r = await resultado();
    const e = envioEquipo(r, 300);
    expect(e.prellenado).toBe(false);
    expect(new URL(e.url).searchParams.has(CAMPO_ISSUE)).toBe(false);
    expect(JSON.parse(e.json)).toEqual(sesionCompacta(r));
  });
});
