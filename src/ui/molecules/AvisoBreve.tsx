import { useId } from 'react';
import estilos from './AvisoBreve.module.css';

/**
 * `<AvisoBreve />` — aviso breve de datos (LOPDP, spec §6), en lenguaje llano.
 * Versión `AVISO_VERSION` ('aviso-v2'): si cambia el texto, sube la versión.
 */
export const AVISO_VERSION = 'aviso-v2';

const PUNTOS: ReadonlyArray<{ titulo: string; texto: string; icono: string }> = [
  {
    titulo: 'Qué se guarda',
    texto:
      'Tu nombre o alias, tus respuestas, el tiempo de cada decisión y los puntajes. Solo en este navegador, en el JSON que tú descargues o, si tú lo decides, en el repositorio público del equipo en GitHub.',
    icono: 'M4 6 H16 V16 H4 Z M4 9.5 H16 M8 12.5 H12',
  },
  {
    titulo: 'Quién lo ve',
    texto:
      'Quien abra la vista de equipo con la frase maestra en este dispositivo, o la persona a quien le envíes tu JSON. Si guardas tu resultado en el Cáliz del equipo, tu alias y tus respuestas quedan públicos en GitHub.',
    icono: 'M1.5 10 Q10 2.5 18.5 10 Q10 17.5 1.5 10 Z M10 7.5 A2.5 2.5 0 1 0 10 12.5 A2.5 2.5 0 1 0 10 7.5',
  },
  {
    titulo: 'Sin decisiones automáticas',
    texto: 'El resultado solo orienta la formación del equipo. Nada se decide sobre ti a partir de él.',
    icono: 'M10 2.5 L16.5 5 V10 Q16.5 15 10 17.5 Q3.5 15 3.5 10 V5 Z M7 10 L9.2 12.2 L13.2 8',
  },
  {
    titulo: 'Tú decides',
    texto: 'Puedes borrar tus resultados cuando quieras.',
    icono: 'M4 6 H16 M8 6 V4 H12 V6 M5.5 6 L6.5 17 H13.5 L14.5 6 M8.5 9 V14 M11.5 9 V14',
  },
];

export function AvisoBreve() {
  const idTitulo = `${useId()}-aviso`;
  return (
    <section className={estilos.aviso} aria-labelledby={idTitulo} data-aviso-version={AVISO_VERSION}>
      <h2 id={idTitulo} className={estilos.titulo}>
        Aviso breve sobre tus datos
      </h2>
      <p className={estilos.resumen}>
        Guardamos tu alias, tus respuestas y tus puntajes solo en este navegador o en el JSON que descargues, salvo que decidas guardarlos en el Cáliz del equipo. No pedimos datos personales.
      </p>
      <details className={estilos.detalle}>
        <summary className={estilos.ver}>Ver el detalle</summary>
        <ul className={estilos.lista}>
          {PUNTOS.map((p) => (
            <li key={p.titulo} className={estilos.punto}>
              <svg className={estilos.icono} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <path d={p.icono} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p>
                <strong>{p.titulo}:</strong> {p.texto}
              </p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
