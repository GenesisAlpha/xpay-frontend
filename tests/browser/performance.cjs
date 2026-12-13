const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const endpoint = process.env.XPAY_FRONTEND_URL || 'http://127.0.0.1:3000';
const origin = new URL(endpoint).origin;
const samples = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];

async function measure(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  const externalRequests = [];
  try {
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin || url.protocol === 'data:') return route.continue();
      externalRequests.push(url.origin);
      return route.abort();
    });
    await page.addInitScript(() => {
      window.xpayUiTiming = { largestPaintMs: null, longTaskCount: 0 };
      if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
        new PerformanceObserver(list => {
          const latest = list.getEntries().at(-1);
          if (latest) window.xpayUiTiming.largestPaintMs = Math.round(latest.startTime);
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      }
      if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
        new PerformanceObserver(list => {
          window.xpayUiTiming.longTaskCount += list.getEntries().length;
        }).observe({ type: 'longtask', buffered: true });
      }
    });
    const response = await page.goto(endpoint, { waitUntil: 'load' });
    assert.equal(response.status(), 200);
    await page.getByRole('heading', { name: 'Connect. Orchestrate. Evolve.' }).waitFor();
    const globe = page.locator('img[src*="global-network"]');
    await globe.first().evaluate(image => image.decode());
    await page.locator('[data-xpay-ascii]').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const measurement = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      const nav = performance.getEntriesByType('navigation')[0];
      return {
        width: innerWidth, encodedResourceBytes: resources.reduce((sum, r) => sum + r.encodedBodySize, 0),
        totalResources: resources.length, loadMs: Math.round(nav.loadEventEnd), ...window.xpayUiTiming,
      };
    });
    assert.deepEqual(externalRequests, [], 'The public landing preview must be self-contained');
    console.log(JSON.stringify(measurement));
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
  try {
    for (const viewport of samples) await measure(browser, viewport);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
