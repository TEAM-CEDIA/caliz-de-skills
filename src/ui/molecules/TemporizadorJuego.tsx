import { useEffect, useState } from 'react';
import estilos from './TemporizadorJuego.module.css';

/**
 * Tiempo transcurrido en la decisión actual. Solo informativo (R5): nunca envía nada,
 * no tiene límite y no puntúa. Reinícialo con `key` en cada decisión.
 */
export function TemporizadorJuego() {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    const h = window.setInterval(() => setSegundos(Math.floor((performance.now() - t0) / 1000)), 1000);
    return () => window.clearInterval(h);
  }, []);
  const mm = Math.floor(segundos / 60);
  const ss = String(segundos % 60).padStart(2, '0');
  return (
    <span className={estilos.reloj} role="timer">
      <span className="solo-lector">Tiempo en esta decisión, solo informativo: </span>
      {mm}:{ss}
    </span>
  );
}
