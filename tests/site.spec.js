const { test, expect } = require('@playwright/test');

test('la franja de entidades utiliza los logos disponibles y conserva el fallback', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const franja = page.locator('.partners');
  await franja.scrollIntoViewIfNeeded();
  await expect(franja.locator('img')).toHaveCount(9);
  const logo = franja.getByRole('img', { name: 'Logo de AeH2' });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  expect(await logo.evaluate(img => img.getBoundingClientRect().height)).toBeLessThanOrEqual(62);
  await expect(franja.locator('img[alt="Logo de H2B2"]')).toBeVisible();
  expect(await franja.locator('img').evaluateAll(images => images.map(img => img.getAttribute('src')))).toEqual([
    'images/logos/logo-us.png',
    'images/logos/logo-etsi.png',
    'images/logos/logo-aeh2.png',
    'images/logos/logo-h2b2.png',
    'images/logos/logo-moeve.png',
    'images/logos/logo-inta-sailh2.png',
    'images/logos/logo-inta.png',
    'images/logos/logo-inerco.png',
    'images/logos/logo-grupo-cox.png'
  ]);
  expect(await franja.evaluate(el => el.previousElementSibling.id)).toBe('inicio');
  expect(await franja.evaluate(el => el.nextElementSibling.id)).toBe('sobre-nosotros');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('los logos conservan su color y opacidad y solo aumentan al pasar el cursor', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: '.partners-list img { transition: none !important; }' });
  const logos = page.locator('.partners-list img');
  for (const logo of await logos.all()) {
    await expect(logo).toHaveCSS('filter', 'none');
    await expect(logo).toHaveCSS('opacity', '1');
    await expect(logo).toHaveCSS('transform', 'none');
    await logo.hover();
    await expect(logo).toHaveCSS('transform', 'matrix(1.05, 0, 0, 1.05, 0, 0)');
    await expect(logo).toHaveCSS('filter', 'none');
    await expect(logo).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await expect(logo).toHaveCSS('transform', 'none');
  }
});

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

test('las fichas de actividades son accesibles desde Novedades y conservan sus datos', async ({ page }) => {
  await page.goto('/');
  const tarjeta = page.locator('.activity-card').filter({ hasText: 'Jornada del Hidrógeno: Retos y Futuro' });
  const enlace = tarjeta.getByRole('link', { name: 'Ver actividad' });
  await expect(enlace).toHaveAttribute('href', '/actividades/jornada-hidrogeno-retos-futuro-2026.html');
  await enlace.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jornada del Hidrógeno: Retos y Futuro');
  await expect(page.locator('time')).toHaveAttribute('datetime', '2026-11-26');
  await expect(page.locator('.content')).toContainText('Seis profesionales');
  await expect(page.locator('.gallery img')).toHaveCount(13);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://asociaciongeenius.es/actividades/jornada-hidrogeno-retos-futuro-2026.html');
  await expect(page.locator('.gallery a').first()).toHaveAttribute('href', '/images/novedades/whatsapp-image-2026-11-18-at-19.45.11.jpeg');
  await expect(page.getByRole('link', { name: 'Todas las actividades' })).toHaveAttribute('href', '/#noticias');
});

for (const { width, link } of [
  { width: 1280, link: 'Todas las actividades' },
  { width: 390, link: 'Todas las actividades' },
  { width: 390, link: '← Volver a Novedades' }
]) {
  test(`volver a Novedades con ${link} a ${width}px espera la carga de las áreas`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/data/areas.json', async route => {
      await new Promise(resolve => setTimeout(resolve, 1200));
      await route.continue();
    });
    await page.goto('/actividades/jornada-hidrogeno-retos-futuro-2026.html');
    await page.getByRole('link', { name: link }).click();
    await expect(page.locator('.area-card')).toHaveCount(3);
    await expect.poll(async () => page.locator('#noticias').evaluate(section => Math.round(section.getBoundingClientRect().top)))
      .toBeGreaterThanOrEqual(60);
    const top = await page.locator('#noticias').evaluate(section => Math.round(section.getBoundingClientRect().top));
    expect(top).toBeLessThanOrEqual(130);
  });
}

test('volver atrás en el navegador móvil regresa a Novedades', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  let cargasAreas = 0;
  await page.route('**/data/areas.json', async route => {
    cargasAreas += 1;
    if (cargasAreas > 1) await new Promise(resolve => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.goto('/');
  const tarjeta = page.locator('.activity-card').filter({ hasText: 'Jornada del Hidrógeno: Retos y Futuro' });
  await tarjeta.getByRole('link', { name: 'Ver actividad' }).tap();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jornada del Hidrógeno: Retos y Futuro');
  await page.goBack();
  await expect(page).toHaveURL(/#noticias$/);
  await expect(page.locator('.area-card')).toHaveCount(3);
  await expect(page.locator('#noticias')).toBeInViewport();
  await tarjeta.getByRole('link', { name: 'Ver actividad' }).tap();
  await page.getByRole('link', { name: 'Todas las actividades' }).tap();
  await expect(page).toHaveURL(/#noticias$/);
  await expect(page.locator('.area-card')).toHaveCount(3);
  await expect.poll(() => page.locator('#noticias').evaluate(section => Math.round(section.getBoundingClientRect().top)))
    .toBeGreaterThanOrEqual(60);
  expect(await page.locator('#noticias').evaluate(section => Math.round(section.getBoundingClientRect().top))).toBeLessThanOrEqual(130);
  await context.close();
});

test('no cambia la posición si la persona navega antes de que carguen las áreas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  await page.route('**/data/areas.json', async route => {
    await delayed;
    await route.continue();
  });
  await page.goto('/#noticias', { waitUntil: 'domcontentloaded' });
  await page.keyboard.press('Home');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  release();
  await expect(page.locator('.area-card')).toHaveCount(3);
  const top = await page.locator('#noticias').evaluate(section => section.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(900);
});

test('las fichas se adaptan al móvil y conservan las fotos únicas', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/actividades/reunion-general-socios-2026.html');
  await expect(page.locator('.gallery img')).toHaveCount(1);
  await expect(page.locator('.content')).toContainText('Instagram');
  const sizes = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    image: document.querySelector('.gallery img').naturalWidth
  }));
  expect(sizes.document).toBeLessThanOrEqual(sizes.viewport);
  expect(sizes.image).toBeGreaterThan(0);
});

test('el sitemap enumera fichas que responden con contenido y URL canónica propios', async ({ page, request }) => {
  const datos = await (await request.get('/data/novedades.json')).json();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = await page.evaluate(xml => [...new DOMParser().parseFromString(xml, 'application/xml').querySelectorAll('url loc')].map(node => node.textContent), sitemap);
  expect(urls).toHaveLength(datos.actividades.length + 1);
  for (const actividad of datos.actividades) {
    const path = `/actividades/${actividad.slug}.html`;
    const canonical = `https://asociaciongeenius.es${path}`;
    expect(urls).toContain(canonical);
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).toContain(`<link rel="canonical" href="${canonical}">`);
    expect(html).toContain('<h1>');
  }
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

test('Quiénes somos muestra el carrusel a todo el ancho y el texto debajo', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Las fotos se editan desde el gestor: el test sigue a data/quienes-somos.json
  // en vez de fijar una foto o un número de diapositivas concretos.
  const datos = await (await request.get('/data/quienes-somos.json')).json();
  const total = datos.imagenes.length;
  expect(total).toBeGreaterThan(0);
  await page.goto('/');
  const track = page.locator('#quienes-track');
  await expect(track.locator('.story-slide')).toHaveCount(total);
  await expect(page.locator('#quienes-count')).toHaveText(`1 / ${total}`);
  for (const imagen of datos.imagenes) {
    const nombre = imagen.src.split('/').pop();
    await expect(track.locator(`img[src*="${nombre}"]`)).toHaveCount(1);
  }
  const cajas = await page.evaluate(() => {
    const carrusel = document.getElementById('quienes-carousel').getBoundingClientRect();
    const texto = document.querySelector('.story .prose').getBoundingClientRect();
    return { carruselAncho: carrusel.width, textoAncho: texto.width, carruselAbajo: carrusel.bottom, textoArriba: texto.top };
  });
  expect(Math.abs(cajas.carruselAncho - cajas.textoAncho)).toBeLessThan(2);
  expect(cajas.textoArriba).toBeGreaterThanOrEqual(cajas.carruselAbajo - 1);
  if (total > 1) {
    await page.locator('#quienes-next').click();
    await expect(page.locator('#quienes-count')).toHaveText(`2 / ${total}`);
  }
  // La foto de la visita técnica ya no está en Qué Hacemos.
  await expect(page.locator('#que-hacemos img[src*="visita-tecnica"]')).toHaveCount(0);
});
