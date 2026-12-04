import { useId, type Ref } from 'react';
import type { AvatarModelo } from '../../domain/avatar';
import { Avatar } from '../atoms/Avatar';
import { PergaminoQuemado } from './PergaminoQuemado';
import estilos from './TarjetaQuemada.module.css';

/**
 * `<TarjetaQuemada nombre avatar onComenzar tituloRef? />` — la tarjeta de borde quemado
 * que sale del cáliz con el avatar y el nombre (como texto) y el botón «Comenzar».
 * `tituloRef` apunta al `<h2>` (tabIndex -1) para mover allí el foco cuando aparece.
 */
type Props = {
  nombre: string;
  avatar: AvatarModelo;
  onComenzar: () => void;
  tituloRef?: Ref<HTMLHeadingElement>;
  className?: string;
};

export function TarjetaQuemada({ nombre, avatar, onComenzar, tituloRef, className }: Props) {
  const idNombre = `${useId()}-nombre`;
  return (
    <article className={[estilos.brasa, className].filter(Boolean).join(' ')} aria-labelledby={idNombre}>
      <PergaminoQuemado semilla={7} tamano="tarjeta" className={estilos.tarjeta}>
        <p className={estilos.antetitulo}>El cáliz ha pronunciado</p>
        <div className={estilos.marco}>
          <Avatar modelo={avatar} tamano={92} etiqueta={`Avatar de ${nombre}`} />
        </div>
        <h2 id={idNombre} ref={tituloRef} tabIndex={-1} className={estilos.nombre}>
          {nombre}
        </h2>
        <div className={estilos.adorno} aria-hidden="true" />
        <p className={estilos.texto}>
          Tu carta de stats empieza aquí. Primero, una ronda de práctica sin puntaje para calentar la varita.
        </p>
        <button type="button" className={estilos.comenzar} onClick={onComenzar}>
          Comenzar
        </button>
      </PergaminoQuemado>
    </article>
  );
}
