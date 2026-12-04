/**
 * Genera bank/schema.json desde el esquema Zod del banco (spec §3): `npm run bank:schema`.
 *
 * Zod 4.6 (`z.toJSONSchema`) y sus límites, documentados también en el `$comment` del archivo:
 * - Se usa `io: 'input'`: describe el JSON que se escribe a mano (p. ej. `flechas` es opcional
 *   porque tiene valor por defecto).
 * - `.refine()` y `.superRefine()` NO se representan: se omiten en silencio. Quedan fuera
 *   «exactamente un peso vale 1», «secundarios ≤ 0,5», pesos solo en competencias_objetivo,
 *   ids únicos, destinos de siguiente_nodo, clave_orden como permutación, k < opciones,
 *   cajas de zona, pesos idénticos en los tipos con clave (ordenar, secuenciar, conectar,
 *   armar) y la coherencia de destinos, clave_conexion, flujo y pieza (conectar, armar, insertar).
 * - `.trim()` tampoco: un texto de solo espacios pasa `minLength: 1`.
 * - `z.partialRecord(enum, …)` se traduce a `propertyNames` con el enum, sin `required`.
 * Por eso el JSON Schema sirve para autocompletar y validar la forma en el editor; la
 * fuente de verdad es `npm run bank:validate`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { BancoSchema, EscenarioSchema } from '../src/domain/bank.schema';

export const COMENTARIO =
  'Generado con npm run bank:schema desde src/domain/bank.schema.ts (Zod 4, io: input); no editar a mano. ' +
  'Límites: las reglas .refine/.superRefine no se representan (un peso = 1 y el resto ≤ 0,5; pesos solo en ' +
  'competencias_objetivo; ids únicos; siguiente_nodo existente; clave_orden permutación; k < opciones; cajas de zona; ' +
  'pesos idénticos en ordenar/secuenciar/conectar/armar; destinos, clave_conexion, flujo y pieza coherentes), ni .trim(). ' +
  'La validación completa es npm run bank:validate.';

export function generarSchema(): Record<string, unknown> {
  const banco = z.toJSONSchema(BancoSchema, { io: 'input', unrepresentable: 'any' });
  // Cada archivo de bank/escenarios/*.json es un Escenario: se expone en $defs para usarlo con
  // "$schema": "../schema.json#/$defs/escenario" o en la configuración del editor.
  const escenario = z.toJSONSchema(EscenarioSchema, { io: 'input', unrepresentable: 'any' });
  delete escenario.$schema;
  return {
    $schema: banco.$schema,
    title: 'Banco de escenarios de El Cáliz de Skills',
    $comment: COMENTARIO,
    ...Object.fromEntries(Object.entries(banco).filter(([k]) => k !== '$schema')),
    $defs: { escenario },
  };
}

const esPrincipal = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const ruta = join(dirname(fileURLToPath(import.meta.url)), '..', 'bank', 'schema.json');
  writeFileSync(ruta, `${JSON.stringify(generarSchema(), null, 2)}\n`);
  process.stdout.write(`Escrito ${ruta}\n`);
}
