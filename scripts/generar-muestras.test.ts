import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { generarMuestras, leerEscenarios, RUTA_MUESTRAS } from './generar-muestras';

describe('generar-muestras', () => {
  const md = generarMuestras(leerEscenarios());

  it('incluye cada escenario, cada nodo y las claves de los tipos nuevos', () => {
    for (const e of leerEscenarios()) {
      expect(md).toContain(`. ${e.titulo}`);
      for (const n of e.nodos) expect(md).toContain(`### \`${n.id}\``);
    }
    expect(md).toMatch(/\*\*Destinos \(columna derecha\):\*\*/);
    expect(md).toMatch(/\*\*Flujo:\*\* .*\[hueco 1\]/);
    expect(md).toMatch(/\*\*Pieza:\*\*/);
    expect(md).toContain('— (distractor)');
  });

  it('docs/03-muestras.md está al día (ejecuta npm run bank:muestras si falla)', () => {
    expect(readFileSync(RUTA_MUESTRAS, 'utf8')).toBe(md);
  });
});
