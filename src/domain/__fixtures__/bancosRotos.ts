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
    roto('escenario solo con cartas', 'R6', (es) => {
      // sintetico-03: dilema y fija-b son cartas; orden-a pasa a eleccion_unica.
      const n = nodo(esc(es, 3), 'orden-a');
      n.tipo_interaccion = 'eleccion_unica';
    }),
    roto('conectar sin destino para una opción', 'R1', (es) => {
      const n = nodo(esc(es, 19), 'conectar-a');
      delete (n.clave_conexion as Record<string, string>).f4;
    }),
    roto('conectar con destino inexistente', 'R1', (es) => {
      (nodo(esc(es, 19), 'conectar-a').clave_conexion as Record<string, string>).f1 = 'd9';
    }),
    roto('armar con clave que no es opción', 'R1', (es) => {
      const h = nodo(esc(es, 16), 'armar-a').flujo?.find((p) => p.id === 'h2');
      if (h) h.clave = 'no-existe';
    }),
    roto('armar con hueco etiquetado', 'R1', (es) => {
      const h = nodo(esc(es, 16), 'armar-a').flujo?.find((p) => p.id === 'h1');
      if (h) h.etiqueta = 'La respuesta';
    }),
    roto('insertar con una opción sin punto en el flujo', 'R1', (es) => {
      const p = nodo(esc(es, 18), 'mapa').flujo?.find((x) => x.id === 's4');
      if (p) delete p.opcion_id;
    }),
    roto('flujo en un nodo de elección única', 'R1', (es) => {
      nodo(esc(es, 0), 'inicio').flujo = [
        { id: 'x', etiqueta: 'X' },
        { id: 'y', etiqueta: 'Y' },
        { id: 'z', etiqueta: 'Z' },
      ];
    }),
    roto('feedback con juicio', 'R7', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 0).feedback = '¡Bien Hecho! Era la opción CORRECTA.';
    }),
    roto('narrativa de 51 palabras', 'R7', (es) => {
      esc(es, 0).narrativa = Array.from({ length: 51 }, (_, i) => `palabra${i}`).join(' ');
    }),
    roto('narrativa de 4 oraciones', 'R7', (es) => {
      esc(es, 0).narrativa = 'Uno. Dos. Tres. Cuatro.';
    }),
    roto('enunciado de 16 palabras', 'R7', (es) => {
      nodo(esc(es, 0), 'inicio').enunciado = Array.from({ length: 16 }, () => 'palabra').join(' ');
    }),
    roto('opción de 13 palabras', 'R7', (es) => {
      opcion(nodo(esc(es, 0), 'inicio'), 0).texto = Array.from({ length: 13 }, () => 'palabra').join(' ');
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
