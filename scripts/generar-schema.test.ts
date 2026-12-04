import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generarSchema } from './generar-schema';

describe('generar-schema', () => {
  const schema = generarSchema();

  it('produce un JSON Schema 2020-12 del banco con $defs.escenario y documenta sus límites', () => {
    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(schema.type).toBe('object');
    expect(schema.$comment).toMatch(/refine/);
    expect((schema.$defs as Record<string, unknown>).escenario).toMatchObject({ type: 'object' });
    const texto = JSON.stringify(schema);
    expect(texto).toContain('"propertyNames"'); // partialRecord de pesos
    expect(texto).toContain('eleccion_unica');
  });

  it('bank/schema.json está al día (ejecuta npm run bank:schema si falla)', () => {
    const archivo = JSON.parse(readFileSync(resolve(import.meta.dirname, '..', 'bank', 'schema.json'), 'utf8')) as unknown;
    expect(archivo).toEqual(JSON.parse(JSON.stringify(schema)));
  });
});
