import { useSyncExternalStore } from 'react';

/**
 * `usePrefiereMovimientoReducido()` → `true` si la persona pidió menos movimiento al sistema
 * (`prefers-reduced-motion: reduce`). Se actualiza en vivo si cambia la preferencia.
 *
 * Uso (R9): con `true`, no montes vuelos ni partículas; cambia de estado con un reemplazo
 * instantáneo o un fundido corto de opacidad.
 *
 * Fuera del navegador (sin `matchMedia`) devuelve `true`: ante la duda, sin movimiento.
 */
const CONSULTA = '(prefers-reduced-motion: reduce)';

function hayMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function suscribir(avisar: () => void): () => void {
  if (!hayMatchMedia()) return () => undefined;
  const consulta = window.matchMedia(CONSULTA);
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
}

function leer(): boolean {
  return hayMatchMedia() ? window.matchMedia(CONSULTA).matches : true;
}

function leerEnServidor(): boolean {
  return true;
}

export function usePrefiereMovimientoReducido(): boolean {
  return useSyncExternalStore(suscribir, leer, leerEnServidor);
}
