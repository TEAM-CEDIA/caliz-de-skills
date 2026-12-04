import type { Nivel } from './bank.schema';

/** Nombres de nivel decididos (spec §6). */
export const NIVELES: Readonly<Record<Nivel, { nombre: string; verbo: string }>> = {
  1: { nombre: 'Chispa', verbo: 'Explorando' },
  2: { nombre: 'Brasa', verbo: 'Aplicando' },
  3: { nombre: 'Llama', verbo: 'Consolidando' },
  4: { nombre: 'Llama Azul', verbo: 'Liderando' },
  5: { nombre: 'Fénix', verbo: 'Referente' },
};
