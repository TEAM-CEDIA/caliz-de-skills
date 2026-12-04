import type { AvatarModelo } from '../../domain/avatar';

type Props = { modelo: AvatarModelo; tamano?: number; etiqueta: string };

/** Identicon 5×5 en SVG, dibujado con <rect> (sin innerHTML). */
export function Avatar({ modelo, tamano = 96, etiqueta }: Props) {
  const celda = 10;
  const margen = 5;
  const lado = celda * 5 + margen * 2;
  return (
    <svg width={tamano} height={tamano} viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={etiqueta} shapeRendering="crispEdges">
      <rect width={lado} height={lado} rx={6} fill={modelo.fondo} />
      {modelo.celdas.flatMap((fila, y) =>
        fila.map((on, x) =>
          on ? <rect key={`${x}-${y}`} x={margen + x * celda} y={margen + y * celda} width={celda} height={celda} fill={modelo.color} /> : null,
        ),
      )}
    </svg>
  );
}
