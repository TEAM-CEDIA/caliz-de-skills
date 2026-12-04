import { useId } from 'react';
import estilos from './Llama.module.css';

/**
 * `<Llama tono="azul|roja" quieta={bool} />` — llama original en capas SVG.
 *
 * Ocupa todo su contenedor; comparte el sistema de coordenadas del cáliz (viewBox 240×420,
 * base de la llama en 120,164 → `transform-origin: 50% 39%`). El parpadeo anima solo
 * transform y opacidad. Las dos paletas están montadas a la vez y se funden por opacidad.
 * Decorativa: `aria-hidden`.
 */

const VISTA = '0 0 240 420';

const EXTERIOR =
  'M120 6 C127 34 147 48 160 74 C166 62 165 50 159 38 C183 62 192 98 183 126 C176 152 152 171 120 171 C88 171 64 152 57 126 C50 99 61 70 82 50 C78 65 80 78 87 88 C93 60 113 40 120 6 Z';
const MEDIA =
  'M120 38 C129 62 149 78 155 106 C161 134 146 167 120 167 C94 167 79 134 85 106 C89 88 101 79 106 63 C110 76 114 81 119 86 C116 68 116 54 120 38 Z';
const NUCLEO =
  'M120 80 C129 99 141 112 141 133 C141 153 132 165 120 165 C108 165 99 153 99 133 C99 114 112 103 120 80 Z';
const LENGUA_IZQ = 'M86 96 C80 80 82 66 90 56 C90 70 98 80 100 94 C98 102 90 104 86 96 Z';
const LENGUA_DER = 'M152 92 C160 76 158 60 150 50 C150 64 142 76 141 90 C143 99 150 100 152 92 Z';

/** Degradado vertical de la base (abajo) a la punta (arriba): [color, opacidad] × 2. */
type Degradado = readonly [string, number, string, number];
type Paleta = { exterior: Degradado; media: Degradado; nucleo: Degradado; lengua: Degradado };

const PALETAS: Record<'azul' | 'roja', Paleta> = {
  azul: {
    exterior: ['#2f7fd6', 0.95, '#7cc4ff', 0.12],
    media: ['#7cc4ff', 1, '#cfe9ff', 0.55],
    nucleo: ['#ffffff', 1, '#eef7ff', 0.85],
    lengua: ['#4f9fe8', 0.9, '#a9dcff', 0],
  },
  roja: {
    exterior: ['#b3261e', 0.95, '#ff7a3c', 0.12],
    media: ['#ff5a3c', 1, '#ffb347', 0.55],
    nucleo: ['#fff6e8', 1, '#ffe2b8', 0.85],
    lengua: ['#ff6a3c', 0.9, '#ffb347', 0],
  },
};

function Capa({ d, grad, clase }: { d: string; grad: Degradado; clase: string | undefined }) {
  const id = `llama${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg className={`${estilos.capa} ${clase ?? ''}`} viewBox={VISTA} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={grad[0]} stopOpacity={grad[1]} />
          <stop offset="1" stopColor={grad[2]} stopOpacity={grad[3]} />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#${id})`} />
    </svg>
  );
}

function Juego({ paleta, visible, tono }: { paleta: Paleta; visible: boolean; tono: 'azul' | 'roja' }) {
  return (
    <div className={estilos.juego} data-visible={visible} data-tono={tono}>
      <span className={estilos.resplandor} />
      <Capa d={LENGUA_IZQ} grad={paleta.lengua} clase={estilos.lenguaIzq} />
      <Capa d={LENGUA_DER} grad={paleta.lengua} clase={estilos.lenguaDer} />
      <Capa d={EXTERIOR} grad={paleta.exterior} clase={estilos.exterior} />
      <Capa d={MEDIA} grad={paleta.media} clase={estilos.media} />
      <Capa d={NUCLEO} grad={paleta.nucleo} clase={estilos.nucleo} />
    </div>
  );
}

export function Llama({ tono = 'azul', quieta = false }: { tono?: 'azul' | 'roja'; quieta?: boolean }) {
  return (
    <div className={estilos.llama} data-quieta={quieta} aria-hidden="true">
      <Juego paleta={PALETAS.azul} visible={tono === 'azul'} tono="azul" />
      <Juego paleta={PALETAS.roja} visible={tono === 'roja'} tono="roja" />
    </div>
  );
}
