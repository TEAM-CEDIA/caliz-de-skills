import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Opcion } from '../../../domain/bank.schema';
import { useSonido } from '../../sonido';
import { TextoConGlosario } from '../Glosario';
import { BarraConfirmar } from './BarraConfirmar';
import { IconoArrastre, IconoFlecha } from './Iconos';
import { mover, ordenInicial } from './logica';
import { colorCarta, type PropsInteraccion } from './tipos';
import estilos from './Interacciones.module.css';

type Variante = 'ordenar' | 'secuenciar';
type Direccion = 'arriba' | 'abajo';

const soloVertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const COPIA: Record<Variante, { instruccion: string; inicio: string; fin: string }> = {
  ordenar: {
    instruccion: 'Arrastra por el asa o usa los botones Subir y Bajar. Arriba va lo más útil.',
    inicio: 'Más útil',
    fin: 'Menos útil',
  },
  secuenciar: {
    instruccion: 'Arrastra por el asa o usa los botones Subir y Bajar. Arriba va el primer paso.',
    inicio: 'Primero',
    fin: 'Después',
  },
};

interface PropsItem {
  opcion: Opcion;
  indiceColor: number;
  posicion: number;
  total: number;
  variante: Variante;
  deshabilitado?: boolean;
  onMover: (direccion: Direccion) => void;
  registrar: (clave: string, el: HTMLButtonElement | null) => void;
}

function ItemOrdenable({ opcion, indiceColor, posicion, total, variante, deshabilitado, onMover, registrar }: PropsItem) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: opcion.id,
    disabled: deshabilitado,
    attributes: { roleDescription: 'elemento reordenable' },
  });
  const estilo = {
    '--color-carta': colorCarta(indiceColor),
    transform: transform ? `translate3d(0, ${Math.round(transform.y)}px, 0)` : undefined,
    transition,
  } as CSSProperties;

  return (
    <li ref={setNodeRef} style={estilo} className={estilos.item} data-arrastrando={isDragging || undefined} data-variante={variante}>
      <button
        type="button"
        ref={setActivatorNodeRef}
        className={estilos.asa}
        {...attributes}
        {...listeners}
        disabled={deshabilitado}
        aria-label={`Mover «${opcion.texto}». Posición ${posicion + 1} de ${total}.`}
      >
        <span className={estilos.numero}>{posicion + 1}</span>
        <IconoArrastre className={estilos.puntos} width={18} height={18} />
      </button>
      <span className={estilos.itemCuerpo}>
        <span className={estilos.itemTexto}>
          <TextoConGlosario texto={opcion.texto} interactivo={false} />
        </span>
        <span className={estilos.flechas}>
          <button
            type="button"
            className={estilos.flecha}
            ref={(el) => registrar(`${opcion.id}:arriba`, el)}
            disabled={deshabilitado || posicion === 0}
            onClick={() => onMover('arriba')}
            aria-label={`Subir «${opcion.texto}»`}
          >
            <IconoFlecha direccion="arriba" />
          </button>
          <button
            type="button"
            className={estilos.flecha}
            ref={(el) => registrar(`${opcion.id}:abajo`, el)}
            disabled={deshabilitado || posicion === total - 1}
            onClick={() => onMover('abajo')}
            aria-label={`Bajar «${opcion.texto}»`}
          >
            <IconoFlecha direccion="abajo" />
          </button>
        </span>
      </span>
    </li>
  );
}

/**
 * Lista reordenable (ordenar y secuenciar): arrastrar con @dnd-kit (puntero y teclado:
 * Espacio para tomar, flechas para mover, Espacio para soltar, Escape para cancelar)
 * y, como alternativa a cada arrastre, botones Subir y Bajar en cada elemento (R9).
 * El orden inicial se baraja con el id del nodo como semilla (estable para e2e).
 */
export function ListaOrdenable({ nodo, onConfirmar, deshabilitado, etiquetadoPor, variante }: PropsInteraccion & { variante: Variante }) {
  const id = useId();
  const sonar = useSonido();
  const [orden, setOrden] = useState<string[]>(() => ordenInicial(nodo));
  const [aviso, setAviso] = useState('');
  const botones = useRef(new Map<string, HTMLButtonElement>());
  const focoPendiente = useRef<string | null>(null);

  const porId = new Map(nodo.opciones.map((o, i) => [o.id, { o, i }]));
  const texto = (oid: UniqueIdentifier) => porId.get(String(oid))?.o.texto ?? '';
  const posicion = (oid: UniqueIdentifier) => orden.indexOf(String(oid)) + 1;
  const copia = COPIA[variante];

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Tras mover con botones, el foco sigue al elemento (React lo reinsertó en el DOM).
  useEffect(() => {
    const clave = focoPendiente.current;
    if (!clave) return;
    focoPendiente.current = null;
    const [oid, dir] = clave.split(':') as [string, Direccion];
    const destino = botones.current.get(clave);
    const alterno = botones.current.get(`${oid}:${dir === 'arriba' ? 'abajo' : 'arriba'}`);
    (destino && !destino.disabled ? destino : alterno)?.focus();
  }, [orden]);

  const moverConBoton = (oid: string, dir: Direccion) => {
    const desde = orden.indexOf(oid);
    const hasta = dir === 'arriba' ? desde - 1 : desde + 1;
    if (hasta < 0 || hasta >= orden.length) return;
    focoPendiente.current = `${oid}:${dir}`;
    setOrden(mover(orden, desde, hasta));
    setAviso(`«${texto(oid)}» ahora está en la posición ${hasta + 1} de ${orden.length}.`);
    sonar('seleccion');
  };

  const alSoltar = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const desde = orden.indexOf(String(active.id));
    const hasta = orden.indexOf(String(over.id));
    setOrden(mover(orden, desde, hasta));
    sonar('seleccion');
  };

  const anuncios: Announcements = {
    onDragStart: ({ active }) =>
      `Tomaste «${texto(active.id)}», en la posición ${posicion(active.id)} de ${orden.length}. Usa las flechas arriba y abajo para moverlo; Espacio para soltar y Escape para cancelar.`,
    onDragOver: ({ active, over }) =>
      over ? `«${texto(active.id)}» pasa a la posición ${posicion(over.id)} de ${orden.length}.` : `«${texto(active.id)}» está fuera de la lista.`,
    onDragEnd: ({ active, over }) =>
      over ? `Soltaste «${texto(active.id)}» en la posición ${posicion(over.id)} de ${orden.length}.` : `Soltaste «${texto(active.id)}».`,
    onDragCancel: ({ active }) => `Movimiento cancelado. «${texto(active.id)}» vuelve a la posición ${posicion(active.id)}.`,
  };

  return (
    <div className={estilos.interaccion}>
      <p className={estilos.instruccion} id={`${id}-i`}>
        {copia.instruccion}
      </p>
      <div className={estilos.ordenMarco} data-variante={variante}>
        <p className={estilos.extremo} aria-hidden="true">
          <IconoFlecha direccion="arriba" width={18} height={18} /> {copia.inicio}
        </p>
        <DndContext
          sensors={sensores}
          collisionDetection={closestCenter}
          modifiers={[soloVertical]}
          onDragEnd={alSoltar}
          accessibility={{
            announcements: anuncios,
            screenReaderInstructions: {
              draggable:
                'Para reordenar, pulsa Espacio o Enter para tomar el elemento, muévelo con las flechas arriba y abajo y pulsa Espacio o Enter para soltarlo. Escape cancela. También puedes usar los botones Subir y Bajar.',
            },
          }}
        >
          <SortableContext items={orden} strategy={verticalListSortingStrategy}>
            <ol className={estilos.lista} aria-labelledby={etiquetadoPor} aria-describedby={`${id}-i`} data-variante={variante}>
              {orden.map((oid, posicionActual) => {
                const entrada = porId.get(oid);
                if (!entrada) return null;
                return (
                  <ItemOrdenable
                    key={oid}
                    opcion={entrada.o}
                    indiceColor={entrada.i}
                    posicion={posicionActual}
                    total={orden.length}
                    variante={variante}
                    deshabilitado={deshabilitado}
                    onMover={(dir) => moverConBoton(oid, dir)}
                    registrar={(clave, el) => {
                      if (el) botones.current.set(clave, el);
                      else botones.current.delete(clave);
                    }}
                  />
                );
              })}
            </ol>
          </SortableContext>
        </DndContext>
        <p className={estilos.extremo} aria-hidden="true">
          <IconoFlecha direccion="abajo" width={18} height={18} /> {copia.fin}
        </p>
      </div>
      <p className="solo-lector" aria-live="polite">
        {aviso}
      </p>
      <BarraConfirmar
        listo
        deshabilitado={deshabilitado}
        pista={variante === 'ordenar' ? 'Cuando el orden te convenza, confirma.' : 'Cuando la secuencia te convenza, confirma.'}
        onConfirmar={() => onConfirmar(variante === 'ordenar' ? { tipo: 'ordenar', orden } : { tipo: 'secuenciar', orden })}
      />
    </div>
  );
}

export function Ordenar(props: PropsInteraccion) {
  return <ListaOrdenable {...props} variante="ordenar" />;
}

export function Secuenciar(props: PropsInteraccion) {
  return <ListaOrdenable {...props} variante="secuenciar" />;
}
