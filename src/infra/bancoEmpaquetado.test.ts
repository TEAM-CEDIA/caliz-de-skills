import { describe, expect, it } from 'vitest';
import { banco, crearSesionEmpaquetada, escenariosCrudos, exposicion } from './bancoEmpaquetado';
import { ErrorBlueprint } from '../domain/seleccion';
import { resultadosEmpaquetados } from './resultadosEmpaquetados';

describe('banco empaquetado', () => {
  it('carga bank/meta.json y bank/escenarios/*.json validados y ordenados', () => {
    expect(banco.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(banco.escenarios.length).toBe(escenariosCrudos().length);
    expect(banco.escenarios.length).toBeGreaterThanOrEqual(3);
    const ids = banco.escenarios.map((e) => e.id);
    expect([...ids].sort()).toEqual(ids);
    expect(typeof exposicion).toBe('object');
  });

  it('crearSesionEmpaquetada funciona o explica que el banco aún no cumple el blueprint', () => {
    try {
      const plan = crearSesionEmpaquetada(1);
      expect(plan.pruebas).toHaveLength(3);
    } catch (e) {
      expect(e).toBeInstanceOf(ErrorBlueprint);
    }
  });

  it('los resultados empaquetados se leen como lista plana', () => {
    expect(Array.isArray(resultadosEmpaquetados())).toBe(true);
  });
});
