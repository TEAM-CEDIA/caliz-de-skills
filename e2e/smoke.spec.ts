import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';


test.describe('humo (genérico, vale para cualquier UI)', () => {
  test('la página de inicio carga con el título del producto', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('El Cáliz de Skills');
    await expect(page.locator('#root')).not.toBeEmpty();
  });

  test('CA8: ninguna petición sale del origen y hay CSP en <meta>', async ({ page, baseURL }) => {
    const origen = new URL(baseURL ?? 'http://localhost:4173').origin;
    const ajenas: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return;
      if (new URL(url).origin !== origen) ajenas.push(url);
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(ajenas).toEqual([]);
    const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
  });

  test('CA6: axe no reporta violaciones serious ni critical', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Cast: mientras el lockfile tenga dos playwright-core (1.65.1 y 1.65.2) los tipos de Page no coinciden.
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(graves, JSON.stringify(graves.map((v) => ({ id: v.id, nodos: v.nodes.length })))).toEqual([]);
  });

  test('CA9: con reduced-motion no se montan partículas ni vuelos', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    try {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('[data-particulas], [data-vuelo]')).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
});

// El flujo completo (CA5) vive en e2e/flujo.spec.ts.
