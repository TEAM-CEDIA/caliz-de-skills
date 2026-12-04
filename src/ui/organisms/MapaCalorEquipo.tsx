import { useId, type CSSProperties } from 'react';
import { avatarDesdeHash } from '../../domain/avatar';
import { COMPETENCIAS, NOMBRE_COMPETENCIA } from '../../domain/bank.schema';
import { nombreBanda } from '../../domain/fortalezas';
import { NIVELES } from '../../domain/niveles';
import type { ResultadoSesion } from '../../domain/tipos';
import { Avatar } from '../atoms/Avatar';
import { COLOR_NIVEL, OPACIDAD_EVIDENCIA } from '../colores';
import { IconoEvidencia } from '../molecules/IndicadorEvidencia';
import { TEXTO_EVIDENCIA } from './modeloTarjeta';
import estilos from './MapaCalorEquipo.module.css';

type Props = { resultados: readonly ResultadoSesion[] };

function avatar(id: string) {
  try {
    return avatarDesdeHash(id);
  } catch {
    return avatarDesdeHash('0'.repeat(64));
  }
}

/** Heatmap persona × competencia: banda en palabras, opacidad según evidencia, rayado sin evidencia. */
export function MapaCalorEquipo({ resultados }: Props) {
  const idTitulo = useId();
  const idLeyenda = useId();
  return (
    <div className={estilos.mapa}>
      {/* Región desplazable: debe poder recibir foco para desplazarse con teclado (WCAG 2.1.1). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className={estilos.scroll} role="region" aria-labelledby={idTitulo} aria-describedby={idLeyenda} tabIndex={0}>
        <table className={estilos.tabla}>
          <caption id={idTitulo} className={estilos.leyendaTabla}>
            Mapa de calor: banda de nivel por persona y competencia
          </caption>
          <thead>
            <tr>
              <th scope="col" className={estilos.esquina}>
                Persona
              </th>
              {COMPETENCIAS.map((c) => (
                <th key={c} scope="col" className={estilos.columna}>
                  {NOMBRE_COMPETENCIA[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resultados.map((r) => (
              <tr key={r.persona.id}>
                <th scope="row" className={estilos.persona}>
                  <span className={estilos.personaContenido}>
                    <span className={estilos.avatar} aria-hidden="true">
                      <Avatar modelo={avatar(r.persona.id)} tamano={28} etiqueta="" />
                    </span>
                    <span>{r.persona.nombre}</span>
                  </span>
                </th>
                {COMPETENCIAS.map((c) => {
                  const p = r.puntajes[c];
                  const sinEvidencia = p.evidencia === 'insuficiente';
                  const estilo = {
                    '--c1': COLOR_NIVEL[p.banda[0]],
                    '--c2': COLOR_NIVEL[p.banda[1]],
                    '--o': OPACIDAD_EVIDENCIA[p.evidencia],
                  } as CSSProperties;
                  return (
                    <td key={c} className={sinEvidencia ? estilos.celdaRayada : estilos.celda} style={estilo}>
                      <span className={estilos.chip}>
                        <span className={estilos.banda}>{sinEvidencia ? 'Sin evidencia' : nombreBanda(p.banda)}</span>
                        <IconoEvidencia evidencia={p.evidencia} tamano={9} />
                        <span className="solo-lector">
                          {sinEvidencia ? ': aún sin evidencia' : `: ${TEXTO_EVIDENCIA[p.evidencia].corto.toLowerCase()}`}
                        </span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={estilos.leyenda} id={idLeyenda}>
        <ul className={estilos.leyendaNiveles} aria-label="Color de cada nivel">
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <li key={n}>
              <span className={estilos.muestra} style={{ background: COLOR_NIVEL[n] }} aria-hidden="true" />
              {NIVELES[n].nombre}
            </li>
          ))}
          <li>
            <span className={`${estilos.muestra} ${estilos.muestraRayada}`} aria-hidden="true" />
            Aún sin evidencia
          </li>
        </ul>
        <p className={estilos.nota}>
          Más intenso = más evidencia. Una celda con dos nombres es una banda que abarca dos niveles. En pantallas angostas,
          desliza la tabla hacia los lados.
        </p>
      </div>
    </div>
  );
}
