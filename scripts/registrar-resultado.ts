/**
 * Registra en `resultados/` el resultado que alguien envió con el issue form
 * `.github/ISSUE_TEMPLATE/resultado.yml` (spec §7, fuente 3). Lo ejecuta el workflow
 * `.github/workflows/registrar-resultado.yml`:
 *
 *   CUERPO_ISSUE="$cuerpo" node --import tsx scripts/registrar-resultado.ts \
 *     --estado <archivo.json> --mensaje <archivo.md> [--banco <dir>] [--resultados <dir>]
 *
 * El cuerpo del issue NO es de confianza: solo se lee el bloque de código JSON, se valida
 * con Zod, se comprueba contra el banco y SE RE-PUNTÚA con `normalizarResultado` (los
 * puntajes que traiga se ignoran). El nombre del archivo se arma solo con valores ya
 * validados. Escribe en `--estado` `{ estado, archivo? }` y en `--mensaje` el comentario
 * (Markdown) para el issue. Sale con 0 si el envío se resolvió (aceptado, duplicado o
 * rechazado) y con 2 ante un error interno.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { construirBanco } from '../src/domain/banco';
import type { Banco } from '../src/domain/bank.schema';
import { personaId } from '../src/domain/identidad';
import { normalizarResultado } from '../src/domain/resultado.schema';
import type { ResultadoSesion } from '../src/domain/tipos';
import { elementosDelPaquete } from '../src/infra/repositorios';
import { leerBanco } from './validar-banco';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** GitHub corta los cuerpos de issue en 65 536 caracteres; más que eso no es un envío. */
export const LARGO_MAXIMO_CUERPO = 65_536;
const LARGO_MAXIMO_MOTIVO = 1_500;
export const PATRON_ARCHIVO = /^\d{4}-\d{2}-\d{2}-[0-9a-f]{12}-\d{10,16}\.json$/;

export type Extraccion = { ok: true; dato: unknown } | { ok: false; motivo: string };

/**
 * Saca el JSON del primer bloque de código (``` o ~~~, con o sin `json`) del cuerpo.
 * El issue form con `render: json` deja el campo así.
 */
export function extraerJson(cuerpo: string): Extraccion {
  if (cuerpo.length > LARGO_MAXIMO_CUERPO) return { ok: false, motivo: 'el cuerpo del issue es demasiado largo' };
  const bloque = /^ {0,3}(`{3,}|~{3,})[ \t]*(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n {0,3}\1[ \t]*$/im.exec(cuerpo);
  const texto = bloque?.[2]?.trim();
  if (!texto) return { ok: false, motivo: 'no encontré el bloque de código con el JSON del resultado' };
  try {
    return { ok: true, dato: JSON.parse(texto) as unknown };
  } catch {
    return { ok: false, motivo: 'el bloque de código no es JSON válido' };
  }
}

/** Clave de duplicado (como `claveResultado`), leída en crudo de un JSON ya guardado. */
function claveCruda(dato: unknown): string | undefined {
  if (typeof dato !== 'object' || dato === null) return undefined;
  const { persona, terminado_en } = dato as { persona?: { id?: unknown }; terminado_en?: unknown };
  return typeof persona?.id === 'string' && typeof terminado_en === 'string' ? `${persona.id}|${terminado_en}` : undefined;
}

export interface Guardado {
  archivo: string;
  dato: unknown;
}

/** Lee los `resultados/*.json` existentes (un resultado, un arreglo o `{ resultados }`). */
export function leerGuardados(dir: string): Guardado[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((archivo) => {
      try {
        const json = JSON.parse(readFileSync(join(dir, archivo), 'utf8')) as unknown;
        return elementosDelPaquete(json).map((dato) => ({ archivo, dato }));
      } catch {
        return [];
      }
    });
}

/** `<yyyy-mm-dd>-<12 hex del id>-<epoch ms>.json`, solo con valores validados. */
export function nombreArchivoResultado(r: ResultadoSesion): string | undefined {
  const ms = Date.parse(r.terminado_en);
  if (!Number.isSafeInteger(ms) || ms <= 0) return undefined;
  const nombre = `${new Date(ms).toISOString().slice(0, 10)}-${r.persona.id.slice(0, 12)}-${ms}.json`;
  return PATRON_ARCHIVO.test(nombre) ? nombre : undefined;
}

export type Evaluacion =
  | { estado: 'aceptado'; archivo: string; resultado: ResultadoSesion }
  | { estado: 'duplicado'; archivo: string }
  | { estado: 'rechazado'; motivo: string };

/** Decide qué hacer con un cuerpo de issue, sin tocar el disco. */
export async function evaluarEnvio(banco: Banco, cuerpo: string, guardados: readonly Guardado[]): Promise<Evaluacion> {
  const extraido = extraerJson(cuerpo);
  if (!extraido.ok) return { estado: 'rechazado', motivo: extraido.motivo };
  const n = normalizarResultado(banco, extraido.dato);
  if (!n.ok) return { estado: 'rechazado', motivo: n.motivo };
  const r = n.resultado;
  if (r.respuestas.length === 0) return { estado: 'rechazado', motivo: 'el resultado no tiene respuestas' };
  if ((await personaId(r.persona.nombre)) !== r.persona.id) {
    return { estado: 'rechazado', motivo: 'persona.id no corresponde al nombre (debe ser el SHA-256 del nombre normalizado)' };
  }
  const archivo = nombreArchivoResultado(r);
  if (!archivo) return { estado: 'rechazado', motivo: 'terminado_en está fuera de rango' };
  const clave = `${r.persona.id}|${r.terminado_en}`;
  const previo = guardados.find((g) => g.archivo === archivo || claveCruda(g.dato) === clave);
  if (previo) return { estado: 'duplicado', archivo: previo.archivo };
  return { estado: 'aceptado', archivo, resultado: r };
}

/** El motivo viene en parte del envío: se acota y se muestra en un bloque de código. */
function motivoSeguro(motivo: string): string {
  const limpio = motivo.replace(/[`~]/g, "'").replace(/\r/g, '');
  return limpio.length > LARGO_MAXIMO_MOTIVO ? `${limpio.slice(0, LARGO_MAXIMO_MOTIVO)}…` : limpio;
}

export function mensajeIssue(e: Evaluacion): string {
  switch (e.estado) {
    case 'aceptado':
      return [
        `Listo: tu resultado quedó guardado en \`resultados/${e.archivo}\`.`,
        '',
        'El sitio se está volviendo a publicar; en unos minutos aparecerá en la vista de equipo del Cáliz. Cierro este issue.',
      ].join('\n');
    case 'duplicado':
      return [
        `Este resultado ya estaba guardado en \`resultados/${e.archivo}\`, así que no hace falta enviarlo otra vez.`,
        '',
        'Cierro este issue.',
      ].join('\n');
    case 'rechazado':
      return [
        'No pude guardar este resultado. Motivo:',
        '',
        '~~~text',
        motivoSeguro(e.motivo),
        '~~~',
        '',
        'Revisa que el cuerpo del issue tenga el JSON tal como lo dejó el Cáliz, dentro de un bloque de código. ' +
          'Si editas el issue para corregirlo, se vuelve a revisar solo; si no colaboras en el repo, alguien del equipo ' +
          'tendrá que volver a poner la etiqueta `aprobado`.',
      ].join('\n');
  }
}

export interface ArgumentosRegistro {
  estado: string;
  mensaje: string;
  banco: string;
  resultados: string;
}

export function leerArgumentos(argv: readonly string[]): ArgumentosRegistro {
  const valor = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const estado = valor('--estado');
  const mensaje = valor('--mensaje');
  if (!estado || !mensaje) throw new Error('faltan --estado y --mensaje');
  return {
    estado: resolve(estado),
    mensaje: resolve(mensaje),
    banco: resolve(valor('--banco') ?? join(raiz, 'bank')),
    resultados: resolve(valor('--resultados') ?? join(raiz, 'resultados')),
  };
}

/** Evalúa el envío, escribe el resultado (si se acepta), el estado y el mensaje. */
export async function ejecutar(args: ArgumentosRegistro, cuerpo: string): Promise<Evaluacion> {
  const { meta, entradas } = leerBanco(args.banco);
  const banco = construirBanco(
    meta,
    entradas.map((e) => e.datos),
  );
  const evaluacion = await evaluarEnvio(banco, cuerpo, leerGuardados(args.resultados));
  if (evaluacion.estado === 'aceptado') {
    mkdirSync(args.resultados, { recursive: true });
    // 'wx': nunca pisa un archivo existente.
    writeFileSync(join(args.resultados, evaluacion.archivo), `${JSON.stringify(evaluacion.resultado, null, 2)}\n`, { flag: 'wx' });
  }
  const estado = evaluacion.estado === 'rechazado' ? { estado: 'rechazado' } : { estado: evaluacion.estado, archivo: evaluacion.archivo };
  writeFileSync(args.estado, `${JSON.stringify(estado)}\n`);
  writeFileSync(args.mensaje, `${mensajeIssue(evaluacion)}\n`);
  return evaluacion;
}

const esPrincipal = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  try {
    const e = await ejecutar(leerArgumentos(process.argv.slice(2)), process.env.CUERPO_ISSUE ?? '');
    process.stdout.write(`${e.estado}${e.estado === 'rechazado' ? `: ${e.motivo}` : `: ${e.archivo}`}\n`);
  } catch (e) {
    process.stderr.write(`Error: ${(e as Error).message}\n`);
    process.exitCode = 2;
  }
}
