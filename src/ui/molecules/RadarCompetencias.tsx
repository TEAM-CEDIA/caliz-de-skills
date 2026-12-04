import { useId } from 'react';
import type { FilaTarjeta } from '../organisms/modeloTarjeta';
import { caminoBanda, caminoSvg, poligono, punto } from './geometriaRadar';
import estilos from './RadarCompetencias.module.css';

type Props = {
  filas: readonly FilaTarjeta[];
  /** 'completo' lleva etiquetas; 'mini' es decorativo y lo describe su contenedor. */
  variante?: 'completo' | 'mini';
  /** Id del elemento que contiene el detalle en texto (la lista de stats). */
  idDetalle?: string;
};

/** Parte un nombre largo en dos líneas por el espacio más cercano al centro. */
export function partirNombre(nombre: string): string[] {
  if (nombre.length <= 12) return [nombre];
  const mitad = nombre.length / 2;
  let mejor = -1;
  for (let i = 0; i < nombre.length; i++) {
    if (nombre[i] === ' ' && (mejor < 0 || Math.abs(i - mitad) < Math.abs(mejor - mitad))) mejor = i;
  }
  return mejor < 0 ? [nombre] : [nombre.slice(0, mejor), nombre.slice(mejor + 1)];
}

const GEOMETRIA = {
  completo: { ancho: 400, alto: 300, cx: 200, cy: 150, r: 80, punto: 5.5 },
  mini: { ancho: 120, alto: 120, cx: 60, cy: 60, r: 52, punto: 3.2 },
} as const;

export function RadarCompetencias({ filas, variante = 'completo', idDetalle }: Props) {
  const g = GEOMETRIA[variante];
  const idTitulo = useId();
  const ejes = filas.length;
  const anillos = [1, 2, 3, 4, 5];
  const banda = caminoBanda(
    filas.map((f) => f.desde),
    filas.map((f) => f.hasta),
    g.cx,
    g.cy,
    g.r,
  );
  const centro = caminoSvg(poligono(filas.map((f) => f.mu), g.cx, g.cy, g.r));
  const mini = variante === 'mini';

  return (
    <svg
      className={`${estilos.radar} ${mini ? estilos.mini : ''}`}
      viewBox={`0 0 ${g.ancho} ${g.alto}`}
      {...(mini
        ? { 'aria-hidden': true, focusable: false }
        : { role: 'img', 'aria-labelledby': idTitulo, ...(idDetalle ? { 'aria-describedby': idDetalle } : {}) })}
    >
      {!mini && (
        <title id={idTitulo}>
          Radar de las 7 competencias: la zona sombreada es la banda probable y cada punto, la estimación central. El detalle
          está en la lista de stats.
        </title>
      )}
      {anillos.map((n) => (
        <path
          key={n}
          d={caminoSvg(poligono(Array(ejes).fill(n), g.cx, g.cy, g.r))}
          className={n === 5 ? estilos.anilloExterior : estilos.anillo}
        />
      ))}
      {filas.map((f, i) => {
        const extremo = punto(i, ejes, 5, g.cx, g.cy, g.r);
        return <line key={f.competencia} x1={g.cx} y1={g.cy} x2={extremo.x} y2={extremo.y} className={estilos.eje} />;
      })}
      <path d={banda} fillRule="evenodd" className={estilos.banda} />
      <path d={centro} className={estilos.centro} />
      {filas.map((f, i) => {
        const p = punto(i, ejes, f.mu, g.cx, g.cy, g.r);
        const sinEvidencia = f.evidencia === 'insuficiente';
        return (
          <circle
            key={f.competencia}
            cx={p.x}
            cy={p.y}
            r={g.punto}
            className={sinEvidencia ? estilos.puntoHueco : estilos.punto}
            style={{ stroke: sinEvidencia ? f.color : undefined, fill: sinEvidencia ? undefined : f.color }}
          />
        );
      })}
      {!mini &&
        filas.map((f, i) => {
          const a = punto(i, ejes, 5, g.cx, g.cy, g.r + 26);
          const cos = (a.x - g.cx) / (g.r + 26);
          const sen = (a.y - g.cy) / (g.r + 26);
          const ancla = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
          const lineas = partirNombre(f.nombre);
          const alto = 16;
          const y0 = a.y - (sen < -0.5 ? (lineas.length - 1) * alto : sen > 0.5 ? -4 : ((lineas.length - 1) * alto) / 2 - 4);
          const x = a.x + (ancla === 'start' ? -10 : ancla === 'end' ? 10 : 0);
          return (
            <text key={f.competencia} x={x} y={y0} textAnchor={ancla} className={estilos.etiqueta}>
              {lineas.map((l, j) => (
                <tspan key={l} x={x} dy={j === 0 ? 0 : alto}>
                  {l}
                </tspan>
              ))}
            </text>
          );
        })}
      {!mini &&
        filas.map((f, i) => {
          const a = punto(i, ejes, 5, g.cx, g.cy, g.r + 9);
          return <circle key={`m-${f.competencia}`} cx={a.x} cy={a.y} r={3.5} style={{ fill: f.color }} />;
        })}
    </svg>
  );
}
