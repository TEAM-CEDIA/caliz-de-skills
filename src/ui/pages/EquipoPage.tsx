import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ResultadoSesion, ResultsRepository } from '../../domain/tipos';
import { Boton } from '../atoms/Boton';
import { descargarBlob, hoyIso } from '../exportar/descargar';
import { MiniTarjeta } from '../molecules/MiniTarjeta';
import { PuertaFrase } from '../molecules/PuertaFrase';
import { ZonaImportar } from '../molecules/ZonaImportar';
import { AgregadoNiveles } from '../organisms/AgregadoNiveles';
import { MapaCalorEquipo } from '../organisms/MapaCalorEquipo';
import { TarjetaResultado } from '../organisms/TarjetaResultado';
import estilos from './EquipoPage.module.css';

type Props = {
  repositorio: ResultsRepository;
  verificarFrase: (frase: string) => Promise<boolean>;
};

/** El último resultado de cada persona, en orden alfabético por nombre (nunca por puntaje). */
export function ordenarEquipo(resultados: readonly ResultadoSesion[]): ResultadoSesion[] {
  const ultimo = new Map<string, ResultadoSesion>();
  for (const r of resultados) {
    const previo = ultimo.get(r.persona.id);
    if (!previo || r.terminado_en > previo.terminado_en) ultimo.set(r.persona.id, r);
  }
  return [...ultimo.values()].sort(
    (a, b) =>
      a.persona.nombre.localeCompare(b.persona.nombre, 'es', { sensitivity: 'base' }) ||
      a.persona.id.localeCompare(b.persona.id),
  );
}

const PESTANAS = [
  { id: 'cartas', nombre: 'Cartas' },
  { id: 'mapa', nombre: 'Mapa de calor' },
  { id: 'agregado', nombre: 'Vista agregada' },
  { id: 'datos', nombre: 'Importar y exportar' },
] as const;
type Pestana = (typeof PESTANAS)[number]['id'];

function Pestanas({ activa, onCambiar, base }: { activa: Pestana; onCambiar: (p: Pestana) => void; base: string }) {
  const refs = useRef<Partial<Record<Pestana, HTMLButtonElement | null>>>({});
  function teclado(e: KeyboardEvent<HTMLButtonElement>) {
    const i = PESTANAS.findIndex((p) => p.id === activa);
    const destino =
      e.key === 'ArrowRight' ? (i + 1) % PESTANAS.length
      : e.key === 'ArrowLeft' ? (i - 1 + PESTANAS.length) % PESTANAS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? PESTANAS.length - 1
      : -1;
    const siguiente = PESTANAS[destino];
    if (!siguiente) return;
    e.preventDefault();
    onCambiar(siguiente.id);
    refs.current[siguiente.id]?.focus();
  }
  return (
    <div className={estilos.pestanas} role="tablist" aria-label="Secciones de la vista de equipo">
      {PESTANAS.map((p) => (
        <button
          key={p.id}
          ref={(el) => {
            refs.current[p.id] = el;
          }}
          type="button"
          role="tab"
          id={`${base}-tab-${p.id}`}
          aria-controls={`${base}-panel-${p.id}`}
          aria-selected={activa === p.id}
          tabIndex={activa === p.id ? 0 : -1}
          className={estilos.pestana}
          onClick={() => onCambiar(p.id)}
          onKeyDown={teclado}
        >
          {p.nombre}
        </button>
      ))}
    </div>
  );
}

export function EquipoPage({ repositorio, verificarFrase }: Props) {
  const base = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierta, setAbierta] = useState(false);
  const [equipo, setEquipo] = useState<ResultadoSesion[] | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [activa, setActiva] = useState<Pestana>('cartas');
  const [seleccion, setSeleccion] = useState<ResultadoSesion | null>(null);
  const [estadoExportar, setEstadoExportar] = useState('');

  const cargar = useCallback(async () => {
    try {
      setEquipo(ordenarEquipo(await repositorio.listTeam()));
      setErrorCarga(false);
    } catch {
      setErrorCarga(true);
    }
  }, [repositorio]);

  useEffect(() => {
    if (seleccion && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [seleccion]);

  async function exportar() {
    try {
      const blob = await repositorio.exportAll();
      descargarBlob(blob, `caliz-equipo-${hoyIso()}.json`);
      setEstadoExportar('El paquete del equipo está listo en tus descargas.');
    } catch {
      setEstadoExportar('No pudimos preparar el paquete. Prueba otra vez en un momento.');
    }
  }

  if (!abierta) {
    return (
      <main className={estilos.pagina}>
        <header className={estilos.encabezado}>
          <h1 className={estilos.titulo}>Vista de equipo</h1>
        </header>
        <PuertaFrase
          verificarFrase={verificarFrase}
          onAbierta={() => {
            setAbierta(true);
            void cargar();
          }}
        />
      </main>
    );
  }

  const personas = equipo?.length ?? 0;
  const panel = (id: Pestana) => ({
    role: 'tabpanel' as const,
    id: `${base}-panel-${id}`,
    'aria-labelledby': `${base}-tab-${id}`,
    hidden: activa !== id,
    tabIndex: 0,
    className: estilos.panel,
  });

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <h1 className={estilos.titulo}>Vista de equipo</h1>
        <p className={estilos.bajada}>
          {equipo === null
            ? 'Reuniendo las cartas…'
            : `${personas} ${personas === 1 ? 'persona' : 'personas'} · el resultado más reciente de cada una, en orden alfabético.`}
        </p>
        <p className={estilos.lema}>Sin rankings: esto es un mapa, no un podio.</p>
      </header>

      {errorCarga && (
        <p className={estilos.aviso} role="alert">
          No pudimos leer los resultados guardados. Recarga la página o importa los JSON de nuevo.
        </p>
      )}

      <Pestanas activa={activa} onCambiar={setActiva} base={base} />

      <section {...panel('cartas')}>
        {equipo && equipo.length === 0 ? (
          <p className={estilos.vacio}>Aún no hay cartas. Importa los JSON del equipo en «Importar y exportar».</p>
        ) : (
          <ul className={estilos.rejilla}>
            {equipo?.map((r) => (
              <li key={r.persona.id}>
                <MiniTarjeta resultado={r} onAbrir={() => setSeleccion(r)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section {...panel('mapa')}>
        {equipo && equipo.length > 0 ? (
          <MapaCalorEquipo resultados={equipo} />
        ) : (
          <p className={estilos.vacio}>El mapa aparecerá cuando haya resultados.</p>
        )}
      </section>

      <section {...panel('agregado')}>
        {equipo && equipo.length > 0 ? (
          <AgregadoNiveles resultados={equipo} />
        ) : (
          <p className={estilos.vacio}>La vista agregada aparecerá cuando haya resultados.</p>
        )}
      </section>

      <section {...panel('datos')}>
        <div className={estilos.datos}>
          <div className={estilos.bloque}>
            <h2 className={estilos.subtitulo}>Importar resultados</h2>
            <ZonaImportar importar={(json) => repositorio.importBundle(json)} onImportado={() => void cargar()} />
          </div>
          <div className={estilos.bloque}>
            <h2 className={estilos.subtitulo}>Exportar todo</h2>
            <p className={estilos.texto}>
              Descarga un solo JSON con todos los resultados guardados aquí, para respaldarlos o abrirlos en otro dispositivo.
            </p>
            <Boton variante="secundario" onClick={exportar}>
              Exportar todo (JSON)
            </Boton>
            <p className={estilos.texto} role="status">
              {estadoExportar}
            </p>
          </div>
        </div>
      </section>

      <dialog ref={dialogo} className={estilos.dialogo} aria-label={seleccion ? `Carta de ${seleccion.persona.nombre}` : 'Carta'} onClose={() => setSeleccion(null)}>
        <div className={estilos.dialogoBarra}>
          <Boton variante="secundario" onClick={() => dialogo.current?.close()}>
            Cerrar
          </Boton>
        </div>
        {seleccion && <TarjetaResultado resultado={seleccion} />}
      </dialog>
    </main>
  );
}
