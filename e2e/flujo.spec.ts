import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * CA5: portada → nombre → práctica → todas las decisiones → carta de resultados, con ratón y
 * solo con teclado. Responde cada formato de forma genérica, así que sirve tanto para la
 * versión de muestra (9 decisiones) como para el banco completo (14).
 *
 * Cada recorrido se corre con dos estrategias de rama para pasar por más formatos:
 * - A: en elección única elige la primera opción; en mejor/peor, la segunda como mejor.
 * - B: en elección única elige la última; en mejor/peor, la primera como mejor.
 * Con el banco de muestra, A pasa por conectar e insertar y B por armar e insertar; entre
 * las dos cubren los 10 formatos. Con ratón, conectar, armar e insertar se responden con un
 * arrastre real (y el resto con toques); con teclado, con Enter y flechas.
 */

test.use({ reducedMotion: 'reduce' });

const NOMBRE = 'Ana María';
const MAX_PASOS = 120;

async function sinViolacionesGraves(page: Page, pantalla: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${pantalla}: ${v.id}`)).toEqual([]);
}

const confirmar = (page: Page) => page.getByRole('button', { name: 'Confirmar', exact: true });
const enCarta = (page: Page) => page.getByRole('heading', { name: /carta de stats/i }).isVisible();
const tipoNodo = async (page: Page) => (await page.locator('article[data-tipo]').getAttribute('data-tipo')) ?? '';

type Estrategia = 'A' | 'B';
/** Formatos nuevos que cada estrategia debe cruzar con el banco de muestra (9 decisiones). */
const NUEVOS_MUESTRA: Record<Estrategia, string[]> = { A: ['conectar', 'insertar'], B: ['armar', 'insertar'] };

/* ---------------- Ratón ---------------- */

/**
 * Arrastre real con el ratón (los sensores de @dnd-kit necesitan movimiento intermedio).
 * Antes desplaza la página para que origen y destino queden a la vista a la vez: el ratón
 * de Playwright no sale de la ventana.
 */
async function arrastrar(page: Page, origen: Locator, destino: Locator) {
  await origen.scrollIntoViewIfNeeded();
  const alto = page.viewportSize()?.height ?? 720;
  const cajas = async () => [await origen.boundingBox(), await destino.boundingBox()] as const;
  let [a, b] = await cajas();
  if (!a || !b) throw new Error('arrastrar: sin caja');
  const arriba = Math.min(a.y, b.y);
  const abajo = Math.max(a.y + a.height, b.y + b.height);
  if (arriba < 0 || abajo > alto) {
    if (abajo - arriba > alto) throw new Error('arrastrar: origen y destino no caben juntos en la ventana');
    await page.mouse.wheel(0, (arriba + abajo) / 2 - alto / 2);
    await expect.poll(async () => (await destino.boundingBox())?.y).toBeLessThan(alto);
    [a, b] = await cajas();
    if (!a || !b) throw new Error('arrastrar: sin caja');
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 14 });
  await page.mouse.up();
  // @dnd-kit descarta los clics durante 50 ms tras soltar (para no disparar el clic del gesto);
  // una persona no llega a clicar tan rápido, el test sí.
  await page.waitForTimeout(120);
}

async function responderConRaton(page: Page, estrategia: Estrategia): Promise<string> {
  const tipo = await tipoNodo(page);
  if (tipo === 'conectar') {
    const piezas = page.locator('button[data-pieza]');
    const destinos = page.locator('button[data-destino]');
    await arrastrar(page, piezas.nth(0), destinos.nth(0));
    await expect(piezas.nth(0)).toHaveAttribute('data-unida', 'true');
    const n = await piezas.count();
    for (let i = 1; i < n; i++) {
      await piezas.nth(i).click();
      await destinos.nth(i % (await destinos.count())).click();
    }
    return tipo;
  }
  if (tipo === 'armar') {
    const libre = () => page.locator('button[data-hueco]:not([data-lleno])').first();
    await arrastrar(page, page.locator('button[data-pieza]').first(), libre());
    await expect(page.locator('button[data-hueco][data-lleno]')).toHaveCount(1);
    for (let i = 0; i < 6 && !(await confirmar(page).isEnabled()); i++) {
      await page.locator('button[data-pieza]').first().click();
      await libre().click();
    }
    return tipo;
  }
  if (tipo === 'insertar') {
    const puntos = page.locator('label:has(input[type="radio"])');
    await arrastrar(page, page.locator('[data-arrastrable="pieza"]'), puntos.nth(Math.min(2, (await puntos.count()) - 1)));
    await expect(confirmar(page)).toBeEnabled();
    return tipo;
  }
  const sliders = page.getByRole('slider');
  if (await sliders.count()) {
    for (let i = 0; i < (await sliders.count()) && !(await confirmar(page).isEnabled()); i++) {
      await sliders.nth(i).fill((await sliders.nth(i).getAttribute('max')) ?? '10');
    }
    return tipo;
  }
  if (await page.getByRole('radio', { name: /^Mejor/ }).count()) {
    const [mejor, peor] = estrategia === 'A' ? [1, 0] : [0, 1];
    await page.getByRole('radio', { name: /^Mejor/ }).nth(mejor).click();
    await page.getByRole('radio', { name: /^Peor/ }).nth(peor).click();
    return tipo;
  }
  const casillas = page.getByRole('checkbox');
  if (await casillas.count()) {
    for (let i = 0; i < (await casillas.count()) && !(await confirmar(page).isEnabled()); i++) await casillas.nth(i).click();
    return tipo;
  }
  if (await page.locator('[aria-roledescription="elemento reordenable"]').count()) {
    await page.getByRole('button', { name: /^Subir/ }).nth(1).click();
    return tipo;
  }
  const radios = page.getByRole('radio');
  await (estrategia === 'A' ? radios.first() : radios.last()).click();
  return tipo;
}

for (const estrategia of ['A', 'B'] as const) test(`con ratón (estrategia ${estrategia}): portada → nombre → práctica → decisiones → carta`, async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));

  await page.goto('/');
  await sinViolacionesGraves(page, 'portada');
  await page.getByRole('button', { name: /Acercarse al cáliz/ }).click();

  const campo = page.getByRole('textbox');
  await campo.fill('R2D2');
  await page.getByRole('button', { name: /Lanzar mi nombre/ }).click();
  await expect(page.getByText(/letras|espacios/i).first()).toBeVisible();
  await campo.fill(NOMBRE);
  await sinViolacionesGraves(page, 'entrada');
  await page.getByRole('button', { name: /Lanzar mi nombre/ }).click();
  await page.getByRole('button', { name: 'Comenzar', exact: true }).click();

  await page.getByRole('button', { name: /Probar la mecánica/ }).click();
  await page.getByRole('radio').first().click();
  await confirmar(page).click();
  await page.getByRole('button', { name: /Ir a la Prueba 1/ }).click();

  let decisiones = 0;
  const tipos = new Set<string>();
  for (let paso = 0; paso < MAX_PASOS && !(await enCarta(page)); paso++) {
    if (await confirmar(page).isVisible()) {
      // axe la primera vez que aparece cada formato, sin responder y ya respondido.
      const tipo = await tipoNodo(page);
      const nuevo = !tipos.has(tipo);
      if (nuevo) await sinViolacionesGraves(page, `decisión ${tipo}`);
      tipos.add(await responderConRaton(page, estrategia));
      if (nuevo) await sinViolacionesGraves(page, `decisión ${tipo} respondida`);
      await confirmar(page).click();
      decisiones++;
      await page.getByRole('button', { name: /^Siguiente|^Ver/ }).first().click();
      continue;
    }
    const avanzar = page.getByRole('button', { name: /^Comenzar la Prueba|^Entrar al escenario/ });
    if (await avanzar.count()) await avanzar.first().click();
  }

  await expect(page.getByRole('heading', { name: /carta de stats/i })).toBeVisible();
  expect(decisiones).toBeGreaterThanOrEqual(9);
  expect(tipos.size).toBeGreaterThanOrEqual(4);
  if (decisiones === 9) for (const t of NUEVOS_MUESTRA[estrategia]) expect([...tipos]).toContain(t);
  await sinViolacionesGraves(page, 'resultado');

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: /Descargar datos/ }).click();
  const json = JSON.parse(await (await (await descarga).createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8')));
  expect(json.schema).toBe('caliz.resultado/v1');
  expect(json.persona.nombre).toBe(NOMBRE);
  expect(json.respuestas).toHaveLength(decisiones);
  expect(Object.keys(json.puntajes)).toHaveLength(7);
  expect(errores).toEqual([]);
});

/* ---------------- Solo teclado ---------------- */

type Foco = {
  tag?: string;
  tipo?: string | null;
  rol?: string | null;
  nombre?: string | null;
  texto: string;
  off?: boolean;
  rd?: string | null;
  /** data-* de las piezas y destinos de conectar y armar. */
  pieza?: string;
  unida?: string;
  destino?: string;
  hueco?: string;
  lleno?: string;
};

async function foco(page: Page): Promise<Foco> {
  return page.evaluate(() => {
    const a = document.activeElement as HTMLInputElement | null;
    return {
      tag: a?.tagName,
      tipo: a?.getAttribute('type'),
      rol: a?.getAttribute('role'),
      nombre: a?.getAttribute('aria-label') ?? a?.labels?.[0]?.textContent ?? null,
      texto: (a?.textContent ?? '').trim(),
      off: a?.disabled,
      rd: a?.getAttribute('aria-roledescription'),
      pieza: a?.dataset.pieza,
      unida: a?.dataset.unida,
      destino: a?.dataset.destino,
      hueco: a?.dataset.hueco,
      lleno: a?.dataset.lleno,
    };
  });
}

async function tabHasta(page: Page, pred: (f: Foco) => boolean, que: string, max = 120): Promise<Foco> {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const f = await foco(page);
    if (pred(f)) return f;
  }
  throw new Error(`Tab no llegó a: ${que}`);
}

const boton = (re: RegExp) => (f: Foco) => f.tag === 'BUTTON' && !f.off && re.test(f.texto);

async function pulsarBoton(page: Page, re: RegExp) {
  await tabHasta(page, boton(re), String(re));
  await page.keyboard.press('Enter');
}

async function responderConTeclado(page: Page, estrategia: Estrategia): Promise<string> {
  const tipo = await tipoNodo(page);
  if (tipo === 'conectar') {
    // Enter en una pieza la toma y lleva el foco a un destino; Enter en el destino la une
    // y el foco pasa a la siguiente pieza sin unir.
    for (let i = 0; i < 8 && !(await confirmar(page).isEnabled()); i++) {
      const f = await foco(page);
      if (!(f.pieza && !f.unida)) await tabHasta(page, (x) => Boolean(x.pieza) && !x.unida, 'pieza sin unir');
      await page.keyboard.press('Enter');
      expect((await foco(page)).destino).toBeTruthy();
      await page.keyboard.press('Enter');
    }
    return tipo;
  }
  if (tipo === 'armar') {
    // Enter en una pieza la toma y lleva el foco al primer hueco libre; Enter la coloca.
    for (let i = 0; i < 8 && !(await confirmar(page).isEnabled()); i++) {
      const f = await foco(page);
      if (!f.pieza) await tabHasta(page, (x) => Boolean(x.pieza), 'pieza de la bandeja');
      await page.keyboard.press('Enter');
      const h = await foco(page);
      expect(h.hueco && !h.lleno).toBeTruthy();
      await page.keyboard.press('Enter');
    }
    return tipo;
  }
  if (await page.getByRole('slider').count()) {
    for (let i = 0; i < 6 && !(await confirmar(page).isEnabled()); i++) {
      await tabHasta(page, (f) => f.tipo === 'range', 'slider');
      await page.keyboard.press('End');
    }
    return tipo;
  }
  if (await page.getByRole('radio', { name: /^Mejor/ }).count()) {
    // A: la segunda como mejor (ArrowDown la elige); B: la primera (Space).
    await tabHasta(page, (f) => f.tipo === 'radio', 'mejor');
    await page.keyboard.press(estrategia === 'A' ? 'ArrowDown' : 'Space');
    await tabHasta(page, (f) => f.tipo === 'radio', 'peor');
    await page.keyboard.press('ArrowDown');
    return tipo;
  }
  if (await page.getByRole('checkbox').count()) {
    for (let i = 0; i < 6 && !(await confirmar(page).isEnabled()); i++) {
      await tabHasta(page, (f) => f.tipo === 'checkbox', 'casilla');
      await page.keyboard.press('Space');
    }
    return tipo;
  }
  if (await page.locator('[aria-roledescription="elemento reordenable"]').count()) {
    await pulsarBoton(page, /^Subir|^$/);
    return tipo;
  }
  // Elección única, zona e insertar: radios nativos. A: Space elige el primero; B: ArrowUp, el último.
  await tabHasta(page, (f) => f.tipo === 'radio', 'radio');
  await page.keyboard.press(estrategia === 'A' ? 'Space' : 'ArrowUp');
  return tipo;
}

for (const estrategia of ['A', 'B'] as const) test(`solo teclado (estrategia ${estrategia}): portada → nombre → práctica → decisiones → carta`, async ({ page }) => {
  await page.goto('/');
  await pulsarBoton(page, /Acercarse al cáliz/);

  await tabHasta(page, (f) => f.tag === 'INPUT' && f.tipo !== 'radio', 'campo de nombre');
  await page.keyboard.type(NOMBRE);
  await page.keyboard.press('Enter');
  await pulsarBoton(page, /^Comenzar$/);

  await pulsarBoton(page, /Probar la mecánica/);
  await tabHasta(page, (f) => f.tipo === 'radio', 'radio de práctica');
  await page.keyboard.press('Space');
  await pulsarBoton(page, /^Confirmar$/);
  await pulsarBoton(page, /Ir a la Prueba 1/);

  let decisiones = 0;
  const tipos = new Set<string>();
  for (let paso = 0; paso < MAX_PASOS && !(await enCarta(page)); paso++) {
    if (await confirmar(page).isVisible()) {
      tipos.add(await responderConTeclado(page, estrategia));
      await expect(confirmar(page)).toBeEnabled();
      await pulsarBoton(page, /^Confirmar$/);
      decisiones++;
      // Tras confirmar, el foco queda en «Siguiente».
      expect((await foco(page)).texto).toMatch(/^Siguiente|^Ver/);
      await page.keyboard.press('Enter');
      continue;
    }
    await pulsarBoton(page, /^Comenzar la Prueba|^Entrar al escenario/);
  }

  await expect(page.getByRole('heading', { name: /carta de stats/i })).toBeVisible();
  expect(decisiones).toBeGreaterThanOrEqual(9);
  if (decisiones === 9) for (const t of NUEVOS_MUESTRA[estrategia]) expect([...tipos]).toContain(t);
});

test('vista de equipo: la frase maestra protege las cartas', async ({ page }) => {
  await page.goto('/#equipo');
  const campo = page.getByLabel(/Frase maestra/);
  await expect(campo).toBeVisible();
  await campo.fill('no es la frase');
  await page.keyboard.press('Enter');
  await expect(campo).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);
  await sinViolacionesGraves(page, 'puerta de equipo');
});
