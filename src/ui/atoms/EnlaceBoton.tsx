import type { AnchorHTMLAttributes } from 'react';
import estilos from './Boton.module.css';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; variante?: 'primario' | 'secundario' | 'fantasma' };

/** Enlace con el aspecto de `<Boton />`: para navegar (p. ej., a GitHub), no para acciones. */
export function EnlaceBoton({ variante = 'primario', className, children, ...resto }: Props) {
  const clases = [estilos.boton, estilos[variante], className].filter(Boolean).join(' ');
  return (
    <a className={clases} {...resto}>
      {children}
    </a>
  );
}
