/**
 * Paletas de la tarjeta y de la vista de equipo. Todas con contraste ≥ 3:1 sobre --piedra-900
 * (WCAG 1.4.11) y comprobadas en colores.test.ts. Los valores se repiten en hex porque también
 * se usan al dibujar el PNG en <canvas>, donde no hay variables CSS.
 */
import type { Competencia, Evidencia, Nivel } from '../domain/tipos';

/** Mismos valores que tokens.css, para el canvas. */
export const PIEDRA = {
  950: '#0b0c10',
  900: '#111318',
  800: '#181b22',
  700: '#232733',
  600: '#303542',
  400: '#5b6273',
} as const;

export const TINTAS = {
  texto: '#ece8e1',
  textoSuave: '#b9b3a9',
  pergamino: '#f3e9d2',
  pergaminoSombra: '#d9c7a0',
  quemado: '#5a3a1e',
  tinta: '#2a1f14',
  oro: '#d4a64a',
  llamaAzul: '#7cc4ff',
  llamaAmbar: '#ffb347',
  llamaRoja: '#ff5a3c',
} as const;

/** Color categórico por competencia: tonos separados, claros sobre piedra. */
export const COLOR_COMPETENCIA: Readonly<Record<Competencia, string>> = {
  ai: '#7cc4ff', // azul cielo
  data_eng: '#3fd0a0', // verde agua
  data_sci: '#ffb347', // ámbar
  product_eng: '#f27fc0', // rosa
  platform: '#b9a2ff', // lavanda
  product_mgmt: '#ff7a59', // coral
  research: '#cfe05a', // lima
};

/** Rampa secuencial de nivel: de brasa oscura a fénix pálido (luminancia creciente). */
export const COLOR_NIVEL: Readonly<Record<Nivel, string>> = {
  1: '#a0522d',
  2: '#d2691e',
  3: '#f0a030',
  4: '#6fb6f2',
  5: '#f6ecd2',
};

/** Opacidad del relleno de una celda según la evidencia (el texto siempre va opaco). */
export const OPACIDAD_EVIDENCIA: Readonly<Record<Evidencia, number>> = {
  insuficiente: 0.25,
  baja: 0.45,
  media: 0.7,
  alta: 1,
};
