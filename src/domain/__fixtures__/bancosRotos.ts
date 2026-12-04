import type { Escenario, Nodo, Opcion } from '../bank.schema';
import type { IdRegla } from '../validador';
import { generarBancoSintetico } from './bancoSintetico';

/**
 * Bancos rotos para CA1: cada uno parte del banco sintético (que pasa todas las reglas)
 * y rompe exactamente una regla. `regla` es la que debe fallar.
 */
export interface BancoRoto {
  nombre: string;
  regla: IdRegla;
  meta: unknown;
  escenarios: unknown[];
}

function base(): { meta: { version: string }; escenarios: Escenario[] } {
  const b = generarBancoSintetico();
  return { meta: { version: b.version }, escenarios: structuredClone(b.escenarios) };
}

const nodo = (e: Escenario, id: string) => e.nodos.find((n) => n.id === id) as Nodo;
const opcion = (n: Nodo, i: number) => n.opciones[i] as Opcion;
const esc = (es: Escenario[], i: number) => es[i] as Escenario;

function roto(nombre: string, regla: IdRegla, romper: (es: Escenario[]) => unknown[] | undefined): BancoRoto {
  const { meta, escenarios } = base();
  const r = romper(escenarios);
  return { nombre, regla, meta, escenarios: r ?? escenarios };
}

export function bancosRotos(): BancoRoto[] {
  return [
    roto('dos pesos valen 1', 'R1', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 0).pesos = { ai: 1, data_eng: 1 };
    }),
    roto('peso fuera de competencias_objetivo', 'R1', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 0).pesos = { ai: 1, research: 0.5 };
    }),
    roto('id de escenario repetido', 'R1', (es) => [...es, structuredClone(es[0])]),
    roto('ciclo', 'R2', (es) => {
      nodo(esc(es, 1), 'cierre').siguiente_nodo = 'elegir';
    }),
    roto('nodo inalcanzable', 'R2', (es) => {
      const e = esc(es, 1);
      e.nodos.push({ ...structuredClone(nodo(e, 'cierre')), id: 'huerfano' });
    }),
    roto('caminos de distinto largo', 'R3', (es) => {
      // sintetico-02: la rama «alternativa» sigue a «final» (largo 4) y la otra no (largo 3).
      nodo(esc(es, 2), 'alternativa').siguiente_nodo = 'final';
    }),
    roto('un solo nivel ≥ 3', 'R4', (es) => {
      const n = nodo(esc(es, 0), 'inicio');
      opcion(n, 1).nivel = 2;
      opcion(n, 2).nivel = 1;
    }),
    roto('lente con un solo nivel en nodo de 4 opciones', 'R4', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 3).nivel = 5; // a-bajo pasa a 5, igual que a-alto
    }),
    roto('research es principal en menos de 3 escenarios', 'R5', (es) => {
      for (const e of es.filter((x) => x.competencias_objetivo[0] === 'research').slice(0, 2)) {
        e.competencias_objetivo = [...e.competencias_objetivo.slice(1), 'research'];
      }
    }),
    roto('sin secuenciar', 'R6', (es) => {
      for (const e of es) {
        for (const n of e.nodos) {
          if (n.tipo_interaccion === 'secuenciar') {
            n.tipo_interaccion = 'ordenar';
            delete n.clave_orden;
          }
        }
      }
    }),
    roto('feedback con juicio', 'R7', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 0).feedback = '¡Bien Hecho! Era la opción CORRECTA.';
    }),
    roto('narrativa de 81 palabras', 'R7', (es) => {
      esc(es, 0).narrativa = Array.from({ length: 81 }, (_, i) => `palabra${i}`).join(' ');
    }),
    roto('pocas sesiones factibles', 'R8', (es) => es.slice(0, 7)),
    roto('sesiones demasiado largas', 'R9', (es) => {
      const largo = Array.from({ length: 22 }, () => 'texto').join(' ');
      for (const e of es) {
        e.narrativa = Array.from({ length: 78 }, () => 'contexto').join(' ');
        for (const n of e.nodos) {
          n.enunciado = Array.from({ length: 30 }, () => 'pregunta').join(' ');
          for (const o of n.opciones) o.texto = largo;
        }
      }
    }),
  ];
}
