/**
 * Geometría del radar de 7 ejes, compartida por el SVG y el PNG en <canvas>.
 * El nivel v ∈ [0, 5] se dibuja a radio R·v/5; el eje 0 apunta hacia arriba.
 */
export interface Punto {
  x: number;
  y: number;
}

export function angulo(i: number, ejes: number): number {
  return -Math.PI / 2 + (i * 2 * Math.PI) / ejes;
}

export function punto(i: number, ejes: number, valor: number, cx: number, cy: number, radio: number): Punto {
  const a = angulo(i, ejes);
  const r = (radio * Math.max(0, Math.min(5, valor))) / 5;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

export function poligono(valores: readonly number[], cx: number, cy: number, radio: number): Punto[] {
  return valores.map((v, i) => punto(i, valores.length, v, cx, cy, radio));
}

const fmt = (n: number) => Math.round(n * 100) / 100;

export function caminoSvg(puntos: readonly Punto[], invertido = false): string {
  const lista = invertido ? [...puntos].reverse() : puntos;
  return lista.map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`).join(' ') + ' Z';
}

/** Anillo de la banda: contorno superior + contorno inferior invertido (relleno evenodd). */
export function caminoBanda(inferior: readonly number[], superior: readonly number[], cx: number, cy: number, radio: number): string {
  return `${caminoSvg(poligono(superior, cx, cy, radio))} ${caminoSvg(poligono(inferior, cx, cy, radio), true)}`;
}
