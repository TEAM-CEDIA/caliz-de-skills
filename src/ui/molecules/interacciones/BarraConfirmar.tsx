import type { ReactNode } from 'react';
import { Boton } from '../../atoms/Boton';
import estilos from './Interacciones.module.css';

interface Props {
  listo: boolean;
  deshabilitado?: boolean;
  onConfirmar: () => void;
  /** Lo que falta para poder confirmar, o un estado (p. ej. «2 de 2»). */
  pista?: ReactNode;
  pistaId?: string;
}

/** Fila con la pista y el botón Confirmar. Nunca se envía solo. */
export function BarraConfirmar({ listo, deshabilitado, onConfirmar, pista, pistaId }: Props) {
  return (
    <div className={estilos.barra}>
      <p className={estilos.pista} id={pistaId}>
        {deshabilitado ? 'Decisión confirmada.' : pista}
      </p>
      <Boton className={estilos.confirmar} disabled={!listo || deshabilitado} onClick={onConfirmar} aria-describedby={pistaId}>
        {deshabilitado ? 'Confirmado' : 'Confirmar'}
      </Boton>
    </div>
  );
}
