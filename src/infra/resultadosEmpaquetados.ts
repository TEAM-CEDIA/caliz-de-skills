/**
 * Resultados subidos al repo en `resultados/*.json` (spec §7, fuente 3): se empaquetan en
 * el build. Cada archivo puede tener un `ResultadoSesion` o un arreglo. Aquí solo se leen
 * en crudo; `RepositorioEquipo` los valida y los re-puntúa.
 */
const modulos = import.meta.glob<unknown>('../../resultados/*.json', { eager: true, import: 'default' });

export interface ResultadoCrudo {
  origen: string;
  dato: unknown;
}

export function aplanarResultados(archivos: Readonly<Record<string, unknown>>): ResultadoCrudo[] {
  return Object.keys(archivos)
    .sort()
    .flatMap((ruta) => {
      const contenido = archivos[ruta];
      const origen = ruta.replace(/^.*\//, 'resultados/');
      return Array.isArray(contenido)
        ? contenido.map((dato, i) => ({ origen: `${origen}[${i}]`, dato }))
        : [{ origen, dato: contenido }];
    });
}

export function resultadosEmpaquetados(): ResultadoCrudo[] {
  return aplanarResultados(modulos);
}
