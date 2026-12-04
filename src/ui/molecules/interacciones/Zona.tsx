import { useId, useState, type CSSProperties } from 'react';
import { useSonido } from '../../sonido';
import { BarraConfirmar } from './BarraConfirmar';
import { IconoCheck } from './Iconos';
import { centro, partirEtiqueta, segmentoFlecha } from './logica';
import type { PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

const FUENTE = 14;
const ALTO_LINEA = 16;

/**
 * Zona: el diagrama se dibuja en SVG desde los datos (cajas, flechas con punta y etiquetas).
 * Encima van radios nativos, uno por caja elegible, posicionados en porcentaje: se eligen
 * con clic, toque o flechas. Debajo hay una lista de texto equivalente (mismo estado).
 */
export function Zona({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const [elegida, setElegida] = useState<string>();
  const diagrama = nodo.diagrama;
  if (!diagrama) return <p className={estilos.instruccion}>Este nodo no trae diagrama.</p>;

  const { ancho, alto, cajas, flechas } = diagrama;
  const porId = new Map(cajas.map((c) => [c.id, c]));
  const opcion = (oid: string) => nodo.opciones.find((o) => o.id === oid);
  const nombreCaja = (cid: string) => porId.get(cid)?.etiqueta ?? cid;
  const descripcion = `Diagrama: ${flechas.map((f) => `${nombreCaja(f.de)} hacia ${nombreCaja(f.a)}${f.etiqueta ? ` (${f.etiqueta})` : ''}`).join('; ')}.`;
  const marcador = `${id}-punta`;

  const elegir = (oid: string) => {
    setElegida(oid);
    sonar('seleccion');
  };

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Toca una caja con borde brillante o elígela en la lista de abajo.
      </p>
      <fieldset className={estilos.grupo} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} disabled={deshabilitado}>
        <p className={estilos.zonaDeslizar} aria-hidden="true">
          Desliza el diagrama hacia los lados para verlo entero.
        </p>
        <div className={estilos.zonaMarco}>
          <div className={estilos.zonaLienzo} style={{ aspectRatio: `${ancho} / ${alto}` }}>
            <svg className={estilos.zonaSvg} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={descripcion}>
              <defs>
                <marker id={marcador} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 10 5 0 10z" className={estilos.zonaPunta} />
                </marker>
              </defs>
              {flechas.map((f) => {
                const de = porId.get(f.de);
                const a = porId.get(f.a);
                if (!de || !a) return null;
                const s = segmentoFlecha(de, a, 3);
                return (
                  <g key={`${f.de}-${f.a}`}>
                    <line {...s} className={estilos.zonaFlecha} markerEnd={`url(#${marcador})`} />
                    {f.etiqueta && (
                      <text x={(s.x1 + s.x2) / 2} y={(s.y1 + s.y2) / 2 - 6} className={estilos.zonaEtiquetaFlecha} textAnchor="middle">
                        {f.etiqueta}
                      </text>
                    )}
                  </g>
                );
              })}
              {cajas.map((c) => {
                const m = centro(c);
                const lineas = partirEtiqueta(c.etiqueta, c.w - 12, FUENTE);
                const y0 = m.y - ((lineas.length - 1) * ALTO_LINEA) / 2;
                const activa = c.opcion_id !== undefined && c.opcion_id === elegida;
                return (
                  <g key={c.id} className={c.opcion_id ? estilos.zonaCajaElegible : estilos.zonaCaja} data-elegida={activa || undefined}>
                    <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="10" />
                    <text x={m.x} textAnchor="middle" dominantBaseline="central">
                      {lineas.map((l, i) => (
                        <tspan key={i} x={m.x} y={y0 + i * ALTO_LINEA}>
                          {l}
                        </tspan>
                      ))}
                    </text>
                  </g>
                );
              })}
            </svg>
            {cajas.map((c) => {
              if (!c.opcion_id) return null;
              const oid = c.opcion_id;
              const estilo: CSSProperties = {
                left: `${(c.x / ancho) * 100}%`,
                top: `${(c.y / alto) * 100}%`,
                width: `${(c.w / ancho) * 100}%`,
                height: `${(c.h / alto) * 100}%`,
              };
              return (
                <label key={c.id} className={estilos.zonaBoton} style={estilo} data-elegida={elegida === oid || undefined}>
                  <input
                    className={estilos.entrada}
                    type="radio"
                    name={`${id}-mapa`}
                    value={oid}
                    checked={elegida === oid}
                    onChange={() => elegir(oid)}
                  />
                  <span className="solo-lector">{c.etiqueta}</span>
                  {elegida === oid && (
                    <span className={estilos.zonaCheck} aria-hidden="true">
                      <IconoCheck width={14} height={14} />
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
        <p className={estilos.zonaLeyenda}>
          <span className={estilos.zonaMuestra} aria-hidden="true" /> Se puede elegir
          <span className={estilos.zonaMuestraGris} aria-hidden="true" /> Solo contexto
        </p>
      </fieldset>
      <fieldset className={estilos.zonaLista} disabled={deshabilitado}>
        <legend className={estilos.zonaListaTitulo}>O elige en la lista</legend>
        <div className={estilos.zonaListaOpciones}>
          {cajas
            .filter((c) => c.opcion_id)
            .map((c) => {
              const oid = c.opcion_id as string;
              return (
                <label key={c.id} className={estilos.zonaItem} data-elegida={elegida === oid || undefined}>
                  <input type="radio" name={`${id}-lista`} value={oid} checked={elegida === oid} onChange={() => elegir(oid)} />
                  <span>{opcion(oid)?.texto ?? c.etiqueta}</span>
                </label>
              );
            })}
        </div>
      </fieldset>
      <BarraConfirmar
        listo={elegida !== undefined}
        deshabilitado={deshabilitado}
        pista={elegida ? `Elegiste: ${opcion(elegida)?.texto ?? ''}.` : 'Aún no eliges una zona.'}
        onConfirmar={() => elegida && onConfirmar({ tipo: 'zona', opcion: elegida })}
      />
    </div>
  );
}
