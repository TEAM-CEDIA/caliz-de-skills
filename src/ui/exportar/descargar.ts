import type { ResultadoSesion } from '../../domain/tipos';
import { fechaIso } from '../organisms/modeloTarjeta';
import { nombreArchivo } from './nombres';

/** Descarga un Blob con un <a download> temporal y revoca la URL después. */
export function descargarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.rel = 'noopener';
  enlace.style.display = 'none';
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // Se revoca en el siguiente ciclo para no cortar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** El ResultadoSesion tal cual, con sangría de 2 espacios. */
export function descargarResultadoJson(resultado: ResultadoSesion): void {
  const blob = new Blob([JSON.stringify(resultado, null, 2) + '\n'], { type: 'application/json' });
  descargarBlob(blob, nombreArchivo(resultado.persona.nombre, fechaIso(resultado.terminado_en), 'json'));
}

export function hoyIso(): string {
  return fechaIso(new Date().toISOString());
}
