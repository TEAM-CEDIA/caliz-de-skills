import { COMPETENCIAS, type Banco, type Competencia, type Escenario, type Nivel, type Nodo, type Opcion, type Pesos } from '../bank.schema';
import type { EntradaEscenario } from '../validador';

/**
 * Banco sintético para tests de propiedad (CA2, CA11) y de factibilidad. El banco real
 * todavía tiene 3 escenarios; este cumple TODAS las reglas del validador (lo comprueba
 * `bancoSintetico.test.ts`).
 *
 * Diseño (por bloque de 4 escenarios; con 28 hay 7 bloques), todos con 3 competencias:
 * - P0, largo 2: eleccion_unica de lente que ramifica → ordenar | secuenciar (lente fija).
 * - P1, largo 3 (4 en el escenario 25): elegir_k → presupuesto → eleccion_unica de lente fija.
 * - P2, largo 3: zona → mejor_peor que ramifica (por la «mejor») → eleccion_unica de lente | de lente fija.
 * - P3, largo 2: eleccion_unica de lente que ramifica → eleccion_unica fija | ordenar (con empate de niveles).
 * Resultado: 92 nodos, ~47 % eleccion_unica, ~45 % de lente fija, cada competencia
 * principal en 4 escenarios.
 *
 * Tipos nuevos (v1.1 del motor), en los bloques 4–6 (escenarios 16–27) para no tocar los
 * escenarios que citan los tests: en P0 `armar` reemplaza a `ordenar`, en P2 `insertar`
 * reemplaza a `zona` y en P3 `conectar` reemplaza a `ordenar`. Las opciones son las mismas,
 * así que la cobertura (cobMin, fijaMin) no cambia; cada tipo aparece 3 veces.
 */

const PALABRAS = [
  'revisar', 'medir', 'acordar', 'probar', 'documentar', 'priorizar', 'consultar', 'pausar',
  'escalar', 'comparar', 'automatizar', 'acotar', 'explorar', 'auditar', 'migrar', 'entrevistar',
];

function texto(semilla: number, largo = 8): string {
  const partes: string[] = [];
  for (let i = 0; i < largo; i++) partes.push(PALABRAS[(semilla * 7 + i * 3) % PALABRAS.length] as string);
  const t = partes.join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1) + '.';
}

let contador = 0;

function opcion(id: string, pesos: Pesos, nivel: Nivel, extra: Partial<Opcion> = {}): Opcion {
  contador++;
  return {
    id,
    texto: texto(contador),
    pesos,
    nivel,
    feedback: `Miras la situación con la lente ${Object.keys(pesos).find((c) => pesos[c as Competencia] === 1)}.`,
    justificacion: `Justificación sintética ${contador}.`,
    ...extra,
  };
}

/** Pesos de una opción de lente `l` con secundarias 0,5 en `secundarias`. */
function pesos(l: Competencia, secundarias: readonly Competencia[]): Pesos {
  const p: Pesos = { [l]: 1 };
  for (const s of secundarias) if (s !== l) p[s] = 0.5;
  return p;
}

/** Nodo de lente con 4 opciones: lente A con niveles 5 y 2, lente B con 4 y 3. */
function opcionesDeLente(a: Competencia, b: Competencia, extra: readonly Competencia[], ramas?: [string, string]): Opcion[] {
  const ra = ramas ? { siguiente_nodo: ramas[0] } : {};
  const rb = ramas ? { siguiente_nodo: ramas[1] } : {};
  return [
    opcion('a-alto', pesos(a, extra), 5, ra),
    opcion('b-medio', pesos(b, extra), 4, rb),
    opcion('b-bajo', pesos(b, extra), 3, rb),
    opcion('a-bajo', pesos(a, extra), 2, ra),
  ];
}

/** Opciones de lente fija: pesos idénticos y niveles dados. */
function opcionesFijas(l: Competencia, secundaria: Competencia, niveles: readonly Nivel[]): Opcion[] {
  return niveles.map((n, i) => opcion(`f${i + 1}`, pesos(l, [secundaria]), n));
}

function nodo(id: string, tipo: Nodo['tipo_interaccion'], opciones: Opcion[], extra: Partial<Nodo> = {}): Nodo {
  contador++;
  return { id, tipo_interaccion: tipo, enunciado: `¿Cuál es la mejor decisión? ${texto(contador, 5)}`, opciones, ...extra };
}

function escenario(i: number): Escenario {
  const patron = i % 4;
  // {0, 1, 3} es un conjunto de diferencias mod 7 (plano de Fano): cada par de
  // competencias comparte exactamente un escenario por bloque de 7 → banco simétrico.
  const a = COMPETENCIAS[i % 7] as Competencia;
  const b = COMPETENCIAS[(i + 1) % 7] as Competencia;
  const c = COMPETENCIAS[(i + 3) % 7] as Competencia;
  const objetivo: Competencia[] = [a, b, c];
  const extra: Competencia[] = [c];
  const largo4 = i === 25;
  const nuevos = i >= 16;
  let nodos: Nodo[];
  switch (patron) {
    case 0:
      nodos = [
        nodo('inicio', 'eleccion_unica', opcionesDeLente(a, b, extra, [nuevos ? 'armar-a' : 'ordenar-a', 'secuenciar-b'])),
        nuevos
          ? nodo('armar-a', 'armar', opcionesFijas(a, c, [5, 4, 3, 1]), {
              flujo: [
                { id: 'origen', etiqueta: 'Origen' },
                { id: 'h1', clave: 'f1' },
                { id: 'h2', clave: 'f2' },
                { id: 'h3', clave: 'f3' },
                { id: 'destino', etiqueta: 'Destino' },
              ],
            })
          : nodo('ordenar-a', 'ordenar', opcionesFijas(a, c, [5, 4, 3, 1])),
        nodo('secuenciar-b', 'secuenciar', opcionesFijas(b, c, [5, 4, 3, 2]), { clave_orden: ['f2', 'f1', 'f4', 'f3'] }),
      ];
      break;
    case 1:
      nodos = [
        nodo('elegir', 'elegir_k', [...opcionesDeLente(a, b, extra), opcion('a-minimo', pesos(a, extra), 1)], {
          k: 2,
          siguiente_nodo: 'repartir',
        }),
        nodo('repartir', 'presupuesto', opcionesDeLente(a, b, extra), { presupuesto: 10, siguiente_nodo: largo4 ? 'puente' : 'cierre' }),
        ...(largo4 ? [nodo('puente', 'eleccion_unica', opcionesDeLente(a, b, extra), { siguiente_nodo: 'cierre' })] : []),
        nodo('cierre', 'eleccion_unica', opcionesFijas(c, a, [5, 4, 2, 1])),
      ];
      break;
    case 2:
      nodos = [
        nuevos
          ? nodo('mapa', 'insertar', opcionesDeLente(a, b, extra), {
              siguiente_nodo: 'mejor-peor',
              pieza: 'Control de calidad',
              flujo: [
                { id: 's1', etiqueta: 'Entrada', opcion_id: 'a-alto' },
                { id: 's2', etiqueta: 'Proceso', opcion_id: 'b-medio' },
                { id: 's3', etiqueta: 'Almacén', opcion_id: 'b-bajo' },
                { id: 's4', etiqueta: 'Salida', opcion_id: 'a-bajo' },
              ],
            })
          : nodo('mapa', 'zona', opcionesDeLente(a, b, extra), {
          siguiente_nodo: 'mejor-peor',
          diagrama: {
            ancho: 400,
            alto: 200,
            cajas: [
              { id: 'z1', etiqueta: 'Entrada', x: 10, y: 10, w: 80, h: 40, opcion_id: 'a-alto' },
              { id: 'z2', etiqueta: 'Proceso', x: 110, y: 10, w: 80, h: 40, opcion_id: 'b-medio' },
              { id: 'z3', etiqueta: 'Almacén', x: 210, y: 10, w: 80, h: 40, opcion_id: 'b-bajo' },
              { id: 'z4', etiqueta: 'Salida', x: 310, y: 10, w: 80, h: 40, opcion_id: 'a-bajo' },
              { id: 'z5', etiqueta: 'Usuarios', x: 160, y: 120, w: 80, h: 40 },
            ],
            flechas: [
              { de: 'z1', a: 'z2' },
              { de: 'z2', a: 'z3' },
              { de: 'z3', a: 'z4' },
              { de: 'z4', a: 'z5', etiqueta: 'consulta' },
            ],
          },
        }),
        nodo('mejor-peor', 'mejor_peor', opcionesDeLente(a, b, extra, ['alternativa', 'final'])),
        nodo('alternativa', 'eleccion_unica', opcionesDeLente(a, b, extra)),
        nodo('final', 'eleccion_unica', opcionesFijas(c, a, [5, 3, 2, 1])),
      ];
      break;
    default:
      nodos = [
        nodo('dilema', 'eleccion_unica', opcionesDeLente(a, b, extra, ['fija-b', nuevos ? 'conectar-a' : 'orden-a'])),
        nodo('fija-b', 'eleccion_unica', opcionesFijas(b, a, [5, 4, 2, 1])),
        nuevos
          ? nodo('conectar-a', 'conectar', opcionesFijas(a, b, [5, 4, 4, 1]), {
              destinos: [
                { id: 'd1', etiqueta: 'Causa uno' },
                { id: 'd2', etiqueta: 'Causa dos' },
                { id: 'd3', etiqueta: 'Causa tres' },
              ],
              clave_conexion: { f1: 'd1', f2: 'd2', f3: 'd2', f4: 'd3' },
            })
          : nodo('orden-a', 'ordenar', opcionesFijas(a, b, [5, 4, 4, 1])),
      ];
  }
  return {
    id: `sintetico-${String(i).padStart(2, '0')}`,
    version: '1.0.0',
    titulo: `Escenario sintético ${i}`,
    narrativa: `Escenario de prueba número ${i}. ${texto(i, 20)} ${texto(i + 3, 10)}`,
    contexto: i % 2 === 0 ? 'cedia' : 'industria',
    competencias_objetivo: objetivo,
    nodo_inicial: nodos[0]?.id as string,
    nodos,
    requiere_validacion_experto: i % 9 === 0,
  };
}

export interface OpcionesSintetico {
  /** Número de escenarios (por defecto 28). */
  escenarios?: number;
  version?: string;
}

export function generarBancoSintetico(opciones: OpcionesSintetico = {}): Banco {
  contador = 0;
  const n = opciones.escenarios ?? 28;
  return { version: opciones.version ?? '9.0.0', escenarios: Array.from({ length: n }, (_, i) => escenario(i)) };
}

/** El mismo banco en el formato crudo que recibe el validador. */
export function entradasSinteticas(banco: Banco = generarBancoSintetico()): { meta: unknown; entradas: EntradaEscenario[] } {
  return {
    meta: { version: banco.version },
    entradas: banco.escenarios.map((e) => ({ origen: `escenarios/${e.id}.json`, datos: structuredClone(e) })),
  };
}
