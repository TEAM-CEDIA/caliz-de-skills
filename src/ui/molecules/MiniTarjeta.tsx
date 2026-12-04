import { useMemo, type CSSProperties } from 'react';
import type { ResultadoSesion } from '../../domain/tipos';
import { Avatar } from '../atoms/Avatar';
import { construirModeloTarjeta } from '../organisms/modeloTarjeta';
import { IconoEvidencia } from './IndicadorEvidencia';
import { RadarCompetencias } from './RadarCompetencias';
import estilos from './MiniTarjeta.module.css';

type Props = { resultado: ResultadoSesion; onAbrir: () => void };

/** Carta en miniatura para la rejilla del equipo. */
export function MiniTarjeta({ resultado, onAbrir }: Props) {
  const m = useMemo(() => construirModeloTarjeta(resultado), [resultado]);
  const pepitas = m.confianza.nivel === 'alta' ? 'alta' : m.confianza.nivel === 'media' ? 'media' : 'baja';
  return (
    <article className={estilos.mini} style={{ '--c': m.casa.color } as CSSProperties}>
      <header className={estilos.cabecera}>
        <Avatar modelo={m.avatar} tamano={44} etiqueta={`Sello de ${m.alias}`} />
        <div className={estilos.identidad}>
          <h3 className={estilos.nombre}>{m.alias}</h3>
          <p className={estilos.casa}>
            <span className={estilos.gema} aria-hidden="true" />
            <span>
              <span className="solo-lector">Lente natural: </span>
              {m.casa.nombre}
            </span>
          </p>
        </div>
      </header>
      <div className={estilos.cuerpo}>
        <RadarCompetencias filas={m.filas} variante="mini" />
        <div className={estilos.datos}>
          <p className={estilos.etiqueta}>Fortalezas</p>
          {m.fortalezas.length === 0 ? (
            <p className={estilos.vacio}>Aún reuniendo pistas</p>
          ) : (
            <ul className={estilos.fortalezas}>
              {m.fortalezas.map((f) => (
                <li key={f.competencia}>
                  <span className={estilos.punto} style={{ background: f.color }} aria-hidden="true" />
                  {f.nombre}
                </li>
              ))}
            </ul>
          )}
          <p className={estilos.confianza}>
            <IconoEvidencia evidencia={pepitas} tamano={10} />
            {m.confianza.titulo}
          </p>
        </div>
      </div>
      <ul className="solo-lector">
        {m.filas.map((f) => (
          <li key={f.competencia}>
            {f.nombre}: {f.evidencia === 'insuficiente' ? 'aún sin evidencia' : `${f.bandaTexto}, ${f.evidenciaTexto.toLowerCase()}`}
          </li>
        ))}
      </ul>
      <button type="button" className={estilos.abrir} onClick={onAbrir}>
        Ver carta completa<span className="solo-lector"> de {m.alias}</span>
      </button>
    </article>
  );
}
