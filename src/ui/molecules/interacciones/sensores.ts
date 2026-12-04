import { MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';

/**
 * Sensores de arrastre para piezas grandes (conectar, armar, insertar):
 * - ratón: arrastra tras moverse 6 px, así un clic simple sigue siendo «tocar»;
 * - táctil: mantener pulsado ~0,2 s; un deslizamiento rápido desplaza la página y un toque
 *   breve es «tocar». Por eso las piezas usan `touch-action: manipulation`, no `none`.
 * El teclado no arrastra: cada interacción ofrece tocar-y-colocar con Enter (R9).
 */
export function useSensoresPiezas() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );
}

/** Coordenadas de pantalla del evento que inició el arrastre (ratón o toque). */
export function coordenadasInicio(ev: Event | null): { x: number; y: number } | null {
  if (!ev) return null;
  if (typeof TouchEvent !== 'undefined' && ev instanceof TouchEvent) {
    const t = ev.touches[0] ?? ev.changedTouches[0];
    return t ? { x: t.clientX, y: t.clientY } : null;
  }
  const m = ev as MouseEvent;
  return typeof m.clientX === 'number' ? { x: m.clientX, y: m.clientY } : null;
}
