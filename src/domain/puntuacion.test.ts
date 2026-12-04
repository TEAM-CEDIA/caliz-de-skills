import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { generarBancoSintetico } from './__fixtures__/bancoSintetico';
import { COMPETENCIAS, type Banco, type Competencia, type Escenario, type Nivel, type Opcion } from './bank.schema';
import { aporteRespuesta, clasificarEvidencia, contraer, ErrorRespuesta, MOTOR_VERSION, MU0, puntuar, TAU0, UMBRAL_RAPIDA_MS } from './puntuacion';
import { mulberry32 } from './prng';
import { simularSesion } from './simulacion';
import type { Respuesta, Seleccion } from './tipos';

const banco = generarBancoSintetico();
const r = (escenario_id: string, nodo_id: string, seleccion: Seleccion, duracion_ms = 20_000): Respuesta => ({
  escenario_id,
  nodo_id,
  seleccion,
  duracion_ms,
});
const nodo = (e: string, n: string) =>
  (banco.escenarios.find((x) => x.id === e) as Escenario).nodos.find((x) => x.id === n) as Escenario['nodos'][number];
const ev = (e: string, n: string, s: Seleccion) => aporteRespuesta(e, nodo(e, n), s);

/** n_j y nivel medio de una lista de evidencias, para comparar con la tabla del spec. */
function resumen(evidencias: ReturnType<typeof ev>['evidencias'], c: Competencia) {
  let n = 0;
  let suma = 0;
  for (const e of evidencias) {
    const w = (e.pesos[c] ?? 0) * e.credito;
    n += w;
    suma += w * e.nivel;
  }
  return { n, nivel: n ? suma / n : null };
}

describe('evidencia por tipo de interacción (tabla del §4.3)', () => {
  // sintetico-00: lentes ai (a) y data_eng (b); product_eng secundaria 0,5.
  it('eleccion_unica: la opción elegida con crédito 1 y su lente', () => {
    const a = ev('sintetico-00', 'inicio', { tipo: 'eleccion_unica', opcion: 'a-alto' });
    expect(resumen(a.evidencias, 'ai')).toEqual({ n: 1, nivel: 5 });
    expect(resumen(a.evidencias, 'product_eng')).toEqual({ n: 0.5, nivel: 5 });
    expect(a.orientacion).toEqual({ ai: 1 });
  });

  it('zona: igual que eleccion_unica', () => {
    // sintetico-02: lentes data_sci (a) y product_eng (b); product_mgmt secundaria.
    const a = ev('sintetico-02', 'mapa', { tipo: 'zona', opcion: 'b-medio' });
    expect(resumen(a.evidencias, 'product_eng')).toEqual({ n: 1, nivel: 4 });
    expect(a.orientacion).toEqual({ product_eng: 1 });
  });

  it('elegir_k: cada opción con crédito 1/k y cada lente con 1/k', () => {
    // sintetico-01: lentes data_eng (a) y data_sci (b); platform secundaria.
    const a = ev('sintetico-01', 'elegir', { tipo: 'elegir_k', opciones: ['a-alto', 'b-bajo'] });
    expect(resumen(a.evidencias, 'data_eng')).toEqual({ n: 0.5, nivel: 5 });
    expect(resumen(a.evidencias, 'data_sci')).toEqual({ n: 0.5, nivel: 3 });
    expect(resumen(a.evidencias, 'platform')).toEqual({ n: 0.5, nivel: 4 });
    expect(a.orientacion).toEqual({ data_eng: 0.5, data_sci: 0.5 });
  });

  it('mejor_peor: la mejor (nivel, 0,5) y la peor (6 − nivel, 0,5); orienta la mejor', () => {
    const a = ev('sintetico-02', 'mejor-peor', { tipo: 'mejor_peor', mejor: 'a-alto', peor: 'a-bajo' });
    expect(resumen(a.evidencias, 'data_sci')).toEqual({ n: 1, nivel: 4.5 });
    expect(resumen(a.evidencias, 'product_mgmt')).toEqual({ n: 0.5, nivel: 4.5 });
    expect(a.orientacion).toEqual({ data_sci: 1 });
  });

  it('presupuesto: crédito pᵢ/P y lentes en proporción', () => {
    const a = ev('sintetico-01', 'repartir', { tipo: 'presupuesto', reparto: { 'a-alto': 6, 'b-medio': 4, 'b-bajo': 0, 'a-bajo': 0 } });
    expect(resumen(a.evidencias, 'data_eng')).toEqual({ n: 0.6, nivel: 5 });
    expect(resumen(a.evidencias, 'data_sci')).toEqual({ n: 0.4, nivel: 4 });
    const p = resumen(a.evidencias, 'platform');
    expect(p.n).toBeCloseTo(0.5, 12);
    expect(p.nivel).toBeCloseTo(4.6, 12);
    expect(a.orientacion).toEqual({ data_eng: 0.6, data_sci: 0.4 });
  });

  it('ordenar: nivel = 1 + 4(1 − d) con clave por nivel descendente; sin orientación', () => {
    const bien = ev('sintetico-00', 'ordenar-a', { tipo: 'ordenar', orden: ['f1', 'f2', 'f3', 'f4'] });
    expect(resumen(bien.evidencias, 'ai')).toEqual({ n: 1, nivel: 5 });
    expect(resumen(bien.evidencias, 'product_eng')).toEqual({ n: 0.5, nivel: 5 });
    expect(bien.orientacion).toBeNull();
    const reves = ev('sintetico-00', 'ordenar-a', { tipo: 'ordenar', orden: ['f4', 'f3', 'f2', 'f1'] });
    expect(resumen(reves.evidencias, 'ai')).toEqual({ n: 1, nivel: 1 });
    // sintetico-03/orden-a tiene niveles 5, 4, 4, 1: los empatados son intercambiables.
    const empate = ev('sintetico-03', 'orden-a', { tipo: 'ordenar', orden: ['f1', 'f3', 'f2', 'f4'] });
    expect(resumen(empate.evidencias, 'platform').nivel).toBe(5);
  });

  it('secuenciar: clave_orden con crédito parcial', () => {
    const exacto = ev('sintetico-00', 'secuenciar-b', { tipo: 'secuenciar', orden: ['f2', 'f1', 'f4', 'f3'] });
    expect(resumen(exacto.evidencias, 'data_eng')).toEqual({ n: 1, nivel: 5 });
    const uno = ev('sintetico-00', 'secuenciar-b', { tipo: 'secuenciar', orden: ['f1', 'f2', 'f4', 'f3'] });
    expect(resumen(uno.evidencias, 'data_eng').nivel).toBeCloseTo(1 + 4 * (5 / 6), 12);
    expect(uno.orientacion).toBeNull();
  });

  it('eleccion_unica de lente fija aporta nivel pero no orientación', () => {
    const a = ev('sintetico-01', 'cierre', { tipo: 'eleccion_unica', opcion: 'f1' });
    expect(a.orientacion).toBeNull();
    expect(resumen(a.evidencias, 'platform')).toEqual({ n: 1, nivel: 5 });
  });

  it('rechaza selecciones incoherentes', () => {
    const casos: [string, string, Seleccion][] = [
      ['sintetico-00', 'inicio', { tipo: 'eleccion_unica', opcion: 'nada' }],
      ['sintetico-00', 'inicio', { tipo: 'zona', opcion: 'a-alto' }],
      ['sintetico-01', 'elegir', { tipo: 'elegir_k', opciones: ['a-alto'] }],
      ['sintetico-01', 'elegir', { tipo: 'elegir_k', opciones: ['a-alto', 'a-alto'] }],
      ['sintetico-02', 'mejor-peor', { tipo: 'mejor_peor', mejor: 'a-alto', peor: 'a-alto' }],
      ['sintetico-01', 'repartir', { tipo: 'presupuesto', reparto: { 'a-alto': 9 } }],
      ['sintetico-01', 'repartir', { tipo: 'presupuesto', reparto: { 'a-alto': 11, 'b-medio': -1 } }],
      ['sintetico-00', 'ordenar-a', { tipo: 'ordenar', orden: ['f1', 'f2', 'f3'] }],
    ];
    for (const [e, n, s] of casos) expect(() => ev(e, n, s), JSON.stringify(s)).toThrow(ErrorRespuesta);
    expect(() => puntuar(banco, [r('sintetico-00', 'no-existe', { tipo: 'eleccion_unica', opcion: 'x' })])).toThrow(ErrorRespuesta);
  });
});

describe('contracción normal-normal', () => {
  it('vector dorado del spec: n = 3, L̄ = 4,5 → μ = 3,94, sd = 0,46, banda L3–L4, evidencia media', () => {
    const p = contraer(3, 4.5, 2);
    expect(p.mu.toFixed(2)).toBe('3.94');
    expect(p.sd.toFixed(2)).toBe('0.46');
    expect(p.banda).toEqual([3, 4]);
    expect(p.evidencia).toBe('media');
  });

  it('sin evidencia: μ = μ₀, sd = τ₀, insuficiente', () => {
    expect(contraer(0, 3, 0)).toEqual({ mu: MU0, sd: TAU0, banda: [2, 4], n: 0, escenarios: 0, evidencia: 'insuficiente' });
  });

  it('umbrales de evidencia', () => {
    expect(clasificarEvidencia(1.9, 3)).toBe('insuficiente');
    expect(clasificarEvidencia(4, 1)).toBe('insuficiente');
    expect(clasificarEvidencia(2.5, 2)).toBe('baja');
    expect(clasificarEvidencia(3, 2)).toBe('media');
    expect(clasificarEvidencia(6, 2)).toBe('media');
    expect(clasificarEvidencia(5, 3)).toBe('alta');
  });

  it('la banda queda en [1, 5] y contiene la media redondeada', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 20, noNaN: true }), fc.double({ min: 1, max: 5, noNaN: true }), (n, l) => {
        const p = contraer(n, l, 3);
        expect(p.banda[0]).toBeGreaterThanOrEqual(1);
        expect(p.banda[1]).toBeLessThanOrEqual(5);
        expect(p.banda[0]).toBeLessThanOrEqual(p.banda[1]);
        expect(p.mu).toBeGreaterThanOrEqual(1);
        expect(p.mu).toBeLessThanOrEqual(5);
      }),
    );
  });
});

describe('puntuar', () => {
  it('vector dorado de extremo a extremo (n = 3, L̄ = 4,5 en ai desde 2 escenarios)', () => {
    const op = (id: string, pesos: Opcion['pesos'], nivel: Nivel): Opcion => ({ id, texto: id, pesos, nivel, feedback: '-', justificacion: '-' });
    const mini = (id: string): Escenario => ({
      id,
      version: '1.0.0',
      titulo: id,
      narrativa: id,
      contexto: 'cedia',
      competencias_objetivo: ['ai', 'data_eng'],
      nodo_inicial: 'n1',
      requiere_validacion_experto: false,
      nodos: ['n1', 'n2'].map((n) => ({
        id: n,
        tipo_interaccion: 'eleccion_unica' as const,
        enunciado: n,
        siguiente_nodo: n === 'n1' ? 'n2' : undefined,
        opciones: [op('ai5', { ai: 1 }, 5), op('ai4', { ai: 1 }, 4), op('de5', { data_eng: 1, ai: 0.5 }, 5), op('de4', { data_eng: 1, ai: 0.5 }, 4)],
      })),
    });
    const b: Banco = { version: '1.0.0', escenarios: [mini('e1'), mini('e2')] };
    const p = puntuar(b, [
      r('e1', 'n1', { tipo: 'eleccion_unica', opcion: 'ai5' }),
      r('e1', 'n2', { tipo: 'eleccion_unica', opcion: 'de5' }),
      r('e2', 'n1', { tipo: 'eleccion_unica', opcion: 'ai4' }),
      r('e2', 'n2', { tipo: 'eleccion_unica', opcion: 'de4' }),
    ]);
    expect(p.puntajes.ai).toEqual({ mu: 3.9419, sd: 0.4575, banda: [3, 4], n: 3, escenarios: 2, evidencia: 'media' });
    expect(p.orientacion.ai).toBe(0.5);
    expect(p.orientacion.data_eng).toBe(0.5);
    expect(p.casa).toBe('ai'); // empate: gana el orden de COMPETENCIAS
    expect(p.puntajes.research).toEqual(contraer(0, MU0, 0));
  });

  it('sin respuestas: todo a priori, orientación 0 y casa = primera competencia', () => {
    const p = puntuar(banco, []);
    for (const c of COMPETENCIAS) {
      expect(p.puntajes[c]).toMatchObject({ mu: MU0, sd: TAU0, evidencia: 'insuficiente' });
      expect(p.orientacion[c]).toBe(0);
    }
    expect(p.casa).toBe('ai');
  });

  it('marca las respuestas rápidas por formato sin excluirlas', () => {
    const p = puntuar(banco, [
      r('sintetico-00', 'inicio', { tipo: 'eleccion_unica', opcion: 'a-alto' }, UMBRAL_RAPIDA_MS.eleccion_unica - 1),
      r('sintetico-01', 'repartir', { tipo: 'presupuesto', reparto: { 'a-alto': 10 } }, 5000),
      r('sintetico-01', 'elegir', { tipo: 'elegir_k', opciones: ['a-alto', 'b-bajo'] }, 5000),
    ]);
    expect(p.calidad.respuestas_rapidas).toBe(2);
    expect(p.puntajes.ai.n).toBe(1);
  });

  it('propiedades en sesiones simuladas: orientación suma 1, casa = argmax, puro y versionado', () => {
    expect(MOTOR_VERSION).toBe('1.1.0');
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), (semilla) => {
        const { respuestas } = simularSesion(banco, semilla, mulberry32(semilla + 1));
        const p = puntuar(banco, respuestas);
        expect(puntuar(banco, structuredClone(respuestas))).toEqual(p);
        const suma = COMPETENCIAS.reduce((s, c) => s + p.orientacion[c], 0);
        expect(suma).toBeCloseTo(1, 3);
        const max = Math.max(...COMPETENCIAS.map((c) => p.orientacion[c]));
        expect(p.orientacion[p.casa]).toBeCloseTo(max, 3);
      }),
      { numRuns: 100 },
    );
  });
});
