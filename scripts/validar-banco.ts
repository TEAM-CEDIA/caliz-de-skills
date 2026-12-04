/**
 * Valida el banco de escenarios (spec §3) y sale con código ≠ 0 si falla alguna regla.
 *
 *   npm run bank:validate                              → todas las reglas son obligatorias
 *   npm run bank:validate -- --parcial                 → reglas de nivel banco (5, 6, 8, 9, exposición) como avisos
 *   npm run bank:validate -- --actualizar-exposicion   → regenera bank/exposure.json por simulación
 *   npm run bank:validate -- --dir <carpeta>           → valida otra carpeta con meta.json y escenarios/*.json
 *   npm run bank:validate -- --sesiones <N>            → sesiones simuladas (por defecto 2000)
 */
import { readdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatearReporte, validarBanco, type EntradaEscenario, type OpcionesValidacion } from '../src/domain/validador';
import type { ArchivoExposicion } from '../src/domain/banco';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface ArgumentosCli {
  dir: string;
  parcial: boolean;
  actualizarExposicion: boolean;
  sesiones: number;
}

export function leerArgumentos(argv: readonly string[]): ArgumentosCli {
  const valor = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const sesiones = Number(valor('--sesiones') ?? 2000);
  if (!Number.isInteger(sesiones) || sesiones <= 0) throw new Error('--sesiones debe ser un entero positivo');
  return {
    dir: resolve(valor('--dir') ?? join(raiz, 'bank')),
    parcial: argv.includes('--parcial'),
    actualizarExposicion: argv.includes('--actualizar-exposicion'),
    sesiones,
  };
}

function leerJson(ruta: string): unknown {
  return JSON.parse(readFileSync(ruta, 'utf8')) as unknown;
}

export function leerBanco(dir: string): { meta: unknown; entradas: EntradaEscenario[]; exposicion: unknown } {
  const carpeta = join(dir, 'escenarios');
  const archivos = existsSync(carpeta) ? readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort() : [];
  const entradas = archivos.map((f): EntradaEscenario => {
    try {
      return { origen: `escenarios/${f}`, datos: leerJson(join(carpeta, f)) };
    } catch (e) {
      return { origen: `escenarios/${f}`, datos: { json_invalido: (e as Error).message } };
    }
  });
  const rutaMeta = join(dir, 'meta.json');
  const rutaExp = join(dir, 'exposure.json');
  return {
    meta: existsSync(rutaMeta) ? leerJson(rutaMeta) : undefined,
    entradas,
    exposicion: existsSync(rutaExp) ? leerJson(rutaExp) : undefined,
  };
}

export function ejecutar(argv: readonly string[], escribir: (t: string) => void = (t) => process.stdout.write(`${t}\n`)): number {
  const args = leerArgumentos(argv);
  const { meta, entradas, exposicion } = leerBanco(args.dir);
  const opciones: OpcionesValidacion = { parcial: args.parcial, sesionesSimuladas: args.sesiones };
  let exp = exposicion;

  if (args.actualizarExposicion) {
    // Simulación «neutral» (sin pesos previos): con pesos estáticos, iterar la simulación
    // hace oscilar la exposición (el menos usado pasa a ser el más usado).
    const version = (meta as { version?: unknown } | undefined)?.version;
    const r = validarBanco(meta, entradas, { ...opciones, parcial: true, exposicion: undefined });
    const ids = entradas
      .map((e) => (e.datos as { id?: unknown }).id)
      .filter((id): id is string => typeof id === 'string')
      .sort();
    const archivo: ArchivoExposicion = {
      $comment:
        'Pesos de exposición estáticos (spec §4.2): fracción de sesiones simuladas, sin pesos previos, en que aparece cada escenario. ' +
        'Desempate «menos usado» de crearSesion (por tramos de 0,5× la media). Generado con npm run bank:validate -- --actualizar-exposicion; no editar a mano.',
      banco_version: typeof version === 'string' ? version : '0.0.0',
      sesiones: r.sesionesSimuladas,
      exposicion: r.exposicionSimulada ?? Object.fromEntries(ids.map((id) => [id, 0])),
    };
    writeFileSync(join(args.dir, 'exposure.json'), `${JSON.stringify(archivo, null, 2)}\n`);
    escribir(`bank/exposure.json actualizado (${archivo.sesiones} sesiones simuladas).`);
    exp = archivo;
  }

  const reporte = validarBanco(meta, entradas, { ...opciones, exposicion: exp });
  escribir(formatearReporte(reporte));
  return reporte.ok ? 0 : 1;
}

const esPrincipal = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  try {
    process.exitCode = ejecutar(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`Error: ${(e as Error).message}\n`);
    process.exitCode = 2;
  }
}
