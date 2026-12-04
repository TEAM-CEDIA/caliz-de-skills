import { useEffect, useId, useRef, useState, type ComponentType, type ReactNode } from 'react';
import type { Nodo, TipoInteraccion } from '../../domain/bank.schema';
import type { Seleccion } from '../../domain/tipos';
import { Boton } from '../atoms/Boton';
import { ChipsGlosario, TextoConGlosario } from '../molecules/Glosario';
import {
  Armar,
  Conectar,
  EleccionUnica,
  ElegirK,
  Insertar,
  MejorPeor,
  Ordenar,
  Presupuesto,
  Secuenciar,
  Zona,
  type PropsInteraccion,
} from '../molecules/interacciones';
import { feedbackDe, tituloFeedback } from '../molecules/interacciones/logica';
import { useSonido } from '../sonido';
import estilos from './NodoInteractivo.module.css';

export interface ResultadoNodo {
  seleccion: Seleccion;
  /** Desde que se montó el nodo hasta Confirmar (performance.now), en ms enteros. */
  duracion_ms: number;
}

const INTERACCION: Record<TipoInteraccion, ComponentType<PropsInteraccion>> = {
  eleccion_unica: EleccionUnica,
  elegir_k: ElegirK,
  ordenar: Ordenar,
  secuenciar: Secuenciar,
  presupuesto: Presupuesto,
  zona: Zona,
  mejor_peor: MejorPeor,
  conectar: Conectar,
  armar: Armar,
  insertar: Insertar,
};

const ETIQUETA_TIPO: Record<TipoInteraccion, string> = {
  eleccion_unica: 'Elige una',
  elegir_k: 'Elige varias',
  ordenar: 'Ordena',
  secuenciar: 'Secuencia',
  presupuesto: 'Reparte puntos',
  zona: 'Señala en el diagrama',
  mejor_peor: 'Mejor y peor',
  conectar: 'Conecta',
  armar: 'Arma el flujo',
  insertar: 'Repara el flujo',
};

/** Textos que la persona ve en la interacción (opciones, destinos, pasos y pieza), para los chips del glosario. */
function textosVisibles(nodo: Nodo): string[] {
  return [
    ...nodo.opciones.map((o) => o.texto),
    ...(nodo.destinos ?? []).map((d) => d.etiqueta),
    ...(nodo.flujo ?? []).flatMap((p) => (p.etiqueta ? [p.etiqueta] : [])),
    ...(nodo.pieza ? [nodo.pieza] : []),
  ];
}

interface Props {
  nodo: Nodo;
  /** Se llama al pulsar «Siguiente», tras ver el feedback. */
  onResponder: (resultado: ResultadoNodo) => void;
  /** Se llama justo al confirmar (antes del feedback). */
  onConfirmado?: (resultado: ResultadoNodo) => void;
  etiquetaSiguiente?: string;
  /** Línea sobre el enunciado (p. ej. el título del escenario). */
  antetitulo?: ReactNode;
}

/**
 * Un nodo jugable: enunciado (con glosario), la interacción según `tipo_interaccion`,
 * el feedback lúdico tras confirmar y el botón «Siguiente». Mide `duracion_ms` desde el
 * montaje hasta Confirmar. Usa `key={nodo.id}` para reiniciarlo entre nodos.
 */
export function NodoInteractivo({ nodo, onResponder, onConfirmado, etiquetaSiguiente = 'Siguiente', antetitulo }: Props) {
  const id = useId();
  const sonar = useSonido();
  const inicio = useRef(0);
  const titulo = useRef<HTMLHeadingElement>(null);
  const siguiente = useRef<HTMLDivElement>(null);
  const [resultado, setResultado] = useState<ResultadoNodo | null>(null);

  useEffect(() => {
    inicio.current = performance.now();
    titulo.current?.focus();
  }, []);

  useEffect(() => {
    if (resultado) siguiente.current?.querySelector('button')?.focus();
  }, [resultado]);

  const confirmar = (seleccion: Seleccion) => {
    if (resultado) return;
    const r = { seleccion, duracion_ms: Math.max(0, Math.round(performance.now() - inicio.current)) };
    setResultado(r);
    sonar('confirmar');
    onConfirmado?.(r);
  };

  const Interaccion = INTERACCION[nodo.tipo_interaccion];
  const lineas = resultado ? feedbackDe(nodo, resultado.seleccion) : [];

  return (
    <article className={estilos.nodo} data-tipo={nodo.tipo_interaccion}>
      <header className={estilos.cabecera}>
        <p className={estilos.antetitulo}>
          <span className={estilos.tipo}>{ETIQUETA_TIPO[nodo.tipo_interaccion]}</span>
          {antetitulo && <span className={estilos.escenario}>{antetitulo}</span>}
        </p>
        <h2 className={estilos.enunciado} id={`${id}-e`} ref={titulo} tabIndex={-1}>
          <TextoConGlosario texto={nodo.enunciado} />
        </h2>
        <ChipsGlosario textos={textosVisibles(nodo)} excluir={[nodo.enunciado]} />
      </header>

      <Interaccion nodo={nodo} onConfirmar={confirmar} deshabilitado={resultado !== null} etiquetadoPor={`${id}-e`} />

      <div className={estilos.vivo} aria-live="polite">
        {resultado && (
          <section className={estilos.feedback} aria-label="Comentario del Cáliz">
            <svg className={estilos.caliz} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
              <path className={estilos.calizLlama} d="M24 3c2 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2.5-6 3.6-9 .5 2.6 1.6 4 3 4.4C22 9 23 6 24 3z" />
              <path className={estilos.calizCopa} d="M10 22h28c0 8-5.6 13-12 14v5h6v4H16v-4h6v-5c-6.4-1-12-6-12-14z" />
            </svg>
            <div className={estilos.feedbackCuerpo}>
              <p className={estilos.feedbackTitulo}>{tituloFeedback(nodo)}</p>
              <ul className={estilos.lineas}>
                {lineas.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
      {resultado && (
        <div className={estilos.siguienteFila} ref={siguiente}>
          <Boton
            className={estilos.siguiente}
            onClick={() => {
              sonar('avance');
              onResponder(resultado);
            }}
          >
            {etiquetaSiguiente}
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Boton>
        </div>
      )}
    </article>
  );
}
