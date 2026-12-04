import { useCallback, useState, type ReactNode } from 'react';
import { BarraProgreso } from '../molecules/BarraProgreso';
import { TemporizadorJuego } from '../molecules/TemporizadorJuego';
import { SonidoContexto, prepararAudio, tocarBlip, type TipoBlip } from '../sonido';
import estilos from './MarcoJuego.module.css';

interface Props {
  prueba: number;
  decision: number;
  totalDecisiones: number;
  /** Clave de la decisión en curso: reinicia el temporizador. Sin clave no hay reloj. */
  claveDecision?: string;
  children: ReactNode;
}

/**
 * Marco de la partida: progreso, interruptores de tiempo y sonido (ambos apagados por
 * defecto) y el contenido. Provee el sonido a las interacciones.
 */
export function MarcoJuego({ prueba, decision, totalDecisiones, claveDecision, children }: Props) {
  const [tiempo, setTiempo] = useState(false);
  const [sonido, setSonido] = useState(false);
  const sonar = useCallback((tipo: TipoBlip) => {
    if (sonido) tocarBlip(tipo);
  }, [sonido]);

  return (
    <SonidoContexto value={sonar}>
      <div className={estilos.marco}>
        <header className={estilos.cabecera}>
          <p className={estilos.marca}>El Cáliz de Skills</p>
          <BarraProgreso prueba={prueba} decision={decision} total={totalDecisiones} />
          <div className={estilos.herramientas}>
            {tiempo && claveDecision && <TemporizadorJuego key={claveDecision} />}
            <button type="button" className={estilos.interruptor} aria-pressed={tiempo} onClick={() => setTiempo((t) => !t)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path d="M9 2.5h6M12 2.5V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M12 13.5V9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span>Tiempo</span>
            </button>
            <button
              type="button"
              className={estilos.interruptor}
              aria-pressed={sonido}
              onClick={() => {
                const activar = !sonido;
                if (activar && prepararAudio()) tocarBlip('seleccion');
                setSonido(activar);
              }}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
                {sonido ? (
                  <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                ) : (
                  <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                )}
              </svg>
              <span>Sonido</span>
            </button>
          </div>
        </header>
        <main className={estilos.contenido}>{children}</main>
      </div>
    </SonidoContexto>
  );
}
