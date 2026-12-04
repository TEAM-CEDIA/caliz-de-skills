/**
 * Banco empaquetado en el build: `bank/meta.json`, `bank/escenarios/*.json` y
 * `bank/exposure.json`, leídos por Vite y validados con el dominio. Si el banco no cumple
 * el esquema, la carga lanza `ErrorBanco` (CI lo impide con `npm run bank:validate`).
 */
import meta from '../../bank/meta.json';
import exposicionJson from '../../bank/exposure.json';
import { construirBanco, leerExposicion, type Exposicion } from '../domain/banco';
import type { Banco } from '../domain/bank.schema';
import { crearSesion, replanificarPrueba3 } from '../domain/seleccion';
import type { PlanSesion, Respuesta } from '../domain/tipos';

const modulos = import.meta.glob<unknown>('../../bank/escenarios/*.json', { eager: true, import: 'default' });

/** Escenarios crudos en orden de ruta (determinista). */
export function escenariosCrudos(): unknown[] {
  return Object.keys(modulos)
    .sort()
    .map((ruta) => modulos[ruta]);
}

export const banco: Banco = construirBanco(meta, escenariosCrudos());

/** Pesos de exposición estáticos del banco empaquetado (vacío si el archivo no es válido). */
export const exposicion: Exposicion = leerExposicion(exposicionJson);

/** `crearSesion` con el banco y la exposición empaquetados. */
export function crearSesionEmpaquetada(semilla: number): PlanSesion {
  return crearSesion(banco, semilla, { exposicion });
}

/** `replanificarPrueba3` con el banco y la exposición empaquetados. */
export function replanificarPrueba3Empaquetada(plan: PlanSesion, respuestasP1P2: readonly Respuesta[]): PlanSesion {
  return replanificarPrueba3(banco, plan, respuestasP1P2, { exposicion });
}
