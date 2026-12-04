import { useId, useMemo, useState, type CSSProperties } from 'react';
import { NIVELES } from '../../domain/niveles';
import type { ResultadoSesion } from '../../domain/tipos';
import { Avatar } from '../atoms/Avatar';
import { BarrasStat } from '../molecules/BarrasStat';
import { IconoEvidencia } from '../molecules/IndicadorEvidencia';
import { RadarCompetencias } from '../molecules/RadarCompetencias';
import { construirModeloTarjeta, TEXTO_EVIDENCIA, type ModeloTarjeta } from './modeloTarjeta';
import estilos from './TarjetaResultado.module.css';

type Props = {
  resultado: ResultadoSesion;
  /** Nivel del encabezado con el alias (el resto de títulos va un nivel por debajo). */
  nivelTitulo?: 2 | 3;
  /** Muestra el botón para dar la vuelta a la carta. */
  conReverso?: boolean;
};

const gema = (color: string) => ({ '--c': color }) as CSSProperties;

function Confianza({ modelo }: { modelo: ModeloTarjeta }) {
  const { nivel, titulo, detalle } = modelo.confianza;
  const evidencia = nivel === 'alta' ? 'alta' : nivel === 'media' ? 'media' : 'baja';
  return (
    <p className={estilos.confianza}>
      <IconoEvidencia evidencia={evidencia} tamano={12} />
      <span>
        <strong>{titulo}</strong>
        <span className={estilos.confianzaDetalle}>{detalle}</span>
      </span>
    </p>
  );
}

function Frente({ modelo, idTitulo, Titulo, Sub }: { modelo: ModeloTarjeta; idTitulo: string; Titulo: 'h2' | 'h3'; Sub: 'h3' | 'h4' }) {
  const idStats = useId();
  return (
    <>
      <header className={estilos.cabecera}>
        <div className={estilos.medallon}>
          <Avatar modelo={modelo.avatar} tamano={68} etiqueta={`Sello de ${modelo.alias}`} />
        </div>
        <div className={estilos.identidad}>
          <Titulo id={idTitulo} className={estilos.alias}>
            {modelo.alias}
          </Titulo>
          <p className={estilos.casa} style={gema(modelo.casa.color)}>
            <span className={estilos.casaEtiqueta}>Tu lente natural</span>
            <span className={estilos.casaNombre}>
              <span className={estilos.gema} aria-hidden="true" />
              {modelo.casa.nombre}
            </span>
          </p>
        </div>
      </header>
      <p className={estilos.casaNota}>
        Es una preferencia, no un nivel: la elegiste como enfoque en el {modelo.casa.porcentaje} % de las decisiones con
        varias lentes.
      </p>
      <Confianza modelo={modelo} />

      <section className={estilos.seccion} aria-label="Radar de competencias">
        <RadarCompetencias filas={modelo.filas} idDetalle={idStats} />
      </section>

      <section className={estilos.seccion}>
        <Sub className={estilos.titulo}>Stats</Sub>
        <BarrasStat filas={modelo.filas} id={idStats} />
      </section>

      <section className={estilos.seccion}>
        <Sub className={estilos.titulo}>Fortalezas observadas</Sub>
        {modelo.fortalezas.length === 0 ? (
          <p className={estilos.vacio}>Aún reuniendo pistas: con más decisiones aparecerán tus fortalezas.</p>
        ) : (
          <ul className={estilos.fortalezas}>
            {modelo.fortalezas.map((f) => (
              <li key={f.competencia} style={gema(f.color)}>
                <span className={estilos.fortalezaNombre}>
                  <span className={estilos.gema} aria-hidden="true" />
                  {f.nombre}
                  <span className={estilos.fortalezaBanda}>{f.bandaTexto}</span>
                </span>
                <span className={estilos.fortalezaTexto}>{f.texto}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={estilos.hechizo} style={gema(modelo.proximo.color)}>
        <Sub className={estilos.hechizoTitulo}>Próximo hechizo</Sub>
        <p className={estilos.hechizoCompetencia}>
          {modelo.proximo.nombre}
          <span className={estilos.hechizoDesde}>
            {modelo.proximo.motivo === 'crecer' ? ` · desde ${modelo.proximo.desdeNivel}` : ' · para empezar a reunir pistas'}
          </span>
        </p>
        <p className={estilos.hechizoTexto}>{modelo.proximo.texto}</p>
      </section>

      <footer className={estilos.pie}>
        <span>Banco v{modelo.pie.banco}</span>
        <span aria-hidden="true">·</span>
        <span>Motor v{modelo.pie.motor}</span>
        <span aria-hidden="true">·</span>
        <time dateTime={modelo.pie.fechaIso}>{modelo.pie.fecha}</time>
      </footer>
    </>
  );
}

function Reverso({ modelo, Sub }: { modelo: ModeloTarjeta; Sub: 'h3' | 'h4' }) {
  return (
    <div className={estilos.reverso}>
      <Sub className={estilos.titulo}>Cómo leer esta carta</Sub>
      <dl className={estilos.glosario}>
        <dt>Banda</dt>
        <dd>
          El rango donde probablemente está tu nivel en cada competencia. Es una zona, no una nota: si es ancha, todavía hay
          poca información.
        </dd>
        <dt>Punto</dt>
        <dd>La estimación central dentro de la banda.</dd>
        <dt>Evidencia</dt>
        <dd>
          Cuántas de tus decisiones dijeron algo de esa competencia.
          <ul className={estilos.leyendaEvidencia}>
            {(['insuficiente', 'baja', 'media', 'alta'] as const).map((e) => (
              <li key={e}>
                <IconoEvidencia evidencia={e} tamano={12} />
                <span>{TEXTO_EVIDENCIA[e].largo}</span>
              </li>
            ))}
          </ul>
        </dd>
        <dt>Lente natural</dt>
        <dd>
          La competencia que más elegiste como enfoque ({modelo.casa.nombre}). Habla de tu preferencia, no de tu nivel.
        </dd>
        <dt>Niveles</dt>
        <dd>
          <ol className={estilos.niveles}>
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <li key={n}>
                <strong>{NIVELES[n].nombre}</strong> · {NIVELES[n].verbo}
              </li>
            ))}
          </ol>
          Toda llama empieza en chispa: ningún nivel es un mal lugar para estar.
        </dd>
      </dl>
      <p className={estilos.nota}>
        Es un diagnóstico orientativo de 14 decisiones, no un examen. Sirve para conversar y planear formación, nunca para
        comparar personas.
      </p>
    </div>
  );
}

/** Carta de stats del resultado: anverso con radar, stats y próximo hechizo; reverso con la leyenda. */
export function TarjetaResultado({ resultado, nivelTitulo = 2, conReverso = true }: Props) {
  const modelo = useMemo(() => construirModeloTarjeta(resultado), [resultado]);
  const [cara, setCara] = useState<'frente' | 'reverso'>('frente');
  const idTitulo = useId();
  const idCaras = useId();
  const Titulo = nivelTitulo === 2 ? 'h2' : 'h3';
  const Sub = nivelTitulo === 2 ? 'h3' : 'h4';

  return (
    <article className={estilos.carta} aria-labelledby={idTitulo}>
      <div className={estilos.marco}>
        <div className={estilos.interior} id={idCaras}>
          <div className={estilos.cara} hidden={cara !== 'frente'}>
            <Frente modelo={modelo} idTitulo={idTitulo} Titulo={Titulo} Sub={Sub} />
          </div>
          {conReverso && (
            <div className={estilos.cara} hidden={cara !== 'reverso'}>
              <p className={estilos.reversoAlias} aria-hidden="true">
                {modelo.alias}
              </p>
              <Reverso modelo={modelo} Sub={Sub} />
            </div>
          )}
        </div>
      </div>
      {conReverso && (
        <button
          type="button"
          className={estilos.voltear}
          aria-controls={idCaras}
          aria-pressed={cara === 'reverso'}
          onClick={() => setCara((c) => (c === 'frente' ? 'reverso' : 'frente'))}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M3 6a5 5 0 0 1 9-2l1.5-1.5V7H9l1.6-1.6A3.2 3.2 0 0 0 4.8 6.6zM13 10a5 5 0 0 1-9 2l-1.5 1.5V9H7l-1.6 1.6a3.2 3.2 0 0 0 5.8-1.2z" />
          </svg>
          Dar la vuelta: cómo leer la carta
        </button>
      )}
    </article>
  );
}
