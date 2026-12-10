const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  fs.mkdirSync(path.join(__dirname, '../test-results'), { recursive: true });
  const browser = await chromium.launch({ headless: true, ...(process.env.TEST_BROWSER_PATH ? { executablePath: process.env.TEST_BROWSER_PATH } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const root = process.env.TEST_URL || 'http://localhost:5173';
  const main = page.locator('main');
  const route = async name => {
    await page.evaluate(hash => { location.hash = hash; }, name);
    await page.waitForFunction(hash => location.hash === '#' + hash && document.querySelector('main').innerText.length > 10, name);
    await page.waitForTimeout(100);
  };
  try {
    await page.goto(root);
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return Promise.all(['400 24px "Monea Alegante"', '400 16px "Century Gothic"', '600 16px "Century Gothic"'].map(async spec => {
        const loaded = await document.fonts.load(spec);
        return loaded.length > 0 && loaded.every(font => font.status === 'loaded');
      }));
    });
    assert.deepEqual(fonts, [true, true, true], 'Brand fonts load from local files');
    await page.getByRole('heading', { name: /Devenez/ }).waitFor();
    await page.locator('.shirt-art').first().waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('img.shirt-art')].every(img => img.complete && img.naturalWidth > 0));
    await page.screenshot({ path: 'test-results/catalogue-desktop.png', fullPage: true });
    await main.getByRole('link', { name: /Découvrir l’Essentielle/ }).click();
    await main.getByRole('button', { name: /Personnaliser ma chemise/ }).click();
    await page.getByLabel('Épaules mal ajustées', { exact: true }).check();
    await page.getByLabel('Différences entre le côté gauche et le côté droit', { exact: true }).check();
    await page.locator('[data-bind="needsNote"]').fill('Une manche légèrement plus courte.');
    await main.getByRole('link', { name: /Choisir ma coupe/ }).click();
    await page.getByRole('radio', { name: 'Ample', exact: true }).check();
    await page.locator('[data-bind="collar"]').selectOption('Col officier');
    await main.getByRole('link', { name: /Choisir mon tissu/ }).click();
    await page.getByRole('radio', { name: 'Beige', exact: true }).check();
    await page.locator('[data-bind="material"][value="Lin"]').check();
    await page.getByLabel('Doux au toucher', { exact: true }).check();
    await page.locator('[data-bind="fabricNote"]').fill('Pas d’étiquette dans le col.');
    await page.reload();
    assert.equal(await page.getByRole('radio', { name: 'Beige', exact: true }).isChecked(), true);
    await page.screenshot({ path: 'test-results/personnalisation-desktop.png', fullPage: true });
    await main.getByRole('link', { name: /Préparer mes mesures/ }).click();
    const setMeasurement = (id, value) => page.locator(`[data-measure="${id}"]`).evaluate((slider, value) => { slider.value = value; slider.dispatchEvent(new Event('input', { bubbles: true })); }, value);
    await setMeasurement('neck', '39');
    await page.locator('[data-action="measure-group"][data-index="1"]').click();
    await page.locator('[data-measure-direct="shoulders"]').fill('');
    await page.locator('[data-action="measure-group"][data-index="2"]').click();
    assert.equal(await page.locator('[data-measure="arm-left"]').count(), 1);
    await setMeasurement('arm-left', '61');
    await setMeasurement('arm-right', '63');
    await page.locator('[data-action="measure-next"]').click();
    await page.getByText('Voir les 16 mesures', { exact: true }).click();
    assert.match(await main.innerText(), /61 cm/);
    assert.match(await main.innerText(), /63 cm/);
    await page.locator('[data-action="add-cart"]').click();
    assert.match(await main.innerText(), /Beige · Lin/);
    assert.match(await main.innerText(), /125/);
    await page.locator('[data-action="edit-cart"]').click();
    await main.getByRole('link', { name: 'Modifier couleur et matière', exact: true }).click();
    await page.getByRole('radio', { name: 'Rose pâle', exact: true }).check();
    await route('panier');
    // The configuration is a snapshot: editing the draft does not mutate the basket yet.
    assert.match(await main.innerText(), /Beige · Lin/);
    await route('recap');
    await page.locator('[data-action="add-cart"]').click();
    await page.locator('.cart-item').first().waitFor();
    assert.equal(await page.locator('.cart-item').count(), 1);
    assert.match(await main.innerText(), /Rose pâle · Lin/);
    await page.reload();
    await page.locator('.cart-item').first().waitFor();
    assert.equal(await page.locator('.cart-item').count(), 1);
    await page.locator('[data-action="checkout"]').click();
    await page.locator('[data-action="demo-customer"]').click();
    await page.locator('[name="demoConsent"]').check();
    await page.screenshot({ path: 'test-results/commande-desktop.png', fullPage: true });
    await page.getByRole('button', { name: /Simuler la commande/ }).click();
    await page.getByRole('heading', { name: 'Votre pièce commence ici.' }).waitFor();
    assert.match(await main.innerText(), /Rose pâle · Lin/);
    assert.match(await main.innerText(), /125/);
    assert.equal(await page.locator('#cart-count').innerText(), '0');
    await page.screenshot({ path: 'test-results/confirmation-desktop.png', fullPage: true });
    await page.reload();
    await page.getByRole('heading', { name: 'Aucune commande de test.' }).waitFor();

    // Exercise a second independent item, short sleeves, and deletion.
    await route('produit');
    await main.getByRole('button', { name: /Personnaliser ma chemise/ }).click();
    await route('coupe');
    await page.locator('[data-bind="sleeves"]').selectOption('Courtes');
    await route('mesures');
    await page.locator('[data-action="measure-group"][data-index="2"]').click();
    assert.equal(await page.locator('[data-measure="arm"]').count(), 0);
    assert.equal(await page.locator('[data-measure="biceps"]').count(), 1);
    await route('recap');
    await page.locator('[data-action="add-cart"]').click();
    await route('produit');
    await main.getByRole('button', { name: /Personnaliser ma chemise/ }).click();
    await route('recap');
    await page.locator('[data-action="add-cart"]').click();
    await page.locator('.cart-item').nth(1).waitFor();
    assert.equal(await page.locator('.cart-item').count(), 2);
    assert.match(await page.locator('.totals').innerText(), /245/);
    await page.locator('[data-action="remove-cart"]').first().click();
    await page.locator('[data-action="remove-cart"]').first().click();
    await page.getByRole('heading', { name: 'Votre première pièce vous attend.' }).waitFor();

    await page.setViewportSize({ width: 375, height: 812 });
    for (const hash of ['catalogue', 'produit', 'besoins', 'coupe', 'tissu', 'mesures', 'recap', 'panier']) {
      await route(hash);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `Horizontal overflow on mobile: ${hash}`);
      if (['catalogue', 'tissu', 'mesures'].includes(hash)) await page.screenshot({ path: `test-results/${hash}-mobile.png`, fullPage: true });
    }
    assert.deepEqual(errors, [], 'Browser errors');
    console.log('PASS: full order, persisted choices, asymmetric measurements, independent cart snapshots, editing, multiple items, deletion, short sleeves and mobile overflow.');
  } catch (error) { console.error('DIAGNOSTIC', page.url(), await main.innerText(), errors); await page.screenshot({path:'test-results/failure.png'}); throw error; } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
