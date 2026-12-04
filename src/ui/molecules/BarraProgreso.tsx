import type { CSSProperties } from 'react';
import estilos from './BarraProgreso.module.css';

interface Props {
  prueba: number;
  decision: number;
  total: number;
}

/** «Prueba X de 3 · Decisión n de N», con tres llamas de prueba y una barra decorativa. */
export function BarraProgreso({ prueba, decision, total }: Props) {
  const n = Math.min(Math.max(decision, 1), Math.max(total, 1));
  const avance = total > 0 ? ((n - 1) / total) * 100 : 0;
  return (
    <div className={estilos.progreso}>
      <p className={estilos.texto}>
        <span className={estilos.pruebas} aria-hidden="true">
          {[1, 2, 3].map((p) => (
            <span key={p} className={estilos.punto} data-estado={p < prueba ? 'hecha' : p === prueba ? 'actual' : undefined} />
          ))}
        </span>
        <span>
          Prueba <strong>{prueba}</strong> de 3 · Decisión <strong>{n}</strong> de {total}
        </span>
      </p>
      <div className={estilos.barra} aria-hidden="true">
        <span className={estilos.relleno} style={{ '--avance': `${avance}%` } as CSSProperties} />
      </div>
    </div>
  );
}
