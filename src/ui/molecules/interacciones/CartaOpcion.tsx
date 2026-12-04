import type { CSSProperties, ReactNode } from 'react';
import { TextoConGlosario } from '../Glosario';
import { GlifoOpcion, IconoCheck } from './Iconos';
import { colorCarta } from './tipos';
import estilos from './Interacciones.module.css';

interface Props {
  indice: number;
  tipo: 'radio' | 'checkbox';
  nombre: string;
  valor: string;
  texto: string;
  elegida: boolean;
  onCambiar: () => void;
  describedBy?: string;
  extra?: ReactNode;
}

/**
 * Carta grande de color con glifo propio (el color nunca es la única señal).
 * Usa un input nativo (radio o checkbox) que cubre la carta: semántica, flechas y
 * espacio vienen gratis del navegador.
 */
export function CartaOpcion({ indice, tipo, nombre, valor, texto, elegida, onCambiar, describedBy, extra }: Props) {
  return (
    <label
      className={estilos.carta}
      data-elegida={elegida || undefined}
      data-tipo={tipo}
      style={{ '--color-carta': colorCarta(indice) } as CSSProperties}
    >
      <input
        className={estilos.entrada}
        type={tipo}
        name={nombre}
        value={valor}
        checked={elegida}
        onChange={onCambiar}
        aria-describedby={describedBy}
      />
      <span className={estilos.glifo}>
        <GlifoOpcion indice={indice} />
      </span>
      <span className={estilos.cartaTexto}>
        <TextoConGlosario texto={texto} interactivo={false} />
        {extra}
      </span>
      <span className={estilos.marca} aria-hidden="true">
        {elegida && <IconoCheck width={18} height={18} />}
      </span>
    </label>
  );
}
