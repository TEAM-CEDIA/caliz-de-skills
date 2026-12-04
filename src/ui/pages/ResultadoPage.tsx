import { useEffect, useMemo, useRef, useState } from 'react';
import type { ResultadoSesion } from '../../domain/tipos';
import { envioEquipo } from '../../infra/equipoGithub';
import { Boton } from '../atoms/Boton';
import { EnlaceBoton } from '../atoms/EnlaceBoton';
import { descargarResultadoJson } from '../exportar/descargar';
import { descargarTarjetaPng } from '../exportar/tarjetaCanvas';
import { TarjetaResultado } from '../organisms/TarjetaResultado';
import estilos from './ResultadoPage.module.css';

type Props = {
  resultado: ResultadoSesion;
  onVerEquipo?: () => void;
  onBorrarMisResultados?: () => void;
};

type Estado = { tipo: 'nada' } | { tipo: 'ocupado' } | { tipo: 'ok'; texto: string } | { tipo: 'error'; texto: string };

export function ResultadoPage({ resultado, onVerEquipo, onBorrarMisResultados }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'nada' });
  const [confirmando, setConfirmando] = useState(false);
  const cajaConfirmar = useRef<HTMLDivElement>(null);
  const envio = useMemo(() => envioEquipo(resultado), [resultado]);

  useEffect(() => {
    if (confirmando) cajaConfirmar.current?.querySelector<HTMLButtonElement>('button:last-of-type')?.focus();
  }, [confirmando]);

  async function descargarPng() {
    setEstado({ tipo: 'ocupado' });
    try {
      await descargarTarjetaPng(resultado);
      setEstado({ tipo: 'ok', texto: 'Tu carta en PNG está lista en tus descargas.' });
    } catch {
      setEstado({ tipo: 'error', texto: 'No pudimos dibujar la imagen. Prueba otra vez o descarga el JSON.' });
    }
  }

  function descargarJson() {
    descargarResultadoJson(resultado);
    setEstado({ tipo: 'ok', texto: 'Tus datos en JSON están listos en tus descargas.' });
  }

  async function copiarParaEquipo() {
    try {
      await navigator.clipboard.writeText(envio.json);
      setEstado({ tipo: 'ok', texto: 'Resultado copiado. Ahora abre el formulario y pégalo en el campo «resultado».' });
    } catch {
      setEstado({
        tipo: 'error',
        texto: 'No pudimos copiarlo. Descarga el JSON, ábrelo y pega todo su contenido en el campo «resultado» del formulario.',
      });
    }
  }

  function abrioGithub() {
    setEstado({ tipo: 'ok', texto: 'GitHub se abrió en una pestaña nueva. Revisa el formulario y pulsa «Submit new issue».' });
  }

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <p className={estilos.antetitulo}>El cáliz ha hablado</p>
        <h1 className={estilos.titulo}>Tu carta de stats</h1>
        <p className={estilos.bajada}>Así se leen tus 14 decisiones: una foto de hoy, con bandas en vez de notas.</p>
      </header>

      <div className={estilos.rejilla}>
        <TarjetaResultado resultado={resultado} />

        <aside className={estilos.lateral} aria-label="Acciones y lectura de la carta">
          <section className={estilos.bloque} aria-labelledby="descargas-titulo">
            <h2 id="descargas-titulo" className={estilos.subtitulo}>
              Llévate tu carta
            </h2>
            <div className={estilos.botones}>
              <Boton onClick={descargarPng} disabled={estado.tipo === 'ocupado'} aria-describedby="descargas-estado">
                {estado.tipo === 'ocupado' ? 'Dibujando la carta…' : 'Descargar carta (PNG)'}
              </Boton>
              <Boton variante="secundario" onClick={descargarJson} aria-describedby="descargas-estado">
                Descargar datos (JSON)
              </Boton>
            </div>
            <p id="descargas-estado" className={estilos.estado} role="status" data-tipo={estado.tipo}>
              {estado.tipo === 'ok' || estado.tipo === 'error' ? estado.texto : ''}
            </p>
            <p className={estilos.ayuda}>
              El JSON guarda tus respuestas para que quien lidera el equipo pueda importarlas. No incluye datos personales
              más allá del nombre o alias que elegiste.
            </p>
            <div className={estilos.equipo}>
              <div className={estilos.botones}>
                {!envio.prellenado && (
                  <Boton variante="secundario" onClick={() => void copiarParaEquipo()} aria-describedby="descargas-estado equipo-ayuda">
                    1. Copiar mi resultado
                  </Boton>
                )}
                <EnlaceBoton
                  variante="secundario"
                  href={envio.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={envio.prellenado ? abrioGithub : undefined}
                  aria-describedby="equipo-ayuda"
                >
                  {envio.prellenado ? 'Guardar en el Cáliz del equipo' : '2. Abrir el formulario en GitHub'}
                  <span aria-hidden="true">↗</span>
                  <span className="solo-lector"> (abre GitHub en una pestaña nueva)</span>
                </EnlaceBoton>
              </div>
              <p id="equipo-ayuda" className={estilos.ayuda}>
                {envio.prellenado
                  ? 'Así quien lidera ve tu carta desde cualquier dispositivo. '
                  : 'Tu resultado no cabe en el enlace: cópialo, abre el formulario y pégalo en el campo «resultado». '}
                Necesitas una cuenta de GitHub. Tu alias y tus respuestas quedarán visibles en el repositorio público del
                equipo. En GitHub, pulsa «Submit new issue»; si no colaboras en el repositorio, alguien del equipo lo
                aprobará antes de guardarlo.
              </p>
            </div>
          </section>

          <section className={estilos.bloque} aria-labelledby="significa-titulo">
            <h2 id="significa-titulo" className={estilos.subtitulo}>
              Qué significa esto
            </h2>
            <ul className={estilos.lista}>
              <li>
                <strong>Es orientativo, no un examen.</strong> Sirve para conversar sobre formación y formar equipos, nunca
                para evaluar desempeño ni comparar personas.
              </li>
              <li>
                <strong>Bandas, no veredictos.</strong> Cada banda es el rango donde probablemente está tu nivel hoy. Con más
                decisiones, se afina.
              </li>
              <li>
                <strong>«Aún sin evidencia» no es «nivel bajo».</strong> Solo significa que tus decisiones hablaron poco de
                esa competencia.
              </li>
              <li>
                <strong>Tu lente natural es una preferencia.</strong> Dice desde dónde sueles mirar los problemas, no cuánto
                sabes.
              </li>
            </ul>
          </section>

          {(onVerEquipo || onBorrarMisResultados) && (
            <section className={estilos.bloque} aria-label="Más opciones">
              <div className={estilos.botones}>
                {onVerEquipo && (
                  <Boton variante="secundario" onClick={onVerEquipo}>
                    Ver la vista de equipo
                  </Boton>
                )}
                {onBorrarMisResultados && !confirmando && (
                  <Boton variante="fantasma" onClick={() => setConfirmando(true)}>
                    Borrar mis resultados
                  </Boton>
                )}
              </div>
              {onBorrarMisResultados && confirmando && (
                <div className={estilos.confirmar} role="group" aria-labelledby="confirmar-texto" ref={cajaConfirmar}>
                  <p id="confirmar-texto">
                    Se borrarán tus resultados guardados en este navegador. Si descargaste el JSON, esa copia seguirá
                    siendo tuya.
                  </p>
                  <div className={estilos.botones}>
                    <Boton
                      variante="secundario"
                      onClick={() => {
                        setConfirmando(false);
                        onBorrarMisResultados();
                      }}
                    >
                      Sí, borrar mis resultados
                    </Boton>
                    <Boton variante="fantasma" onClick={() => setConfirmando(false)}>
                      Mejor no
                    </Boton>
                  </div>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
