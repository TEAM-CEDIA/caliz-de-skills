import { useId, type CSSProperties } from 'react';
import { COMPETENCIAS, NOMBRE_COMPETENCIA, type Competencia, type Nivel } from '../../domain/bank.schema';
import { nivelCentral } from '../../domain/fortalezas';
import { NIVELES } from '../../domain/niveles';
import type { ResultadoSesion } from '../../domain/tipos';
import { COLOR_COMPETENCIA, COLOR_NIVEL } from '../colores';
import estilos from './AgregadoNiveles.module.css';

type Columna = Nivel | 'sin';
const COLUMNAS: readonly Columna[] = ['sin', 1, 2, 3, 4, 5];

/** Cuenta, por competencia, cuántas personas tienen cada nivel central (o aún sin evidencia). */
export function contarNiveles(resultados: readonly ResultadoSesion[]): Record<Competencia, Record<Columna, number>> {
  const vacio = () => ({ sin: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }) as Record<Columna, number>;
  const tabla = Object.fromEntries(COMPETENCIAS.map((c) => [c, vacio()])) as Record<Competencia, Record<Columna, number>>;
  for (const r of resultados) {
    for (const c of COMPETENCIAS) {
      const p = r.puntajes[c];
      tabla[c][p.evidencia === 'insuficiente' ? 'sin' : nivelCentral(p)] += 1;
    }
  }
  return tabla;
}

type Props = { resultados: readonly ResultadoSesion[] };

/** Vista agregada competencias × niveles: solo conteos, sin totales ni orden por puntaje. */
export function AgregadoNiveles({ resultados }: Props) {
  const idTitulo = useId();
  const conteo = contarNiveles(resultados);
  const maximo = Math.max(1, resultados.length);
  return (
    <div className={estilos.agregado}>
      {/* Región desplazable: debe poder recibir foco para desplazarse con teclado (WCAG 2.1.1). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className={estilos.scroll} role="region" aria-labelledby={idTitulo} tabIndex={0}>
        <table className={estilos.tabla}>
          <caption id={idTitulo} className={estilos.titulo}>
            Personas por nivel en cada competencia
          </caption>
          <thead>
            <tr>
              <th scope="col" className={estilos.esquina}>
                Competencia
              </th>
              {COLUMNAS.map((col) => (
                <th key={col} scope="col" className={estilos.columna}>
                  {col === 'sin' ? (
                    <span className={estilos.cabeceraSin}>Aún sin evidencia</span>
                  ) : (
                    <span className={estilos.cabeceraNivel} style={{ '--n': COLOR_NIVEL[col] } as CSSProperties}>
                      {NIVELES[col].nombre}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPETENCIAS.map((c) => (
              <tr key={c}>
                <th scope="row" className={estilos.fila}>
                  <span className={estilos.gema} style={{ background: COLOR_COMPETENCIA[c] }} aria-hidden="true" />
                  {NOMBRE_COMPETENCIA[c]}
                </th>
                {COLUMNAS.map((col) => {
                  const n = conteo[c][col];
                  const color = col === 'sin' ? 'var(--piedra-400)' : COLOR_NIVEL[col];
                  return (
                    <td key={col} className={estilos.celda}>
                      <span
                        className={`${estilos.barra} ${col === 'sin' ? estilos.barraSin : ''}`}
                        style={{ '--n': color, '--p': `${(n / maximo) * 100}%` } as CSSProperties}
                        aria-hidden="true"
                      />
                      <span className={n === 0 ? estilos.cero : estilos.numero}>{n}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={estilos.nota}>
        Cada persona cuenta una vez por competencia, en el nivel central de su banda. Sirve para ver dónde hay masa crítica y
        dónde conviene formar o mentorizar, no para comparar personas.
      </p>
    </div>
  );
}
