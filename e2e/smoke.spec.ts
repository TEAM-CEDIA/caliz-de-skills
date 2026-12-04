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

test.describe('flujo completo (CA5)', () => {
  // TODO (integración, Fase 4): rellenar cuando exista la UI real. Pasos, una vez con ratón
  // y otra solo con teclado (Tab/Shift+Tab/Enter/Espacio/flechas, sin page.click ni mouse):
  //   1. Portada: comprobar el título y activar el botón de comenzar.
  //   2. Nombre: escribir un nombre válido (p. ej. «Ana María»); comprobar que un nombre con
  //      dígitos o de más de 40 caracteres se rechaza con mensaje; continuar.
  //   3. Práctica: completar la ronda de práctica y avanzar a la partida real.
  //   4. Responder las 14 decisiones (escenarios y las 3 Pruebas, incluida la de ordenar
  //      con teclado), verificando que cada decisión avanza al siguiente paso.
  //   5. Resultados: verificar el perfil (7 competencias, nivel, casa) y la descarga del JSON.
  //   6. En cada pantalla, pasar axe (wcag2a/aa/21a/21aa) sin violaciones serious/critical (CA6).
  // Ratón: locators por rol y click. Teclado: toda interacción con page.keyboard y comprobar
  // el foco visible con toBeFocused().
  test.fixme('con ratón: portada → nombre → práctica → 14 decisiones → resultados', async () => {});
  test.fixme('solo teclado: portada → nombre → práctica → 14 decisiones → resultados', async () => {});
});
