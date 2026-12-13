const fs = require('node:fs');
const { chromium } = require('C:/Users/Lenovo/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');

const productId = 'cmwh27w1z0005bt6grggjx7li';
const proof = { type: 'production-browser fixture; API reads only; no database writes', cart: [], wishlist: [] };

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1024, height: 900 } });
  await context.addInitScript(({ productId }) => {
    localStorage.setItem('potion-cart', JSON.stringify({ state: { items: [{ productId, variantId: 'phase7-fixture-variant', size: '100ml', name: 'Bilingual QA Fixture', nameAr: 'عينة اختبار ثنائية اللغة', price: 99, imageUrl: '', quantity: 1, slug: '9pm-eau-de-parfum', stock: 2 }] }, version: 0 }));
    localStorage.setItem('potion-wishlist', JSON.stringify({ state: { productIds: [productId] }, version: 0 }));
  }, { productId });
  await context.route('**/api/cart/validate', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await context.route(`**/api/products?ids=${productId}`, async (route) => {
    const response = await route.fetch();
    const products = await response.json();
    const fixture = products.map((product) => ({ ...product, name: 'Bilingual QA Fixture', nameAr: 'عينة اختبار ثنائية اللغة' }));
    await route.fulfill({ response, contentType: 'application/json', body: JSON.stringify(fixture) });
  });
  const page = await context.newPage();
  for (const [route, english, arabic, bucket] of [
    ['/cart', 'Bilingual QA Fixture', 'عينة اختبار ثنائية اللغة', proof.cart],
    ['/wishlist', 'Bilingual QA Fixture', 'عينة اختبار ثنائية اللغة', proof.wishlist],
  ]) {
    await page.goto(`http://localhost:3000/en${route}`, { waitUntil: 'domcontentloaded' });
    await page.getByText(english, { exact: true }).first().waitFor();
    bucket.push({ locale: 'en', expected: english, visible: await page.getByText(english, { exact: true }).count() > 0 });
    await page.locator('button[aria-label="Switch language to العربية"]').click();
    await page.waitForFunction((path) => document.documentElement.lang === 'ar' && window.location.pathname.endsWith(path), route);
    await page.getByText(arabic, { exact: true }).first().waitFor();
    bucket.push({ locale: 'ar', expected: arabic, visible: await page.getByText(arabic, { exact: true }).count() > 0 });
  }
  fs.writeFileSync('docs/screens/language-switch-proof.json', JSON.stringify(proof, null, 2));
  console.log(JSON.stringify(proof, null, 2));
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
