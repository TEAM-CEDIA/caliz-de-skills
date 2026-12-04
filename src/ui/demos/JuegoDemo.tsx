/**
 * Demo de desarrollo (no entra en el build): `npx vite` y abre /demos/juego.html.
 *   ?tipo=conectar    → salta a un nodo de ese tipo (eleccion_unica, elegir_k, ordenar,
 *                       secuenciar, presupuesto, zona, mejor_peor, conectar, armar, insertar);
 *                       arriba hay un selector para saltar entre los 10 tipos
 *   ?vista=practica   → la página de práctica
 *   (sin parámetros)  → la partida completa con los 3 escenarios de muestra
 */
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BancoSchema, TIPOS_INTERACCION, type TipoInteraccion } from '../../domain/bank.schema';
import type { PlanSesion, Respuesta } from '../../domain/tipos';
import { GlosarioContexto } from '../molecules/Glosario';
import { MarcoJuego } from '../organisms/MarcoJuego';
import { NodoInteractivo, type ResultadoNodo } from '../organisms/NodoInteractivo';
import { JuegoPage } from '../pages/JuegoPage';
import { PracticaPage } from '../pages/PracticaPage';
import meta from '../../../bank/meta.json';
import '../../styles/global.css';

import.meta.glob('../../styles/fuentes.css', { eager: true });
const archivos = import.meta.glob<unknown>('../../../bank/escenarios/*.json', { eager: true, import: 'default' });
const banco = BancoSchema.parse({ version: meta.version, escenarios: Object.values(archivos) });

const plan: PlanSesion = {
  semilla: 1,
  banco_version: banco.version,
  pruebas: [{ escenarios: ['oraculo-convocatorias'] }, { escenarios: ['expecto-rollback'] }, { escenarios: ['desercion-94'] }],
};

function Fin({ titulo, datos }: { titulo: string; datos: unknown }) {
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '2rem 16px' }}>
      <h1>{titulo}</h1>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13 }} data-testid="salida">
        {JSON.stringify(datos, null, 2)}
      </pre>
    </main>
  );
}

/** Selector de tipos, solo en la demo: enlaces a ?tipo=… para revisar cada mecánica. */
function SelectorTipos({ actual }: { actual: TipoInteraccion }) {
  return (
    <nav aria-label="Tipos de interacción (demo)" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 0.9rem', padding: '0.5rem 16px', fontSize: 14 }}>
      {TIPOS_INTERACCION.map((t) => (
        <a key={t} href={`?tipo=${t}`} aria-current={t === actual ? 'page' : undefined} style={{ color: t === actual ? '#ffb347' : '#b9b3a9' }}>
          {t}
        </a>
      ))}
    </nav>
  );
}

function DemoTipo({ tipo }: { tipo: TipoInteraccion }) {
  const [respuesta, setRespuesta] = useState<ResultadoNodo | null>(null);
  const escenario = banco.escenarios.find((e) => e.nodos.some((n) => n.tipo_interaccion === tipo));
  const nodo = escenario?.nodos.find((n) => n.tipo_interaccion === tipo);
  if (!escenario || !nodo) return <Fin titulo={`No hay nodos de tipo ${tipo}`} datos={null} />;
  if (respuesta) return <Fin titulo="Respuesta (demo)" datos={respuesta} />;
  return (
    <>
    <SelectorTipos actual={tipo} />
    <MarcoJuego prueba={2} decision={5} totalDecisiones={14} claveDecision={nodo.id}>
      <GlosarioContexto value={escenario.glosario ?? []}>
        <NodoInteractivo key={nodo.id} nodo={nodo} antetitulo={escenario.titulo} onResponder={setRespuesta} />
      </GlosarioContexto>
    </MarcoJuego>
    </>
  );
}

function Demo() {
  const params = new URLSearchParams(window.location.search);
  const tipo = params.get('tipo');
  const [fin, setFin] = useState<Respuesta[] | null>(null);
  const [practicaLista, setPracticaLista] = useState(false);

  if (params.get('vista') === 'practica') {
    return practicaLista ? <Fin titulo="onListo()" datos={{ listo: true }} /> : <PracticaPage onListo={() => setPracticaLista(true)} />;
  }
  if (tipo && (TIPOS_INTERACCION as readonly string[]).includes(tipo)) return <DemoTipo tipo={tipo as TipoInteraccion} />;
  if (fin) return <Fin titulo={`onTerminar: ${fin.length} respuestas`} datos={fin} />;
  return <JuegoPage banco={banco} plan={plan} onReplanificar={() => plan} onTerminar={setFin} />;
}

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
createRoot(raiz).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
