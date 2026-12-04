/**
 * Resultados de ejemplo para las demos visuales. Hechos a mano: los puntajes se calculan con
 * la fórmula del §4.3 a partir de (n, L̄, escenarios), sin importar el motor real.
 */
import { COMPETENCIAS, type Competencia, type Nivel } from '../../domain/bank.schema';
import type { Evidencia, PuntajeCompetencia, Puntajes, ResultadoSesion } from '../../domain/tipos';

type Entrada = [n: number, media: number, escenarios: number];

function puntaje([n, media, escenarios]: Entrada): PuntajeCompetencia {
  const precision = n / 1 + 1 / 0.75 ** 2;
  const mu = (n * media + 3 / 0.75 ** 2) / precision;
  const sd = precision ** -0.5;
  const nivel = (v: number) => Math.min(5, Math.max(1, Math.round(v))) as Nivel;
  const evidencia: Evidencia =
    n < 2 || escenarios < 2 ? 'insuficiente' : n < 3 ? 'baja' : n < 5 ? 'media' : escenarios >= 3 ? 'alta' : 'media';
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return { mu: r(mu), sd: r(sd), banda: [nivel(mu - sd), nivel(mu + sd)], n, escenarios, evidencia };
}

function resultado(
  id: string,
  nombre: string,
  entradas: Record<Competencia, Entrada>,
  orientacion: Record<Competencia, number>,
  terminado: string,
): ResultadoSesion {
  const puntajes = Object.fromEntries(COMPETENCIAS.map((c) => [c, puntaje(entradas[c])])) as Puntajes;
  const casa = [...COMPETENCIAS].sort((a, b) => orientacion[b] - orientacion[a])[0] ?? 'ai';
  const fin = new Date(terminado);
  const inicio = new Date(fin.getTime() - 11 * 60_000);
  return {
    schema: 'caliz.resultado/v1',
    persona: { id, nombre },
    aviso_version: '1.0.0',
    banco_version: '1.0.0',
    motor_version: '1.0.0',
    semilla: 20261204,
    iniciado_en: inicio.toISOString(),
    terminado_en: fin.toISOString(),
    respuestas: Array.from({ length: 14 }, (_, i) => ({
      escenario_id: `escenario-${String(Math.floor(i / 3) + 1).padStart(2, '0')}`,
      nodo_id: `nodo-${i + 1}`,
      seleccion: { tipo: 'eleccion_unica' as const, opcion: ['a', 'b', 'c', 'd'][i % 4] ?? 'a' },
      duracion_ms: 25_000 + ((i * 7919) % 30_000),
    })),
    puntajes,
    orientacion,
    casa,
    calidad: { respuestas_rapidas: 0 },
  };
}

/** Especialista fuerte en IA. */
export const VALENTINA = resultado(
  'ba2d0830e65eadb371708af3592703d68353b5566093002111df7c34f89c9ff0',
  'Valentina',
  {
    ai: [5.5, 4.7, 3],
    data_eng: [1.5, 2.5, 1],
    data_sci: [2.5, 3.4, 2],
    product_eng: [2, 3, 2],
    platform: [1, 3, 1],
    product_mgmt: [2, 2.2, 2],
    research: [3.5, 4.3, 2],
  },
  { ai: 0.43, data_eng: 0.04, data_sci: 0.14, product_eng: 0.07, platform: 0.04, product_mgmt: 0.07, research: 0.21 },
  '2026-12-04T15:20:00Z',
);

/** Versión anterior de Valentina: la vista de equipo debe mostrar solo la más reciente. */
export const VALENTINA_ANTERIOR = resultado(
  VALENTINA.persona.id,
  'Valentina',
  {
    ai: [3, 3.5, 2],
    data_eng: [1, 2, 1],
    data_sci: [2, 3, 2],
    product_eng: [2, 3, 2],
    platform: [1, 3, 1],
    product_mgmt: [2, 2.5, 2],
    research: [2, 3.5, 2],
  },
  { ai: 0.36, data_eng: 0.07, data_sci: 0.14, product_eng: 0.14, platform: 0.07, product_mgmt: 0.07, research: 0.15 },
  '2026-11-20T10:05:00Z',
);

/** Generalista: evidencia pareja en todo. */
export const TOMAS = resultado(
  'b271dbbaedd8262b2258aecd6614a9687a02eeb5ba8cbd52b2bb43ce1134660f',
  'Tomás',
  {
    ai: [3, 3.4, 2],
    data_eng: [3.5, 3.6, 2],
    data_sci: [3, 3.2, 2],
    product_eng: [4, 3.9, 3],
    platform: [3, 3.5, 2],
    product_mgmt: [3.5, 3.7, 3],
    research: [3, 3.1, 2],
  },
  { ai: 0.14, data_eng: 0.14, data_sci: 0.11, product_eng: 0.21, platform: 0.14, product_mgmt: 0.15, research: 0.11 },
  '2026-12-03T17:42:00Z',
);

/** Casi todo aún sin evidencia. */
export const INES = resultado(
  'ad962cb9ef0233ed7325c2d814b47835e4751b63326a46abfe759de88ffbbd3e',
  'Inés',
  {
    ai: [1, 3, 1],
    data_eng: [1.5, 3.5, 1],
    data_sci: [2.5, 2.4, 2],
    product_eng: [1, 4, 1],
    platform: [0.5, 2, 1],
    product_mgmt: [1.5, 3, 2],
    research: [1, 2, 1],
  },
  { ai: 0.1, data_eng: 0.1, data_sci: 0.3, product_eng: 0.1, platform: 0.1, product_mgmt: 0.2, research: 0.1 },
  '2026-12-04T09:12:00Z',
);

/** Alias largo y con tildes; fuerte en plataforma y datos. */
export const MARIA_JOSE = resultado(
  '78f53b012590c2e9c43e669fd460be7145e132f8534dee803292e8a0a037e070',
  'María José de los Ángeles Peñafiel Ordóñez',
  {
    ai: [2, 2.8, 2],
    data_eng: [5, 4.4, 3],
    data_sci: [2, 3, 2],
    product_eng: [3, 3.3, 2],
    platform: [6, 4.8, 3],
    product_mgmt: [1.5, 2, 1],
    research: [1, 2.5, 1],
  },
  { ai: 0.07, data_eng: 0.29, data_sci: 0.07, product_eng: 0.14, platform: 0.36, product_mgmt: 0.04, research: 0.03 },
  '2026-12-02T12:30:00Z',
);

/** Producto como lente natural. */
export const BRUNO = resultado(
  'ccc68482d9e0eee0789e64c7674421076738f8836857ea89bcd0afb832bf3fc3',
  'Bruno',
  {
    ai: [2, 2.6, 2],
    data_eng: [1, 2, 1],
    data_sci: [3, 3.6, 2],
    product_eng: [3.5, 3.8, 2],
    platform: [1.5, 2.5, 1],
    product_mgmt: [5, 4.5, 3],
    research: [2, 3.2, 2],
  },
  { ai: 0.07, data_eng: 0.04, data_sci: 0.14, product_eng: 0.21, platform: 0.04, product_mgmt: 0.43, research: 0.07 },
  '2026-12-01T16:00:00Z',
);

/** Ciencia de datos, con una competencia en Chispa con evidencia. */
export const NEQUE = resultado(
  '2d2f67a965e444ef9d07af39f7509c020238e6e20a0ebddb84ea959936b7ba5e',
  'Ñeque',
  {
    ai: [3, 3.6, 2],
    data_eng: [3, 3.2, 2],
    data_sci: [5.5, 4.4, 3],
    product_eng: [2, 1.4, 2],
    platform: [1, 2, 1],
    product_mgmt: [2.5, 1.2, 2],
    research: [3, 4.1, 2],
  },
  { ai: 0.14, data_eng: 0.11, data_sci: 0.39, product_eng: 0.07, platform: 0.04, product_mgmt: 0.04, research: 0.21 },
  '2026-11-30T11:11:00Z',
);

export const RESULTADOS_DEMO: readonly ResultadoSesion[] = [VALENTINA, TOMAS, INES, MARIA_JOSE, BRUNO, NEQUE];
