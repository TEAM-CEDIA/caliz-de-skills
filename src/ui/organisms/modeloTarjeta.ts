/**
 * Modelo de vista de la carta de resultado. Lo comparten la carta en el DOM, la miniatura del
 * equipo y el PNG dibujado en <canvas>, para que las tres digan exactamente lo mismo.
 */
import { avatarDesdeHash, type AvatarModelo } from '../../domain/avatar';
import { COMPETENCIAS, NOMBRE_COMPETENCIA } from '../../domain/bank.schema';
import { leerResultado, nombreBanda, type ConfianzaGlobal } from '../../domain/fortalezas';
import { NIVELES } from '../../domain/niveles';
import { DESCRIPCION_COMPETENCIA } from '../../domain/recomendaciones';
import type { Competencia, Evidencia, Nivel, ResultadoSesion } from '../../domain/tipos';
import { COLOR_COMPETENCIA } from '../colores';

export const TEXTO_EVIDENCIA: Readonly<Record<Evidencia, { corto: string; largo: string }>> = {
  insuficiente: { corto: 'Aún sin evidencia', largo: 'Aún sin evidencia: hubo pocas decisiones de esta competencia.' },
  baja: { corto: 'Evidencia inicial', largo: 'Evidencia inicial: algunas decisiones apuntan a esta banda.' },
  media: { corto: 'Evidencia media', largo: 'Evidencia media: varias decisiones de al menos dos escenarios.' },
  alta: { corto: 'Evidencia sólida', largo: 'Evidencia sólida: muchas decisiones de tres escenarios o más.' },
};

export const TEXTO_CONFIANZA: Readonly<Record<ConfianzaGlobal['nivel'], string>> = {
  baja: 'Lectura inicial',
  media: 'Lectura media',
  alta: 'Lectura firme',
};

export interface FilaTarjeta {
  competencia: Competencia;
  nombre: string;
  descripcion: string;
  color: string;
  mu: number;
  sd: number;
  /** Extremos de la banda continua μ ± sd, acotados a 1–5. */
  desde: number;
  hasta: number;
  banda: [Nivel, Nivel];
  bandaTexto: string;
  evidencia: Evidencia;
  evidenciaTexto: string;
  orientacion: number;
}

export interface ModeloTarjeta {
  alias: string;
  avatar: AvatarModelo;
  casa: { competencia: Competencia; nombre: string; color: string; porcentaje: number };
  filas: FilaTarjeta[];
  fortalezas: { competencia: Competencia; nombre: string; color: string; texto: string; bandaTexto: string }[];
  proximo: { competencia: Competencia; nombre: string; color: string; texto: string; desdeNivel: string; motivo: 'crecer' | 'explorar' };
  confianza: ConfianzaGlobal & { titulo: string; detalle: string };
  pie: { banco: string; motor: string; fecha: string; fechaIso: string };
}

const HASH_NEUTRO = '0'.repeat(64);

function avatarSeguro(id: string): AvatarModelo {
  try {
    return avatarDesdeHash(id);
  } catch {
    return avatarDesdeHash(HASH_NEUTRO);
  }
}

const acotar = (v: number) => Math.min(5, Math.max(1, v));

/** yyyy-mm-dd en hora local (o el prefijo del ISO si la fecha no se puede leer). */
export function fechaIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

function fechaLegible(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
}

export function construirModeloTarjeta(r: ResultadoSesion): ModeloTarjeta {
  const lectura = leerResultado(r);
  const filas: FilaTarjeta[] = COMPETENCIAS.map((c) => {
    const p = r.puntajes[c];
    return {
      competencia: c,
      nombre: NOMBRE_COMPETENCIA[c],
      descripcion: DESCRIPCION_COMPETENCIA[c],
      color: COLOR_COMPETENCIA[c],
      mu: p.mu,
      sd: p.sd,
      desde: acotar(p.mu - p.sd),
      hasta: acotar(p.mu + p.sd),
      banda: p.banda,
      bandaTexto: nombreBanda(p.banda),
      evidencia: p.evidencia,
      evidenciaTexto: TEXTO_EVIDENCIA[p.evidencia].corto,
      orientacion: r.orientacion[c] ?? 0,
    };
  });
  const { confianza } = lectura;
  return {
    alias: r.persona.nombre,
    avatar: avatarSeguro(r.persona.id),
    casa: {
      competencia: r.casa,
      nombre: NOMBRE_COMPETENCIA[r.casa],
      color: COLOR_COMPETENCIA[r.casa],
      porcentaje: Math.round((r.orientacion[r.casa] ?? 0) * 100),
    },
    filas,
    fortalezas: lectura.fortalezas.map((f) => ({
      competencia: f.competencia,
      nombre: NOMBRE_COMPETENCIA[f.competencia],
      color: COLOR_COMPETENCIA[f.competencia],
      texto: f.texto,
      bandaTexto: nombreBanda(f.banda),
    })),
    proximo: {
      competencia: lectura.proximo.competencia,
      nombre: NOMBRE_COMPETENCIA[lectura.proximo.competencia],
      color: COLOR_COMPETENCIA[lectura.proximo.competencia],
      texto: lectura.proximo.texto,
      desdeNivel: NIVELES[lectura.proximo.nivel].nombre,
      motivo: lectura.proximo.motivo,
    },
    confianza: {
      ...confianza,
      titulo: TEXTO_CONFIANZA[confianza.nivel],
      detalle: `${confianza.conEvidencia} de ${confianza.total} competencias con evidencia`,
    },
    pie: {
      banco: r.banco_version,
      motor: r.motor_version,
      fecha: fechaLegible(r.terminado_en),
      fechaIso: fechaIso(r.terminado_en),
    },
  };
}
