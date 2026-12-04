import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { huecosDe, type Opcion } from '../../../domain/bank.schema';
import { usePrefiereMovimientoReducido } from '../../hooks/usePrefiereMovimientoReducido';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { useSensoresPiezas } from './sensores';
import { GlifoOpcion } from './Iconos';
import { armadoCompleto, colocarPieza, huecoDePieza, ordenBandeja, quitarPieza, type Ranuras } from './logica';
import { colorCarta, type PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

const BANDEJA = 'bandeja';

/** Contenido visual de una pieza (chip con glifo y color propios). */
function Chip({ opcion, indice }: { opcion: Opcion; indice: number }) {
  return (
    <span className={estilos.arChip} style={{ '--color-carta': colorCarta(indice) } as CSSProperties}>
      <span className={estilos.arChipGlifo} aria-hidden="true">
        <GlifoOpcion indice={indice} width={18} height={18} />
      </span>
      <span className={estilos.arChipTexto}>
        <TextoConGlosario texto={opcion.texto} interactivo={false} />
      </span>
    </span>
  );
}

interface PropsPiezaBandeja {
  opcion: Opcion;
  indice: number;
  activa: boolean;
  deshabilitado?: boolean;
  onTocar: () => void;
  onTeclear: (e: KeyboardEvent) => void;
  registrar: (el: HTMLButtonElement | null) => void;
}

function PiezaBandeja({ opcion, indice, activa, deshabilitado, onTocar, onTeclear, registrar }: PropsPiezaBandeja) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: opcion.id, disabled: deshabilitado });
  return (
    <li>
      <button
        type="button"
        ref={(el) => {
          setNodeRef(el);
          registrar(el);
        }}
        {...listeners}
        className={estilos.arPieza}
        data-pieza={opcion.id}
        data-activa={activa || undefined}
        data-arrastrando={isDragging || undefined}
        aria-pressed={activa}
        disabled={deshabilitado}
        onClick={onTocar}
        onKeyDown={onTeclear}
      >
        <Chip opcion={opcion} indice={indice} />
      </button>
    </li>
  );
}

interface PropsHueco {
  huecoId: string;
  numero: number;
  total: number;
  pieza?: { opcion: Opcion; indice: number };
  hayActiva: boolean;
  deshabilitado?: boolean;
  onTocar: () => void;
  onTeclear: (e: KeyboardEvent) => void;
  registrar: (el: HTMLButtonElement | null) => void;
}

function Hueco({ huecoId, numero, total, pieza, hayActiva, deshabilitado, onTocar, onTeclear, registrar }: PropsHueco) {
  const drop = useDroppable({ id: huecoId, disabled: deshabilitado });
  // Una pieza colocada también se arrastra: a otro hueco o de vuelta a la bandeja.
  const drag = useDraggable({ id: pieza?.opcion.id ?? `vacio:${huecoId}`, disabled: deshabilitado || !pieza });
  const nombre = pieza ? `Hueco ${numero} de ${total}: ${pieza.opcion.texto}` : `Hueco ${numero} de ${total}: vacío`;
  return (
    <button
      type="button"
      ref={(el) => {
        drop.setNodeRef(el);
        drag.setNodeRef(el);
        registrar(el);
      }}
      {...(pieza ? drag.listeners : {})}
      className={estilos.arHueco}
      data-hueco={huecoId}
      data-lleno={pieza ? true : undefined}
      data-receptivo={hayActiva || drop.isOver || undefined}
      data-encima={drop.isOver || undefined}
      data-arrastrando={drag.isDragging || undefined}
      aria-label={nombre}
      disabled={deshabilitado}
      onClick={onTocar}
      onKeyDown={onTeclear}
    >
      {pieza ? (
        <Chip opcion={pieza.opcion} indice={pieza.indice} />
      ) : (
        <span className={estilos.arVacio} aria-hidden="true">
          ?
        </span>
      )}
    </button>
  );
}

function Bandeja({ children, vacia, hayArrastre, tituloId }: { children: ReactNode; vacia: boolean; hayArrastre: boolean; tituloId: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: BANDEJA });
  return (
    <div ref={setNodeRef} className={estilos.arBandeja} data-encima={isOver || undefined} data-receptiva={hayArrastre || undefined}>
      <p className={estilos.arBandejaTitulo} id={tituloId}>
        Piezas
      </p>
      {vacia ? <p className={estilos.arBandejaVacia}>Todas las piezas están en el flujo.</p> : children}
    </div>
  );
}

/**
 * Armar: un flujo lineal (pipeline) con huecos y una bandeja de piezas, algunas de más.
 * Formas equivalentes (R9, WCAG 2.5.7):
 * - arrastrar una pieza a un hueco (o de un hueco a otro, o de vuelta a la bandeja);
 * - tocar una pieza y luego un hueco;
 * - teclado: Enter en una pieza la toma y lleva el foco al primer hueco libre; Enter en un
 *   hueco la coloca. Enter en un hueco lleno sin pieza tomada la devuelve a la bandeja y la
 *   deja tomada, para moverla. Escape suelta la pieza.
 */
export function Armar({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const reducido = usePrefiereMovimientoReducido();
  const [ranuras, setRanuras] = useState<Ranuras>({});
  const [activa, setActiva] = useState<string>();
  const [arrastrada, setArrastrada] = useState<string>();
  const [aviso, setAviso] = useState('');
  const piezasEl = useRef(new Map<string, HTMLButtonElement>());
  const huecosEl = useRef(new Map<string, HTMLButtonElement>());

  const flujo = nodo.flujo ?? [];
  const huecos = huecosDe(nodo);
  const indiceDe = new Map(nodo.opciones.map((o, i) => [o.id, i]));
  const opcionDe = new Map(nodo.opciones.map((o) => [o.id, o]));
  const bandeja = ordenBandeja(nodo).filter((oid) => huecoDePieza(ranuras, oid) === undefined);
  const completo = armadoCompleto(nodo, ranuras);
  const llenos = huecos.filter((h) => ranuras[h.id] !== undefined).length;
  const numeroDe = new Map(huecos.map((h, i) => [h.id, i + 1]));
  const texto = (oid: string) => opcionDe.get(oid)?.texto ?? '';

  const colocar = (hid: string, oid: string) => {
    const nuevas = colocarPieza(ranuras, hid, oid);
    setRanuras(nuevas);
    setActiva(undefined);
    sonar('seleccion');
    setAviso(`«${texto(oid)}» va en el hueco ${numeroDe.get(hid) ?? ''}.`);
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
    setAviso(`Tomaste «${texto(oid)}». Ahora elige un hueco.`);
    const libre = huecos.find((h) => ranuras[h.id] === undefined) ?? huecos[0];
    if (libre) huecosEl.current.get(libre.id)?.focus({ preventScroll: true });
  };

  const tocarHueco = (hid: string) => {
    if (activa) {
      const nuevas = colocar(hid, activa);
      const siguiente = ordenBandeja(nodo).find((oid) => huecoDePieza(nuevas, oid) === undefined);
      const quedanHuecos = huecos.some((h) => nuevas[h.id] === undefined);
      if (siguiente && quedanHuecos) piezasEl.current.get(siguiente)?.focus({ preventScroll: true });
      return;
    }
    const actual = ranuras[hid];
    if (actual) {
      // Sin pieza tomada: la del hueco vuelve a la bandeja y queda tomada para moverla.
      setRanuras(quitarPieza(ranuras, hid));
      setActiva(actual);
      sonar('seleccion');
      setAviso(`«${texto(actual)}» salió del hueco ${numeroDe.get(hid) ?? ''} y está tomada. Elige otro hueco o pulsa Escape.`);
      return;
    }
    setAviso('Primero toca una pieza.');
  };

  const alTeclear = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && activa) {
      e.stopPropagation();
      setActiva(undefined);
      setAviso('Pieza soltada.');
    }
  };

  const sensores = useSensoresPiezas();

  const alEmpezar = ({ active }: DragStartEvent) => {
    setArrastrada(String(active.id));
    setActiva(undefined);
  };

  const alSoltar = ({ active, over }: DragEndEvent) => {
    setArrastrada(undefined);
    const oid = String(active.id);
    if (!over || !opcionDe.has(oid)) return;
    const destino = String(over.id);
    if (destino === BANDEJA) {
      const hid = huecoDePieza(ranuras, oid);
      if (hid) {
        setRanuras(quitarPieza(ranuras, hid));
        sonar('seleccion');
        setAviso(`«${texto(oid)}» volvió a la bandeja.`);
      }
      return;
    }
    if (numeroDe.has(destino)) colocar(destino, oid);
  };

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Toca una pieza y luego un hueco, o arrástrala. Sobran piezas: no todas van.
      </p>
      <DndContext
        sensors={sensores}
        collisionDetection={pointerWithin}
        onDragStart={alEmpezar}
        onDragEnd={alSoltar}
        onDragCancel={() => setArrastrada(undefined)}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Arrastras «${texto(String(active.id))}».`,
            onDragOver: ({ over }) =>
              over ? (String(over.id) === BANDEJA ? 'Sobre la bandeja.' : `Sobre el hueco ${numeroDe.get(String(over.id)) ?? ''}.`) : 'Fuera del flujo.',
            onDragEnd: ({ over }) => (over ? 'Pieza soltada.' : 'Soltaste fuera.'),
            onDragCancel: () => 'Arrastre cancelado.',
          },
          screenReaderInstructions: { draggable: 'Pulsa Enter para tomar la pieza y luego Enter sobre un hueco.' },
        }}
      >
        <div className={estilos.arLayout}>
        <div className={estilos.flMarco} role="group" aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`}>
          <ol className={estilos.flujo}>
            {flujo.map((p) => (
              <li key={p.id} className={estilos.flPaso} data-hueco={p.clave ? true : undefined}>
                {p.clave ? (
                  <Hueco
                    huecoId={p.id}
                    numero={numeroDe.get(p.id) ?? 0}
                    total={huecos.length}
                    pieza={
                      ranuras[p.id]
                        ? { opcion: opcionDe.get(ranuras[p.id] as string) as Opcion, indice: indiceDe.get(ranuras[p.id] as string) ?? 0 }
                        : undefined
                    }
                    hayActiva={activa !== undefined || arrastrada !== undefined}
                    deshabilitado={deshabilitado}
                    onTocar={() => tocarHueco(p.id)}
                    onTeclear={alTeclear}
                    registrar={(el) => {
                      if (el) huecosEl.current.set(p.id, el);
                      else huecosEl.current.delete(p.id);
                    }}
                  />
                ) : (
                  <span className={estilos.flFijo}>
                    <span>
                      <TextoConGlosario texto={p.etiqueta ?? ''} interactivo={false} />
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        <Bandeja
          tituloId={`${id}-bandeja`}
          vacia={bandeja.length === 0}
          hayArrastre={arrastrada !== undefined && huecoDePieza(ranuras, arrastrada) !== undefined}
        >
          <ul className={estilos.arPiezas} aria-labelledby={`${id}-bandeja`}>
            {bandeja.map((oid) => (
              <PiezaBandeja
                key={oid}
                opcion={opcionDe.get(oid) as Opcion}
                indice={indiceDe.get(oid) ?? 0}
                activa={activa === oid}
                deshabilitado={deshabilitado}
                onTocar={() => tocarPieza(oid)}
                onTeclear={alTeclear}
                registrar={(el) => {
                  if (el) piezasEl.current.set(oid, el);
                  else piezasEl.current.delete(oid);
                }}
              />
            ))}
          </ul>
        </Bandeja>
        </div>
        <DragOverlay dropAnimation={reducido ? null : undefined}>
          {arrastrada && opcionDe.has(arrastrada) ? (
            <span className={estilos.arFantasma}>
              <Chip opcion={opcionDe.get(arrastrada) as Opcion} indice={indiceDe.get(arrastrada) ?? 0} />
            </span>
          ) : null}
        </DragOverlay>
      </DndContext>
      <p className="solo-lector" aria-live="polite">
        {aviso}
      </p>
      <BarraConfirmar
        listo={completo}
        deshabilitado={deshabilitado}
        pista={completo ? '¡Flujo completo! Puedes confirmar.' : `${llenos} de ${huecos.length} huecos llenos.`}
        onConfirmar={() => completo && onConfirmar({ tipo: 'armar', ranuras })}
      />
    </div>
  );
}
