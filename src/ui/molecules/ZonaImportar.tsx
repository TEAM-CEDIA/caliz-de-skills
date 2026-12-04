import { useId, useState, type DragEvent } from 'react';
import estilos from './ZonaImportar.module.css';

export interface InformeImportacion {
  importados: number;
  rechazados: string[];
}

type Props = {
  /** Recibe el JSON ya parseado de un archivo (un resultado o un paquete exportado). */
  importar: (json: unknown) => Promise<InformeImportacion>;
  onImportado?: () => void;
};

/** Zona para soltar o elegir archivos JSON de resultados. */
export function ZonaImportar({ importar, onImportado }: Props) {
  const idCampo = useId();
  const idAyuda = useId();
  const [encima, setEncima] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [informe, setInforme] = useState<InformeImportacion | null>(null);

  async function procesar(archivos: readonly File[]) {
    if (archivos.length === 0) return;
    setOcupado(true);
    const total: InformeImportacion = { importados: 0, rechazados: [] };
    for (const archivo of archivos) {
      let json: unknown;
      try {
        json = JSON.parse(await archivo.text());
      } catch {
        total.rechazados.push(`${archivo.name}: no es un JSON válido.`);
        continue;
      }
      try {
        const r = await importar(json);
        total.importados += r.importados;
        total.rechazados.push(...r.rechazados.map((motivo) => `${archivo.name}: ${motivo}`));
      } catch {
        total.rechazados.push(`${archivo.name}: no se pudo importar.`);
      }
    }
    setInforme(total);
    setOcupado(false);
    if (total.importados > 0) onImportado?.();
  }

  function soltar(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setEncima(false);
    void procesar(Array.from(e.dataTransfer.files));
  }

  return (
    <div className={estilos.contenedor}>
      {/* Soltar archivos es un atajo para ratón; el input de archivo es el camino por teclado. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <label
        htmlFor={idCampo}
        className={estilos.zona}
        data-encima={encima || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={soltar}
      >
        <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false" className={estilos.icono}>
          <path d="M20 6v18m0 0-7-7m7 7 7-7M8 28v4a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2v-4" />
        </svg>
        <span className={estilos.principal}>Suelta aquí los JSON de resultados</span>
        <span className={estilos.secundario}>o elige archivos desde tu equipo</span>
        <input
          id={idCampo}
          className={estilos.campo}
          type="file"
          accept=".json,application/json"
          multiple
          disabled={ocupado}
          aria-describedby={idAyuda}
          onChange={(e) => {
            const archivos = Array.from(e.target.files ?? []);
            e.target.value = '';
            void procesar(archivos);
          }}
        />
      </label>
      <p id={idAyuda} className={estilos.ayuda}>
        Acepta los JSON que descarga cada persona y los paquetes exportados. Los puntajes siempre se recalculan desde las
        respuestas.
      </p>
      <div role="status" className={estilos.informe}>
        {ocupado && <p>Leyendo archivos…</p>}
        {!ocupado && informe && (
          <>
            <p>
              <strong>{informe.importados}</strong> {informe.importados === 1 ? 'resultado importado' : 'resultados importados'}
              {informe.rechazados.length > 0 && (
                <>
                  {' · '}
                  <strong>{informe.rechazados.length}</strong> {informe.rechazados.length === 1 ? 'rechazado' : 'rechazados'}
                </>
              )}
            </p>
            {informe.rechazados.length > 0 && (
              <ul className={estilos.rechazos}>
                {informe.rechazados.map((motivo, i) => (
                  <li key={`${i}-${motivo}`}>{motivo}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
