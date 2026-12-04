import { describe, expect, it } from 'vitest';
import { COMPETENCIAS } from '../../domain/bank.schema';
import { RESULTADOS_DEMO, VALENTINA, VALENTINA_ANTERIOR } from '../demos/fixturesResultado';
import { ordenarEquipo } from '../pages/EquipoPage';
import { contarNiveles } from './AgregadoNiveles';
import { construirModeloTarjeta } from './modeloTarjeta';

describe('vista de equipo', () => {
  it('se queda con el último resultado por persona y ordena por nombre', () => {
    const equipo = ordenarEquipo([VALENTINA_ANTERIOR, ...RESULTADOS_DEMO]);
    expect(equipo.map((r) => r.persona.nombre)).toEqual([
      'Bruno',
      'Inés',
      'María José de los Ángeles Peñafiel Ordóñez',
      'Ñeque',
      'Tomás',
      'Valentina',
    ]);
    expect(equipo.find((r) => r.persona.id === VALENTINA.persona.id)).toBe(VALENTINA);
  });

  it('el agregado cuenta a cada persona una vez por competencia', () => {
    const conteo = contarNiveles(RESULTADOS_DEMO);
    for (const c of COMPETENCIAS) {
      expect(Object.values(conteo[c]).reduce((s, n) => s + n, 0)).toBe(RESULTADOS_DEMO.length);
    }
  });

  it('la carta nunca muestra «nivel bajo» y nombra bandas de dos niveles', () => {
    const m = construirModeloTarjeta(VALENTINA);
    expect(JSON.stringify(m)).not.toMatch(/nivel bajo/i);
    expect(m.filas.find((f) => f.competencia === 'ai')?.bandaTexto).toBe('Llama Azul – Fénix');
    expect(m.casa.nombre).toBe('AI Engineering');
    expect(m.fortalezas.map((f) => f.competencia)).toEqual(['ai', 'research']);
  });
});
