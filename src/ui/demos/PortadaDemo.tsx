import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { EntradaPage } from '../pages/EntradaPage';
import { PortadaPage } from '../pages/PortadaPage';
import '../../styles/global.css';
import '../../styles/fuentes.css';

/**
 * Demo de portada + entrada (solo desarrollo): `npx vite` y abre /demos/portada.html.
 * Parámetros: `?paso=entrada` salta a la entrada; `?vacio=1` sin nombres previos.
 */

const NOMBRES = ['Ana María', 'Luis', 'Valentina Ortega', 'Kenji', 'Martín', 'Sofía', 'Íñigo', 'Ñusta Quispe'];

type Paso = 'portada' | 'entrada' | 'listo';

function Demo() {
  const parametros = new URLSearchParams(window.location.search);
  const [paso, setPaso] = useState<Paso>(parametros.get('paso') === 'entrada' ? 'entrada' : 'portada');
  const [resultado, setResultado] = useState<string>('');
  const nombres = parametros.get('vacio') === '1' ? [] : NOMBRES;

  if (paso === 'portada') return <PortadaPage nombresPrevios={nombres} onEntrar={() => setPaso('entrada')} />;
  if (paso === 'entrada')
    return (
      <EntradaPage
        onComenzar={(p) => {
          setResultado(JSON.stringify(p, null, 2));
          setPaso('listo');
        }}
      />
    );
  return (
    <main style={{ padding: 24 }}>
      <h1>onComenzar recibió</h1>
      <pre data-resultado="">{resultado}</pre>
    </main>
  );
}

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
createRoot(raiz).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
