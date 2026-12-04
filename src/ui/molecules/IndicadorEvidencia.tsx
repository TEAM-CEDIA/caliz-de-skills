import type { Evidencia } from '../../domain/tipos';
import { TEXTO_EVIDENCIA } from '../organisms/modeloTarjeta';
import estilos from './IndicadorEvidencia.module.css';

const PEPITAS: Readonly<Record<Evidencia, number>> = { insuficiente: 0, baja: 1, media: 2, alta: 3 };

/** Icono de evidencia: tres rombos que se encienden; «aún sin evidencia» es un círculo punteado. */
export function IconoEvidencia({ evidencia, tamano = 14 }: { evidencia: Evidencia; tamano?: number }) {
  const encendidas = PEPITAS[evidencia];
  if (encendidas === 0) {
    return (
      <svg className={estilos.icono} width={tamano} height={tamano} viewBox="0 0 14 14" aria-hidden="true" focusable="false">
        <circle cx="7" cy="7" r="5" className={estilos.vacio} />
      </svg>
    );
  }
  return (
    <svg className={estilos.icono} width={tamano * 2.6} height={tamano} viewBox="0 0 36 14" aria-hidden="true" focusable="false">
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${6 + i * 12} 1.5 L${10.5 + i * 12} 7 L${6 + i * 12} 12.5 L${1.5 + i * 12} 7 Z`}
          className={i < encendidas ? estilos.encendida : estilos.apagada}
        />
      ))}
    </svg>
  );
}

type Props = { evidencia: Evidencia; variante?: 'corto' | 'largo'; className?: string };

export function IndicadorEvidencia({ evidencia, variante = 'corto', className }: Props) {
  return (
    <span className={[estilos.indicador, className].filter(Boolean).join(' ')} data-evidencia={evidencia}>
      <IconoEvidencia evidencia={evidencia} />
      <span>{TEXTO_EVIDENCIA[evidencia][variante]}</span>
    </span>
  );
}
