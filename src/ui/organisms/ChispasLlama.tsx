import type { CSSProperties } from 'react';
import { pseudoAzar } from '../molecules/PergaminoQuemado';
import estilos from './ChispasLlama.module.css';

/**
 * `<ChispasLlama cantidad={16} />` — brasas que suben desde la boca del cáliz.
 *
 * Capa decorativa marcada con `data-particulas` y `aria-hidden`. Solo anima transform y
 * opacidad. Quien la usa NO debe montarla con `prefers-reduced-motion` (ver `Caliz`).
 * El color sigue al `data-llama` del ancestro (azul o roja).
 */
export function ChispasLlama({ cantidad = 16 }: { cantidad?: number }) {
  return (
    <div className={estilos.chispas} data-particulas="" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => {
        const estilo = {
          '--x': `${((pseudoAzar(i, 1) - 0.5) * 34).toFixed(1)}%`,
          '--deriva': `${((pseudoAzar(i, 2) - 0.5) * 90).toFixed(0)}px`,
          '--alto': `${(110 + pseudoAzar(i, 3) * 150).toFixed(0)}px`,
          '--dur': `${(2.6 + pseudoAzar(i, 4) * 2.8).toFixed(2)}s`,
          '--retraso': `${(-pseudoAzar(i, 5) * 5).toFixed(2)}s`,
          '--tam': `${(2 + pseudoAzar(i, 6) * 3).toFixed(1)}px`,
        } as CSSProperties;
        return <span key={i} className={estilos.chispa} style={estilo} />;
      })}
    </div>
  );
}
