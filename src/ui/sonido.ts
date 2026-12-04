import { createContext, useContext } from 'react';

/**
 * Sonido opcional del juego: blips cortos sintetizados con WebAudio, sin archivos de audio.
 * Apagado por defecto. El AudioContext solo se crea dentro de un gesto de la persona
 * (el clic que activa el sonido), como piden los navegadores.
 */
export type TipoBlip = 'seleccion' | 'confirmar' | 'avance';

interface Nota {
  frecuencia: number;
  hasta?: number;
  duracion: number;
  forma: OscillatorType;
  volumen: number;
}

const NOTAS: Record<TipoBlip, Nota[]> = {
  seleccion: [{ frecuencia: 660, duracion: 0.06, forma: 'triangle', volumen: 0.08 }],
  confirmar: [
    { frecuencia: 523, duracion: 0.08, forma: 'triangle', volumen: 0.09 },
    { frecuencia: 784, duracion: 0.12, forma: 'triangle', volumen: 0.09 },
  ],
  avance: [{ frecuencia: 440, hasta: 880, duracion: 0.14, forma: 'sine', volumen: 0.07 }],
};

let contexto: AudioContext | null = null;

/** Crea o reanuda el AudioContext. Llamar SOLO desde un manejador de gesto (clic, tecla). */
export function prepararAudio(): boolean {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return false;
  contexto ??= new window.AudioContext();
  if (contexto.state === 'suspended') void contexto.resume();
  return true;
}

/** Toca un blip. No hace nada si el audio no se preparó con un gesto. */
export function tocarBlip(tipo: TipoBlip): void {
  const ctx = contexto;
  if (!ctx || ctx.state !== 'running') return;
  let t = ctx.currentTime + 0.005;
  for (const nota of NOTAS[tipo]) {
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = nota.forma;
    osc.frequency.setValueAtTime(nota.frecuencia, t);
    if (nota.hasta) osc.frequency.exponentialRampToValueAtTime(nota.hasta, t + nota.duracion);
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(nota.volumen, t + 0.01);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + nota.duracion);
    osc.connect(gan).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + nota.duracion + 0.02);
    t += nota.duracion * 0.9;
  }
}

/** Función para pedir un blip; la provee el marco del juego según el interruptor. */
export const SonidoContexto = createContext<(tipo: TipoBlip) => void>(() => undefined);

export function useSonido(): (tipo: TipoBlip) => void {
  return useContext(SonidoContexto);
}
