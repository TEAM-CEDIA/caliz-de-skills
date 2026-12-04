/**
 * PNG de la carta dibujado directamente en <canvas> 2D: sin imágenes externas ni SVG
 * serializado, así que funciona con la CSP `img-src 'self' data: blob:`. Usa el mismo modelo
 * de vista que la carta del DOM.
 */
import type { ResultadoSesion } from '../../domain/tipos';
import { PIEDRA, TINTAS } from '../colores';
import { posicion } from '../molecules/BarrasStat';
import { poligono, punto, type Punto } from '../molecules/geometriaRadar';
import { partirNombre } from '../molecules/RadarCompetencias';
import { construirModeloTarjeta, type ModeloTarjeta } from '../organisms/modeloTarjeta';
import { descargarBlob } from './descargar';
import { nombreArchivo } from './nombres';

const ANCHO = 600;
const ESCALA = 2;
const MARGEN = 34;
const CONTENIDO = ANCHO - MARGEN * 2;

const FUENTE = {
  titulo: (px: number) => `700 ${px}px Cinzel, "Times New Roman", serif`,
  relato: (px: number, cursiva = false) => `${cursiva ? 'italic ' : ''}400 ${px}px "IM Fell English", Georgia, serif`,
  ui: (px: number, peso = 400, cursiva = false) => `${cursiva ? 'italic ' : ''}${peso} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
};

type Ctx = CanvasRenderingContext2D;

function espaciado(ctx: Ctx, px: number) {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
}

function envolver(ctx: Ctx, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && ctx.measureText(prueba).width > ancho) {
      lineas.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Escribe un párrafo envuelto y devuelve la y siguiente. */
function parrafo(ctx: Ctx, texto: string, x: number, y: number, ancho: number, alto: number): number {
  for (const linea of envolver(ctx, texto, ancho)) {
    ctx.fillText(linea, x, y);
    y += alto;
  }
  return y;
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function trazar(ctx: Ctx, puntos: readonly Punto[], invertido = false) {
  const lista = invertido ? [...puntos].reverse() : puntos;
  lista.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

function gema(ctx: Ctx, cx: number, cy: number, lado: number, color: string, borde: string = PIEDRA[900]) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fillStyle = color;
  ctx.fillRect(-lado / 2, -lado / 2, lado, lado);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = borde;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-lado / 2, -lado / 2, lado, lado);
  ctx.restore();
}

function iconoEvidencia(ctx: Ctx, x: number, cy: number, encendidas: number, tam = 12): number {
  ctx.save();
  if (encendidas === 0) {
    ctx.setLineDash([2.2, 2]);
    ctx.strokeStyle = TINTAS.textoSuave;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x + tam / 2, cy, tam * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return tam;
  }
  const paso = tam * 0.86;
  for (let i = 0; i < 3; i++) {
    const cx = x + tam * 0.43 + i * paso;
    ctx.beginPath();
    ctx.moveTo(cx, cy - tam * 0.4);
    ctx.lineTo(cx + tam * 0.33, cy);
    ctx.lineTo(cx, cy + tam * 0.4);
    ctx.lineTo(cx - tam * 0.33, cy);
    ctx.closePath();
    if (i < encendidas) {
      ctx.fillStyle = TINTAS.llamaAmbar;
      ctx.fill();
    } else {
      ctx.strokeStyle = PIEDRA[400];
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.restore();
  return paso * 3;
}

const PEPITAS = { insuficiente: 0, baja: 1, media: 2, alta: 3 } as const;

function patronRayado(ctx: Ctx): CanvasPattern | string {
  const c = document.createElement('canvas');
  c.width = 8 * ESCALA;
  c.height = 8 * ESCALA;
  const p = c.getContext('2d');
  if (!p) return PIEDRA[400];
  p.scale(ESCALA, ESCALA);
  p.strokeStyle = PIEDRA[400];
  p.lineWidth = 2;
  for (const d of [-8, 0, 8]) {
    p.beginPath();
    p.moveTo(d, 8);
    p.lineTo(d + 8, 0);
    p.stroke();
  }
  const patron = ctx.createPattern(c, 'repeat');
  patron?.setTransform(new DOMMatrix().scale(1 / ESCALA));
  return patron ?? PIEDRA[400];
}

function tituloSeccion(ctx: Ctx, texto: string, y: number, color: string = TINTAS.oro): number {
  ctx.font = FUENTE.titulo(14);
  espaciado(ctx, 2.4);
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(texto.toUpperCase(), MARGEN, y);
  const fin = MARGEN + ctx.measureText(texto.toUpperCase()).width + 12;
  espaciado(ctx, 0);
  const g = ctx.createLinearGradient(fin, 0, ANCHO - MARGEN, 0);
  g.addColorStop(0, 'rgba(212,166,74,0.55)');
  g.addColorStop(1, 'rgba(212,166,74,0)');
  ctx.fillStyle = g;
  ctx.fillRect(fin, y, ANCHO - MARGEN - fin, 1);
  ctx.textBaseline = 'alphabetic';
  return y + 20;
}

function separador(ctx: Ctx, y: number) {
  ctx.fillStyle = 'rgba(212,166,74,0.22)';
  ctx.fillRect(MARGEN, y, CONTENIDO, 1);
}

function pergamino(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const g = ctx.createRadialGradient(x + w / 2, y + h * 0.45, Math.min(w, h) * 0.2, x + w / 2, y + h / 2, Math.max(w, h) * 0.62);
  g.addColorStop(0, TINTAS.pergamino);
  g.addColorStop(0.55, TINTAS.pergamino);
  g.addColorStop(0.8, '#e6d2a6');
  g.addColorStop(0.93, '#c9a46a');
  g.addColorStop(1, '#8a5a2a');
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowOffsetY = 2;
  rect(ctx, x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  // Borde quemado
  ctx.save();
  rect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.strokeStyle = 'rgba(90,58,30,0.55)';
  ctx.lineWidth = 6;
  ctx.filter = 'blur(4px)';
  rect(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function avatar(ctx: Ctx, modelo: ModeloTarjeta, x: number, y: number, lado: number) {
  const marco = ctx.createLinearGradient(x, y, x + lado, y + lado);
  marco.addColorStop(0, '#f2d38a');
  marco.addColorStop(0.55, '#6b4214');
  marco.addColorStop(1, '#d4a64a');
  rect(ctx, x - 4, y - 4, lado + 8, lado + 8, 14);
  ctx.fillStyle = marco;
  ctx.fill();
  rect(ctx, x, y, lado, lado, 10);
  ctx.fillStyle = modelo.avatar.fondo;
  ctx.fill();
  const celda = lado / 6;
  const m = celda / 2;
  ctx.fillStyle = modelo.avatar.color;
  modelo.avatar.celdas.forEach((fila, fy) =>
    fila.forEach((on, fx) => {
      if (on) ctx.fillRect(Math.round(x + m + fx * celda), Math.round(y + m + fy * celda), Math.ceil(celda), Math.ceil(celda));
    }),
  );
}

/** Dibuja la carta completa y devuelve su alto. */
function componer(ctx: Ctx, m: ModeloTarjeta, alto: number): number {
  // Marco de oro
  const oro = ctx.createLinearGradient(0, 0, ANCHO, alto);
  [
    [0, '#f6dc9a'],
    [0.18, '#9a6a24'],
    [0.38, '#e7c06a'],
    [0.58, '#6b4214'],
    [0.78, '#d4a64a'],
    [1, '#f2d38a'],
  ].forEach(([o, c]) => oro.addColorStop(o as number, c as string));
  rect(ctx, 6, 6, ANCHO - 12, alto - 12, 28);
  ctx.fillStyle = oro;
  ctx.fill();

  // Interior de piedra
  const ix = 16;
  rect(ctx, ix, ix, ANCHO - ix * 2, alto - ix * 2, 20);
  const piedra = ctx.createLinearGradient(0, 0, 0, alto);
  piedra.addColorStop(0, PIEDRA[800]);
  piedra.addColorStop(0.6, PIEDRA[900]);
  piedra.addColorStop(1, PIEDRA[950]);
  ctx.fillStyle = piedra;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const brillo = ctx.createRadialGradient(ANCHO / 2, 0, 10, ANCHO / 2, 0, 420);
  brillo.addColorStop(0, 'rgba(255,140,50,0.24)');
  brillo.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = brillo;
  ctx.fillRect(0, 0, ANCHO, 420);
  const azul = ctx.createRadialGradient(ANCHO / 2, alto, 10, ANCHO / 2, alto, 360);
  azul.addColorStop(0, 'rgba(47,127,214,0.18)');
  azul.addColorStop(1, 'rgba(47,127,214,0)');
  ctx.fillStyle = azul;
  ctx.fillRect(0, alto - 360, ANCHO, 360);
  ctx.restore();
  rect(ctx, ix + 5, ix + 5, ANCHO - (ix + 5) * 2, alto - (ix + 5) * 2, 16);
  ctx.strokeStyle = 'rgba(212,166,74,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (const cx of [ix + 14, ANCHO - ix - 14]) gema(ctx, cx, ix + 14, 9, TINTAS.oro, '#6b4214');

  let y = 40;

  // Cabecera de pergamino: alias (hasta 2 líneas, achicando la letra si hace falta)
  const lado = 84;
  const textoX = MARGEN + 16 + lado + 22;
  const textoAncho = ANCHO - MARGEN - 16 - textoX;
  let tam = 32;
  let lineasAlias: string[] = [];
  for (; tam >= 18; tam -= 2) {
    ctx.font = FUENTE.titulo(tam);
    lineasAlias = envolver(ctx, m.alias, textoAncho);
    if (lineasAlias.length <= 2 && lineasAlias.every((l) => ctx.measureText(l).width <= textoAncho)) break;
  }
  const altoAlias = lineasAlias.length * tam * 1.12;
  const altoCabecera = Math.max(lado + 32, altoAlias + 70);
  pergamino(ctx, MARGEN, y, CONTENIDO, altoCabecera, 14);
  avatar(ctx, m, MARGEN + 16, y + (altoCabecera - lado) / 2, lado);
  let ty = y + (altoCabecera - (altoAlias + 46)) / 2 + tam * 0.9;
  ctx.fillStyle = TINTAS.tinta;
  ctx.font = FUENTE.titulo(tam);
  for (const l of lineasAlias) {
    ctx.fillText(l, textoX, ty);
    ty += tam * 1.12;
  }
  ty += 2;
  ctx.font = FUENTE.relato(17, true);
  ctx.fillStyle = TINTAS.quemado;
  ctx.fillText('Tu lente natural', textoX, ty);
  ty += 22;
  gema(ctx, textoX + 6, ty - 6, 9, m.casa.color, TINTAS.tinta);
  ctx.font = FUENTE.ui(17, 700);
  ctx.fillStyle = TINTAS.tinta;
  ctx.fillText(m.casa.nombre, textoX + 18, ty);
  y += altoCabecera + 24;

  ctx.font = FUENTE.relato(16, true);
  ctx.fillStyle = TINTAS.textoSuave;
  y = parrafo(
    ctx,
    `Es una preferencia, no un nivel: la elegiste como enfoque en el ${m.casa.porcentaje} % de las decisiones con varias lentes.`,
    MARGEN + 2,
    y,
    CONTENIDO - 4,
    21,
  );

  // Confianza global
  y += 6;
  ctx.font = FUENTE.ui(14, 700);
  const titulo = m.confianza.titulo;
  const anchoTitulo = ctx.measureText(titulo).width;
  ctx.font = FUENTE.ui(14, 500);
  const anchoDetalle = ctx.measureText(m.confianza.detalle).width;
  const anchoPildora = 14 + 32 + 10 + anchoTitulo + 8 + anchoDetalle + 16;
  rect(ctx, MARGEN, y, anchoPildora, 30, 15);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,166,74,0.45)';
  ctx.stroke();
  const pep = m.confianza.nivel === 'alta' ? 3 : m.confianza.nivel === 'media' ? 2 : 1;
  iconoEvidencia(ctx, MARGEN + 14, y + 15, pep, 12);
  ctx.font = FUENTE.ui(14, 700);
  ctx.fillStyle = TINTAS.texto;
  ctx.fillText(titulo, MARGEN + 56, y + 20);
  ctx.font = FUENTE.ui(14, 500);
  ctx.fillStyle = TINTAS.textoSuave;
  ctx.fillText(m.confianza.detalle, MARGEN + 56 + anchoTitulo + 8, y + 20);
  y += 30 + 18;

  // Radar
  separador(ctx, y);
  y += 12;
  const r = 118;
  const cx = ANCHO / 2;
  const cy = y + 40 + r;
  const ejes = m.filas.length;
  ctx.lineWidth = 1;
  for (const n of [1, 2, 3, 4, 5]) {
    ctx.beginPath();
    trazar(ctx, poligono(Array(ejes).fill(n), cx, cy, r));
    if (n === 5) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,166,74,0.7)';
      ctx.lineWidth = 1.4;
    } else {
      ctx.strokeStyle = PIEDRA[600];
      ctx.lineWidth = 1;
    }
    ctx.stroke();
  }
  ctx.strokeStyle = PIEDRA[600];
  ctx.lineWidth = 1;
  m.filas.forEach((_, i) => {
    const e = punto(i, ejes, 5, cx, cy, r);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  });
  ctx.beginPath();
  trazar(ctx, poligono(m.filas.map((f) => f.hasta), cx, cy, r));
  trazar(ctx, poligono(m.filas.map((f) => f.desde), cx, cy, r), true);
  ctx.fillStyle = 'rgba(255,179,71,0.32)';
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(255,179,71,0.55)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.beginPath();
  trazar(ctx, poligono(m.filas.map((f) => f.mu), cx, cy, r));
  ctx.fillStyle = 'rgba(124,196,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = TINTAS.pergamino;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  m.filas.forEach((f, i) => {
    const p = punto(i, ejes, f.mu, cx, cy, r);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
    if (f.evidencia === 'insuficiente') {
      ctx.fillStyle = PIEDRA[900];
      ctx.fill();
      ctx.setLineDash([3, 2.4]);
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = f.color;
      ctx.fill();
      ctx.strokeStyle = PIEDRA[900];
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    const marca = punto(i, ejes, 5, cx, cy, r + 11);
    ctx.beginPath();
    ctx.arc(marca.x, marca.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = f.color;
    ctx.fill();
    const radioEtiqueta = r + 34;
    const a = punto(i, ejes, 5, cx, cy, radioEtiqueta);
    const cos = (a.x - cx) / radioEtiqueta;
    const sen = (a.y - cy) / radioEtiqueta;
    ctx.textAlign = Math.abs(cos) < 0.2 ? 'center' : cos > 0 ? 'left' : 'right';
    const lineas = partirNombre(f.nombre);
    const alto = 17;
    const x = a.x + (ctx.textAlign === 'left' ? -12 : ctx.textAlign === 'right' ? 12 : 0);
    let ly = a.y - (sen < -0.5 ? (lineas.length - 1) * alto : sen > 0.5 ? -5 : ((lineas.length - 1) * alto) / 2 - 5);
    ctx.font = FUENTE.ui(14.5, 600);
    ctx.fillStyle = TINTAS.texto;
    for (const l of lineas) {
      ctx.fillText(l, x, ly);
      ly += alto;
    }
  });
  ctx.textAlign = 'left';
  y = cy + r + 62;

  // Stats
  separador(ctx, y);
  y = tituloSeccion(ctx, 'Stats', y + 20);
  const xBarra = MARGEN;
  const anchoBarra = CONTENIDO;
  ctx.font = FUENTE.ui(10.5, 600);
  espaciado(ctx, 0.8);
  ctx.fillStyle = TINTAS.textoSuave;
  ctx.textAlign = 'center';
  (['Chispa', 'Brasa', 'Llama', 'Llama Azul', 'Fénix'] as const).forEach((n, i) =>
    ctx.fillText(n.toUpperCase(), xBarra + anchoBarra * ((i + 0.5) / 5), y + 4),
  );
  ctx.textAlign = 'left';
  espaciado(ctx, 0);
  y += 20;
  const rayado = patronRayado(ctx);
  for (const f of m.filas) {
    const sinEvidencia = f.evidencia === 'insuficiente';
    gema(ctx, MARGEN + 5, y + 2, 8, f.color);
    ctx.font = FUENTE.ui(16, 600);
    ctx.fillStyle = TINTAS.texto;
    ctx.fillText(f.nombre, MARGEN + 18, y + 8);
    ctx.font = FUENTE.titulo(15);
    ctx.fillStyle = TINTAS.pergamino;
    ctx.textAlign = 'right';
    ctx.fillText(sinEvidencia ? '—' : f.bandaTexto, ANCHO - MARGEN, y + 8);
    ctx.textAlign = 'left';
    const by = y + 18;
    rect(ctx, xBarra, by, anchoBarra, 13, 6.5);
    ctx.fillStyle = PIEDRA[950];
    ctx.fill();
    ctx.strokeStyle = PIEDRA[600];
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = PIEDRA[600];
    for (let k = 1; k < 5; k++) ctx.fillRect(xBarra + (anchoBarra * k) / 5 - 0.5, by + 1, 1, 11);
    const x0 = xBarra + (anchoBarra * posicion(f.desde)) / 100;
    const x1 = xBarra + (anchoBarra * posicion(f.hasta)) / 100;
    rect(ctx, x0, by + 1.5, Math.max(4, x1 - x0), 10, 5);
    if (sinEvidencia) {
      ctx.fillStyle = rayado;
      ctx.fill();
      ctx.strokeStyle = PIEDRA[400];
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, `${f.color}73`);
      g.addColorStop(1, `${f.color}cc`);
      ctx.save();
      ctx.shadowColor = `${f.color}73`;
      ctx.shadowBlur = 8;
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
      const xm = xBarra + (anchoBarra * posicion(f.mu)) / 100;
      ctx.save();
      ctx.translate(xm, by + 6.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PIEDRA[950];
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = f.color;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    }
    const ancho = iconoEvidencia(ctx, MARGEN, by + 28, PEPITAS[f.evidencia], 12);
    ctx.font = FUENTE.ui(13, 500, sinEvidencia);
    ctx.fillStyle = TINTAS.textoSuave;
    ctx.fillText(f.evidenciaTexto, MARGEN + ancho + 8, by + 32.5);
    y += 68;
  }

  // Fortalezas
  y += 4;
  separador(ctx, y);
  y = tituloSeccion(ctx, 'Fortalezas observadas', y + 20);
  if (m.fortalezas.length === 0) {
    ctx.font = FUENTE.relato(16, true);
    ctx.fillStyle = TINTAS.textoSuave;
    y = parrafo(ctx, 'Aún reuniendo pistas: con más decisiones aparecerán tus fortalezas.', MARGEN, y + 8, CONTENIDO, 21);
  }
  for (const f of m.fortalezas) {
    ctx.font = FUENTE.relato(16.5);
    const lineas = envolver(ctx, f.texto, CONTENIDO - 30);
    const alto = 38 + lineas.length * 22;
    rect(ctx, MARGEN, y, CONTENIDO, alto, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fill();
    const halo = ctx.createRadialGradient(MARGEN, y, 4, MARGEN, y, CONTENIDO * 0.6);
    halo.addColorStop(0, `${f.color}2e`);
    halo.addColorStop(1, `${f.color}00`);
    ctx.fillStyle = halo;
    ctx.fill();
    ctx.strokeStyle = `${f.color}80`;
    ctx.lineWidth = 1;
    ctx.stroke();
    gema(ctx, MARGEN + 19, y + 19, 8, f.color);
    ctx.font = FUENTE.ui(15.5, 700);
    ctx.fillStyle = TINTAS.texto;
    ctx.fillText(f.nombre, MARGEN + 32, y + 24);
    ctx.font = FUENTE.titulo(13.5);
    ctx.fillStyle = TINTAS.pergamino;
    ctx.textAlign = 'right';
    ctx.fillText(f.bandaTexto, ANCHO - MARGEN - 12, y + 24);
    ctx.textAlign = 'left';
    ctx.font = FUENTE.relato(16.5);
    ctx.fillStyle = TINTAS.texto;
    parrafo(ctx, f.texto, MARGEN + 14, y + 48, CONTENIDO - 30, 22);
    y += alto + 10;
  }

  // Próximo hechizo
  y += 8;
  ctx.font = FUENTE.relato(17.5);
  const lineasHechizo = envolver(ctx, m.proximo.texto, CONTENIDO - 36);
  const altoHechizo = 76 + lineasHechizo.length * 23;
  pergamino(ctx, MARGEN, y, CONTENIDO, altoHechizo, 8);
  ctx.font = FUENTE.titulo(14);
  espaciado(ctx, 2.4);
  ctx.fillStyle = TINTAS.quemado;
  ctx.fillText('PRÓXIMO HECHIZO', MARGEN + 18, y + 28);
  espaciado(ctx, 0);
  ctx.font = FUENTE.ui(16.5, 700);
  ctx.fillStyle = TINTAS.tinta;
  ctx.fillText(m.proximo.nombre, MARGEN + 18, y + 52);
  const anchoNombre = ctx.measureText(m.proximo.nombre).width;
  ctx.font = FUENTE.ui(16.5, 500);
  ctx.fillStyle = TINTAS.quemado;
  ctx.fillText(m.proximo.motivo === 'crecer' ? ` · desde ${m.proximo.desdeNivel}` : ' · para empezar', MARGEN + 18 + anchoNombre, y + 52);
  ctx.font = FUENTE.relato(17.5);
  ctx.fillStyle = TINTAS.tinta;
  parrafo(ctx, m.proximo.texto, MARGEN + 18, y + 78, CONTENIDO - 36, 23);
  y += altoHechizo + 26;

  // Pie
  ctx.font = FUENTE.ui(12.5, 500);
  espaciado(ctx, 0.5);
  ctx.fillStyle = TINTAS.textoSuave;
  ctx.textAlign = 'center';
  ctx.fillText(`El Cáliz de Skills  ·  Banco v${m.pie.banco}  ·  Motor v${m.pie.motor}  ·  ${m.pie.fecha}`, ANCHO / 2, y);
  ctx.textAlign = 'left';
  espaciado(ctx, 0);
  return y + 34;
}

async function esperarFuentes(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load(FUENTE.titulo(20)),
    document.fonts.load(FUENTE.relato(16)),
    document.fonts.load(FUENTE.relato(16, true)),
  ]);
  await document.fonts.ready;
}

function lienzo(alto: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = ANCHO * ESCALA;
  canvas.height = Math.ceil(alto * ESCALA);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador no permite dibujar la carta.');
  ctx.scale(ESCALA, ESCALA);
  return { canvas, ctx };
}

/** Genera el PNG de la carta (600 px lógicos a 2×). */
export async function generarPngTarjeta(resultado: ResultadoSesion): Promise<Blob> {
  await esperarFuentes();
  const modelo = construirModeloTarjeta(resultado);
  const borrador = lienzo(3200);
  const alto = componer(borrador.ctx, modelo, 3200);
  const { canvas, ctx } = lienzo(alto);
  componer(ctx, modelo, alto);
  return new Promise((resolver, rechazar) =>
    canvas.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error('No se pudo crear la imagen.'))), 'image/png'),
  );
}

export async function descargarTarjetaPng(resultado: ResultadoSesion): Promise<void> {
  const blob = await generarPngTarjeta(resultado);
  const modelo = construirModeloTarjeta(resultado);
  descargarBlob(blob, nombreArchivo(resultado.persona.nombre, modelo.pie.fechaIso, 'png'));
}
