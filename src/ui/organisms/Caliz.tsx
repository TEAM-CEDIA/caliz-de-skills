import { useId, type ReactNode } from 'react';
import { usePrefiereMovimientoReducido } from '../hooks/usePrefiereMovimientoReducido';
import { ChispasLlama } from './ChispasLlama';
import { Llama } from './Llama';
import estilos from './Caliz.module.css';

/**
 * `<Caliz tono="azul|roja" atenuado? particulas? className? >{capa encima}</Caliz>`
 *
 * Cáliz original de piedra tallada y peltre, con grabados geométricos propios, la llama
 * (`Llama`) y las brasas (`ChispasLlama`, solo sin `prefers-reduced-motion`).
 *
 * - Todas las capas comparten un viewBox de 240×420: la boca está en (50 %, 39 %). Los
 *   hijos se pintan encima y pueden usar ese punto como destino (p. ej., un pergamino en vuelo).
 * - El ancho sale de `--caliz-ancho` (por defecto 260px); el alto respeta la proporción.
 * - Decorativo: `aria-hidden`. Quien lo usa da el contexto en texto.
 */

type Props = {
  tono?: 'azul' | 'roja';
  /** Baja la opacidad del cáliz (p. ej., cuando una tarjeta aparece delante). */
  atenuado?: boolean;
  particulas?: boolean;
  className?: string;
  children?: ReactNode;
};

const VISTA = '0 0 240 420';

/** Grabados: glifos geométricos originales, centrados en (0, 0), de ±6 unidades. */
const GLIFOS = [
  'M0 -6 V6 M0 -2 L-5 -6 M0 2 L5 -2',
  'M0 -6 L5 0 L0 6 L-5 0 Z M0 -1.5 V1.5',
  'M-5 5 L0 -5 L5 5 M-6 6.5 H6',
  'M-4.5 0 A4.5 4.5 0 1 0 4.5 0 A4.5 4.5 0 1 0 -4.5 0 M-6 6 L6 -6',
  'M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5',
  'M-5 -5 L-1 0 L-5 5 M1 -5 L5 0 L1 5',
  'M-5 -6 H5 M0 -6 V6 M-4 6 H4 M-3 0 H3',
  'M-5 0 Q0 -8 5 0 Q0 8 -5 0 Z M0 -2 V2',
  'M0 -6 V6 M0 -2 L5 -6 M0 2 L-5 -2',
];
const X_GLIFOS = [52, 69, 86, 103, 120, 137, 154, 171, 188];

function idSeguro(id: string): string {
  return `caliz${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

export function Caliz({ tono = 'azul', atenuado = false, particulas = true, className, children }: Props) {
  const reducido = usePrefiereMovimientoReducido();
  const id = idSeguro(useId());
  const url = (nombre: string) => `url(#${id}-${nombre})`;
  const clases = [estilos.caliz, className].filter(Boolean).join(' ');

  return (
    <div className={clases} data-llama={tono} data-atenuado={atenuado} data-quieto={reducido}>
      <div className={estilos.halo} aria-hidden="true">
        <span className={estilos.haloAzul} />
        <span className={estilos.haloRojo} />
      </div>

      <div className={estilos.cuerpo} aria-hidden="true">
        {/* Fondo: sombra en el suelo y el interior de la boca, detrás de la llama. */}
        <svg className={estilos.capa} viewBox={VISTA} focusable="false">
          <defs>
            <radialGradient id={`${id}-sombra`}>
              <stop offset="0" stopColor="#000" stopOpacity="0.7" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-boca`} cx="0.5" cy="0.35" r="0.65">
              <stop offset="0" stopColor="#dff1ff" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#4a8fd8" stopOpacity="0.8" />
              <stop offset="1" stopColor="#07090d" />
            </radialGradient>
            <radialGradient id={`${id}-boca-roja`} cx="0.5" cy="0.35" r="0.65">
              <stop offset="0" stopColor="#ffe6c2" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#d8462a" stopOpacity="0.8" />
              <stop offset="1" stopColor="#0d0706" />
            </radialGradient>
          </defs>
          <ellipse cx="120" cy="412" rx="112" ry="9" fill={url('sombra')} />
          <g transform="translate(0 120)">
            <ellipse cx="120" cy="44" rx="92" ry="13" fill="#0a0c10" />
            <ellipse className={estilos.tintaAzul} cx="120" cy="45" rx="86" ry="11" fill={url('boca')} />
            <ellipse className={estilos.tintaRoja} cx="120" cy="45" rx="86" ry="11" fill={url('boca-roja')} />
            <path d="M28 44 A92 13 0 0 1 212 44" fill="none" stroke="#7a8392" strokeWidth="2.5" />
          </g>
        </svg>

        <Llama tono={tono} quieta={reducido} />

        {/* Frente: labio, copa facetada, grabados, tallo con nudo y base escalonada. */}
        <svg className={estilos.capa} viewBox={VISTA} focusable="false">
          <defs>
            <clipPath id={`${id}-copa`}>
              <path d="M28 44 A92 13 0 0 0 212 44 C207 96 190 134 152 150 L88 150 C50 134 33 96 28 44 Z" />
            </clipPath>
            <linearGradient id={`${id}-cara1`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b414d" />
              <stop offset="1" stopColor="#1b1e25" />
            </linearGradient>
            <linearGradient id={`${id}-cara2`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6a7180" />
              <stop offset="1" stopColor="#30353f" />
            </linearGradient>
            <linearGradient id={`${id}-cara3`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#525866" />
              <stop offset="1" stopColor="#262a32" />
            </linearGradient>
            <linearGradient id={`${id}-cara4`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2b2f38" />
              <stop offset="1" stopColor="#121419" />
            </linearGradient>
            <linearGradient id={`${id}-cilindro`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#1a1d23" />
              <stop offset="0.38" stopColor="#6b7280" />
              <stop offset="0.55" stopColor="#4a505c" />
              <stop offset="1" stopColor="#14161b" />
            </linearGradient>
            <linearGradient id={`${id}-labio`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#3d434f" />
              <stop offset="0.4" stopColor="#a3acba" />
              <stop offset="0.62" stopColor="#7d8595" />
              <stop offset="1" stopColor="#2a2e36" />
            </linearGradient>
            <linearGradient id={`${id}-reflejo-azul`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7cc4ff" stopOpacity="0.45" />
              <stop offset="0.45" stopColor="#7cc4ff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-reflejo-rojo`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff6a3c" stopOpacity="0.5" />
              <stop offset="0.45" stopColor="#ff6a3c" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g transform="translate(0 120)">
            {/* Copa: cuatro caras talladas. */}
            <g clipPath={url('copa')}>
              <polygon points="10,30 74,30 104,152 40,152" fill={url('cara1')} />
              <polygon points="74,30 120,30 120,152 104,152" fill={url('cara2')} />
              <polygon points="120,30 166,30 136,152 120,152" fill={url('cara3')} />
              <polygon points="166,30 230,30 200,152 136,152" fill={url('cara4')} />
              {/* Aristas: una línea clara y una sombra por cada canto. */}
              <path d="M74 30 L104 152 M120 30 V152 M166 30 L136 152" stroke="#0d0f13" strokeWidth="1.6" opacity="0.7" />
              <path d="M75.5 30 L105.5 152 M121.5 30 V152" stroke="#aab3c2" strokeWidth="0.8" opacity="0.35" />
              {/* Banda de grabados. */}
              <path d="M20 56 L220 56 L220 80 L20 80 Z" fill="#0e1014" opacity="0.72" />
              <path d="M20 56 L220 56" stroke="#8d96a5" strokeWidth="1" opacity="0.55" />
              <path d="M20 80 L220 80" stroke="#8d96a5" strokeWidth="1" opacity="0.4" />
              {[estilos.grabadoAzul, estilos.grabadoRojo].map((clase, k) => (
                <g key={k} className={clase} fill="none" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {GLIFOS.map((d, i) => (
                    <path key={i} d={d} transform={`translate(${X_GLIFOS[i] ?? 120} 68) scale(${i === 4 ? 1 : 0.85})`} />
                  ))}
                </g>
              ))}
              {/* Friso inferior de dientes tallados. */}
              <path
                d="M70 122 L78 130 L86 122 L94 130 L102 122 L110 130 L118 122 L126 130 L134 122 L142 130 L150 122 L158 130 L166 122 L174 130"
                fill="none"
                stroke="#0d0f13"
                strokeWidth="2"
                opacity="0.6"
              />
              <path
                d="M70 123.5 L78 131.5 L86 123.5 L94 131.5 L102 123.5 L110 131.5 L118 123.5 L126 131.5 L134 123.5 L142 131.5 L150 123.5 L158 131.5 L166 123.5 L174 131.5"
                fill="none"
                stroke="#9aa3b1"
                strokeWidth="0.7"
                opacity="0.3"
              />
              {/* Luz de la llama sobre la piedra. */}
              <rect className={estilos.tintaAzul} x="20" y="30" width="200" height="130" fill={url('reflejo-azul')} />
              <rect className={estilos.tintaRoja} x="20" y="30" width="200" height="130" fill={url('reflejo-rojo')} />
            </g>

            {/* Labio frontal: grosor del borde de peltre. */}
            <path d="M28 44 A92 13 0 0 0 212 44 L210 50 A90 13 0 0 1 30 50 Z" fill={url('labio')} />
            <path d="M28 44 A92 13 0 0 0 212 44" fill="none" stroke="#c9d2de" strokeWidth="1" opacity="0.7" />

            {/* Collar, tallo y nudo facetado. */}
            <path d="M84 147 H156 L148 163 H92 Z" fill={url('labio')} />
            <path d="M84 147 H156" stroke="#c9d2de" strokeWidth="0.8" opacity="0.5" />
            <path d="M103 163 H137 L132 197 H108 Z" fill={url('cilindro')} />
            <polygon points="108,197 90,207 90,215 108,226" fill="#2a2e37" />
            <polygon points="108,197 132,197 132,226 108,226" fill={url('cilindro')} />
            <polygon points="132,197 150,207 150,215 132,226" fill="#181b21" />
            <path d="M90 207 L108 197 H132 L150 207" fill="none" stroke="#b6bfcc" strokeWidth="0.9" opacity="0.55" />
            <circle className={estilos.gemaAzul} cx="120" cy="211.5" r="3.2" />
            <circle className={estilos.gemaRoja} cx="120" cy="211.5" r="3.2" />
            <path d="M108 226 H132 L137 250 H103 Z" fill={url('cilindro')} />

            {/* Base escalonada. */}
            <path d="M96 250 H144 L162 262 H78 Z" fill={url('labio')} />
            <path d="M66 262 H174 L188 276 H52 Z" fill="#3a404b" />
            <path d="M66 262 H174" stroke="#c9d2de" strokeWidth="0.8" opacity="0.45" />
            <rect x="52" y="276" width="136" height="14" fill={url('cilindro')} />
            <path d="M52 290 H188" stroke="#06070a" strokeWidth="2" />
            {[70, 95, 120, 145, 170].map((x) => (
              <path key={x} d={`M${x - 4} 283 L${x} 279 L${x + 4} 283 L${x} 287 Z`} fill="none" stroke="#0d0f13" strokeWidth="1.1" opacity="0.8" />
            ))}
          </g>
        </svg>
      </div>

      {particulas && !reducido ? <ChispasLlama /> : null}
      {children}
    </div>
  );
}
