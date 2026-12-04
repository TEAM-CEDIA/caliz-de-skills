import { z } from 'zod';
import {
  BancoSchema,
  COMPETENCIAS,
  EscenarioSchema,
  TIPOS_INTERACCION,
  lente,
  type Banco,
  type Escenario,
  type TipoInteraccion,
} from './bank.schema';
import { ArchivoExposicionSchema, type Exposicion } from './banco';
import { caminos, ErrorCiclo, esNodoDeLente, sucesores } from './caminos';
import { contarOraciones, contarPalabras, LIMITE_P95_S, percentil, segundosNarrativa, segundosNodo, SOBRECARGA_FIJA_S } from './duracion';
import { mulberry32 } from './prng';
import { nodoPorId } from './recorrido';
import { BLUEPRINT, contarSesionesFactibles, ErrorBlueprint } from './seleccion';
import { simularSesion } from './simulacion';

/**
 * Validador del banco (spec §3, reglas 1–10, más la exposición del §4.2). Puro: recibe
 * los JSON ya leídos y devuelve un reporte estructurado. El CLI `scripts/validar-banco.ts`
 * lo imprime y decide el código de salida.
 *
 * Con `parcial`, las reglas de nivel banco (5, 6, 8, 9 y exposición) pasan de error a
 * aviso: sirve mientras el banco está incompleto.
 */

export type IdRegla = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8' | 'R9' | 'R10' | 'EXP';
export type EstadoRegla = 'ok' | 'error' | 'aviso' | 'info';

export interface ResultadoRegla {
  id: IdRegla;
  titulo: string;
  estado: EstadoRegla;
  /** Regla de nivel banco (se degrada a aviso con `parcial`). */
  deBanco: boolean;
  mensajes: string[];
}

export interface ReporteBanco {
  ok: boolean;
  parcial: boolean;
  version: string | null;
  reglas: ResultadoRegla[];
  /** Ítems con `requiere_validacion_experto` (regla 10). */
  expertos: string[];
  estadisticas: {
    escenarios: number;
    nodos: number;
    nodosLenteFija: number;
    formatos: Record<TipoInteraccion, number>;
    sesionesFactibles: number;
    /** P95 de duración en segundos; `null` si no se pudo estimar. */
    p95Segundos: number | null;
    /** `true` si el P95 es una estimación por promedios (no se pudieron armar sesiones). */
    p95Estimado: boolean;
    /** Máxima exposición / exposición media en la simulación; `null` si no hubo sesiones. */
    exposicionMaxSobreMedia: number | null;
  };
  /** Exposición simulada (para `--actualizar-exposicion`); `null` si no se pudieron armar sesiones. */
  exposicionSimulada: Exposicion | null;
  sesionesSimuladas: number;
}

export interface EntradaEscenario {
  /** Nombre del archivo, para los mensajes. */
  origen: string;
  datos: unknown;
}

export interface OpcionesValidacion {
  parcial?: boolean;
  /** Contenido de `bank/exposure.json` (crudo); `undefined` si no existe. */
  exposicion?: unknown;
  /** Sesiones simuladas para duración y exposición (por defecto 2000). */
  sesionesSimuladas?: number;
  /** Mínimo de sesiones distintas (regla 8; por defecto 500). */
  minSesionesFactibles?: number;
}

/** Términos de juicio prohibidos en el feedback (R6, regla 7). Sin distinguir mayúsculas ni tildes, palabra completa. */
export const TERMINOS_PROHIBIDOS = [
  'correcto',
  'correcta',
  'incorrecto',
  'incorrecta',
  'error',
  'errónea',
  'erróneo',
  'mal',
  'acierto',
  'acertaste',
  'fallaste',
  'equivocado',
  'equivocada',
  'óptimo',
  'óptima',
  'perfecto',
  'bien hecho',
  'la mejor opción',
] as const;

/** Límites de legibilidad (regla 7, guía de redacción en docs/05-guia-redaccion.md). */
export const MAX_PALABRAS_NARRATIVA = 50;
export const MAX_ORACIONES_NARRATIVA = 3;
export const MAX_PALABRAS_ENUNCIADO = 15;
export const MAX_PALABRAS_OPCION = 12;
export const MIN_ESCENARIOS = 24;
export const MIN_NODOS = 70;
export const MIN_PRINCIPAL_POR_COMPETENCIA = 3;
export const MIN_FRACCION_LENTE_FIJA = 0.3;
export const RANGO_ELECCION_UNICA = [0.3, 0.5] as const;
/** Formatos de cartas de texto. Cada escenario necesita al menos un nodo que NO sea de estos (regla 6). */
export const TIPOS_DE_CARTAS: ReadonlySet<TipoInteraccion> = new Set<TipoInteraccion>(['eleccion_unica', 'elegir_k', 'mejor_peor']);
export const MIN_POR_FORMATO = 3;
export const MAX_PROFUNDIDAD_RAMIFICACION = 2;
export const LARGO_CAMINO = [2, 4] as const;
export const MAX_EXPOSICION_SOBRE_MEDIA = 2;

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const PATRONES_PROHIBIDOS = TERMINOS_PROHIBIDOS.map((t) => ({
  termino: t,
  re: new RegExp(`(?<![\\p{L}\\p{N}_])${sinTildes(t).split(' ').join('\\s+')}(?![\\p{L}\\p{N}_])`, 'u'),
}));

/**
 * Límites de legibilidad de la regla 7: narrativa, enunciados y opciones. Lo usa también
 * el test del nodo de práctica, que vive fuera del banco.
 */
export function problemasLegibilidad(
  donde: string,
  narrativa: string,
  nodos: readonly { id: string; enunciado: string; opciones: readonly { id: string; texto: string }[] }[],
): string[] {
  const p: string[] = [];
  const palabras = contarPalabras(narrativa);
  if (palabras > MAX_PALABRAS_NARRATIVA) p.push(`${donde}: la narrativa tiene ${palabras} palabras (máximo ${MAX_PALABRAS_NARRATIVA})`);
  const oraciones = contarOraciones(narrativa);
  if (oraciones > MAX_ORACIONES_NARRATIVA) p.push(`${donde}: la narrativa tiene ${oraciones} oraciones (máximo ${MAX_ORACIONES_NARRATIVA})`);
  for (const n of nodos) {
    const e = contarPalabras(n.enunciado);
    if (e > MAX_PALABRAS_ENUNCIADO) p.push(`${donde}/${n.id}: el enunciado tiene ${e} palabras (máximo ${MAX_PALABRAS_ENUNCIADO})`);
    for (const o of n.opciones) {
      const k = contarPalabras(o.texto);
      if (k > MAX_PALABRAS_OPCION) p.push(`${donde}/${n.id}/${o.id}: la opción tiene ${k} palabras (máximo ${MAX_PALABRAS_OPCION})`);
    }
  }
  return p;
}

/** Términos de juicio presentes en un texto. */
export function terminosDeJuicio(texto: string): string[] {
  const t = sinTildes(texto);
  return PATRONES_PROHIBIDOS.filter((p) => p.re.test(t)).map((p) => p.termino);
}

const TITULOS: Record<IdRegla, string> = {
  R1: 'Esquema, ids únicos y pesos',
  R2: 'Ramificación: destinos, ciclos y profundidad ≤ 2',
  R3: 'Caminos del mismo largo (2–4)',
  R4: 'Niveles por nodo',
  R5: 'Cobertura del banco',
  R6: 'Mezcla de formatos y una mecánica manipulativa por escenario',
  R7: `Legibilidad (narrativa ≤ ${MAX_PALABRAS_NARRATIVA} palabras en ≤ ${MAX_ORACIONES_NARRATIVA} oraciones, enunciado ≤ ${MAX_PALABRAS_ENUNCIADO}, opción ≤ ${MAX_PALABRAS_OPCION}) y feedback sin juicio`,
  R8: `Factibilidad: sesiones distintas que cumplen el blueprint`,
  R9: 'Duración: P95 ≤ 10,5 min',
  R10: 'Ítems que requieren validación experta',
  EXP: 'ningún escenario supera 2× la exposición media y bank/exposure.json está al día',
};

const DE_BANCO: ReadonlySet<IdRegla> = new Set<IdRegla>(['R5', 'R6', 'R8', 'R9', 'EXP']);

export function validarBanco(meta: unknown, entradas: readonly EntradaEscenario[], opciones: OpcionesValidacion = {}): ReporteBanco {
  const parcial = opciones.parcial ?? false;
  const minFactibles = opciones.minSesionesFactibles ?? 500;
  const nSim = opciones.sesionesSimuladas ?? 2000;
  const msgs = Object.fromEntries((Object.keys(TITULOS) as IdRegla[]).map((id) => [id, [] as string[]])) as Record<IdRegla, string[]>;
  const avisos: Partial<Record<IdRegla, string[]>> = {};
  const avisar = (id: IdRegla, m: string) => (avisos[id] ??= []).push(m);

  // ── Regla 1: esquema, ids únicos y pesos ──────────────────────────────────────────
  const metaR = z.looseObject({ version: BancoSchema.shape.version }).safeParse(meta);
  if (!metaR.success) msgs.R1.push(`bank/meta.json: ${z.prettifyError(metaR.error).replace(/\n/g, ' ')}`);
  const version = metaR.success ? metaR.data.version : null;

  const validos: Escenario[] = [];
  const vistos = new Map<string, string>();
  for (const { origen, datos } of entradas) {
    const r = EscenarioSchema.safeParse(datos);
    if (!r.success) {
      for (const linea of z.prettifyError(r.error).split('\n').filter((l) => l.trim())) msgs.R1.push(`${origen}: ${linea.trim()}`);
      continue;
    }
    const previo = vistos.get(r.data.id);
    if (previo) {
      msgs.R1.push(`${origen}: id de escenario ${r.data.id} repetido (también en ${previo})`);
      continue;
    }
    vistos.set(r.data.id, origen);
    validos.push(r.data);
  }
  validos.sort((a, b) => a.id.localeCompare(b.id));

  // ── Reglas 2 y 3: estructura de caminos ───────────────────────────────────────────
  const estructurales: Escenario[] = [];
  for (const e of validos) {
    let lista: string[][];
    try {
      lista = caminos(e);
    } catch (error) {
      msgs.R2.push(error instanceof ErrorCiclo ? error.message : `${e.id}: ${(error as Error).message}`);
      continue;
    }
    let ok = true;
    const alcanzados = new Set(lista.flat());
    for (const n of e.nodos) {
      if (!alcanzados.has(n.id)) {
        msgs.R2.push(`${e.id}: el nodo ${n.id} es inalcanzable desde ${e.nodo_inicial}`);
        ok = false;
      }
    }
    const profundidad = Math.max(...lista.map((c) => c.filter((id) => sucesores(nodoPorId(e, id)).length >= 2).length));
    if (profundidad > MAX_PROFUNDIDAD_RAMIFICACION) {
      msgs.R2.push(`${e.id}: la ramificación tiene profundidad ${profundidad} (máximo ${MAX_PROFUNDIDAD_RAMIFICACION})`);
      ok = false;
    }
    const largos = [...new Set(lista.map((c) => c.length))].sort();
    if (largos.length > 1) {
      msgs.R3.push(`${e.id}: los caminos miden ${largos.join(', ')} decisiones; deben medir lo mismo`);
      ok = false;
    } else if ((largos[0] ?? 0) < LARGO_CAMINO[0] || (largos[0] ?? 0) > LARGO_CAMINO[1]) {
      msgs.R3.push(`${e.id}: los caminos miden ${largos[0]} decisiones (entre ${LARGO_CAMINO[0]} y ${LARGO_CAMINO[1]})`);
      ok = false;
    }
    if (ok) estructurales.push(e);
  }

  // ── Regla 4: niveles por nodo ─────────────────────────────────────────────────────
  for (const e of validos) {
    for (const n of e.nodos) {
      const donde = `${e.id}/${n.id}`;
      if (n.opciones.filter((o) => o.nivel >= 3).length < 2) msgs.R4.push(`${donde}: necesita 2 opciones o más con nivel ≥ 3`);
      if (new Set(n.opciones.map((o) => o.nivel)).size < 2) msgs.R4.push(`${donde}: necesita al menos 2 niveles distintos`);
      if (esNodoDeLente(n) && n.opciones.length >= 4) {
        const porLente = new Map<string, Set<number>>();
        for (const o of n.opciones) porLente.set(lente(o), (porLente.get(lente(o)) ?? new Set()).add(o.nivel));
        for (const [l, niveles] of porLente) {
          if (niveles.size < 2) msgs.R4.push(`${donde}: la lente ${l} aparece con un solo nivel; con 4 opciones o más, cada lente necesita 2 niveles`);
        }
      }
    }
  }

  // ── Regla 5: cobertura ────────────────────────────────────────────────────────────
  const nodos = validos.flatMap((e) => e.nodos);
  const fijos = nodos.filter((n) => !esNodoDeLente(n)).length;
  if (validos.length < MIN_ESCENARIOS) msgs.R5.push(`hay ${validos.length} escenarios válidos; se necesitan ${MIN_ESCENARIOS} o más`);
  if (nodos.length < MIN_NODOS) msgs.R5.push(`hay ${nodos.length} nodos; se necesitan ${MIN_NODOS} o más`);
  for (const c of COMPETENCIAS) {
    const k = validos.filter((e) => e.competencias_objetivo[0] === c).length;
    if (k < MIN_PRINCIPAL_POR_COMPETENCIA) msgs.R5.push(`${c} es la principal en ${k} escenarios; se necesitan ${MIN_PRINCIPAL_POR_COMPETENCIA} o más`);
  }
  const fraccionFija = nodos.length ? fijos / nodos.length : 0;
  if (fraccionFija < MIN_FRACCION_LENTE_FIJA) {
    msgs.R5.push(`${pct(fraccionFija)} de los nodos son de lente fija; se necesita ${pct(MIN_FRACCION_LENTE_FIJA)} o más`);
  }

  // ── Regla 6: mezcla de formatos ───────────────────────────────────────────────────
  const formatos = Object.fromEntries(TIPOS_INTERACCION.map((t) => [t, 0])) as Record<TipoInteraccion, number>;
  for (const n of nodos) formatos[n.tipo_interaccion]++;
  const fu = nodos.length ? formatos.eleccion_unica / nodos.length : 0;
  if (fu < RANGO_ELECCION_UNICA[0] || fu > RANGO_ELECCION_UNICA[1]) {
    msgs.R6.push(`eleccion_unica es el ${pct(fu)} de los nodos; debe estar entre ${pct(RANGO_ELECCION_UNICA[0])} y ${pct(RANGO_ELECCION_UNICA[1])}`);
  }
  for (const t of TIPOS_INTERACCION) {
    if (t !== 'eleccion_unica' && formatos[t] < MIN_POR_FORMATO) msgs.R6.push(`${t} aparece ${formatos[t]} veces; se necesitan ${MIN_POR_FORMATO} o más`);
  }
  for (const e of validos) {
    if (e.nodos.every((n) => TIPOS_DE_CARTAS.has(n.tipo_interaccion))) {
      msgs.R6.push(`${e.id}: todos sus nodos son de cartas; necesita al menos uno manipulativo (ordenar, secuenciar, presupuesto, zona, conectar, armar o insertar)`);
    }
  }

  // ── Regla 7: narrativa y feedback ─────────────────────────────────────────────────
  for (const e of validos) {
    msgs.R7.push(...problemasLegibilidad(e.id, e.narrativa, e.nodos));
    for (const n of e.nodos) {
      for (const o of n.opciones) {
        const t = terminosDeJuicio(o.feedback);
        if (t.length) msgs.R7.push(`${e.id}/${n.id}/${o.id}: el feedback contiene ${t.map((x) => `«${x}»`).join(', ')}`);
      }
    }
  }

  // ── Regla 8: factibilidad ─────────────────────────────────────────────────────────
  const bancoUtil: Banco = { version: version ?? '0.0.0', escenarios: estructurales };
  const { sesiones: factibles, exacto } = contarSesionesFactibles(bancoUtil, minFactibles);
  if (factibles < minFactibles) {
    msgs.R8.push(
      `${factibles}${exacto ? '' : ' (búsqueda cortada)'} sesiones distintas cumplen el blueprint; se necesitan ${minFactibles} o más ` +
        `(${BLUEPRINT.decisiones} decisiones, ${BLUEPRINT.minEscenarios}–${BLUEPRINT.maxEscenarios} escenarios, ` +
        `${BLUEPRINT.minOportunidades} oportunidades garantizadas por competencia de ${BLUEPRINT.minEscenariosPorCompetencia} escenarios o más)`,
    );
    for (const c of COMPETENCIAS) {
      const con = estructurales.filter((e) => e.nodos.some((n) => n.opciones.filter((o) => (o.pesos[c] ?? 0) >= 0.5).length >= 2)).length;
      if (con < BLUEPRINT.minEscenariosPorCompetencia) msgs.R8.push(`${c}: solo ${con} escenarios pueden observarla`);
    }
  }

  // ── Regla 9 y exposición: simulación de sesiones ──────────────────────────────────
  const exposicionArchivo = opciones.exposicion === undefined ? null : ArchivoExposicionSchema.safeParse(opciones.exposicion);
  const exposicionPrevia: Exposicion = exposicionArchivo?.success ? exposicionArchivo.data.exposicion : {};
  let p95: number | null = null;
  let p95Estimado = false;
  let maxSobreMedia: number | null = null;
  let exposicionSimulada: Exposicion | null = null;
  let simuladas = 0;
  if (factibles > 0) {
    const rng = mulberry32(0xc0ffee);
    const duraciones: number[] = [];
    const cuentas = new Map(estructurales.map((e) => [e.id, 0]));
    const porId = new Map(estructurales.map((e) => [e.id, e]));
    try {
      for (let s = 1; s <= nSim; s++) {
        const { plan, respuestas } = simularSesion(bancoUtil, s, rng, exposicionPrevia);
        const ids = plan.pruebas.flatMap((p) => p.escenarios);
        for (const id of ids) cuentas.set(id, (cuentas.get(id) ?? 0) + 1);
        let t = SOBRECARGA_FIJA_S;
        for (const id of ids) t += segundosNarrativa(porId.get(id) as Escenario);
        for (const r of respuestas) t += segundosNodo(nodoPorId(porId.get(r.escenario_id) as Escenario, r.nodo_id));
        duraciones.push(t);
        simuladas++;
      }
    } catch (error) {
      if (!(error instanceof ErrorBlueprint)) throw error;
    }
    if (simuladas > 0) {
      p95 = percentil(duraciones, 95);
      exposicionSimulada = Object.fromEntries([...cuentas].map(([id, k]) => [id, redondear4(k / simuladas)]));
      const valores = [...cuentas.values()];
      const media = valores.reduce((s, x) => s + x, 0) / valores.length;
      maxSobreMedia = media > 0 ? Math.max(...valores) / media : null;
    }
  }
  if (p95 === null && validos.length > 0) {
    // Sin sesiones posibles: estimación por promedios, para orientar a quien escribe.
    const todos = validos.flatMap((e) => e.nodos);
    const mediaNodo = todos.reduce((s, n) => s + segundosNodo(n), 0) / todos.length;
    const mediaNarr = validos.reduce((s, e) => s + segundosNarrativa(e), 0) / validos.length;
    const largos = estructurales.map((e) => caminos(e)[0]?.length ?? 3);
    const mediaLargo = largos.length ? largos.reduce((s, x) => s + x, 0) / largos.length : 3;
    p95 = SOBRECARGA_FIJA_S + BLUEPRINT.decisiones * mediaNodo + (BLUEPRINT.decisiones / mediaLargo) * mediaNarr;
    p95Estimado = true;
  }
  if (p95 === null) msgs.R9.push('no hay escenarios válidos para estimar la duración');
  else if (p95 > LIMITE_P95_S) {
    msgs.R9.push(`${p95Estimado ? 'estimación por promedios (no se pudieron armar sesiones): ' : ''}P95 = ${min(p95)}; el límite es ${min(LIMITE_P95_S)}`);
  } else if (p95Estimado) {
    avisar('R9', `estimación por promedios (no se pudieron armar sesiones): ${min(p95)}`);
  }

  if (simuladas === 0) msgs.EXP.push('no se pudieron simular sesiones: el banco no cumple el blueprint');
  else {
    if (maxSobreMedia !== null && maxSobreMedia > MAX_EXPOSICION_SOBRE_MEDIA) {
      msgs.EXP.push(`un escenario llega a ${maxSobreMedia.toFixed(2)}× la exposición media (máximo ${MAX_EXPOSICION_SOBRE_MEDIA}×)`);
    }
    if (!exposicionArchivo) msgs.EXP.push('falta bank/exposure.json: ejecuta npm run bank:validate -- --actualizar-exposicion');
    else if (!exposicionArchivo.success) msgs.EXP.push('bank/exposure.json no tiene el formato esperado');
    else {
      const d = exposicionArchivo.data;
      const faltan = estructurales.filter((e) => !(e.id in d.exposicion)).map((e) => e.id);
      if (d.banco_version !== version || faltan.length) {
        msgs.EXP.push(
          `bank/exposure.json está desactualizado (versión ${d.banco_version}${faltan.length ? `; faltan ${faltan.join(', ')}` : ''}): ` +
            'ejecuta npm run bank:validate -- --actualizar-exposicion',
        );
      }
    }
  }

  // ── Regla 10: validación experta ──────────────────────────────────────────────────
  const expertos: string[] = [];
  for (const e of validos) {
    if (e.requiere_validacion_experto) expertos.push(e.id);
    for (const n of e.nodos) if (n.requiere_validacion_experto) expertos.push(`${e.id}/${n.id}`);
  }

  const reglas: ResultadoRegla[] = (Object.keys(TITULOS) as IdRegla[]).map((id) => {
    const deBanco = DE_BANCO.has(id);
    const errores = msgs[id];
    if (id === 'R10') return { id, titulo: TITULOS[id], estado: 'info', deBanco, mensajes: expertos };
    if (errores.length) return { id, titulo: TITULOS[id], estado: parcial && deBanco ? 'aviso' : 'error', deBanco, mensajes: errores };
    const a = avisos[id];
    return a ? { id, titulo: TITULOS[id], estado: 'aviso', deBanco, mensajes: a } : { id, titulo: TITULOS[id], estado: 'ok', deBanco, mensajes: [] };
  });

  return {
    ok: reglas.every((r) => r.estado !== 'error'),
    parcial,
    version,
    reglas,
    expertos,
    estadisticas: {
      escenarios: validos.length,
      nodos: nodos.length,
      nodosLenteFija: fijos,
      formatos,
      sesionesFactibles: factibles,
      p95Segundos: p95 === null ? null : Math.round(p95),
      p95Estimado,
      exposicionMaxSobreMedia: maxSobreMedia === null ? null : Math.round(maxSobreMedia * 100) / 100,
    },
    exposicionSimulada,
    sesionesSimuladas: simuladas,
  };
}

const pct = (x: number) => `${Math.round(x * 100)} %`;
const min = (s: number) => `${(s / 60).toFixed(1).replace('.', ',')} min`;
const redondear4 = (x: number) => Math.round(x * 1e4) / 1e4;

/** Reporte legible en español. */
export function formatearReporte(r: ReporteBanco): string {
  const marca: Record<EstadoRegla, string> = { ok: '✔', error: '✘', aviso: '⚠', info: 'ℹ' };
  const lineas = [
    `Banco ${r.version ?? '(sin versión)'}${r.parcial ? ' — modo parcial: las reglas de nivel banco son avisos' : ''}`,
    `${r.estadisticas.escenarios} escenarios, ${r.estadisticas.nodos} nodos (${r.estadisticas.nodosLenteFija} de lente fija), ` +
      `${r.estadisticas.sesionesFactibles} sesiones factibles contadas, P95 ${r.estadisticas.p95Segundos === null ? '—' : min(r.estadisticas.p95Segundos)}` +
      `${r.estadisticas.p95Estimado ? ' (estimado)' : ''}, exposición máx. ${r.estadisticas.exposicionMaxSobreMedia ?? '—'}× la media`,
    `Formatos: ${Object.entries(r.estadisticas.formatos).map(([t, k]) => `${t} ${k}`).join(', ')}`,
    '',
  ];
  for (const regla of r.reglas) {
    const n = regla.id === 'EXP' ? 'Exposición' : `Regla ${regla.id.slice(1)}`;
    lineas.push(`${marca[regla.estado]} ${n}: ${regla.titulo}`);
    if (regla.id === 'R10' && regla.mensajes.length === 0) lineas.push('    (ninguno)');
    for (const m of regla.mensajes) lineas.push(`    - ${m}`);
  }
  const errores = r.reglas.filter((x) => x.estado === 'error').length;
  const avisos = r.reglas.filter((x) => x.estado === 'aviso').length;
  lineas.push('', r.ok ? `RESULTADO: el banco pasa (${avisos} avisos).` : `RESULTADO: el banco NO pasa (${errores} reglas con errores, ${avisos} avisos).`);
  return lineas.join('\n');
}
