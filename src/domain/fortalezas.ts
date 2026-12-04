/**
 * Lectura de la tarjeta de resultado (spec §4.3 y §6): fortalezas observadas, próximo hechizo
 * y confianza global. Puro y determinista: sin reloj ni azar; los empates se resuelven por
 * evidencia efectiva y luego por el orden canónico de COMPETENCIAS.
 */
import { COMPETENCIAS, type Competencia, type Nivel } from './bank.schema';
import { NIVELES } from './niveles';
import { CONDUCTA_OBSERVADA, proximoHechizoPara } from './recomendaciones';
import type { Evidencia, PuntajeCompetencia, Puntajes } from './tipos';

export const ORDEN_EVIDENCIA: Readonly<Record<Evidencia, number>> = {
  insuficiente: 0,
  baja: 1,
  media: 2,
  alta: 3,
};

/** «Llama» o «Llama – Llama Azul» si la banda abarca más de un nivel. */
export function nombreBanda(banda: readonly [Nivel, Nivel]): string {
  const [desde, hasta] = banda;
  return desde === hasta ? NIVELES[desde].nombre : `${NIVELES[desde].nombre} – ${NIVELES[hasta].nombre}`;
}

/** Nivel central de la banda: μ redondeado y acotado a 1–5. */
export function nivelCentral(p: Pick<PuntajeCompetencia, 'mu'>): Nivel {
  return Math.min(5, Math.max(1, Math.round(p.mu))) as Nivel;
}

export interface Fortaleza {
  competencia: Competencia;
  /** Conducta concreta observada en las decisiones. */
  texto: string;
  banda: [Nivel, Nivel];
  evidencia: Evidencia;
}

function comparar(puntajes: Puntajes, signo: 1 | -1) {
  return (a: Competencia, b: Competencia): number => {
    const pa = puntajes[a];
    const pb = puntajes[b];
    if (pa.mu !== pb.mu) return signo * (pb.mu - pa.mu);
    if (pa.n !== pb.n) return pb.n - pa.n;
    return COMPETENCIAS.indexOf(a) - COMPETENCIAS.indexOf(b);
  };
}

/** Hasta `cuantas` fortalezas: el μ más alto entre las competencias con evidencia media o alta. */
export function elegirFortalezas(puntajes: Puntajes, cuantas = 2): Fortaleza[] {
  return COMPETENCIAS.filter((c) => ORDEN_EVIDENCIA[puntajes[c].evidencia] >= ORDEN_EVIDENCIA.media)
    .sort(comparar(puntajes, 1))
    .slice(0, cuantas)
    .map((competencia) => {
      const p = puntajes[competencia];
      const tramo = p.banda[1] >= 4 ? 'alto' : 'medio';
      return { competencia, texto: CONDUCTA_OBSERVADA[competencia][tramo], banda: p.banda, evidencia: p.evidencia };
    });
}

export interface ProximoHechizo {
  competencia: Competencia;
  /** Nivel desde el que se plantea el paso (nivel central de la banda). */
  nivel: Nivel;
  texto: string;
  /** 'crecer': borde de crecimiento con evidencia; 'explorar': aún sin evidencia, parte de tu lente natural. */
  motivo: 'crecer' | 'explorar';
}

/**
 * El próximo hechizo apunta al borde de crecimiento: la competencia con μ más bajo entre las
 * que ya tienen algo de evidencia y no son fortalezas. Si no hay ninguna, parte de la casa.
 */
export function elegirProximoHechizo(puntajes: Puntajes, casa: Competencia, fortalezas: readonly Fortaleza[] = []): ProximoHechizo {
  const excluidas = new Set(fortalezas.map((f) => f.competencia));
  const candidata = COMPETENCIAS.filter((c) => !excluidas.has(c) && puntajes[c].evidencia !== 'insuficiente').sort(
    comparar(puntajes, -1),
  )[0];
  const competencia = candidata ?? casa;
  const nivel = nivelCentral(puntajes[competencia]);
  return { competencia, nivel, texto: proximoHechizoPara(competencia, nivel), motivo: candidata ? 'crecer' : 'explorar' };
}

export interface ConfianzaGlobal {
  nivel: 'baja' | 'media' | 'alta';
  /** Competencias con alguna evidencia (no «insuficiente»). */
  conEvidencia: number;
  total: number;
}

/** Media de la evidencia de las 7 competencias (0–3): < 1 baja, < 2 media, ≥ 2 alta. */
export function confianzaGlobal(puntajes: Puntajes): ConfianzaGlobal {
  const valores = COMPETENCIAS.map((c) => ORDEN_EVIDENCIA[puntajes[c].evidencia]);
  const media = valores.reduce((s, v) => s + v, 0) / valores.length;
  return {
    nivel: media < 1 ? 'baja' : media < 2 ? 'media' : 'alta',
    conEvidencia: valores.filter((v) => v > 0).length,
    total: COMPETENCIAS.length,
  };
}

export interface LecturaResultado {
  fortalezas: Fortaleza[];
  proximo: ProximoHechizo;
  confianza: ConfianzaGlobal;
}

export function leerResultado(r: { puntajes: Puntajes; casa: Competencia }): LecturaResultado {
  const fortalezas = elegirFortalezas(r.puntajes);
  return { fortalezas, proximo: elegirProximoHechizo(r.puntajes, r.casa, fortalezas), confianza: confianzaGlobal(r.puntajes) };
}
