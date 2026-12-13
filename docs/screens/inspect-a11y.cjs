const { chromium } = require('C:/Users/Lenovo/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  for (const [url, width, locale] of [['/ar', 768, 'ar'], ['/en', 1024, 'en'], ['/ar', 390, 'ar'], ['/en/about', 390, 'en'], ['/ar/about', 768, 'ar']]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`http://localhost:3000${url}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1200);
    if (url === '/ar' || url === '/en') {
      await page.locator(`button[aria-label="${locale === 'ar' ? 'فتح البحث' : 'Open search dialog'}"]`).click();
      await page.waitForTimeout(100);
    }
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
    const violations = await page.evaluate(async () => {
      const result = await axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } });
      return result.violations.map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => ({ target: node.target, html: node.html, summary: node.failureSummary })) }));
    });
    console.log(JSON.stringify({ url, width, violations }, null, 2));
    await page.close();
  }
  await browser.close();
})();
