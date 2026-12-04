import { useEffect, useRef } from 'react';
import type { Escenario } from '../../domain/bank.schema';
import { Boton } from '../atoms/Boton';
import { TextoConGlosario } from '../molecules/Glosario';
import estilos from './NarrativaEscenario.module.css';

interface Props {
  escenario: Pick<Escenario, 'titulo' | 'narrativa'> & Partial<Pick<Escenario, 'contexto'>>;
  /** Texto sobre el título (p. ej. «Escenario 1 de 2»). */
  antetitulo?: string;
  etiquetaBoton?: string;
  onEmpezar: () => void;
  /** En la práctica el título es el h1 de la página. */
  nivelTitulo?: 1 | 2;
}

/** Carta de pergamino con el título y la narrativa del escenario (glosario incluido). */
export function NarrativaEscenario({ escenario, antetitulo, etiquetaBoton = 'Entrar al escenario', onEmpezar, nivelTitulo = 2 }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus(), []);
  const Titulo = nivelTitulo === 1 ? 'h1' : 'h2';
  const contexto = escenario.contexto === 'cedia' ? 'Caso CEDIA' : escenario.contexto === 'industria' ? 'Caso de industria' : undefined;

  return (
    <section className={estilos.carta} aria-labelledby="narrativa-titulo">
      <p className={estilos.antetitulo}>
        {antetitulo && <span>{antetitulo}</span>}
        {contexto && <span className={estilos.contexto}>{contexto}</span>}
      </p>
      <Titulo className={estilos.titulo} id="narrativa-titulo" ref={titulo} tabIndex={-1}>
        {escenario.titulo}
      </Titulo>
      <p className={estilos.relato}>
        <TextoConGlosario texto={escenario.narrativa} />
      </p>
      <div className={estilos.pie}>
        <Boton className={estilos.boton} onClick={onEmpezar}>
          {etiquetaBoton}
        </Boton>
      </div>
    </section>
  );
}
