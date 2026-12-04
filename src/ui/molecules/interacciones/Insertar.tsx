import { useId, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from '@dnd-kit/core';
import type { Opcion } from '../../../domain/bank.schema';
import { usePrefiereMovimientoReducido } from '../../hooks/usePrefiereMovimientoReducido';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { useSensoresPiezas } from './sensores';
import { GlifoOpcion, IconoMas } from './Iconos';
import type { PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

const PIEZA = 'pieza';
/** Glifo y color fijos de la pieza a insertar: el escudo, en ámbar. */
const GLIFO_PIEZA = 4;

function ChipPieza({ texto }: { texto: string }) {
  return (
    <span className={estilos.inPiezaChip}>
      <span className={estilos.inPiezaGlifo} aria-hidden="true">
        <GlifoOpcion indice={GLIFO_PIEZA} width={18} height={18} />
      </span>
      <span>
        <TextoConGlosario texto={texto} interactivo={false} />
      </span>
    </span>
  );
}

function PiezaArrastrable({ texto, deshabilitado, colocada }: { texto: string; deshabilitado?: boolean; colocada: boolean }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: PIEZA, disabled: deshabilitado });
  // Solo para puntero: con teclado se eligen los puntos del flujo (radios).
  return (
    <div className={estilos.inPiezaFila}>
      <span
        ref={setNodeRef}
        {...listeners}
        className={estilos.inPieza}
        data-arrastrable="pieza"
        data-arrastrando={isDragging || undefined}
        data-colocada={colocada || undefined}
        aria-hidden="true"
      >
        <ChipPieza texto={texto} />
      </span>
      <span className={estilos.inPiezaPista} aria-hidden="true">
        {colocada ? 'Puedes moverla a otro punto.' : 'Arrástrala a una flecha ＋ o toca la flecha.'}
      </span>
    </div>
  );
}

interface PropsPunto {
  opcion: Opcion;
  nombre: string;
  elegida: boolean;
  pieza: string;
  hayArrastre: boolean;
  onElegir: () => void;
}

/** Un punto del flujo donde puede ir la pieza: radio nativo + zona de soltar. */
function Punto({ opcion, nombre, elegida, pieza, hayArrastre, onElegir }: PropsPunto) {
  const { setNodeRef, isOver } = useDroppable({ id: opcion.id });
  return (
    <li className={estilos.inHueco} data-elegida={elegida || undefined}>
      <label
        ref={setNodeRef}
        className={estilos.inPunto}
        data-elegida={elegida || undefined}
        data-encima={isOver || undefined}
        data-receptivo={hayArrastre || undefined}
      >
        <input className={estilos.entrada} type="radio" name={nombre} value={opcion.id} checked={elegida} onChange={onElegir} />
        <span className="solo-lector">{opcion.texto}</span>
        {elegida ? (
          <ChipPieza texto={pieza} />
        ) : (
          <span className={estilos.inMas} aria-hidden="true">
            <IconoMas width={18} height={18} />
          </span>
        )}
      </label>
    </li>
  );
}

/**
 * Insertar: «repara el flujo». Un pipeline lineal y una pieza (p. ej. un quality check)
 * que hay que meter en un punto. Cada punto es una opción con su lente y nivel (como zona).
 * Formas equivalentes (R9, WCAG 2.5.7): arrastrar la pieza a una flecha ＋, tocar la
 * flecha, o con teclado recorrer los puntos con Tab y las flechas (radios nativos).
 */
export function Insertar({ nodo, onConfirmar, deshabilitado, etiquetadoPor }: PropsInteraccion) {
  const id = useId();
  const sonar = useSonido();
  const reducido = usePrefiereMovimientoReducido();
  const [elegida, setElegida] = useState<string>();
  const [arrastrando, setArrastrando] = useState(false);
  const flujo = nodo.flujo ?? [];
  const pieza = nodo.pieza ?? 'Pieza';
  const opcionDe = new Map(nodo.opciones.map((o) => [o.id, o]));

  const elegir = (oid: string) => {
    setElegida(oid);
    sonar('seleccion');
  };

  const sensores = useSensoresPiezas();
  const alSoltar = ({ over }: DragEndEvent) => {
    setArrastrando(false);
    if (over && opcionDe.has(String(over.id))) elegir(String(over.id));
  };

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        Mete la pieza en el punto del flujo donde la pondrías: arrástrala o toca una flecha ＋.
      </p>
      <DndContext
        sensors={sensores}
        collisionDetection={pointerWithin}
        onDragStart={() => setArrastrando(true)}
        onDragEnd={alSoltar}
        onDragCancel={() => setArrastrando(false)}
        accessibility={{
          announcements: {
            onDragStart: () => `Arrastras «${pieza}».`,
            onDragOver: ({ over }) => (over ? `Sobre «${opcionDe.get(String(over.id))?.texto ?? ''}».` : 'Fuera del flujo.'),
            onDragEnd: ({ over }) => (over ? `Soltaste en «${opcionDe.get(String(over.id))?.texto ?? ''}».` : 'Soltaste fuera.'),
            onDragCancel: () => 'Arrastre cancelado.',
          },
        }}
      >
        {!deshabilitado && <PiezaArrastrable texto={pieza} deshabilitado={deshabilitado} colocada={elegida !== undefined} />}
        <fieldset
          className={`${estilos.grupo} ${estilos.flMarco}`}
          aria-labelledby={etiquetadoPor}
          aria-describedby={`${id}-i`}
          disabled={deshabilitado}
        >
          <ol className={`${estilos.flujo} ${estilos.inFlujo}`}>
            {flujo.flatMap((p) => {
              const items = [
                <li key={p.id} className={estilos.flPaso}>
                  <span className={estilos.flFijo}>
                    <span>
                      <TextoConGlosario texto={p.etiqueta ?? ''} interactivo={false} />
                    </span>
                  </span>
                </li>,
              ];
              const o = p.opcion_id ? opcionDe.get(p.opcion_id) : undefined;
              if (o) {
                items.push(
                  <Punto
                    key={`${p.id}-punto`}
                    opcion={o}
                    nombre={`${id}-punto`}
                    elegida={elegida === o.id}
                    pieza={pieza}
                    hayArrastre={arrastrando}
                    onElegir={() => elegir(o.id)}
                  />,
                );
              }
              return items;
            })}
          </ol>
        </fieldset>
        <DragOverlay dropAnimation={reducido ? null : undefined}>
          {arrastrando ? (
            <span className={estilos.arFantasma}>
              <ChipPieza texto={pieza} />
            </span>
          ) : null}
        </DragOverlay>
      </DndContext>
      <BarraConfirmar
        listo={elegida !== undefined}
        deshabilitado={deshabilitado}
        pista={elegida ? `Elegiste: ${(opcionDe.get(elegida)?.texto ?? '').replace(/[.…]+$/u, '')}.` : 'Aún no metes la pieza.'}
        onConfirmar={() => elegida && onConfirmar({ tipo: 'insertar', opcion: elegida })}
      />
    </div>
  );
}
