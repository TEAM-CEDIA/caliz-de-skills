import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import '../../styles/fuentes.css';
import { ResultadoPage } from '../pages/ResultadoPage';
import { BRUNO, INES, MARIA_JOSE, NEQUE, TOMAS, VALENTINA } from './fixturesResultado';

/** Demo visual: /demos/resultado.html?f=valentina|tomas|ines|maria|bruno|neque */
const FIXTURES = { valentina: VALENTINA, tomas: TOMAS, ines: INES, maria: MARIA_JOSE, bruno: BRUNO, neque: NEQUE };
const clave = new URLSearchParams(location.search).get('f') ?? 'valentina';
const resultado = FIXTURES[clave as keyof typeof FIXTURES] ?? VALENTINA;

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
createRoot(raiz).render(
  <StrictMode>
    <ResultadoPage
      resultado={resultado}
      onVerEquipo={() => location.assign('./equipo.html')}
      onBorrarMisResultados={() => console.info('[demo] borrar resultados de', resultado.persona.nombre)}
    />
  </StrictMode>,
);
