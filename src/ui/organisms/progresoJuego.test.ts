import { describe, expect, it } from 'vitest';
import { BancoSchema } from '../../domain/bank.schema';
import type { PlanSesion } from '../../domain/tipos';
import desercion from '../../../bank/escenarios/desercion-94.json';
import expecto from '../../../bank/escenarios/expecto-rollback.json';
import oraculo from '../../../bank/escenarios/oraculo-convocatorias.json';
import { longitudCamino, totalDecisiones } from './progresoJuego';

const banco = BancoSchema.parse({ version: '0.1.0', escenarios: [desercion, expecto, oraculo] });

describe('progreso del juego', () => {
  it('mide el camino de cada escenario', () => {
    expect(banco.escenarios.map(longitudCamino)).toEqual([3, 3, 3]);
  });

  it('suma las decisiones del plan', () => {
    const plan: PlanSesion = {
      semilla: 1,
      banco_version: '0.1.0',
      pruebas: [{ escenarios: ['oraculo-convocatorias'] }, { escenarios: ['expecto-rollback'] }, { escenarios: ['desercion-94'] }],
    };
    expect(totalDecisiones(banco, plan)).toBe(9);
  });
});
