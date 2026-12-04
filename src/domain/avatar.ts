/**
 * Avatar tipo identicon (spec §4.1): grilla 5×5 espejada, color derivado del hash y
 * contraste de 3:1 o más con el fondo (WCAG 1.4.11). Puro y determinista.
 */

export interface AvatarModelo {
  /** 5 filas × 5 columnas; true = celda pintada. */
  celdas: boolean[][];
  /** Color de las celdas, en hex. */
  color: string;
  /** Fondo sobre el que se garantizó el contraste, en hex. */
  fondo: string;
}

export const FONDO_AVATAR = '#f3e9d2';

function bytes(hex: string): number[] {
  if (!/^[0-9a-f]{64}$/.test(hex)) throw new Error('se espera un SHA-256 en hex');
  return Array.from({ length: 32 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
}

function hslAHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const lum = l / 100;
  const a = sat * Math.min(lum, 1 - lum);
  const canal = (n: number) => {
    const k = (n + h / 30) % 12;
    const v = lum - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`;
}

function luminancia(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

export function avatarDesdeHash(hashHex: string, fondo: string = FONDO_AVATAR): AvatarModelo {
  const b = bytes(hashHex);
  const b0 = b[0] ?? 0;
  const b1 = b[1] ?? 0;
  let bits = ((b0 << 8) | b1) & 0x7fff; // 15 bits: 5 filas × 3 columnas
  let encendidas = 0;
  for (let i = 0; i < 15; i++) encendidas += (bits >> i) & 1;
  if (encendidas < 4 || encendidas > 12) bits = ~bits & 0x7fff; // evita avatares casi vacíos o casi llenos

  const celdas = Array.from({ length: 5 }, (_, fila) =>
    Array.from({ length: 5 }, (_, col) => {
      const c = col < 3 ? col : 4 - col; // espejo: 3→1, 4→0
      return ((bits >> (fila * 3 + c)) & 1) === 1;
    }),
  );

  const tono = (((b[2] ?? 0) << 8) | (b[3] ?? 0)) % 360;
  const saturacion = 55 + ((b[4] ?? 0) % 21);
  let luz = 50;
  let color = hslAHex(tono, saturacion, luz);
  while (contraste(color, fondo) < 3 && luz > 5) {
    luz -= 2;
    color = hslAHex(tono, saturacion, luz);
  }
  return { celdas, color, fondo };
}
