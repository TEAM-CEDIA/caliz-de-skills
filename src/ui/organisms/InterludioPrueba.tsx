import { useEffect, useRef } from 'react';
import { Boton } from '../atoms/Boton';
import estilos from './InterludioPrueba.module.css';

const PRUEBAS = {
  1: {
    titulo: 'El Salón de los Ecos',
    texto: 'El Cáliz despierta y te pone delante sus primeros escenarios. Lee con calma: aquí no hay reloj que apure ni marcador que mire.',
  },
  2: {
    titulo: 'El Laberinto de Pergaminos',
    texto: 'Primera prueba completada. Las llamas crepitan con tus decisiones y el pasillo se abre hacia escenarios nuevos.',
  },
  3: {
    titulo: 'La Torre del Último Fuego',
    texto: 'El Cáliz leyó tus llamas y eligió tu última prueba. Una subida más y verás tu carta.',
  },
} as const;

interface Props {
  prueba: 1 | 2 | 3;
  decisionesRestantes: number;
  onContinuar: () => void;
}

/** Pausa lúdica antes de cada Prueba, con títulos originales. */
export function InterludioPrueba({ prueba, decisionesRestantes, onContinuar }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus(), []);
  const { titulo: nombre, texto } = PRUEBAS[prueba];

  return (
    <section className={estilos.interludio} aria-labelledby="interludio-titulo">
      <svg className={estilos.llamas} viewBox="0 0 168 72" aria-hidden="true" focusable="false">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${16 + i * 52} 0)`} data-estado={i + 1 < prueba ? 'hecha' : i + 1 === prueba ? 'actual' : 'pendiente'} className={estilos.llama}>
            <path className={estilos.fuego} d="M20 6c2.4 7 12 10.6 12 22a12 12 0 0 1-24 0c0-6 3.6-9.4 5.4-13.4.8 3.8 2.4 5.8 4.4 6.4-.6-5.8.4-10.6 2.2-15z" />
            <path className={estilos.base} d="M8 50h24l-3 14H11z" />
          </g>
        ))}
      </svg>
      <p className={estilos.antetitulo}>Prueba {prueba} de 3</p>
      <h1 className={estilos.titulo} id="interludio-titulo" ref={titulo} tabIndex={-1}>
        {nombre}
      </h1>
      <p className={estilos.texto}>{texto}</p>
      <p className={estilos.restantes}>
        {decisionesRestantes === 1 ? 'Queda 1 decisión' : `Quedan ${decisionesRestantes} decisiones`} en total.
      </p>
      <Boton className={estilos.boton} onClick={onContinuar}>
        Comenzar la Prueba {prueba}
      </Boton>
    </section>
  );
}
