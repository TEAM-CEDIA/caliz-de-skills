/** Nombres de archivo de las descargas: caliz-<alias-slug>-<yyyy-mm-dd>.<ext>. */

export function slug(texto: string): string {
  const s = texto
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length <= 48) return s || 'persona';
  const corte = s.slice(0, 48);
  return corte.slice(0, corte.lastIndexOf('-') > 0 ? corte.lastIndexOf('-') : 48);
}

export function nombreArchivo(alias: string, fechaIso: string, extension: 'json' | 'png'): string {
  return `caliz-${slug(alias)}-${fechaIso}.${extension}`;
}
