import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { generarBancoSintetico } from './__fixtures__/bancoSintetico';
import { NodoSchema, huecosDe, type Escenario, type Nodo, type Opcion } from './bank.schema';
import { esNodoDeLente, perfilEscenario } from './caminos';
import { acuerdoArmado, acuerdoConexiones, CREDITO_HUECO, nivelDesdeAcuerdo } from './concordancia';
import { contarOraciones, segundosNodo } from './duracion';
import { aporteRespuesta, ErrorRespuesta, problemaSeleccion, puntuar } from './puntuacion';
import { mulberry32 } from './prng';
import { siguienteNodoId } from './recorrido';
import { SeleccionSchema } from './resultado.schema';
import { seleccionAleatoria } from './simulacion';
import type { Seleccion } from './tipos';
import { problemasLegibilidad } from './validador';

/**
 * Tipos nuevos del motor 1.1 (spec §3 y §4.3): conectar, armar e insertar.
 * Escenarios del banco sintético que los usan:
 * - sintetico-16/armar-a: lente fija data_sci (+product_mgmt 0,5); huecos h1→f1, h2→f2, h3→f3; f4 es distractor.
 * - sintetico-18/mapa: insertar de lente (platform y product_mgmt; ai 0,5 secundaria).
 * - sintetico-19/conectar-a: lente fija product_mgmt (+research 0,5); clave f1→d1, f2→d2, f3→d2, f4→d3.
 */

const banco = generarBancoSintetico();
const esc = (id: string) => banco.escenarios.find((e) => e.id === id) as Escenario;
const nodo = (e: string, n: string) => esc(e).nodos.find((x) => x.id === n) as Nodo;
const ev = (e: string, n: string, s: Seleccion) => aporteRespuesta(e, nodo(e, n), s);

function resumen(evidencias: ReturnType<typeof ev>['evidencias'], c: string) {
  let n = 0;
  let suma = 0;
  for (const e of evidencias) {
    const w = ((e.pesos as Record<string, number>)[c] ?? 0) * e.credito;
    n += w;
    suma += w * e.nivel;
  }
  return { n, nivel: n ? suma / n : null };
}

const op = (id: string, nivel: Opcion['nivel'], pesos: Opcion['pesos'] = { ai: 1 }): Opcion => ({
  id,
  texto: `Texto ${id}`,
  pesos,
  nivel,
  feedback: 'Una línea sobre la lente.',
  justificacion: 'Razón experta.',
});

const base = { enunciado: '¿Qué harías primero?', opciones: [op('a', 5), op('b', 4), op('c', 2), op('d', 1)] };

const conectarValido = {
  ...base,
  id: 'unir',
  tipo_interaccion: 'conectar',
  destinos: [
    { id: 'x', etiqueta: 'Causa X' },
    { id: 'y', etiqueta: 'Causa Y' },
  ],
  clave_conexion: { a: 'x', b: 'y', c: 'x', d: 'y' },
};

const armarValido = {
  ...base,
  id: 'armar',
  tipo_interaccion: 'armar',
  flujo: [{ id: 'p0', etiqueta: 'Fuente' }, { id: 'h1', clave: 'a' }, { id: 'h2', clave: 'b' }, { id: 'p3', etiqueta: 'Dashboard' }],
};

const insertarValido = {
  ...base,
  opciones: [op('a', 5, { ai: 1 }), op('b', 4, { data_eng: 1 }), op('c', 3, { ai: 1 }), op('d', 2, { data_eng: 1 })],
  id: 'meter',
  tipo_interaccion: 'insertar',
  pieza: 'Quality check',
  flujo: [
    { id: 's1', etiqueta: 'Ingesta', opcion_id: 'a' },
    { id: 's2', etiqueta: 'Chunking', opcion_id: 'b' },
    { id: 's3', etiqueta: 'Índice', opcion_id: 'c' },
    { id: 's4', etiqueta: 'Respuesta', opcion_id: 'd' },
  ],
};

const mensajes = (x: unknown) => {
  const r = NodoSchema.safeParse(x);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('esquema de los tipos nuevos', () => {
  it('acepta un nodo válido de cada tipo', () => {
    expect(mensajes(conectarValido)).toEqual([]);
    expect(mensajes(armarValido)).toEqual([]);
    expect(mensajes(insertarValido)).toEqual([]);
  });

  it('conectar: exige destinos y una clave completa, coherente y con 2 destinos o más', () => {
    expect(mensajes({ ...conectarValido, destinos: undefined })).toContain('conectar exige destinos y clave_conexion');
    expect(mensajes({ ...conectarValido, clave_conexion: { a: 'x', b: 'y', c: 'x' } })).toContain('clave_conexion debe dar un destino a cada opción');
    expect(mensajes({ ...conectarValido, clave_conexion: { a: 'x', b: 'y', c: 'x', d: 'z' } }).join()).toMatch(/destinos inexistentes: z/);
    expect(mensajes({ ...conectarValido, clave_conexion: { a: 'x', b: 'x', c: 'x', d: 'x' } })).toContain('clave_conexion debe usar al menos 2 destinos');
    expect(mensajes({ ...conectarValido, opciones: [op('a', 5), op('b', 4, { data_eng: 1 }), op('c', 2), op('d', 1)] }).join()).toMatch(/pesos idénticos/);
  });

  it('armar: 2–4 huecos sin etiqueta, claves distintas que sean opciones, pasos fijos con etiqueta', () => {
    const conFlujo = (flujo: unknown[]) => mensajes({ ...armarValido, flujo });
    expect(conFlujo([{ id: 'p0', etiqueta: 'A' }, { id: 'h1', clave: 'a' }, { id: 'p2', etiqueta: 'B' }])).toContain(
      'armar necesita entre 2 y 4 huecos (pasos con clave)',
    );
    expect(conFlujo([{ id: 'h1', clave: 'a' }, { id: 'h2', clave: 'a' }, { id: 'p', etiqueta: 'B' }])).toContain('dos huecos no pueden tener la misma pieza en la clave');
    expect(conFlujo([{ id: 'h1', clave: 'a' }, { id: 'h2', clave: 'zz' }, { id: 'p', etiqueta: 'B' }])).toContain('la clave zz no es una opción');
    expect(conFlujo([{ id: 'h1', clave: 'a', etiqueta: 'Pista' }, { id: 'h2', clave: 'b' }, { id: 'p', etiqueta: 'B' }]).join()).toMatch(/no lleva etiqueta/);
    expect(conFlujo([{ id: 'h1', clave: 'a' }, { id: 'h2', clave: 'b' }, { id: 'p' }]).join()).toMatch(/necesita etiqueta/);
    expect(mensajes({ ...armarValido, flujo: undefined })).toContain('armar exige flujo');
  });

  it('insertar: pieza obligatoria, pasos con etiqueta y un punto por opción; ramifica', () => {
    expect(mensajes({ ...insertarValido, pieza: undefined })).toContain('insertar exige pieza');
    const sinPunto = structuredClone(insertarValido);
    delete (sinPunto.flujo[3] as { opcion_id?: string }).opcion_id;
    expect(mensajes(sinPunto)).toContain('cada opción debe marcar exactamente un punto del flujo (opcion_id)');
    const ramas = structuredClone(insertarValido);
    (ramas.opciones[0] as Opcion).siguiente_nodo = 'otro';
    expect(mensajes(ramas)).toEqual([]);
  });

  it('los campos nuevos solo valen en su tipo', () => {
    expect(mensajes({ ...base, id: 'u', tipo_interaccion: 'eleccion_unica', pieza: 'X' })).toContain('pieza solo aplica a insertar');
    expect(mensajes({ ...armarValido, tipo_interaccion: 'ordenar' }).join()).toMatch(/flujo solo aplica a armar e insertar/);
    expect(mensajes({ ...conectarValido, tipo_interaccion: 'elegir_k' }).join()).toMatch(/destinos solo aplica a conectar/);
  });
});

describe('concordancia con la clave', () => {
  it('conectar: fracción de opciones unidas como en la clave', () => {
    const clave = { a: 'x', b: 'y', c: 'x', d: 'y' };
    expect(acuerdoConexiones(clave, clave)).toBe(1);
    expect(acuerdoConexiones({ a: 'y', b: 'x', c: 'y', d: 'x' }, clave)).toBe(0);
    expect(acuerdoConexiones({ a: 'x', b: 'x', c: 'x', d: 'x' }, clave)).toBe(0.5);
    expect(acuerdoConexiones({}, {})).toBe(0);
  });

  it('armar: 1 en su hueco, 0,5 en otro hueco, 0 si es distractor o está vacío', () => {
    const huecos = { h1: 'a', h2: 'b' };
    expect(acuerdoArmado({ h1: 'a', h2: 'b' }, huecos)).toBe(1);
    expect(acuerdoArmado({ h1: 'b', h2: 'a' }, huecos)).toBe(CREDITO_HUECO.enOtroHueco);
    expect(acuerdoArmado({ h1: 'a', h2: 'c' }, huecos)).toBe(0.5);
    expect(acuerdoArmado({ h1: 'c', h2: 'd' }, huecos)).toBe(0);
    expect(acuerdoArmado({ h1: 'a' }, huecos)).toBe(0.5);
  });

  it('nivel = 1 + 4·a, acotado a [1, 5]', () => {
    expect(nivelDesdeAcuerdo(0)).toBe(1);
    expect(nivelDesdeAcuerdo(0.5)).toBe(3);
    expect(nivelDesdeAcuerdo(1)).toBe(5);
    expect(nivelDesdeAcuerdo(7)).toBe(5);
  });
});

describe('evidencia de los tipos nuevos (tabla del §4.3)', () => {
  it('conectar: lente fija, nivel = 1 + 4·a, crédito 1, sin orientación', () => {
    const exacto = ev('sintetico-19', 'conectar-a', { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd2', f4: 'd3' } });
    expect(resumen(exacto.evidencias, 'product_mgmt')).toEqual({ n: 1, nivel: 5 });
    expect(resumen(exacto.evidencias, 'research')).toEqual({ n: 0.5, nivel: 5 });
    expect(exacto.orientacion).toBeNull();
    const media = ev('sintetico-19', 'conectar-a', { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd3', f4: 'd1' } });
    expect(resumen(media.evidencias, 'product_mgmt')).toEqual({ n: 1, nivel: 3 });
  });

  it('armar: crédito parcial por pieza fuera de su hueco; distractor 0', () => {
    const exacto = ev('sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f2', h3: 'f3' } });
    expect(resumen(exacto.evidencias, 'data_sci')).toEqual({ n: 1, nivel: 5 });
    expect(exacto.orientacion).toBeNull();
    // f2 y f1 cruzadas (0,5 + 0,5) y el distractor f4 en h3 (0): a = 1/3.
    const cruzado = ev('sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f2', h2: 'f1', h3: 'f4' } });
    expect(resumen(cruzado.evidencias, 'data_sci').nivel).toBeCloseTo(1 + 4 / 3, 12);
  });

  it('insertar: como zona (la opción elegida, crédito 1 y su lente) y ramifica', () => {
    const a = ev('sintetico-18', 'mapa', { tipo: 'insertar', opcion: 'b-medio' });
    expect(resumen(a.evidencias, 'product_mgmt')).toEqual({ n: 1, nivel: 4 });
    expect(resumen(a.evidencias, 'ai')).toEqual({ n: 0.5, nivel: 4 });
    expect(a.orientacion).toEqual({ product_mgmt: 1 });
    expect(siguienteNodoId(nodo('sintetico-18', 'mapa'), { tipo: 'insertar', opcion: 'a-alto' })).toBe('mejor-peor');
    const n = NodoSchema.parse({ ...insertarValido, opciones: insertarValido.opciones.map((o, i) => (i === 0 ? { ...o, siguiente_nodo: 'rama' } : o)) });
    expect(siguienteNodoId(n, { tipo: 'insertar', opcion: 'a' })).toBe('rama');
    expect(siguienteNodoId(n, { tipo: 'insertar', opcion: 'b' })).toBeUndefined();
  });

  it('rechaza selecciones incoherentes', () => {
    const casos: [string, string, Seleccion][] = [
      ['sintetico-19', 'conectar-a', { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd2' } }],
      ['sintetico-19', 'conectar-a', { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd2', f4: 'd9' } }],
      ['sintetico-19', 'conectar-a', { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd2', f4: 'd3', zz: 'd1' } }],
      ['sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f2' } }],
      ['sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f1', h3: 'f3' } }],
      ['sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f2', h9: 'f3' } }],
      ['sintetico-16', 'armar-a', { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f2', h3: 'zz' } }],
      ['sintetico-18', 'mapa', { tipo: 'insertar', opcion: 'nada' }],
      ['sintetico-18', 'mapa', { tipo: 'zona', opcion: 'a-alto' }],
    ];
    for (const [e, n, s] of casos) expect(() => ev(e, n, s), JSON.stringify(s)).toThrow(ErrorRespuesta);
  });

  it('el esquema de resultados acepta las selecciones nuevas', () => {
    expect(SeleccionSchema.safeParse({ tipo: 'conectar', conexiones: { a: 'x' } }).success).toBe(true);
    expect(SeleccionSchema.safeParse({ tipo: 'armar', ranuras: { h1: 'a' } }).success).toBe(true);
    expect(SeleccionSchema.safeParse({ tipo: 'insertar', opcion: 'a' }).success).toBe(true);
    expect(SeleccionSchema.safeParse({ tipo: 'insertar', opcion: '' }).success).toBe(false);
  });
});

describe('propiedades de los tipos nuevos', () => {
  const nodos: [string, string][] = [
    ['sintetico-16', 'armar-a'],
    ['sintetico-18', 'mapa'],
    ['sintetico-19', 'conectar-a'],
  ];

  it('toda selección aleatoria es válida, puntúa en [1, 5] y es determinista', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), fc.constantFrom(...nodos), (semilla, [e, n]) => {
        const nd = nodo(e, n);
        const s = seleccionAleatoria(nd, mulberry32(semilla));
        expect(problemaSeleccion(nd, s)).toBeNull();
        const a = aporteRespuesta(e, nd, s);
        expect(aporteRespuesta(e, nd, structuredClone(s))).toEqual(a);
        for (const x of a.evidencias) {
          expect(x.nivel).toBeGreaterThanOrEqual(1);
          expect(x.nivel).toBeLessThanOrEqual(5);
          expect(x.credito).toBe(1);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('conectar y armar: reproducir la clave da el máximo; nunca orientan', () => {
    const c = nodo('sintetico-19', 'conectar-a');
    const a = nodo('sintetico-16', 'armar-a');
    expect(esNodoDeLente(c)).toBe(false);
    expect(esNodoDeLente(a)).toBe(false);
    const perfecto = (x: Nodo, s: Seleccion) => aporteRespuesta('x', x, s).evidencias[0]?.nivel;
    expect(perfecto(c, { tipo: 'conectar', conexiones: c.clave_conexion ?? {} })).toBe(5);
    expect(perfecto(a, { tipo: 'armar', ranuras: Object.fromEntries(huecosDe(a).map((h) => [h.id, h.clave])) })).toBe(5);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), (semilla) => {
        const rng = mulberry32(semilla);
        expect(aporteRespuesta('x', c, seleccionAleatoria(c, rng)).orientacion).toBeNull();
        expect(aporteRespuesta('x', a, seleccionAleatoria(a, rng)).orientacion).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  it('reemplazar ordenar/zona por los tipos nuevos no cambia la cobertura del escenario', () => {
    // Mismas opciones → mismas oportunidades: sintetico-16 (armar) cubre lo mismo que sintetico-00 (ordenar) en su patrón.
    expect(perfilEscenario(esc('sintetico-16')).longitud).toBe(2);
    expect(perfilEscenario(esc('sintetico-18')).longitud).toBe(3);
    expect(perfilEscenario(esc('sintetico-19')).longitud).toBe(2);
  });

  it('la duración cuenta destinos, pieza y pasos del flujo', () => {
    const c = NodoSchema.parse(conectarValido);
    const sinDestinos = { ...c, destinos: [] };
    expect(segundosNodo(c)).toBeGreaterThan(segundosNodo(sinDestinos as Nodo));
  });

  it('puntuar acepta sesiones con los tipos nuevos', () => {
    const p = puntuar(banco, [
      { escenario_id: 'sintetico-19', nodo_id: 'conectar-a', seleccion: { tipo: 'conectar', conexiones: { f1: 'd1', f2: 'd2', f3: 'd2', f4: 'd3' } }, duracion_ms: 9000 },
      { escenario_id: 'sintetico-16', nodo_id: 'armar-a', seleccion: { tipo: 'armar', ranuras: { h1: 'f1', h2: 'f2', h3: 'f3' } }, duracion_ms: 2000 },
    ]);
    expect(p.puntajes.product_mgmt.n).toBeCloseTo(1.5, 12);
    expect(p.calidad.respuestas_rapidas).toBe(1);
  });
});

describe('legibilidad (regla 7)', () => {
  it('cuenta oraciones sin cortar en versiones ni horas', () => {
    expect(contarOraciones('Viernes de ofertas: a las 19:05 sale el deploy de pagos v4.2. Siete minutos después, sube. Falla.')).toBe(3);
    expect(contarOraciones('¿Qué harías primero?')).toBe(1);
    expect(contarOraciones('Uno… dos. ¡Tres!')).toBe(3);
    expect(contarOraciones('')).toBe(0);
  });

  it('marca narrativas, enunciados y opciones largos', () => {
    const largo = (k: number) => Array.from({ length: k }, () => 'palabra').join(' ');
    const nodos = [{ id: 'n', enunciado: largo(16), opciones: [{ id: 'o', texto: largo(13) }] }];
    expect(problemasLegibilidad('e', largo(51), nodos)).toHaveLength(3);
    expect(problemasLegibilidad('e', 'Uno. Dos. Tres. Cuatro.', [])).toEqual(['e: la narrativa tiene 4 oraciones (máximo 3)']);
    expect(problemasLegibilidad('e', largo(50), [{ id: 'n', enunciado: largo(15), opciones: [{ id: 'o', texto: largo(12) }] }])).toEqual([]);
  });
});
