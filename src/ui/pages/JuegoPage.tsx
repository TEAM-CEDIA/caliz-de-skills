import { useEffect, useState } from 'react';
import type { Banco, Escenario } from '../../domain/bank.schema';
import { nodoPorId, siguienteNodoId } from '../../domain/recorrido';
import type { PlanSesion, Respuesta } from '../../domain/tipos';
import { GlosarioContexto } from '../molecules/Glosario';
import { InterludioPrueba } from '../organisms/InterludioPrueba';
import { MarcoJuego } from '../organisms/MarcoJuego';
import { NarrativaEscenario } from '../organisms/NarrativaEscenario';
import { NodoInteractivo, type ResultadoNodo } from '../organisms/NodoInteractivo';
import { totalDecisiones } from '../organisms/progresoJuego';
import '../../styles/fuentes.css';

interface Props {
  banco: Banco;
  plan: PlanSesion;
  /** Se llama al terminar la Prueba 2 con las respuestas de P1 y P2; devuelve el plan con la P3 definitiva. */
  onReplanificar: (respuestas: Respuesta[]) => PlanSesion;
  onTerminar: (respuestas: Respuesta[]) => void;
}

type IndicePrueba = 0 | 1 | 2;
type Fase =
  | { tipo: 'interludio'; prueba: IndicePrueba }
  | { tipo: 'narrativa'; prueba: IndicePrueba; escenario: number }
  | { tipo: 'nodo'; prueba: IndicePrueba; escenario: number; nodoId: string }
  | { tipo: 'fin' };

/**
 * Partida completa: Prueba 1 y 2, replanificación, Prueba 3. Por escenario: narrativa y
 * nodos siguiendo `siguienteNodoId`. Nunca muestra niveles, lentes ni justificaciones.
 * El `plan` se lee al montar; los cambios posteriores llegan solo vía `onReplanificar`.
 */
export function JuegoPage({ banco, plan: planInicial, onReplanificar, onTerminar }: Props) {
  const [plan, setPlan] = useState(planInicial);
  const [respuestas, setRespuestas] = useState<Respuesta[]>([]);
  const [fase, setFase] = useState<Fase>({ tipo: 'interludio', prueba: 0 });

  const porId = new Map(banco.escenarios.map((e) => [e.id, e]));
  const escenarioDe = (prueba: IndicePrueba, indice: number): Escenario | undefined => {
    const id = plan.pruebas[prueba].escenarios[indice];
    return id ? porId.get(id) : undefined;
  };
  const total = totalDecisiones(banco, plan);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [fase]);

  /** Avanza al siguiente escenario, Prueba o al final. */
  const trasEscenario = (prueba: IndicePrueba, indice: number, acumuladas: Respuesta[]) => {
    if (plan.pruebas[prueba].escenarios[indice + 1]) {
      setFase({ tipo: 'narrativa', prueba, escenario: indice + 1 });
      return;
    }
    if (prueba === 2) {
      setFase({ tipo: 'fin' });
      onTerminar(acumuladas);
      return;
    }
    if (prueba === 1) setPlan(onReplanificar(acumuladas));
    setFase({ tipo: 'interludio', prueba: (prueba + 1) as IndicePrueba });
  };

  const responder = (prueba: IndicePrueba, indice: number, escenario: Escenario, nodoId: string, r: ResultadoNodo) => {
    const acumuladas = [...respuestas, { escenario_id: escenario.id, nodo_id: nodoId, seleccion: r.seleccion, duracion_ms: r.duracion_ms }];
    setRespuestas(acumuladas);
    const siguiente = siguienteNodoId(nodoPorId(escenario, nodoId), r.seleccion);
    if (siguiente) setFase({ tipo: 'nodo', prueba, escenario: indice, nodoId: siguiente });
    else trasEscenario(prueba, indice, acumuladas);
  };

  const pruebaVisible = fase.tipo === 'fin' ? 3 : fase.prueba + 1;
  const decision = Math.min(respuestas.length + 1, total);

  let contenido;
  if (fase.tipo === 'interludio') {
    contenido = (
      <InterludioPrueba
        key={`i${fase.prueba}`}
        prueba={(fase.prueba + 1) as 1 | 2 | 3}
        decisionesRestantes={Math.max(0, total - respuestas.length)}
        onContinuar={() => setFase({ tipo: 'narrativa', prueba: fase.prueba, escenario: 0 })}
      />
    );
  } else if (fase.tipo === 'narrativa' || fase.tipo === 'nodo') {
    const escenario = escenarioDe(fase.prueba, fase.escenario);
    const enPrueba = plan.pruebas[fase.prueba].escenarios.length;
    if (!escenario) {
      contenido = <p role="alert">No encuentro el escenario {plan.pruebas[fase.prueba].escenarios[fase.escenario]} en el banco.</p>;
    } else if (fase.tipo === 'narrativa') {
      contenido = (
        <NarrativaEscenario
          key={`n${escenario.id}`}
          escenario={escenario}
          antetitulo={`Escenario ${fase.escenario + 1} de ${enPrueba}`}
          onEmpezar={() => setFase({ tipo: 'nodo', prueba: fase.prueba, escenario: fase.escenario, nodoId: escenario.nodo_inicial })}
        />
      );
    } else {
      const nodo = nodoPorId(escenario, fase.nodoId);
      contenido = (
        <NodoInteractivo
          key={`${escenario.id}/${nodo.id}`}
          nodo={nodo}
          antetitulo={escenario.titulo}
          onResponder={(r) => responder(fase.prueba, fase.escenario, escenario, nodo.id, r)}
        />
      );
    }
    contenido = <GlosarioContexto value={escenario?.glosario ?? []}>{contenido}</GlosarioContexto>;
  } else {
    contenido = (
      <p role="status" aria-live="polite">
        El Cáliz está leyendo tus llamas…
      </p>
    );
  }

  return (
    <MarcoJuego
      prueba={pruebaVisible}
      decision={decision}
      totalDecisiones={total}
      claveDecision={fase.tipo === 'nodo' ? `${fase.escenario}/${fase.nodoId}/${respuestas.length}` : undefined}
    >
      {contenido}
    </MarcoJuego>
  );
}
