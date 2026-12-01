const { test, expect } = require('@playwright/test');

test('el diseño no desborda en móvil, tablet y escritorio', async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1080, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const sizes = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(sizes.document, `desbordamiento a ${width}px`).toBeLessThanOrEqual(sizes.viewport);
  }
});

test('el menú compacto permanece activo hasta que la navegación de escritorio cabe', async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 900 });
  await page.goto('/');
  await expect(page.locator('#menu-btn')).toBeVisible();
  await page.setViewportSize({ width: 1081, height: 900 });
  await expect(page.locator('#menu-btn')).toBeHidden();
  const alturas = await page.locator('.nav-links a:not(.btn-nav)').evaluateAll(anchors =>
    anchors.map(anchor => anchor.getBoundingClientRect().height)
  );
  expect(alturas.every(altura => altura === 44)).toBe(true);
});

test('el enlace de salto aparece al usar el teclado', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
});

test('el menú móvil abre y se cierra al ir a Contacto', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const boton = page.locator('#menu-btn');
  await boton.click();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#nav-links a')).toHaveCount(8);
  await page.locator('#nav-links a[href="#contacto"]').click();
  await expect(boton).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#contacto$/);
});

test('la galería de áreas abre su visor con una imagen cargada', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const portada = page.locator('.area-card .media-cover').first();
  await expect(portada).toBeVisible();
  await portada.click();
  const visor = page.locator('dialog.gal');
  await expect(visor).toBeVisible();
  await expect.poll(() => visor.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await visor.getByRole('button', { name: 'Cerrar' }).click();
  await expect(visor).not.toBeVisible();
});

test('el enlace de inscripción oficial conserva su destino sin enviar el formulario', async ({ page }) => {
  await page.goto('/');
  const enlace = page.locator('.btn-forms');
  await expect(enlace).toHaveAttribute('href', 'https://forms.cloud.microsoft/e/VET9WdPk3s?origin=lprLink');
  await expect(enlace).toHaveAttribute('target', '_blank');
});

test('Google Calendar solo aparece cuando la actividad próxima tiene fecha y horas válidas', async ({ page }) => {
  await page.route('**/data/novedades.json', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      actividades: [{
        tipo: 'proxima',
        titulo: 'Visita técnica de prueba',
        fecha: '2026-12-10',
        horaInicio: '16:00',
        horaFin: '17:30',
        lugar: 'ETSI Sevilla'
      }]
    })
  }));
  await page.goto('/');
  const enlace = page.locator('.activity-card a[href^="https://calendar.google.com/"]');
  await expect(enlace).toBeVisible();
  const url = new URL(await enlace.getAttribute('href'));
  expect(url.searchParams.get('dates')).toBe('20261210T160000/20261210T173000');
  expect(url.searchParams.get('ctz')).toBe('Europe/Madrid');
});

test('no se inventa una hora de calendario cuando faltan los datos', async ({ page }) => {
  await page.route('**/data/novedades.json', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      actividades: [{
        tipo: 'proxima',
        titulo: 'Visita pendiente de horario',
        fecha: '2026-12-10'
      }]
    })
  }));
  await page.goto('/');
  await expect(page.locator('.activity-card')).toBeVisible();
  await expect(page.locator('.activity-card a[href^="https://calendar.google.com/"]')).toHaveCount(0);
});

test('la página 404 ofrece una vuelta clara al inicio', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Volver al inicio', exact: true })).toHaveAttribute('href', '/');
});
