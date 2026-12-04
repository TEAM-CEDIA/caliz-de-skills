import { describe, expect, it } from 'vitest';
import { entradasSinteticas } from './__fixtures__/bancoSintetico';
import { bancosRotos } from './__fixtures__/bancosRotos';
import { formatearReporte, terminosDeJuicio, validarBanco, type IdRegla, type ReporteBanco } from './validador';

const estado = (r: ReporteBanco, id: IdRegla) => r.reglas.find((x) => x.id === id)?.estado;
const SESIONES = 300;

describe('validador: el banco sintético cumple todas las reglas', () => {
  it('pasa sin errores ni avisos (con su exposure.json al día)', () => {
    const { meta, entradas } = entradasSinteticas();
    const neutral = validarBanco(meta, entradas, { sesionesSimuladas: 2000 });
    const exposicion = { banco_version: '9.0.0', sesiones: neutral.sesionesSimuladas, exposicion: neutral.exposicionSimulada };
    const r = validarBanco(meta, entradas, { sesionesSimuladas: 2000, exposicion });
    expect(r.reglas.filter((x) => x.estado !== 'ok' && x.id !== 'R10'), formatearReporte(r)).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.estadisticas.escenarios).toBeGreaterThanOrEqual(28);
    expect(Object.values(r.estadisticas.formatos).every((k) => k >= 3)).toBe(true);
    expect(r.estadisticas.sesionesFactibles).toBeGreaterThanOrEqual(500);
    expect(r.estadisticas.p95Segundos).toBeLessThanOrEqual(630);
    expect(r.estadisticas.exposicionMaxSobreMedia).toBeLessThanOrEqual(2);
    // Regla 10: lista los ítems marcados.
    expect(estado(r, 'R10')).toBe('info');
    expect(r.expertos).toContain('sintetico-00');
  }, 60_000);
});

describe('CA1: cada banco roto falla su regla', () => {
  for (const b of bancosRotos()) {
    it(`${b.nombre} → ${b.regla}`, () => {
      const entradas = b.escenarios.map((datos, i) => ({ origen: `escenarios/${i}.json`, datos }));
      const r = validarBanco(b.meta, entradas, { sesionesSimuladas: SESIONES });
      expect(estado(r, b.regla), formatearReporte(r)).toBe('error');
      expect(r.ok).toBe(false);
      if (['R5', 'R6', 'R8', 'R9'].includes(b.regla)) {
        // Con --parcial, las reglas de nivel banco son avisos.
        const p = validarBanco(b.meta, entradas, { sesionesSimuladas: SESIONES, parcial: true });
        expect(estado(p, b.regla)).toBe('aviso');
      }
    });
  }

  it('exposure.json ausente o desactualizado falla la regla de exposición', () => {
    const { meta, entradas } = entradasSinteticas();
    const sin = validarBanco(meta, entradas, { sesionesSimuladas: SESIONES });
    expect(estado(sin, 'EXP')).toBe('error');
    const viejo = validarBanco(meta, entradas, {
      sesionesSimuladas: SESIONES,
      exposicion: { banco_version: '0.0.1', sesiones: 1, exposicion: {} },
    });
    expect(estado(viejo, 'EXP')).toBe('error');
    expect(viejo.reglas.find((x) => x.id === 'EXP')?.mensajes.join()).toMatch(/desactualizado/);
  });

  it('un JSON que no es escenario falla la regla 1 sin romper el resto', () => {
    const { meta, entradas } = entradasSinteticas();
    const r = validarBanco(meta, [...entradas, { origen: 'escenarios/x.json', datos: { hola: 1 } }], { sesionesSimuladas: SESIONES });
    expect(estado(r, 'R1')).toBe('error');
    expect(estado(r, 'R5')).toBe('ok');
  });
});

describe('términos de juicio (regla 7)', () => {
  it('detecta palabras completas sin distinguir mayúsculas ni tildes', () => {
    expect(terminosDeJuicio('Muy BIEN   hecho')).toEqual(['bien hecho']);
    expect(terminosDeJuicio('Fue un error.')).toEqual(['error']);
    expect(terminosDeJuicio('opcion OPTIMA')).toEqual(['óptima']);
    expect(terminosDeJuicio('¡La mejor opción!')).toEqual(['la mejor opción']);
    expect(terminosDeJuicio('¿Mal? no.')).toEqual(['mal']);
  });

  it('no marca palabras que solo contienen el término', () => {
    expect(terminosDeJuicio('Los errores enseñan; malabares; aciertos; perfectamente; malta')).toEqual([]);
    expect(terminosDeJuicio('Riddikulus al número bonito')).toEqual([]);
  });
});
