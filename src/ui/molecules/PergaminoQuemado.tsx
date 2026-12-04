import type { ReactNode } from 'react';
import estilos from './PergaminoQuemado.module.css';

/**
 * `<PergaminoQuemado semilla={n} tamano="chico|tarjeta">…</PergaminoQuemado>`
 *
 * Superficie de pergamino con el borde quemado e irregular (clip-path determinista por
 * semilla). Solo pinta el fondo: el contenido va como hijos y se renderiza como texto.
 */

/** Pseudoazar determinista en [0, 1): mismo índice y sal, mismo valor (render puro). */
export function pseudoAzar(indice: number, sal = 0): number {
  const x = Math.sin(indice * 12.9898 + sal * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Polígono de borde mordido por el fuego: dientes en px para que no dependa del tamaño. */
export function bordeQuemado(semilla: number, dientes = 9, amplitud = 6): string {
  const p: string[] = [];
  const mordida = (i: number) => (pseudoAzar(i, semilla) * amplitud).toFixed(1);
  for (let i = 0; i <= dientes; i++) p.push(`${((i / dientes) * 100).toFixed(1)}% ${mordida(i)}px`);
  for (let i = 1; i <= dientes; i++) p.push(`calc(100% - ${mordida(i + 40)}px) ${((i / dientes) * 100).toFixed(1)}%`);
  for (let i = dientes - 1; i >= 0; i--) p.push(`${((i / dientes) * 100).toFixed(1)}% calc(100% - ${mordida(i + 80)}px)`);
  for (let i = dientes - 1; i >= 1; i--) p.push(`${mordida(i + 120)}px ${((i / dientes) * 100).toFixed(1)}%`);
  return `polygon(${p.join(', ')})`;
}

type Props = {
  semilla: number;
  tamano?: 'chico' | 'tarjeta';
  className?: string;
  children?: ReactNode;
};

export function PergaminoQuemado({ semilla, tamano = 'chico', className, children }: Props) {
  const clases = [estilos.pergamino, estilos[tamano], className].filter(Boolean).join(' ');
  const amplitud = tamano === 'tarjeta' ? 8 : 4;
  const dientes = tamano === 'tarjeta' ? 14 : 7;
  return (
    <div className={clases} style={{ clipPath: bordeQuemado(semilla, dientes, amplitud) }}>
      {children}
    </div>
  );
}
