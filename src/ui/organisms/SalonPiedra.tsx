import { useId } from 'react';
import estilos from './SalonPiedra.module.css';

/**
 * `<SalonPiedra />` — fondo fijo de salón de piedra, solo con CSS y un patrón SVG en línea
 * (sin imágenes externas): sillares, juntas de mortero, pilares en penumbra, suelo y viñeta.
 * Decorativo (`aria-hidden`). Va como primer hijo de la página; el contenido se pinta encima.
 * La luz la pone cada `Caliz` con su resplandor, así que el salón no necesita saber dónde está.
 */

/** Sillares de tres hileras irregulares: [x, y, ancho, alto, tono]. */
const SILLARES: ReadonlyArray<readonly [number, number, number, number, string]> = [
  [0, 0, 96, 54, '#1c1f26'],
  [96, 0, 132, 54, '#191c22'],
  [228, 0, 70, 54, '#1f222a'],
  [298, 0, 62, 54, '#1a1d24'],
  [0, 54, 44, 50, '#181b21'],
  [44, 54, 118, 50, '#1e2129'],
  [162, 54, 88, 50, '#1a1d23'],
  [250, 54, 110, 50, '#1c2027'],
  [0, 104, 78, 58, '#1b1e25'],
  [78, 104, 64, 58, '#20232b'],
  [142, 104, 126, 58, '#181b21'],
  [268, 104, 92, 58, '#1d2027'],
];

export function SalonPiedra() {
  const id = `salon${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className={estilos.salon} aria-hidden="true">
      <svg className={estilos.muro} focusable="false">
        <defs>
          <linearGradient id={`${id}-bisel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.018" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.32" />
          </linearGradient>
          <pattern id={id} width="360" height="162" patternUnits="userSpaceOnUse">
            <rect width="360" height="162" fill="#0b0d10" />
            {SILLARES.map(([x, y, w, h, tono]) => (
              <g key={`${x}-${y}`}>
                <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} rx="3" fill={tono} />
                <rect x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} rx="3" fill={`url(#${id}-bisel)`} />
                <path d={`M${x + 3} ${y + h - 3} V${y + 3} H${x + w - 3}`} fill="none" stroke="#ffffff" strokeOpacity="0.035" />
              </g>
            ))}
            <circle cx="40" cy="22" r="1.4" fill="#000" fillOpacity="0.3" />
            <circle cx="205" cy="80" r="2" fill="#000" fillOpacity="0.22" />
            <circle cx="318" cy="130" r="1.2" fill="#fff" fillOpacity="0.04" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      <div className={estilos.pilares} />
      <div className={estilos.suelo} />
      <div className={estilos.vineta} />
    </div>
  );
}
