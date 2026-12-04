import type { Escenario, Nodo } from './bank.schema';
import type { Seleccion } from './tipos';

/**
 * Siguiente nodo tras responder (spec §3): eleccion_unica, zona e insertar ramifican por la
 * opción elegida; mejor_peor, por la «mejor». Si la opción no ramifica, se usa el del nodo.
 * `undefined` = el escenario terminó.
 */
export function siguienteNodoId(nodo: Nodo, seleccion: Seleccion): string | undefined {
  let opcionId: string | undefined;
  if (seleccion.tipo === 'eleccion_unica' || seleccion.tipo === 'zona' || seleccion.tipo === 'insertar') opcionId = seleccion.opcion;
  else if (seleccion.tipo === 'mejor_peor') opcionId = seleccion.mejor;
  const opcion = opcionId ? nodo.opciones.find((o) => o.id === opcionId) : undefined;
  return opcion?.siguiente_nodo ?? nodo.siguiente_nodo;
}

export function nodoPorId(escenario: Escenario, id: string): Nodo {
  const nodo = escenario.nodos.find((n) => n.id === id);
  if (!nodo) throw new Error(`nodo ${id} no existe en ${escenario.id}`);
  return nodo;
}
