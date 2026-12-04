import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  DndContext,
  pointerWithin,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragMoveEvent,
} from '@dnd-kit/core';
import type { Destino, Opcion } from '../../../domain/bank.schema';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { coordenadasInicio, useSensoresPiezas } from './sensores';
import { GlifoOpcion } from './Iconos';
import { alternarConexion, conexionesCompletas, ordenColumna, type Conexiones } from './logica';
import { colorCarta, type PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

interface Punto {
  x: number;
  y: number;
}

interface Geometria {
  piezas: Record<string, Punto>;
  destinos: Record<string, Punto>;
}

const GEOMETRIA_VACIA: Geometria = { piezas: {}, destinos: {} };

/** Curva suave de la pieza (borde derecho) al destino (borde izquierdo). */
function curva(a: Punto, b: Punto): string {
  const dx = Math.max(24, (b.x - a.x) / 2);
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

const centroDe = (el: Element, base: DOMRect): Punto => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top };
};

interface PropsPieza {
  opcion: Opcion;
  indice: number;
  destino?: Destino;
  activa: boolean;
  deshabilitado?: boolean;
  onTocar: () => void;
  onTeclear: (e: KeyboardEvent) => void;
  registrar: (el: HTMLButtonElement | null) => void;
}

function Pieza({ opcion, indice, destino, activa, deshabilitado, onTocar, onTeclear, registrar }: PropsPieza) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: opcion.id, disabled: deshabilitado });
  return (
    <li className={estilos.cxFila} style={{ '--color-carta': colorCarta(indice) } as CSSProperties}>
      <button
        type="button"
        ref={(el) => {
          setNodeRef(el);
          registrar(el);
        }}
        {...listeners}
        className={estilos.cxPieza}
        data-pieza={opcion.id}
        data-activa={activa || undefined}
        data-unida={destino ? true : undefined}
        data-arrastrando={isDragging || undefined}
        aria-pressed={activa}
        disabled={deshabilitado}
        onClick={onTocar}
        onKeyDown={onTeclear}
      >
        <span className={estilos.glifoChico} aria-hidden="true">
          <GlifoOpcion indice={indice} width={20} height={20} />
        </span>
        <span className={estilos.cxTexto}>
          <TextoConGlosario texto={opcion.texto} interactivo={false} />
          <span className={estilos.cxEstado}>{destino ? `→ ${destino.etiqueta}` : 'Sin unir'}</span>
        </span>
        <span className={estilos.cxNudo} data-nudo aria-hidden="true" />
      </button>
    </li>
  );
}

interface PropsDestino {
  destino: Destino;
  unidas: { opcion: Opcion; indice: number }[];
  hayActiva: boolean;
  deshabilitado?: boolean;
  onTocar: () => void;
  onTeclear: (e: KeyboardEvent) => void;
  registrar: (el: HTMLButtonElement | null) => void;
}

function DestinoBoton({ destino, unidas, hayActiva, deshabilitado, onTocar, onTeclear, registrar }: PropsDestino) {
  const { setNodeRef, isOver } = useDroppable({ id: destino.id, disabled: deshabilitado });
  return (
    <li className={estilos.cxFila}>
      <button
        type="button"
        ref={(el) => {
          setNodeRef(el);
          registrar(el);
        }}
        className={estilos.cxDestino}
        data-destino={destino.id}
        data-receptivo={hayActiva || isOver || undefined}
        data-encima={isOver || undefined}
        disabled={deshabilitado}
        onClick={onTocar}
        onKeyDown={onTeclear}
      >
        <span className={estilos.cxPuerto} data-puerto aria-hidden="true" />
        <span className={estilos.cxEtiqueta}>
          <TextoConGlosario texto={destino.etiqueta} interactivo={false} />
        </span>
        <span className={estilos.cxMarcas} aria-hidden="true">
          {unidas.map(({ opcion, indice }) => (
            <span key={opcion.id} className={estilos.cxMarca} style={{ '--color-carta': colorCarta(indice) } as CSSProperties}>
              <GlifoOpcion indice={indice} width={14} height={14} />
            </span>
          ))}
        </span>
        <span className="solo-lector">
          {unidas.length === 0 ? ', sin piezas' : `, ${unidas.length} ${unidas.length === 1 ? 'pieza' : 'piezas'}`}
        </span>
      </button>
    </li>
  );
}

/**
 * Conectar: dos columnas. Cada pieza de la izquierda se une a un destino de la derecha
 * (varias pueden ir al mismo). Tres formas equivalentes (R9, WCAG 2.5.7):
 * - arrastrar la pieza hasta el destino (puntero; se dibuja el hilo en vivo);
 * - tocar la pieza y luego el destino;
 * - teclado: Enter en la pieza la toma y lleva el foco a los destinos; Enter en un destino
 *   la une y el foco pasa a la siguiente pieza sin unir. Escape suelta la pieza.
 * Tocar el destino al que ya está unida la pieza la desune.
 */
export function Conectar({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const [conexiones, setConexiones] = useState<Conexiones>({});
  const [activa, setActiva] = useState<string>();
  const [aviso, setAviso] = useState('');
  const [geo, setGeo] = useState<Geometria>(GEOMETRIA_VACIA);
  const [hiloVivo, setHiloVivo] = useState<{ desde: string; hasta: Punto } | null>(null);
  const tablero = useRef<HTMLDivElement>(null);
  const piezasEl = useRef(new Map<string, HTMLButtonElement>());
  const destinosEl = useRef(new Map<string, HTMLButtonElement>());

  const destinos = nodo.destinos ?? [];
  const indiceDe = new Map(nodo.opciones.map((o, i) => [o.id, i]));
  const opcionDe = new Map(nodo.opciones.map((o) => [o.id, o]));
  const destinoDe = new Map(destinos.map((d) => [d.id, d]));
  const columna = ordenColumna(nodo);
  const completas = conexionesCompletas(nodo, conexiones);
  const unidas = Object.keys(conexiones).length;

  const medir = useCallback(() => {
    const t = tablero.current;
    if (!t) return;
    const base = t.getBoundingClientRect();
    const piezas: Record<string, Punto> = {};
    const puertos: Record<string, Punto> = {};
    for (const [oid, el] of piezasEl.current) {
      const nudo = el.querySelector('[data-nudo]');
      if (nudo) piezas[oid] = centroDe(nudo, base);
    }
    for (const [did, el] of destinosEl.current) {
      const puerto = el.querySelector('[data-puerto]');
      if (puerto) puertos[did] = centroDe(puerto, base);
    }
    const nueva: Geometria = { piezas, destinos: puertos };
    setGeo((vieja) => (JSON.stringify(vieja) === JSON.stringify(nueva) ? vieja : nueva));
  }, []);

  // Los hilos dependen del layout: se miden tras cada cambio y al redimensionar.
  useLayoutEffect(medir, [medir, conexiones, activa]);
  useEffect(() => {
    const t = tablero.current;
    if (!t || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => medir());
    ro.observe(t);
    return () => ro.disconnect();
  }, [medir]);

  const unir = (oid: string, did: string) => {
    const antes = conexiones[oid];
    const nuevas = alternarConexion(conexiones, oid, did);
    setConexiones(nuevas);
    setActiva(undefined);
    sonar('seleccion');
    const texto = opcionDe.get(oid)?.texto ?? '';
    const etiqueta = destinoDe.get(did)?.etiqueta ?? '';
    setAviso(antes === did ? `«${texto}» quedó sin unir.` : `«${texto}» unida a «${etiqueta}».`);
    return nuevas;
  };

  const tocarPieza = (oid: string) => {
    if (activa === oid) {
      setActiva(undefined);
      setAviso('Pieza soltada.');
      return;
    }
    setActiva(oid);
    sonar('seleccion');
    setAviso(`Tomaste «${opcionDe.get(oid)?.texto ?? ''}». Ahora elige su destino.`);
    // Teclado: el foco salta al destino actual o al primero.
    const destinoActual = conexiones[oid];
    const objetivo = (destinoActual && destinosEl.current.get(destinoActual)) || destinosEl.current.get(destinos[0]?.id ?? '');
    objetivo?.focus({ preventScroll: true });
  };

  const tocarDestino = (did: string) => {
    if (!activa) {
      setAviso('Primero toca una pieza de la izquierda.');
      return;
    }
    const nuevas = unir(activa, did);
    // El foco pasa a la siguiente pieza sin unir (si queda alguna).
    const siguiente = columna.find((oid) => nuevas[oid] === undefined);
    if (siguiente) piezasEl.current.get(siguiente)?.focus({ preventScroll: true });
  };

  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && activa) {
      e.stopPropagation();
      const oid = activa;
      setActiva(undefined);
      setAviso('Pieza soltada.');
      piezasEl.current.get(oid)?.focus();
    }
  };

  const sensores = useSensoresPiezas();

  const alMover = ({ active, delta, activatorEvent }: DragMoveEvent) => {
    const t = tablero.current;
    const inicio = coordenadasInicio(activatorEvent);
    if (!t || !inicio) return;
    const base = t.getBoundingClientRect();
    setHiloVivo({ desde: String(active.id), hasta: { x: inicio.x + delta.x - base.left, y: inicio.y + delta.y - base.top } });
  };

  const alSoltar = ({ active, over }: DragEndEvent) => {
    setHiloVivo(null);
    if (over && destinoDe.has(String(over.id))) unir(String(active.id), String(over.id));
  };

  const vivo = hiloVivo && geo.piezas[hiloVivo.desde];

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Toca una pieza y luego su destino, o arrástrala hasta él. Varias piezas pueden ir al mismo destino.
      </p>
      <DndContext
        sensors={sensores}
        collisionDetection={pointerWithin}
        onDragMove={alMover}
        onDragEnd={alSoltar}
        onDragCancel={() => setHiloVivo(null)}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Arrastras «${opcionDe.get(String(active.id))?.texto ?? ''}».`,
            onDragOver: ({ over }) => (over ? `Sobre «${destinoDe.get(String(over.id))?.etiqueta ?? ''}».` : 'Fuera de los destinos.'),
            onDragEnd: ({ over }) => (over ? `Soltaste sobre «${destinoDe.get(String(over.id))?.etiqueta ?? ''}».` : 'Soltaste fuera.'),
            onDragCancel: () => 'Arrastre cancelado.',
          },
          screenReaderInstructions: { draggable: 'Pulsa Enter para tomar la pieza y luego Enter sobre su destino.' },
        }}
      >
        <div className={estilos.cxTablero} ref={tablero} role="group" aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`}>
          <svg className={estilos.cxHilos} aria-hidden="true" focusable="false">
            {Object.entries(conexiones).map(([oid, did]) => {
              const a = geo.piezas[oid];
              const b = geo.destinos[did];
              if (!a || !b) return null;
              return (
                <path
                  key={`${oid}-${did}`}
                  d={curva(a, b)}
                  pathLength={1}
                  className={estilos.cxHilo}
                  style={{ '--color-carta': colorCarta(indiceDe.get(oid) ?? 0) } as CSSProperties}
                />
              );
            })}
            {vivo && hiloVivo && (
              <path
                d={curva(vivo, hiloVivo.hasta)}
                className={estilos.cxHiloVivo}
                style={{ '--color-carta': colorCarta(indiceDe.get(hiloVivo.desde) ?? 0) } as CSSProperties}
              />
            )}
          </svg>
          <ul className={estilos.cxColumna} aria-label="Piezas">
            {columna.map((oid) => {
              const o = opcionDe.get(oid);
              if (!o) return null;
              const did = conexiones[oid];
              return (
                <Pieza
                  key={oid}
                  opcion={o}
                  indice={indiceDe.get(oid) ?? 0}
                  destino={did ? destinoDe.get(did) : undefined}
                  activa={activa === oid}
                  deshabilitado={deshabilitado}
                  onTocar={() => tocarPieza(oid)}
                  onTeclear={alTeclear}
                  registrar={(el) => {
                    if (el) piezasEl.current.set(oid, el);
                    else piezasEl.current.delete(oid);
                  }}
                />
              );
            })}
          </ul>
          <ul className={`${estilos.cxColumna} ${estilos.cxDestinos}`} aria-label="Destinos">
            {destinos.map((d) => (
              <DestinoBoton
                key={d.id}
                destino={d}
                unidas={columna
                  .filter((oid) => conexiones[oid] === d.id)
                  .map((oid) => ({ opcion: opcionDe.get(oid) as Opcion, indice: indiceDe.get(oid) ?? 0 }))}
                hayActiva={activa !== undefined}
                deshabilitado={deshabilitado}
                onTocar={() => tocarDestino(d.id)}
                onTeclear={alTeclear}
                registrar={(el) => {
                  if (el) destinosEl.current.set(d.id, el);
                  else destinosEl.current.delete(d.id);
                }}
              />
            ))}
          </ul>
        </div>
      </DndContext>
      <p className="solo-lector" aria-live="polite">
        {aviso}
      </p>
      <BarraConfirmar
        listo={completas}
        deshabilitado={deshabilitado}
        pista={completas ? '¡Todo unido! Puedes confirmar.' : `${unidas} de ${nodo.opciones.length} piezas unidas.`}
        onConfirmar={() => completas && onConfirmar({ tipo: 'conectar', conexiones })}
      />
    </div>
  );
}
