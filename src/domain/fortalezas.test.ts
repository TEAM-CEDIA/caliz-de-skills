import { describe, expect, it } from 'vitest';
import { COMPETENCIAS, type Competencia, type Nivel } from './bank.schema';
import { confianzaGlobal, elegirFortalezas, elegirProximoHechizo, leerResultado, nivelCentral, nombreBanda } from './fortalezas';
import { CONDUCTA_OBSERVADA, PROXIMO_HECHIZO } from './recomendaciones';
import type { Evidencia, PuntajeCompetencia, Puntajes } from './tipos';

function p(mu: number, evidencia: Evidencia, n = 3, sd = 0.5): PuntajeCompetencia {
  const banda: [Nivel, Nivel] = [
    Math.min(5, Math.max(1, Math.round(mu - sd))) as Nivel,
    Math.min(5, Math.max(1, Math.round(mu + sd))) as Nivel,
  ];
  return { mu, sd, banda, n, escenarios: 2, evidencia };
}

function puntajes(parcial: Partial<Puntajes>): Puntajes {
  const base = Object.fromEntries(COMPETENCIAS.map((c) => [c, p(3, 'insuficiente', 0, 0.75)])) as Puntajes;
  return { ...base, ...parcial };
}

describe('nombreBanda', () => {
  it('nombra un nivel o el rango de la banda', () => {
    expect(nombreBanda([3, 3])).toBe('Llama');
    expect(nombreBanda([3, 4])).toBe('Llama – Llama Azul');
    expect(nombreBanda([1, 5])).toBe('Chispa – Fénix');
  });
  it('nivelCentral redondea y acota', () => {
    expect(nivelCentral({ mu: 3.94 })).toBe(4);
    expect(nivelCentral({ mu: 0.2 })).toBe(1);
    expect(nivelCentral({ mu: 5.6 })).toBe(5);
  });
});

describe('elegirFortalezas', () => {
  it('elige el μ más alto entre las de evidencia media o alta', () => {
    const r = puntajes({
      ai: p(4.6, 'baja'), // más alto, pero con poca evidencia: no cuenta
      data_eng: p(3.94, 'media'),
      platform: p(4.2, 'alta', 6),
      research: p(2.5, 'media'),
    });
    const f = elegirFortalezas(r);
    expect(f.map((x) => x.competencia)).toEqual(['platform', 'data_eng']);
    expect(f[0]?.texto).toBe(CONDUCTA_OBSERVADA.platform.alto);
  });

  it('desempata por evidencia efectiva y luego por el orden canónico', () => {
    const r = puntajes({ research: p(4, 'media', 3), product_mgmt: p(4, 'media', 4), ai: p(4, 'media', 3) });
    expect(elegirFortalezas(r).map((x) => x.competencia)).toEqual(['product_mgmt', 'ai']);
  });

  it('usa la conducta «medio» si la banda no llega a Llama Azul', () => {
    const f = elegirFortalezas(puntajes({ data_sci: p(3, 'media', 3, 0.4) }));
    expect(f).toHaveLength(1);
    expect(f[0]?.texto).toBe(CONDUCTA_OBSERVADA.data_sci.medio);
  });

  it('devuelve una lista vacía si todo está aún sin evidencia', () => {
    expect(elegirFortalezas(puntajes({}))).toEqual([]);
  });
});

describe('elegirProximoHechizo', () => {
  it('apunta al μ más bajo con evidencia, sin repetir fortalezas', () => {
    const r = puntajes({
      ai: p(4.4, 'alta', 6),
      data_eng: p(4.1, 'media'),
      data_sci: p(2.2, 'baja', 2),
      platform: p(2.9, 'media'),
    });
    const f = elegirFortalezas(r);
    const h = elegirProximoHechizo(r, 'ai', f);
    expect(h).toEqual({ competencia: 'data_sci', nivel: 2, texto: PROXIMO_HECHIZO.data_sci[2], motivo: 'crecer' });
  });

  it('sin evidencia, parte de la casa', () => {
    const h = elegirProximoHechizo(puntajes({}), 'research');
    expect(h.competencia).toBe('research');
    expect(h.motivo).toBe('explorar');
    expect(h.texto).toBe(PROXIMO_HECHIZO.research[3]);
  });

  it('es determinista', () => {
    const r = puntajes({ ai: p(3, 'baja'), platform: p(3, 'baja') });
    expect(elegirProximoHechizo(r, 'ai')).toEqual(elegirProximoHechizo(r, 'ai'));
    expect(elegirProximoHechizo(r, 'ai').competencia).toBe('ai');
  });
});

describe('confianzaGlobal', () => {
  it('resume la evidencia de las 7 competencias', () => {
    expect(confianzaGlobal(puntajes({}))).toEqual({ nivel: 'baja', conEvidencia: 0, total: 7 });
    const todas = (e: Evidencia) => Object.fromEntries(COMPETENCIAS.map((c) => [c, p(3, e)])) as Puntajes;
    expect(confianzaGlobal(todas('media')).nivel).toBe('alta');
    expect(confianzaGlobal(todas('baja')).nivel).toBe('media');
    expect(confianzaGlobal(todas('alta')).conEvidencia).toBe(7);
  });

  it('leerResultado junta las tres lecturas', () => {
    const l = leerResultado({ puntajes: puntajes({ ai: p(4, 'alta', 6) }), casa: 'ai' as Competencia });
    expect(l.fortalezas).toHaveLength(1);
    expect(l.proximo.motivo).toBe('explorar');
    expect(l.confianza.conEvidencia).toBe(1);
  });
});

describe('recomendaciones', () => {
  it('hay un próximo hechizo para cada competencia y nivel, sin lenguaje de juicio', () => {
    const prohibidas = /(^|\s)(mal|incorrect[oa]|bajo|deficiente|fracas\p{L}*)(\s|[.,]|$)/iu;
    for (const c of COMPETENCIAS) {
      for (const n of [1, 2, 3, 4, 5] as const) {
        const t = PROXIMO_HECHIZO[c][n];
        expect(t.length).toBeGreaterThan(40);
        expect(t.length).toBeLessThanOrEqual(160);
        expect(t).not.toMatch(prohibidas);
      }
    }
  });
});
