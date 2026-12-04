import type { CSSProperties } from 'react';
import { usePrefiereMovimientoReducido } from '../hooks/usePrefiereMovimientoReducido';
import { PergaminoQuemado, pseudoAzar } from '../molecules/PergaminoQuemado';
import estilos from './PergaminosFlotantes.module.css';

/**
 * `<PergaminosFlotantes nombres={string[]} />` — pergaminos quemados con los nombres de
 * quienes ya jugaron en este dispositivo, flotando lentos alrededor del cáliz.
 *
 * - Ocupa todo su contenedor (posición absoluta); ponlo dentro de la escena del cáliz.
 * - Los nombres siempre se renderizan como texto. Se muestran hasta 8 (los últimos).
 * - Sin nombres: unos pergaminos decorativos en blanco.
 * - Con movimiento: cada pergamino lleva `data-vuelo`. Con `prefers-reduced-motion` no se
 *   monta ningún vuelo: los pergaminos quedan quietos y sin `data-vuelo`.
 * - Lectores de pantalla: la capa visual es `aria-hidden` y una frase oculta da la lista.
 */

const MAXIMO = 8;
const DECORATIVOS = 4;

/** Posiciones (left %, top %) alrededor del cáliz, que queda en el centro de la escena. */
const POSICIONES: ReadonlyArray<readonly [number, number]> = [
  [4, 10],
  [70, 6],
  [0, 50],
  [76, 44],
  [10, 80],
  [66, 82],
  [26, 0],
  [52, 92],
];

function listaHablada(nombres: string[]): string {
  return new Intl.ListFormat('es', { style: 'long', type: 'conjunction' }).format(nombres);
}

export function PergaminosFlotantes({ nombres }: { nombres: string[] }) {
  const reducido = usePrefiereMovimientoReducido();
  const visibles = nombres.slice(-MAXIMO);
  const decorativos = visibles.length === 0;
  const cantidad = decorativos ? DECORATIVOS : visibles.length;

  return (
    <div className={estilos.capa}>
      {decorativos ? null : (
        <p className="solo-lector">En este dispositivo ya pasaron por el cáliz: {listaHablada(visibles)}.</p>
      )}
      <ul className={estilos.lista} aria-hidden="true" data-quieta={reducido}>
        {Array.from({ length: cantidad }, (_, i) => {
          const [left, top] = POSICIONES[i % POSICIONES.length] ?? [0, 0];
          const estilo = {
            left: `${left}%`,
            top: `${top}%`,
            '--giro': `${((pseudoAzar(i, 11) - 0.5) * 16).toFixed(1)}deg`,
            '--dx': `${((pseudoAzar(i, 12) - 0.5) * 36).toFixed(0)}px`,
            '--dy': `${(-14 - pseudoAzar(i, 13) * 22).toFixed(0)}px`,
            '--dur': `${(16 + pseudoAzar(i, 14) * 12).toFixed(1)}s`,
            '--retraso': `${(-pseudoAzar(i, 15) * 20).toFixed(1)}s`,
            '--entrada': `${(0.2 + i * 0.18).toFixed(2)}s`,
          } as CSSProperties;
          const nombre = visibles[i];
          return (
            <li key={i} className={estilos.item} style={estilo} data-vuelo={reducido ? undefined : 'flotar'}>
              <div className={estilos.deriva}>
                <PergaminoQuemado semilla={i + 3} className={estilos.pergamino}>
                  {nombre === undefined ? (
                    <span className={estilos.garabatos} />
                  ) : (
                    <span className={estilos.nombre}>{nombre}</span>
                  )}
                </PergaminoQuemado>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
