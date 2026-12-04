import type { ButtonHTMLAttributes } from 'react';
import estilos from './Boton.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'primario' | 'secundario' | 'fantasma' };

export function Boton({ variante = 'primario', className, type = 'button', ...resto }: Props) {
  const clases = [estilos.boton, estilos[variante], className].filter(Boolean).join(' ');
  return <button type={type} className={clases} {...resto} />;
}
