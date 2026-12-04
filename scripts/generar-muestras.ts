/**
 * Genera docs/03-muestras.md, la vista legible del banco de muestra, desde bank/escenarios/*.json:
 * `npm run bank:muestras`. Un test comprueba que el archivo está al día.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EscenarioSchema, NOMBRE_COMPETENCIA, huecosDe, lente, type Escenario, type Nodo, type Opcion } from '../src/domain/bank.schema';
import { esNodoDeLente, ramificaPorOpcion } from '../src/domain/caminos';
import { contarPalabras } from '../src/domain/duracion';
import { NIVELES } from '../src/domain/niveles';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const RUTA_MUESTRAS = join(raiz, 'docs', '03-muestras.md');

/** Orden de presentación de las muestras; los demás escenarios van después, por id. */
const ORDEN = ['oraculo-convocatorias', 'expecto-rollback', 'desercion-94'];

const ETIQUETA: Record<Nodo['tipo_interaccion'], (n: Nodo) => string> = {
  eleccion_unica: () => 'Elección única (cartas grandes)',
  elegir_k: (n) => `Elige ${n.k ?? 2}`,
  ordenar: () => 'Ordenar (arrastrar o con teclado)',
  secuenciar: () => 'Secuencia en una línea de tiempo',
  presupuesto: (n) => `Reparto de ${n.presupuesto ?? 10} puntos (sliders)`,
  zona: () => 'Zona en un diagrama',
  mejor_peor: () => 'Mejor y peor',
  conectar: () => 'Conectar (dos columnas)',
  armar: () => 'Armar el flujo (piezas en huecos)',
  insertar: () => 'Insertar una pieza en el flujo',
};

/** Escapa lo que rompería una celda de tabla Markdown. */
const celda = (t: string) => t.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function lenteNivel(o: Opcion): string {
  const l = lente(o);
  const secundarias = Object.entries(o.pesos)
    .filter(([c, w]) => c !== l && w > 0)
    .map(([c, w]) => `+${NOMBRE_COMPETENCIA[c as keyof typeof NOMBRE_COMPETENCIA]} ${w}`);
  const base = `${NOMBRE_COMPETENCIA[l]} · L${o.nivel} ${NIVELES[o.nivel].nombre}`;
  return secundarias.length ? `${base} (${secundarias.join(', ')})` : base;
}

function lenteDelNodo(n: Nodo): string {
  const o = n.opciones[0] as Opcion;
  const l = lente(o);
  const secundarias = Object.entries(o.pesos)
    .filter(([c, w]) => c !== l && w > 0)
    .map(([c, w]) => `${NOMBRE_COMPETENCIA[c as keyof typeof NOMBRE_COMPETENCIA]} ${w}`);
  return `${NOMBRE_COMPETENCIA[l]}${secundarias.length ? ` (+${secundarias.join(', ')})` : ''}`;
}

const destinoDe = (n: Nodo, o: Opcion) => (ramificaPorOpcion(n) ? (o.siguiente_nodo ?? n.siguiente_nodo) : n.siguiente_nodo);
const vaA = (id: string | undefined) => (id ? `\`${id}\`` : '`fin`');

function justificaciones(n: Nodo): string[] {
  return [
    '<details><summary>Justificaciones expertas</summary>',
    '',
    ...n.opciones.map((o) => `- **${o.texto}** ${o.justificacion}`),
    '',
    '</details>',
  ];
}

function tablaOpciones(n: Nodo): string[] {
  return [
    '| Opción | Lente · nivel | Feedback (lo ve la persona) | Va a |',
    '|---|---|---|---|',
    ...n.opciones.map((o) => `| ${celda(o.texto)} | ${lenteNivel(o)} | ${celda(o.feedback)} | ${vaA(destinoDe(n, o))} |`),
  ];
}

function nodoMd(n: Nodo): string[] {
  const l: string[] = [`### \`${n.id}\` — ${ETIQUETA[n.tipo_interaccion](n)}`, '', `**${n.enunciado}**`, ''];
  const porId = new Map(n.opciones.map((o) => [o.id, o]));
  switch (n.tipo_interaccion) {
    case 'conectar': {
      const destinos = new Map((n.destinos ?? []).map((d) => [d.id, d.etiqueta]));
      l.push(
        `Lente fija: ${lenteDelNodo(n)}. Nivel = 1 + 4·a, con a = fracción de piezas unidas como en la clave. El feedback es una línea neutra común.`,
        '',
        `**Destinos (columna derecha):** ${[...destinos.values()].join(' · ')}`,
        '',
        '| Pieza (columna izquierda) | Destino en la clave | Centralidad | Va a |',
        '|---|---|---|---|',
        ...n.opciones.map(
          (o) => `| ${celda(o.texto)} | ${celda(destinos.get(n.clave_conexion?.[o.id] ?? '') ?? '—')} | L${o.nivel} | ${vaA(n.siguiente_nodo)} |`,
        ),
      );
      break;
    }
    case 'armar': {
      const huecos = huecosDe(n);
      const numero = new Map(huecos.map((h, i) => [h.id, i + 1]));
      const enHueco = new Map(huecos.map((h) => [h.clave, h.id]));
      const flujo = (n.flujo ?? []).map((p) => (p.clave ? `[hueco ${numero.get(p.id)}]` : (p.etiqueta ?? ''))).join(' → ');
      l.push(
        `Lente fija: ${lenteDelNodo(n)}. Por hueco: 1 si la pieza es la de la clave, 0,5 si es de la clave pero de otro hueco, 0 si es un distractor; nivel = 1 + 4·promedio. El feedback es una línea neutra común.`,
        '',
        `**Flujo:** ${flujo}`,
        '',
        '| Pieza (bandeja) | Hueco en la clave | Centralidad | Va a |',
        '|---|---|---|---|',
        ...n.opciones.map((o) => {
          const h = enHueco.get(o.id);
          return `| ${celda(o.texto)} | ${h ? `hueco ${numero.get(h)}` : '— (distractor)'} | L${o.nivel} | ${vaA(n.siguiente_nodo)} |`;
        }),
      );
      break;
    }
    case 'insertar': {
      const flujo = (n.flujo ?? []).map((p) => `${p.etiqueta ?? ''}${p.opcion_id ? ' → ＋' : ''}`).join(' → ');
      l.push(`**Pieza:** ${n.pieza ?? ''}`, '', `**Flujo (cada ＋ es una opción):** ${flujo}`, '', ...tablaOpciones(n));
      break;
    }
    case 'ordenar':
    case 'secuenciar': {
      const clave =
        n.clave_orden ??
        [...n.opciones]
          .map((o, i) => ({ o, i }))
          .sort((a, b) => b.o.nivel - a.o.nivel || a.i - b.i)
          .map(({ o }) => o.id);
      l.push(
        ...tablaOpciones(n),
        '',
        `**Orden clave${n.clave_orden ? '' : ' (nivel descendente)'}:** ${clave.map((id) => porId.get(id)?.texto ?? id).join(' → ')}`,
      );
      break;
    }
    default:
      l.push(...tablaOpciones(n));
  }
  l.push('', ...justificaciones(n), '');
  return l;
}

function escenarioMd(e: Escenario, i: number): string[] {
  const [principal, ...resto] = e.competencias_objetivo;
  const competencias = [`${NOMBRE_COMPETENCIA[principal as keyof typeof NOMBRE_COMPETENCIA]} (principal)`, ...resto.map((c) => NOMBRE_COMPETENCIA[c])];
  const l = [
    `## ${i + 1}. ${e.titulo}`,
    '',
    `*Contexto: ${e.contexto} · ${competencias.join(' · ')} · narrativa de ${contarPalabras(e.narrativa)} palabras*`,
    '',
    `> ${e.narrativa}`,
    '',
  ];
  if (e.glosario?.length) l.push(`**Tooltips:** ${e.glosario.map((g) => `*${g.termino}*: ${g.definicion}`).join(' · ')}`, '');
  for (const n of e.nodos) l.push(...nodoMd(n));
  return l;
}

export function generarMuestras(escenarios: readonly Escenario[]): string {
  const orden = [...escenarios].sort((a, b) => {
    const ia = ORDEN.indexOf(a.id);
    const ib = ORDEN.indexOf(b.id);
    return (ia < 0 ? ORDEN.length : ia) - (ib < 0 ? ORDEN.length : ib) || a.id.localeCompare(b.id);
  });
  const resumen = orden.map(
    (e) =>
      `| ${e.titulo} | ${e.nodos.map((n) => `\`${n.tipo_interaccion}\``).join(', ')} | ${e.nodos.filter((n) => !esNodoDeLente(n)).length} de ${e.nodos.length} |`,
  );
  const lineas = [
    '# Fase 3a — escenarios de muestra',
    '',
    '> Generado con `npm run bank:muestras` desde `bank/escenarios/*.json`; no editar a mano.',
    '',
    'Sirven para validar **tono, dificultad y carga de lectura** antes de escribir el banco completo (≥ 24 escenarios, ≥ 70 nodos). Siguen la [guía de redacción](05-guia-redaccion.md): narrativa de 50 palabras o menos en 3 oraciones o menos, enunciados de 15 palabras o menos y opciones de 12 palabras o menos, en español llano con los términos técnicos en inglés.',
    '',
    'Cómo leerlo: la persona solo ve narrativa, enunciado, opciones (o piezas y destinos) y, tras responder, el *feedback*. La **lente**, el **nivel**, la **clave** y la **justificación** son internos. Todos los escenarios están marcados `requiere_validacion_experto`.',
    '',
    '| Escenario | Formatos (en orden de nodos) | Nodos de lente fija |',
    '|---|---|---|',
    ...resumen,
    '',
  ];
  orden.forEach((e, i) => lineas.push(...escenarioMd(e, i)));
  return `${lineas.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export function leerEscenarios(dir = join(raiz, 'bank', 'escenarios')): Escenario[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => EscenarioSchema.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(RUTA_MUESTRAS, generarMuestras(leerEscenarios()));
  process.stdout.write(`Escrito ${RUTA_MUESTRAS}\n`);
}
