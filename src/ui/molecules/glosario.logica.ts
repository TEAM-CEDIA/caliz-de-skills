/** Lógica pura del glosario: encontrar términos en un texto y decidir su idioma. */

export interface EntradaGlosario {
  termino: string;
  definicion: string;
}

export interface Segmento {
  texto: string;
  /** Entrada del glosario si este segmento es un término. */
  entrada?: EntradaGlosario;
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Parte `texto` en segmentos y marca la PRIMERA aparición de cada término
 * (sin distinguir mayúsculas y respetando los límites de palabra Unicode).
 * Los términos más largos tienen prioridad.
 */
export function segmentarConGlosario(texto: string, glosario: readonly EntradaGlosario[]): Segmento[] {
  if (glosario.length === 0 || texto.length === 0) return [{ texto }];
  const ordenadas = [...glosario].sort((a, b) => b.termino.length - a.termino.length);
  const patron = new RegExp(`(?<![\\p{L}\\p{N}])(${ordenadas.map((e) => escapar(e.termino)).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  const vistos = new Set<string>();
  const segmentos: Segmento[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(patron)) {
    const encontrado = m[0];
    const indice = m.index;
    const entrada = ordenadas.find((e) => e.termino.toLocaleLowerCase('es') === encontrado.toLocaleLowerCase('es'));
    if (!entrada || vistos.has(entrada.termino)) continue;
    vistos.add(entrada.termino);
    if (indice > ultimo) segmentos.push({ texto: texto.slice(ultimo, indice) });
    segmentos.push({ texto: encontrado, entrada });
    ultimo = indice + encontrado.length;
  }
  if (ultimo < texto.length) segmentos.push({ texto: texto.slice(ultimo) });
  return segmentos;
}

/** Entradas del glosario que aparecen en alguno de los textos. */
export function terminosPresentes(textos: readonly string[], glosario: readonly EntradaGlosario[]): EntradaGlosario[] {
  return glosario.filter((e) => textos.some((t) => segmentarConGlosario(t, [e]).some((s) => s.entrada)));
}

/**
 * ¿El término es jerga en inglés? El banco mezcla jerga inglesa (p99, rollback, RAG)
 * con términos en español (sensibilidad, fuga de información). Heurística: tildes, eñe
 * o sufijos típicos del español → español. Si el banco agrega un campo `lang`, úsalo.
 */
export function esTerminoIngles(termino: string): boolean {
  if (/[áéíóúüñ¿¡]/i.test(termino)) return false;
  if (/(dad|ción|sión|miento|mente|ncia)$/i.test(termino)) return false;
  return true;
}
