/** Fábricas de infraestructura para la UI. */
import type { Banco } from '../domain/bank.schema';
import { RepositorioEquipo, RepositorioLocalStorage, type OpcionesEquipo } from './repositorios';
import { resultadosEmpaquetados } from './resultadosEmpaquetados';

export * from './repositorios';
export { banco, exposicion, crearSesionEmpaquetada, replanificarPrueba3Empaquetada } from './bancoEmpaquetado';
export { resultadosEmpaquetados } from './resultadosEmpaquetados';

/** Repositorio personal: `localStorage` de este navegador. */
export function crearRepositorioLocal(banco: Banco): RepositorioLocalStorage {
  return new RepositorioLocalStorage(banco);
}

/** Repositorio de la vista de equipo: local + `resultados/*.json` del repo + importados. */
export function crearRepositorioEquipo(banco: Banco, opciones?: OpcionesEquipo): RepositorioEquipo {
  return new RepositorioEquipo(banco, crearRepositorioLocal(banco), resultadosEmpaquetados(), opciones);
}
