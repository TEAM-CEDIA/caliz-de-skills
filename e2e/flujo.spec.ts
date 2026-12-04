import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * CA5: portada → nombre → práctica → todas las decisiones → carta de resultados, una vez con
 * ratón y otra solo con teclado. Responde cada formato de forma genérica, así que sirve tanto
 * para la versión de muestra (9 decisiones) como para el banco completo (14).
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

/* ---------------- Ratón ---------------- */

async function responderConRaton(page: Page): Promise<string> {
  const sliders = page.getByRole('slider');
  if (await sliders.count()) {
    for (let i = 0; i < (await sliders.count()) && !(await confirmar(page).isEnabled()); i++) {
      await sliders.nth(i).fill((await sliders.nth(i).getAttribute('max')) ?? '10');
    }
    return 'presupuesto';
  }
  if (await page.getByRole('radio', { name: /^Mejor/ }).count()) {
    await page.getByRole('radio', { name: /^Mejor/ }).nth(0).click();
    await page.getByRole('radio', { name: /^Peor/ }).nth(1).click();
    return 'mejor_peor';
  }
  const casillas = page.getByRole('checkbox');
  if (await casillas.count()) {
    for (let i = 0; i < (await casillas.count()) && !(await confirmar(page).isEnabled()); i++) await casillas.nth(i).click();
    return 'elegir_k';
  }
  if (await page.locator('[aria-roledescription="elemento reordenable"]').count()) {
    await page.getByRole('button', { name: /^Subir/ }).nth(1).click();
    return 'ordenar';
  }
  await page.getByRole('radio').first().click();
  return 'eleccion';
}

test('con ratón: portada → nombre → práctica → decisiones → carta', async ({ page }) => {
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
      tipos.add(await responderConRaton(page));
      if (decisiones === 0) await sinViolacionesGraves(page, 'decisión');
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

type Foco = { tag?: string; tipo?: string | null; rol?: string | null; nombre?: string | null; texto: string; off?: boolean; rd?: string | null };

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

async function responderConTeclado(page: Page): Promise<void> {
  if (await page.getByRole('slider').count()) {
    for (let i = 0; i < 6 && !(await confirmar(page).isEnabled()); i++) {
      await tabHasta(page, (f) => f.tipo === 'range', 'slider');
      await page.keyboard.press('End');
    }
    return;
  }
  if (await page.getByRole('radio', { name: /^Mejor/ }).count()) {
    await tabHasta(page, (f) => f.tipo === 'radio', 'mejor');
    await page.keyboard.press('Space');
    await tabHasta(page, (f) => f.tipo === 'radio', 'peor');
    await page.keyboard.press('ArrowDown');
    return;
  }
  if (await page.getByRole('checkbox').count()) {
    for (let i = 0; i < 6 && !(await confirmar(page).isEnabled()); i++) {
      await tabHasta(page, (f) => f.tipo === 'checkbox', 'casilla');
      await page.keyboard.press('Space');
    }
    return;
  }
  if (await page.locator('[aria-roledescription="elemento reordenable"]').count()) {
    await pulsarBoton(page, /^Subir|^$/);
    return;
  }
  await tabHasta(page, (f) => f.tipo === 'radio', 'radio');
  await page.keyboard.press('Space');
}

test('solo teclado: portada → nombre → práctica → decisiones → carta', async ({ page }) => {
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
  for (let paso = 0; paso < MAX_PASOS && !(await enCarta(page)); paso++) {
    if (await confirmar(page).isVisible()) {
      await responderConTeclado(page);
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
