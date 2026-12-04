import { z } from 'zod';
import { NodoSchema } from './bank.schema';

/**
 * Nodo de práctica sin puntuar (R7): enseña elegir → confirmar → feedback → siguiente.
 * Vive en `bank/practica.json`, fuera del banco, y nunca entra en la puntuación.
 */
export const PracticaSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(60),
  narrativa: z.string().trim().min(1),
  nodo: NodoSchema,
});
export type Practica = z.infer<typeof PracticaSchema>;
