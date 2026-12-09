const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// Test tooling only: the website itself needs no npm dependencies.
(async () => {
  fs.mkdirSync('test-results', { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.TEST_BROWSER_PATH ? { executablePath: process.env.TEST_BROWSER_PATH } : {}),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const errors = [];
  const failedResources = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) failedResources.push(response.url()); });
  const url = `${process.env.TEST_URL || 'http://localhost:5174'}/fitting.html`;
  const scene = page.locator('#fitting-scene');
  const expectData = async (name, value) => {
    await page.waitForFunction(([key, expected]) => document.querySelector('#fitting-scene').dataset[key] === expected, [name, String(value)]);
  };
  const measure = async (name, value) => {
    await page.locator(`#${name}`).fill(String(value));
    await page.locator(`#${name}`).press('Tab');
  };
  try {
    await page.goto(url);
    await expectData('ready', true);
    const canvas = scene.locator('canvas');
    assert.equal(await canvas.count(), 1, 'A WebGL canvas is present');
    assert.equal(await canvas.evaluate(element => Boolean(element.getContext('webgl2'))), true, 'A real WebGL context was created');
    assert.equal(await page.locator('#scene-message').isVisible(), false);
    const baseline = await canvas.screenshot();
    await measure('chest', 124);
    await expectData('chest', 124);
    assert.notDeepEqual(await canvas.screenshot(), baseline, 'Changing measurements visibly changes the model');
    for (const [name, value] of Object.entries({ stature: 190, waist: 110, hips: 125 })) {
      await measure(name, value);
      await expectData(name, value);
    }
    for (const fit of ['slim', 'oversize', 'regular']) {
      const before = await canvas.screenshot();
      await page.locator(`[name="fit"][value="${fit}"]`).check();
      await expectData('fit', fit);
      assert.notDeepEqual(await canvas.screenshot(), before, `Cut ${fit} changes the rendered garment`);
    }
    const beforeColor = await canvas.screenshot();
    await page.getByRole('radio', { name: 'Bordeaux', exact: true }).check();
    await expectData('color', '#561c24');
    assert.notDeepEqual(await canvas.screenshot(), beforeColor, 'Color changes the rendered garment');
    for (const view of ['side', 'back', 'front']) {
      await page.locator(`button[data-view="${view}"]`).click();
      await expectData('view', view);
      assert.equal(await page.locator(`button[data-view="${view}"]`).getAttribute('aria-pressed'), 'true');
    }
    await page.getByRole('button', { name: 'Zoomer', exact: true }).click();
    const near = Number(await scene.getAttribute('data-zoom'));
    await page.getByRole('button', { name: 'Dézoomer', exact: true }).click();
    assert.ok(Number(await scene.getAttribute('data-zoom')) > near, 'Zoom buttons move the camera');
    await measure('stature', 999);
    await expectData('stature', 200);
    await measure('waist', 1);
    await expectData('waist', 60);
    await measure('chest', '');
    await expectData('chest', 124);
    assert.equal(await page.locator('#chest').inputValue(), '124', 'An empty value restores the last valid measurement');
    await page.getByRole('button', { name: 'Revenir aux réglages initiaux' }).click();
    for (const [name, value] of Object.entries({ stature: 175, chest: 96, waist: 82, hips: 98, fit: 'regular', color: '#e9dfcc', view: 'reset' })) await expectData(name, value);
    assert.equal(await page.locator('#waist').inputValue(), '82');
    await page.screenshot({ path: 'test-results/fitting-desktop.png', fullPage: true });
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: 812 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `No horizontal overflow at ${width}px`);
      assert.ok((await canvas.boundingBox()).width > 200, 'The mobile canvas remains usable');
    }
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: 'test-results/fitting-mobile.png', fullPage: true });
    assert.deepEqual(errors, [], 'No uncaught browser errors');
    assert.deepEqual(failedResources, [], 'All resources load successfully');

    const fallback = await browser.newPage();
    const fallbackErrors = [];
    fallback.on('pageerror', error => fallbackErrors.push(error.message));
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return /webgl/i.test(type) ? null : original.call(this, type, ...args);
      };
    });
    await fallback.goto(url);
    await fallback.waitForFunction(() => document.querySelector('#fitting-scene').dataset.ready === 'false');
    assert.equal(await fallback.locator('#scene-message').isVisible(), true);
    assert.match(await fallback.locator('#scene-message').innerText(), /n’est pas disponible/);
    assert.equal(await fallback.getByRole('button', { name: 'Zoomer', exact: true }).isDisabled(), true);
    await fallback.getByRole('radio', { name: 'Bordeaux', exact: true }).check();
    assert.equal(await fallback.locator('#color-name').innerText(), 'Bordeaux', 'Controls remain functional without WebGL');
    assert.deepEqual(fallbackErrors, [], 'WebGL failure is handled without an uncaught error');
    console.log('PASS: WebGL rendering, measurements and bounds, three cuts, colors, camera, reset, mobile and no-WebGL fallback.');
  } catch (error) {
    await page.screenshot({ path: 'test-results/fitting-failure.png', fullPage: true });
    console.error('Browser errors:', errors, 'Resource failures:', failedResources);
    throw error;
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
