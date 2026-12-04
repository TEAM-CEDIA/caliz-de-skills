/**
 * Identidad sin datos personales (spec §4.1): el nombre puede ser un alias y solo se usa
 * para derivar un id y un avatar deterministas.
 */

const PATRON_NOMBRE = /^[\p{L}\p{M}]+( [\p{L}\p{M}]+)*$/u;
export const LARGO_MAXIMO_NOMBRE = 40;

/** Texto visible: NFKC, sin espacios al borde y con espacios colapsados. Conserva mayúsculas. */
export function limpiarNombre(nombre: string): string {
  return nombre.normalize('NFKC').trim().replace(/\s+/gu, ' ');
}

/** Clave canónica: lo visible, en minúsculas. «  Ana   María » ≡ «ana maría». */
export function normalizarNombre(nombre: string): string {
  return limpiarNombre(nombre).toLowerCase();
}

export type ValidacionNombre =
  | { ok: true; visible: string; normalizado: string }
  | { ok: false; motivo: 'vacio' | 'largo' | 'caracteres' };

export function validarNombre(nombre: string): ValidacionNombre {
  const visible = limpiarNombre(nombre);
  if (visible.length === 0) return { ok: false, motivo: 'vacio' };
  if ([...visible].length > LARGO_MAXIMO_NOMBRE) return { ok: false, motivo: 'largo' };
  if (!PATRON_NOMBRE.test(visible)) return { ok: false, motivo: 'caracteres' };
  return { ok: true, visible, normalizado: visible.toLowerCase() };
}

/** SHA-256 en hexadecimal, con Web Crypto (navegador y Node ≥ 20). */
export async function sha256Hex(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const hash = await globalThis.crypto.subtle.digest('SHA-256', datos);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function personaId(nombre: string): Promise<string> {
  return sha256Hex(normalizarNombre(nombre));
}

/**
 * Frase maestra de la vista de equipo (spec §7). Solo se guarda su hash tras normalizarla
 * como un nombre. Es una barrera blanda: todo corre en el cliente.
 */
export const HASH_FRASE_MAESTRA = 'b338d6f862e2533c3afa16d77ccdc7933f6c89986c540efb6c42af519c2e9c2f';

/** Verificador de una frase contra un hash (normaliza la frase como un nombre). Permite testear sin la frase real. */
export function crearVerificadorFrase(hashHex: string): (frase: string) => Promise<boolean> {
  const esperado = hashHex.toLowerCase();
  return async (frase) => (await sha256Hex(normalizarNombre(frase))) === esperado;
}

export const esFraseMaestra: (frase: string) => Promise<boolean> = crearVerificadorFrase(HASH_FRASE_MAESTRA);
