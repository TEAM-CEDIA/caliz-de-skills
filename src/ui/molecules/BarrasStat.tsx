import type { CSSProperties } from 'react';
import { NIVELES } from '../../domain/niveles';
import type { FilaTarjeta } from '../organisms/modeloTarjeta';
import { IndicadorEvidencia } from './IndicadorEvidencia';
import estilos from './BarrasStat.module.css';

/** Posición (en %) de un nivel continuo v ∈ [1, 5] sobre una pista de 5 tramos iguales. */
export function posicion(v: number): number {
  return ((Math.min(5.5, Math.max(0.5, v)) - 0.5) / 5) * 100;
}

type Props = { filas: readonly FilaTarjeta[]; id?: string };

/** Las 7 barras de stat: nombre, banda en palabras, barra con la banda sombreada y evidencia. */
export function BarrasStat({ filas, id }: Props) {
  return (
    <div className={estilos.contenedor}>
      <div className={estilos.escala} aria-hidden="true">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <span key={n}>{NIVELES[n].nombre}</span>
        ))}
      </div>
      <ul className={estilos.lista} id={id}>
        {filas.map((f) => {
          const sinEvidencia = f.evidencia === 'insuficiente';
          const estilo = { '--c': f.color } as CSSProperties;
          return (
            <li key={f.competencia} className={estilos.fila} style={estilo}>
              <div className={estilos.cabecera}>
                <span className={estilos.nombre}>
                  <span className={estilos.gema} aria-hidden="true" />
                  {f.nombre}
                </span>
                {sinEvidencia ? (
                  <span className={estilos.banda} aria-hidden="true">
                    —
                  </span>
                ) : (
                  <span className={estilos.banda}>
                    <span className="solo-lector">: banda </span>
                    {f.bandaTexto}
                    <span className="solo-lector">. </span>
                  </span>
                )}
              </div>
              <div className={`${estilos.pista} ${sinEvidencia ? estilos.pistaSinEvidencia : ''}`} aria-hidden="true">
                <span
                  className={sinEvidencia ? estilos.rangoRayado : estilos.rango}
                  style={{ left: `${posicion(f.desde)}%`, width: `${posicion(f.hasta) - posicion(f.desde)}%` }}
                />
                {!sinEvidencia && <span className={estilos.marca} style={{ left: `${posicion(f.mu)}%` }} />}
              </div>
              <IndicadorEvidencia evidencia={f.evidencia} className={estilos.evidencia} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
