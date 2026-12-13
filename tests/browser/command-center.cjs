const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const axe = require('axe-core');

const localUrl = process.env.XPAY_FRONTEND_URL || 'http://127.0.0.1:3000';
const artifacts = process.env.XPAY_CAPTURE_DIR || 'test-results/command-center';
const storeId = '5744731e-fd66-4ac4-a258-fa03ded9ddaa';
const date = '2026-12-12T15:30:00.000Z';
const wallet = { id: 'demo-eur', currency: 'EUR', label: 'DEMO EUR', balance: 8920, available: 6200, reserved: 840, pendingSettlementAmount: 1880, merchant: { name: 'DEMO Merchant' } };
const sales = { gross: 2640, fees: 140, net: 2500, transactions: 17 };
const stores = [
  { id: storeId, name: 'DEMO Store Europa', storeCode: 'DEMO-EU', status: 'active', currency: 'EUR' },
  { id: 'f8d836a0-2c3f-46cc-8fc8-27a6fdd79c03', name: 'DEMO Store Brasil', storeCode: 'DEMO-BR', status: 'active', currency: 'BRL' },
];
const storeFinance = {
  storeId, storeName: stores[0].name, storeCode: stores[0].storeCode, gross: 16200, fees: 390, net: 15810, pending: 2880,
  released: 12930, scheduledPayouts: 630, paidPayouts: 7450, operationalBalance: 4850,
};
const values = [1850, 2140, 1680, 2350, 2420, 2070, 2640];
const revenue = [42, 48, 36, 61, 54, 49, 68];
const series = (data, multiplier) => data.map((value, index) => ({ date: `2026-12-${index + 6}`, value: value * multiplier }));
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};

async function setup(browser, viewport, role = 'merchant') {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  page.setDefaultTimeout(12000);
  const user = {
    id: 'demo-merchant-id', email: 'fixture@example.test', name: role === 'admin' ? 'DEMO Admin' : 'DEMO Merchant',
    company: role === 'admin' ? 'DEMO Plataforma' : 'DEMO Comércio', role, tier: role === 'admin' ? 'TIER_A_PLATFORM' : 'TIER_C_STANDARD',
  };
  const calls = [];
  await page.addInitScript((fixture) => {
    localStorage.setItem('xp-app-version', '2026.07.15.2');
    localStorage.setItem('xp-auth-v2', JSON.stringify({ version: 2, state: { accessToken: 'synthetic-test-token', user: fixture, authenticated: true } }));
    localStorage.setItem('xp-locale', JSON.stringify({ state: { locale: 'pt-BR' }, version: 0 }));
    localStorage.setItem('theme', 'dark');
  }, user);

  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(localUrl).origin ? route.continue() : route.abort());
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(req.url());
    const path = url.pathname.split('/api/v1/')[1];
    const currency = url.searchParams.get('currency') || 'EUR';
    calls.push({ path, method: req.method(), params: Object.fromEntries(url.searchParams.entries()) });
    assert.equal(req.method(), 'GET', `Dashboard fixture unexpectedly made a write request to ${path}`);
    const multiplier = currency === 'BRL' ? 5 : 1;
    const fixtures = {
      'auth/me': { merchant: user },
      'finance/overview': { currency, timezone: 'America/Sao_Paulo', generatedAt: date, sales: { today: sales, week: sales, month: sales, allTime: sales }, wallet, payouts: { paid: 3040, paidCount: 4, scheduled: 1600, scheduledCount: 2 }, projectedAvailable: 8080, nextRelease: null },
      'finance/stores': { currency, stores: [storeFinance], generatedAt: date },
      'treasury/overview': { physicalWallets: [] },
      'wallets': { wallets: [wallet, { ...wallet, id: 'demo-brl', currency: 'BRL' }], summary: {} },
      'stores': stores,
      'analytics/overview': {
        currency, volume: 30200 * multiplier, revenue: 843 * multiplier, approvalRate: 96,
        transactions: { total: 25, successRate: 96 },
        revenueSeries: series(revenue, multiplier), volumeSeries: series(values, multiplier),
        paymentMethods: [{ method: 'card', share: 75 }, { method: 'pix', share: 25 }],
      },
      'admin/overview': { activeMerchants: 21, totalMerchants: 24, transactionCounts: { total: 305, succeeded: 283 }, pendingSettlements: { count: 14 } },
      'admin/merchants': { items: [] }, 'admin/wallets': { wallets: [wallet] },
      'admin/treasury/overview': { wallets: [wallet, { ...wallet, id: 'demo-brl', currency: 'BRL' }] },
      'admin/transactions': { items: [] },
      'admin/gateways': { items: [{ id: 'demo-config', provider: 'stripe_platform', isActive: false, keyMode: 'test', merchant: { name: 'DEMO Merchant' }, store: { name: stores[0].name } }] },
      'admin/health': { status: 'DEGRADED', database: { status: 'down', latencyMs: 40 }, uptimeSeconds: 9603, timestamp: date },
      'admin/revenue': { metrics: [{ currency: 'EUR', count: 127, volume: 12580, fees: 410 }, { currency: 'BRL', count: 156, volume: 62500, fees: 1680 }] },
      'ai/status': { available: false },
      'observer/observations': url.searchParams.get('storeId') === storeId ? [{
        id: 'demo-observation', provider: 'demo_card', externalId: 'DEMO-001',
        source: 'manual_demo_csv', status: 'succeeded', amountMinor: 1250,
        currency: 'EUR', occurredAt: date,
      }] : [],
    };
    const method = url.searchParams.get('method');
    if (path.endsWith('/routing-preview')) {
      fixtures[path] = method === 'card' ? {
        method, configuredProvider: 'stripe_platform', selectedProvider: 'stripe_platform', source: 'store', reason: 'route_configured',
      } : { method, configuredProvider: null, selectedProvider: null, source: null, reason: 'method_not_configured' };
    }
    return route.fulfill({ status: path === 'admin/health' ? 503 : 200, json: { success: true, data: fixtures[path] || {} }, headers: cors });
  });

  await page.goto(localUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  return { page, calls };
}

async function capture(page, name) {
  await page.evaluate(() => {
    const stamp = document.createElement('div');
    stamp.id = 'xpay-fixture-stamp';
    stamp.textContent = 'DEMO · DADOS SINTÉTICOS';
    Object.assign(stamp.style, {
      position: 'fixed', bottom: '12px', left: '12px', zIndex: '10000', padding: '6px 9px',
      border: '1px solid #A8F000', color: '#F7F8F2', background: '#111715',
      borderRadius: '6px', fontSize: '10px', fontWeight: '700', letterSpacing: '.08em',
    });
    document.body.append(stamp);
  });
  try {
    await page.screenshot({ path: `${artifacts}/${name}.png`, animations: 'disabled', style: 'nextjs-portal { display: none; }' });
  } finally {
    await page.locator('#xpay-fixture-stamp').evaluate((element) => element.remove());
  }
}

async function testLayout(page, label) {
  const oversize = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(oversize, false, `${label} viewport overflow`);
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const result = await axe.run('main', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) }));
  });
  assert.deepEqual(violations, [], `${label} accessibility`);
}

async function navigate(page, navName, item) {
  const menu = page.getByRole('button', { name: 'Abrir menu' });
  if (await menu.isVisible()) await menu.click();
  const nav = page.getByRole('navigation', { name: navName, exact: true });
  await nav.getByRole('button', { name: item, exact: true }).click();
  if (await menu.isVisible()) await page.getByRole('dialog').waitFor({ state: 'hidden' });
}

async function merchant(browser, viewport) {
  const { page, calls } = await setup(browser, viewport);
  try {
    await page.getByRole('heading', { name: 'Command Center' }).waitFor();
    await page.getByText('Vendas brutas de hoje', { exact: true }).waitFor();
    await page.getByText('DEMO Store Europa', { exact: true }).waitFor();
    await capture(page, `merchant-${viewport.width}`);
    await testLayout(page, 'merchant dashboard');

    if (viewport.width >= 1024) {
      const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      await page.getByRole('navigation', { name: 'Merchant' }).getByRole('button', { name: 'Roteamento do checkout', exact: true }).waitFor();
      await toggle.click();
      await page.keyboard.press('Control+k');
      await page.getByRole('combobox').fill('Roteamento do checkout');
      await page.getByRole('option', { name: 'Roteamento do checkout' }).click();
    } else {
      await navigate(page, 'Merchant', 'Roteamento do checkout');
    }

    await page.getByRole('heading', { name: 'Roteamento do checkout' }).waitFor();
    await page.getByRole('button', { name: 'Simular rota' }).click();
    await page.getByRole('heading', { name: 'Configuração encontrada' }).waitFor();
    await page.getByText('Cofre da Store', { exact: true }).waitFor();
    await capture(page, `routing-${viewport.width}`);
    await testLayout(page, 'routing preview');
    await page.getByLabel('Método de pagamento').selectOption('pix');
    await page.getByRole('heading', { name: 'Configuração encontrada' }).waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Simular rota' }).click();
    await page.getByRole('heading', { name: 'Sem rota ativa' }).waitFor();
    assert.deepEqual(calls.filter(({ path }) => path.endsWith('/routing-preview')).map(({ params }) => params.method), ['card', 'pix']);

    await page.getByRole('button', { name: 'XpIA', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'XpIA' });
    await dialog.getByText(/Guia contextual.*indisponível/).waitFor();
    assert.equal(await dialog.getByRole('heading', { level: 3 }).first().innerText(), 'Integração por API');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog');
    await palette.getByRole('option', { name: 'Analytics' }).or(palette.getByRole('option', { name: 'Análises' })).first().click();
    await page.getByText('Volume processado', { exact: true }).first().waitFor();
    await page.getByRole('button', { name: 'BRL', exact: true }).click();
    await page.getByText('Pagamentos, taxas registradas e aprovação em BRL.', { exact: true }).waitFor();
    await page.locator('main .recharts-area').first().waitFor();
    await capture(page, `analytics-${viewport.width}`);
    await testLayout(page, 'merchant analytics');
    assert.equal(calls.findLast(({ path }) => path === 'analytics/overview').params.currency, 'BRL');
    if (viewport.width >= 1024) {
      await page.getByRole('button', { name: 'Toggle theme' }).click();
      await page.waitForFunction(() => document.documentElement.classList.contains('light'));
      await testLayout(page, 'merchant analytics light theme');
      await capture(page, 'analytics-light-1440');
    }
    await navigate(page, 'Merchant', 'Observer');
    await page.getByRole('heading', { name: 'Observer', exact: true }).waitFor();
    await page.getByText('DEMO-001', { exact: true }).waitFor();
    await capture(page, `observer-${viewport.width}`);
    await testLayout(page, "Observer table");
    await page.locator('main select').first().selectOption(stores[1].id);
    await page.getByText('No demo observations for this store.').waitFor();
    await capture(page, `observer-empty-${viewport.width}`);
    await testLayout(page, 'Observer empty state');
    await navigate(page, 'Merchant', 'Painel');
    await page.getByRole('heading', { name: 'Command Center' }).waitFor();
    if (await page.evaluate(() => document.documentElement.classList.contains('dark'))) {
      await page.getByRole('button', { name: 'Toggle theme' }).click();
    }
    await page.waitForFunction(() => document.documentElement.classList.contains('light'));
    await capture(page, `merchant-light-${viewport.width}`);
    await testLayout(page, 'merchant dashboard light theme');
    console.log(`PASS DEMO merchant ${viewport.width}: navigation, status, routing preview, XpIA, native currency chart and accessibility`);
  } finally { await page.close(); }
}

async function admin(browser, viewport) {
  const { page } = await setup(browser, viewport, 'admin');
  try {
    await page.getByRole('heading', { name: 'Command Center' }).waitFor();
    await page.getByText('283', { exact: true }).waitFor();
    await page.getByText('DEGRADED', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Workers', exact: true }).count(), 0);
    await capture(page, `admin-${viewport.width}`);
    await navigate(page, 'Admin', 'Volume e taxas');
    await page.getByRole('heading', { name: 'Volume e taxas' }).waitFor();
    await page.getByRole('cell', { name: '127', exact: true }).waitFor();
    await capture(page, `admin-volume-${viewport.width}`);
    await testLayout(page, 'admin volume');
    await navigate(page, 'Admin', 'Tesouraria');
    await page.getByRole('combobox', { name: 'Moeda', exact: true }).selectOption('BRL');
    await capture(page, `treasury-${viewport.width}`);
    await testLayout(page, "admin treasury");
    assert.equal(await page.getByRole('cell', { name: 'EUR', exact: true }).count(), 0);
    assert.equal(await page.getByRole('cell', { name: 'BRL', exact: true }).count(), 1);
    await navigate(page, 'Admin', 'Gateways');
    await page.getByText('Inativa', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /paus|ativar|revogar/i }).count(), 0);
    await navigate(page, 'Admin', 'Saúde do sistema');
    await page.getByText('Indisponível', { exact: true }).waitFor();
    await capture(page, `admin-health-${viewport.width}`);
    console.log('PASS DEMO admin: degraded health, volume by currency, treasury filtering, configured gateway and accessibility');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    await merchant(browser, { width: 1440, height: 900 });
    await merchant(browser, { width: 390, height: 844 });
    await admin(browser, { width: 1440, height: 900 });
    await admin(browser, { width: 390, height: 844 });
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
