import type { Nodo } from '../../../domain/bank.schema';
import type { Seleccion } from '../../../domain/tipos';

/** Contrato común de las 10 interacciones. Siempre hay un botón Confirmar explícito. */
export interface PropsInteraccion {
  nodo: Nodo;
  onConfirmar: (seleccion: Seleccion) => void;
  /** Tras confirmar: la selección queda visible pero ya no se puede cambiar. */
  deshabilitado?: boolean;
  /** Id del enunciado, para nombrar el grupo de controles. */
  etiquetadoPor?: string;
}

/** Color de carta (tokens --carta-1..6) para el índice de una opción. */
export const colorCarta = (indice: number): string => `var(--carta-${(indice % 6) + 1})`;
