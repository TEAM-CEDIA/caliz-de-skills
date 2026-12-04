import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { EscenarioSchema, type Nodo } from '../../../domain/bank.schema';
import desercion from '../../../../bank/escenarios/desercion-94.json';
import expecto from '../../../../bank/escenarios/expecto-rollback.json';
import oraculo from '../../../../bank/escenarios/oraculo-convocatorias.json';
import {
  LINEA_ARMADO,
  LINEA_CONEXION,
  LINEA_ORDEN,
  LINEA_SECUENCIA,
  alternarConexion,
  alternarEleccion,
  armadoCompleto,
  colocarPieza,
  conexionesCompletas,
  ordenBandeja,
  ordenColumna,
  quitarPieza,
  asignarPuntos,
  barajarConSemilla,
  claveOrden,
  elegirMejorPeor,
  feedbackDe,
  mover,
  opcionConMasPuntos,
  ordenInicial,
  partirEtiqueta,
  puntoEnBorde,
  repartoVacio,
  segmentoFlecha,
  totalReparto,
} from './logica';

const escenarios = [desercion, expecto, oraculo].map((e) => EscenarioSchema.parse(e));
const nodos = escenarios.flatMap((e) => e.nodos);
const nodo = (id: string): Nodo => {
  const n = nodos.find((x) => x.id === id);
  if (!n) throw new Error(id);
  return n;
};

describe('barajado con semilla', () => {
  it('es determinista y es una permutación', () => {
    fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 12 }), fc.string(), (xs, semilla) => {
        const a = barajarConSemilla(xs, semilla);
        expect(a).toEqual(barajarConSemilla(xs, semilla));
        expect([...a].sort((x, y) => x - y)).toEqual([...xs].sort((x, y) => x - y));
      }),
    );
  });

  it('el orden inicial es estable y no regala la clave ni el orden de los datos', () => {
    for (const n of nodos.filter((x) => x.tipo_interaccion === 'ordenar' || x.tipo_interaccion === 'secuenciar')) {
      const inicial = ordenInicial(n);
      expect(inicial).toEqual(ordenInicial(n));
      expect(inicial).not.toEqual(claveOrden(n));
      expect(inicial).not.toEqual(n.opciones.map((o) => o.id));
      expect([...inicial].sort()).toEqual(n.opciones.map((o) => o.id).sort());
    }
  });

  it('la clave de ordenar es el nivel descendente y la de secuenciar, clave_orden', () => {
    expect(claveOrden(nodo('que-pedir'))).toEqual(['curva-pr', 'prueba-temporal', 'f1', 'mas-epocas']);
    expect(claveOrden(nodo('despues-del-flag'))[0]).toBe('confirmar-metricas');
  });
});

describe('mover', () => {
  it('sube, baja y respeta los bordes', () => {
    expect(mover(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(mover(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(mover(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(mover(['a', 'b', 'c'], 2, 9)).toEqual(['a', 'b', 'c']);
  });
});

describe('presupuesto', () => {
  const n = nodo('reparto-esfuerzo');

  it('nunca gasta de más, nunca baja de 0 y usa enteros', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.constantFrom(...n.opciones.map((o) => o.id)), fc.double({ min: -5, max: 30, noNaN: true }))),
        (pasos) => {
          let r = repartoVacio(n);
          for (const [id, v] of pasos) {
            r = asignarPuntos(r, id, v, 10);
            expect(totalReparto(r)).toBeLessThanOrEqual(10);
            expect(Object.values(r).every((x) => Number.isInteger(x) && x >= 0)).toBe(true);
          }
        },
      ),
    );
  });

  it('recorta al máximo disponible', () => {
    let r = repartoVacio(n);
    r = asignarPuntos(r, 'citas', 7, 10);
    r = asignarPuntos(r, 'eval-continua', 9, 10);
    expect(r['eval-continua']).toBe(3);
    expect(totalReparto(r)).toBe(10);
    r = asignarPuntos(r, 'citas', 2, 10);
    expect(totalReparto(r)).toBe(5);
  });

  it('el feedback es el de la opción con más puntos (empate: la primera)', () => {
    const r = { ...repartoVacio(n), citas: 4, 'acotar-alcance': 4, 'eval-continua': 2 };
    expect(opcionConMasPuntos(n, r)?.id).toBe('citas');
    expect(feedbackDe(n, { tipo: 'presupuesto', reparto: r })).toEqual(['Cada frase con su nota al pie mágica.']);
  });
});

describe('elegir_k y mejor_peor', () => {
  it('no deja elegir más de k', () => {
    let s = alternarEleccion([], 'a', 2).elegidas;
    s = alternarEleccion(s, 'b', 2).elegidas;
    const lleno = alternarEleccion(s, 'c', 2);
    expect(lleno).toEqual({ elegidas: ['a', 'b'], lleno: true });
    expect(alternarEleccion(s, 'a', 2).elegidas).toEqual(['b']);
  });

  it('la mejor y la peor nunca son la misma', () => {
    let e = elegirMejorPeor({}, 'mejor', 'a');
    e = elegirMejorPeor(e, 'peor', 'a');
    expect(e).toEqual({ peor: 'a' });
    e = elegirMejorPeor(e, 'mejor', 'b');
    expect(e).toEqual({ mejor: 'b', peor: 'a' });
  });
});

describe('feedback', () => {
  it('elegir_k devuelve el de cada elegida; mejor_peor, el de la mejor', () => {
    expect(feedbackDe(nodo('tablero-piloto'), { tipo: 'elegir_k', opciones: ['no-se', 'fidelidad'] })).toHaveLength(2);
    expect(feedbackDe(nodo('primera-revision'), { tipo: 'mejor_peor', mejor: 'fuga', peor: 'modelo-complejo' })).toEqual([
      'Detectas viajeros del tiempo entre las variables.',
    ]);
  });

  it('los tipos con clave dan una línea neutra; insertar, la de su punto', () => {
    expect(feedbackDe(nodo('que-pedir'), { tipo: 'ordenar', orden: [] })).toEqual([LINEA_ORDEN]);
    expect(feedbackDe(nodo('despues-del-flag'), { tipo: 'secuenciar', orden: [] })).toEqual([LINEA_SECUENCIA]);
    expect(feedbackDe(nodo('sospechas'), { tipo: 'conectar', conexiones: {} })).toEqual([LINEA_CONEXION]);
    expect(feedbackDe(nodo('pipeline-ingesta'), { tipo: 'armar', ranuras: {} })).toEqual([LINEA_ARMADO]);
    expect(feedbackDe(nodo('prueba-carga'), { tipo: 'insertar', opcion: 'en-staging' })).toEqual([
      'Un portal de piedra: solo pasa lo que aguanta el viernes.',
    ]);
  });
});

describe('conectar', () => {
  const n = nodo('sospechas');

  it('une, mueve y desune con un segundo toque en el mismo destino', () => {
    let c = alternarConexion({}, 'senal-futuro', 'variables');
    expect(c).toEqual({ 'senal-futuro': 'variables' });
    c = alternarConexion(c, 'senal-futuro', 'temporal');
    expect(c).toEqual({ 'senal-futuro': 'temporal' });
    c = alternarConexion(c, 'senal-futuro', 'temporal');
    expect(c).toEqual({});
  });

  it('completa cuando todas las piezas tienen destino; varias pueden ir al mismo', () => {
    const todas = Object.fromEntries(n.opciones.map((o) => [o.id, 'baseline']));
    expect(conexionesCompletas(n, todas)).toBe(true);
    expect(conexionesCompletas(n, { 'senal-futuro': 'variables' })).toBe(false);
  });

  it('la columna es una permutación estable de las opciones', () => {
    expect(ordenColumna(n)).toEqual(ordenColumna(n));
    expect([...ordenColumna(n)].sort()).toEqual(n.opciones.map((o) => o.id).sort());
  });
});

describe('armar', () => {
  const n = nodo('pipeline-ingesta');

  it('coloca, intercambia entre huecos y devuelve a la bandeja', () => {
    let r = colocarPieza({}, 'hueco-extraer', 'parser-tablas');
    r = colocarPieza(r, 'hueco-campos', 'chunks-chicos');
    expect(r).toEqual({ 'hueco-extraer': 'parser-tablas', 'hueco-campos': 'chunks-chicos' });
    // Mover una pieza a un hueco ocupado intercambia.
    r = colocarPieza(r, 'hueco-campos', 'parser-tablas');
    expect(r).toEqual({ 'hueco-campos': 'parser-tablas', 'hueco-extraer': 'chunks-chicos' });
    // Una pieza de la bandeja desplaza a la del hueco, que vuelve a la bandeja.
    r = colocarPieza(r, 'hueco-extraer', 'mapear-campos');
    expect(r).toEqual({ 'hueco-campos': 'parser-tablas', 'hueco-extraer': 'mapear-campos' });
    r = quitarPieza(r, 'hueco-campos');
    expect(r).toEqual({ 'hueco-extraer': 'mapear-campos' });
  });

  it('una pieza nunca queda en dos huecos', () => {
    const huecos = ['hueco-extraer', 'hueco-campos', 'hueco-validar'];
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.constantFrom(...huecos), fc.constantFrom(...n.opciones.map((o) => o.id)))), (pasos) => {
        let r = {};
        for (const [h, p] of pasos) r = colocarPieza(r, h, p);
        const piezas = Object.values(r);
        expect(new Set(piezas).size).toBe(piezas.length);
      }),
    );
  });

  it('completo con todos los huecos llenos; la bandeja no regala la clave', () => {
    expect(armadoCompleto(n, { 'hueco-extraer': 'a', 'hueco-campos': 'b', 'hueco-validar': 'c' })).toBe(true);
    expect(armadoCompleto(n, { 'hueco-extraer': 'a' })).toBe(false);
    const bandeja = ordenBandeja(n);
    expect(bandeja.slice(0, 3)).not.toEqual(['parser-tablas', 'mapear-campos', 'validar-schema']);
    expect([...bandeja].sort()).toEqual(n.opciones.map((o) => o.id).sort());
  });
});

describe('geometría de flechas', () => {
  const a = { id: 'a', etiqueta: 'A', x: 0, y: 0, w: 100, h: 50 };
  const b = { id: 'b', etiqueta: 'B', x: 200, y: 0, w: 100, h: 50 };

  it('sale y llega por los bordes', () => {
    expect(puntoEnBorde(a, { x: 250, y: 25 })).toEqual({ x: 100, y: 25 });
    const s = segmentoFlecha(a, b, 0);
    expect(s).toEqual({ x1: 100, y1: 25, x2: 200, y2: 25 });
  });
});

describe('partirEtiqueta', () => {
  it('parte por palabras sin perder texto', () => {
    const l = partirEtiqueta('Proveedor de pagos externo', 80, 13);
    expect(l.length).toBeGreaterThan(1);
    expect(l.join(' ')).toBe('Proveedor de pagos externo');
    expect(partirEtiqueta('CDN', 80, 13)).toEqual(['CDN']);
  });
});
