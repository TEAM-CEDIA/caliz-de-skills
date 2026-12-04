import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { ResultadoSesion, ResultsRepository } from '../../domain/tipos';
import '../../styles/global.css';
import '../../styles/fuentes.css';
import { EquipoPage } from '../pages/EquipoPage';
import { RESULTADOS_DEMO, VALENTINA_ANTERIOR } from './fixturesResultado';

/** Repositorio en memoria solo para la demo: no re-puntúa, solo valida la forma mínima. */
function repositorioDemo(iniciales: readonly ResultadoSesion[]): ResultsRepository {
  let todos = [...iniciales];
  const esResultado = (x: unknown): x is ResultadoSesion =>
    typeof x === 'object' && x !== null && (x as ResultadoSesion).schema === 'caliz.resultado/v1' &&
    typeof (x as ResultadoSesion).persona?.id === 'string' && typeof (x as ResultadoSesion).puntajes === 'object';
  return {
    async save(r) {
      todos.push(r);
    },
    async listByPerson(id) {
      return todos.filter((r) => r.persona.id === id);
    },
    async listTeam() {
      const ultimo = new Map<string, ResultadoSesion>();
      for (const r of todos) {
        const p = ultimo.get(r.persona.id);
        if (!p || r.terminado_en > p.terminado_en) ultimo.set(r.persona.id, r);
      }
      return [...ultimo.values()];
    },
    async importBundle(json) {
      const lista = Array.isArray(json) ? json : [json];
      let importados = 0;
      const rechazados: string[] = [];
      lista.forEach((x, i) => {
        if (esResultado(x)) {
          todos.push(x);
          importados++;
        } else rechazados.push(`elemento ${i + 1}: no tiene la forma de un resultado del cáliz (caliz.resultado/v1).`);
      });
      return { importados, rechazados };
    },
    async exportAll() {
      return new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
    },
    async deletePerson(id) {
      todos = todos.filter((r) => r.persona.id !== id);
    },
  };
}

// La demo acepta la frase ficticia «demo». La frase real nunca se escribe en el código.
const verificarDemo = async (frase: string) => frase.trim().toLowerCase() === 'demo';

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Falta #root');
createRoot(raiz).render(
  <StrictMode>
    <EquipoPage repositorio={repositorioDemo([VALENTINA_ANTERIOR, ...RESULTADOS_DEMO])} verificarFrase={verificarDemo} />
  </StrictMode>,
);
