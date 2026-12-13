const { chromium } = require('playwright-core');
const axe = require('axe-core');
const assert = require('node:assert/strict');

(async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
      await page.goto(process.env.XPAY_FRONTEND_URL || 'http://127.0.0.1:3000');
      await page.getByRole('heading', { name: 'Connect. Orchestrate. Evolve.' }).waitFor();
      await page.evaluate(axe.source);
      for (const tab of ['Visão geral', 'Observe', 'Orchestrate']) {
        await page.getByRole('tab', { name: tab, exact: true }).click();
        const result = await page.evaluate(() => axe.run('main', {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        }));
        console.log(`${viewport.width} ${tab}: ${result.violations.length} violations, ${result.incomplete.length} manual-review rules, ${result.passes.length} silent passes`);
        const violations = result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }));
        assert.deepEqual(violations, []);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
