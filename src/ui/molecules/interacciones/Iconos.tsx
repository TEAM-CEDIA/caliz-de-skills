/**
 * Iconos SVG originales de las interacciones. Todos son decorativos (`aria-hidden`):
 * el texto de cada control ya lleva el significado, así que el color nunca es la única señal.
 */
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = (p: P): P => ({ viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': true, focusable: false, ...p });

/** Seis formas, una por carta: llama, luna, estrella, gema, escudo y hexágono rúnico. */
export function GlifoOpcion({ indice, ...p }: P & { indice: number }) {
  const forma = ((indice % 6) + 6) % 6;
  return (
    <svg {...base(p)} fill="currentColor">
      {forma === 0 && <path d="M12 2.5c.8 3.4 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.8 1.6-4.6 2.6-6.4.3 1.9 1.1 2.9 2.1 3.2-.4-2.9.1-5.4.8-7.8z" />}
      {forma === 1 && <path d="M14.5 3.2a9 9 0 1 0 6.3 13.6A7.4 7.4 0 0 1 14.5 3.2z" />}
      {forma === 2 && <path d="M12 2.5l2.7 6.2 6.8.6-5.2 4.5 1.6 6.7L12 16.9l-5.9 3.6 1.6-6.7-5.2-4.5 6.8-.6z" />}
      {forma === 3 && (
        <>
          <path d="M6.5 3.5h11L22 9l-10 12L2 9z" />
          <path d="M2.8 9h18.4M9 3.8 7.6 9l4.4 11.2M15 3.8 16.4 9 12 20.2" fill="none" stroke="rgb(0 0 0 / 35%)" strokeWidth="1.2" />
        </>
      )}
      {forma === 4 && <path d="M12 2.2 20 5v6.2c0 5-3.4 8.8-8 10.6-4.6-1.8-8-5.6-8-10.6V5z" />}
      {forma === 5 && (
        <>
          <path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" />
          <path d="M12 7v10M8 9.5l8 5M16 9.5l-8 5" fill="none" stroke="rgb(0 0 0 / 35%)" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** La mejor: una estrella fugaz que sube. */
export function IconoMejor(p: P) {
  return (
    <svg {...base(p)} fill="currentColor">
      <path d="M14 3l1.7 4 4.3.4-3.3 2.8 1 4.2L14 12.2l-3.7 2.2 1-4.2L8 7.4l4.3-.4z" />
      <path d="M9.5 14.5 3 21M7 12.5 3.5 16M12 17l-3 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** La peor: un caldero que se vuelca y humea. */
export function IconoPeor(p: P) {
  return (
    <svg {...base(p)} fill="currentColor">
      <path d="M4 10.5h13.5a1 1 0 0 1 1 1.2c-.8 4.6-3.6 7.3-7.7 7.3S3.9 16.3 3 11.7a1 1 0 0 1 1-1.2z" transform="rotate(-18 11 15)" />
      <path d="M6 20.5h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17.5 5.5c1.4.6 1.4 1.8 0 2.4M20.5 3.5c1.4.8 1.4 2.4 0 3.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconoArrastre(p: P) {
  return (
    <svg {...base(p)} fill="currentColor">
      {[6, 12, 18].map((y) => (
        <g key={y}>
          <circle cx="9" cy={y} r="1.7" />
          <circle cx="15" cy={y} r="1.7" />
        </g>
      ))}
    </svg>
  );
}

export function IconoFlecha({ direccion, ...p }: P & { direccion: 'arriba' | 'abajo' }) {
  return (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={direccion === 'arriba' ? 'M6 14l6-6 6 6' : 'M6 10l6 6 6-6'} />
    </svg>
  );
}

export function IconoCheck(p: P) {
  return (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconoMas({ menos, ...p }: P & { menos?: boolean }) {
  return (
    <svg {...base(p)} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d={menos ? 'M6 12h12' : 'M6 12h12M12 6v12'} />
    </svg>
  );
}
