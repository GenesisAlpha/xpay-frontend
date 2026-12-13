const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

const service = process.env.XPAY_FRONTEND_URL || 'http://127.0.0.1:3000';
const destination = process.env.XPAY_CAPTURE_DIR || 'test-results/landing';

async function canvasFrame(page) {
  return page.locator('[data-xpay-ascii]').evaluate(canvas => canvas.toDataURL());
}

async function checkViewport(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  const failures = [];
  const outgoing = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => {
    if (!request.url().startsWith(service)) outgoing.push(request.url());
  });
  try {
    const response = await page.goto(service);
    assert.equal(response.status(), 200);
    await page.getByRole('heading', { name: 'Connect. Orchestrate. Evolve.' }).waitFor();
    await page.getByRole('region', { name: 'Command Center' }).waitFor();
    assert.equal(await page.getByText('Dados sintéticos. Nenhuma operação financeira.').count(), 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, 'Document overflows its viewport');

    const overview = page.getByRole('tab', { name: 'Visão geral' });
    const observe = page.getByRole('tab', { name: 'Observe', exact: true });
    const orchestrate = page.getByRole('tab', { name: 'Orchestrate', exact: true });
    await overview.focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('table', { name: 'Transações de demonstração' }).waitFor();
    assert.equal(await observe.getAttribute('aria-selected'), 'true');
    if (width === 1440) {
      await page.getByRole('region', { name: 'Command Center' }).screenshot({ path: `${destination}/demo-observe.png` });
    }
    await page.keyboard.press('ArrowRight');
    await page.getByRole('heading', { name: 'Roteamento e saúde dos provedores' }).waitFor();
    assert.equal(await orchestrate.getAttribute('aria-selected'), 'true');
    const scenarios = page.getByRole('combobox', { name: 'Cenário simulado' });
    await scenarios.selectOption('timeout');
    await page.getByText('Nova tentativa bloqueada').waitFor();
    if (width === 1440) {
      await page.getByRole('region', { name: 'Command Center' }).screenshot({ path: `${destination}/demo-orchestrate-timeout.png` });
    }
    await scenarios.selectOption('card');
    await page.getByText('Selecionado', { exact: true }).waitFor();
    await overview.click();
    await page.getByText('Semana simulada').waitFor();

    await page.locator('[data-xpay-ascii]').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Pausar animação ASCII' }).count(), 0);
    const still = await canvasFrame(page);
    await page.waitForTimeout(175);
    assert.equal(await canvasFrame(page), still, 'Reduced motion should keep a static ASCII frame');

    const architecture = page.getByRole('tablist', { name: 'Etapas de orquestração' });
    await architecture.getByRole('tab', { name: /Checkout Session/ }).focus();
    await page.keyboard.press('ArrowDown');
    await architecture.getByRole('tab', { name: /XPAY Orchestrator/, selected: true }).waitFor();
    await architecture.getByRole('tab', { name: /Checkout Session/ }).click();

    if (width < 1024) {
      await page.getByRole('button', { name: 'Abrir menu' }).click();
      await page.getByRole('link', { name: 'Demo', exact: true }).click();
      assert.equal(new URL(page.url()).hash, '#demo');
      await page.getByRole('button', { name: 'Abrir menu' }).waitFor();
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ style: 'nextjs-portal { display: none; }', path: `${destination}/${width}x${height}.png` });
    assert.deepEqual(failures, []);
    assert.deepEqual(outgoing, [], 'Public demo must not request external assets or financial APIs');
    await page.getByRole('main').getByRole('button', { name: 'Entrar no Console', exact: true }).click();
    await page.locator('input[type="password"]').first().waitFor();
    console.log(`PASS ${width}x${height}: tabs, keyboard, overflow, isolation, reduced motion, login navigation`);
  } finally {
    await page.close();
  }
}

(async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true });
  try {
    for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 720], [768, 1024], [390, 844]]) {
      await checkViewport(browser, width, height);
    }

    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(service);
    const pause = page.getByRole('button', { name: 'Pausar animação ASCII' });
    await pause.waitFor();
    await page.locator('[data-xpay-ascii]').waitFor();
    const moving = await canvasFrame(page);
    await page.waitForTimeout(200);
    assert.notEqual(await canvasFrame(page), moving, 'ASCII should animate in the viewport');
    await pause.click();
    const paused = await canvasFrame(page);
    await page.waitForTimeout(175);
    assert.equal(await canvasFrame(page), paused, 'Pause button should stop ASCII animation');
    await page.getByRole('button', { name: 'Reproduzir animação ASCII' }).click();
    await page.waitForTimeout(200);
    assert.notEqual(await canvasFrame(page), paused, 'ASCII should resume');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(150);
    const offscreen = await canvasFrame(page);
    await page.waitForTimeout(175);
    assert.equal(await canvasFrame(page), offscreen, 'ASCII should pause outside viewport');
    console.log('PASS animation: play, pause, resume, and viewport suspension');
    await page.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
