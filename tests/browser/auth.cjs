const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const axe = require('axe-core');
const endpoint = process.env.XPAY_FRONTEND_URL || 'http://127.0.0.1:3000';
const screenshots = process.env.XPAY_CAPTURE_DIR || 'test-results/auth';
const authKey = 'xp-auth-v2';

const tmpCredentials = { email: 'test-merchant@example.test', password: 'FirstPass13!' };
const newPassword = 'StrongPass22!';
const confirm = 'Confirm password';
const mock = {
  id: 'merchant-test-only',
  name: 'Morgan Test',
  email: tmpCredentials.email,
  role: 'merchant',
  tier: 'TIER_C_STANDARD',
};
const envelope = (data) => ({success: true, data});
const error = (code) => ({success: false, error: { code, message: 'Mock failure' }});
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};

async function pageWithApi(browser, viewport, responses) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'UTC' });
  const calls = [];
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(endpoint).origin ? route.continue() : route.abort());
  await page.route('**/api/v1/**', async route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const resource = new URL(request.url()).pathname.split('/api/v1/')[1];
    const body = request.postDataJSON();
    calls.push({ method: request.method(), resource, body });
    const response = responses[resource] || [200, envelope({})];
    const [status, json] = typeof response === 'function' ? response(body, request) : response;
    return route.fulfill({ status, json, headers: cors });
  });
  return { page, calls };
}

async function screenshot(page, name) {
  await page.screenshot({ fullPage: true, style: 'nextjs-portal { display: none; }', path: `${screenshots}/${name}.png` });
}

async function navigate(page, path) {
  await page.goto(endpoint + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
}

async function a11y(page, tag) {
  await page.evaluate(axe.source);
  const result = await page.evaluate(() => axe.run('main', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }));
  const failures = result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => [node.target, node.failureSummary]) }));
  assert.deepEqual(failures, [], tag);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${tag} overflow`);
  console.log(`PASS axe ${tag} (${result.incomplete.length} manual-review items)`);
}

async function checkRegistration(browser, viewport, sandbox) {
  const { page, calls } = await pageWithApi(browser, viewport, {
    'auth/register': [201, envelope({ token: 'mock-register-jwt', merchant: mock })],
    stores: [200, envelope(sandbox ? [{ storeCode: 'XPAY-SANDBOX-TEST', status: 'active' }] : [])],
  });
  try {
    await navigate(page, '/?auth=register');
    await page.getByRole('heading', { name: 'Create your account' }).waitFor();
    await screenshot(page, `register-details-${viewport.width}`);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByText('Enter your full name.', { exact: true }).waitFor();
    const fullName = page.getByRole('textbox', { name: 'Full name' });
    assert.equal(await fullName.evaluate(input => document.activeElement === input), true);
    await fullName.fill('Morgan Test');
    await page.getByRole('textbox', { name: 'Organization / Store name' }).fill('Test Organization');
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill(' Test-Merchant@example.test ');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    const securityTitle = page.getByRole('heading', { name: 'Secure your account' });
    await securityTitle.waitFor();
    assert.equal(await securityTitle.evaluate(title => document.activeElement === title), true);
    assert.equal(calls.length, 0, 'No request before explicit acceptance and submission');
    await screenshot(page, `register-security-${viewport.width}`);
    await a11y(page, `registration ${viewport.width}`);
    assert.equal(await page.getByRole('link', { name: 'Request terms or privacy information' }).getAttribute('href'), '/support');
    await page.getByRole('button', { name: 'Edit account details' }).click();
    assert.equal(await fullName.inputValue(), 'Morgan Test');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Password', {exact:true}).fill(newPassword);
    await page.getByLabel(confirm, {exact:true}).fill('DifferentPass4!');
    const accept = page.getByRole('checkbox', { name: 'I accept the terms of service and privacy policy.' });
    await accept.check();
    await accept.uncheck();
    const submit = page.locator('form').getByRole('button', { name: 'Create account', exact: true });
    await submit.click();
    await page.getByText('The passwords do not match.').waitFor();
    await page.getByText('Confirm your acceptance to continue.').waitFor();
    assert.equal(calls.length, 0);
    await page.getByLabel(confirm, {exact:true}).fill(newPassword);
    await accept.check();
    await submit.click();
    await page.getByRole('heading', { name: 'Boas-vindas, Morgan.' }).waitFor();
    const request = calls.find(call => call.resource === 'auth/register');
    assert.deepEqual(request.body, { name: 'Morgan Test', email: tmpCredentials.email, password: newPassword, companyName: 'Test Organization' });
    if (sandbox) {
      await page.getByText('XPAY-SANDBOX-TEST', { exact: true }).waitFor();
    } else {
      await page.getByText('Nenhuma loja de testes foi identificada', { exact: false }).waitFor();
    }
    assert.equal(calls.some(call => call.resource.includes('api-keys')), false);
    await screenshot(page, `onboarding-${viewport.width}`);
    await a11y(page, `onboarding ${viewport.width}`);
    await page.getByRole('button', { name: 'Abrir o painel' }).click();
    await page.getByRole('heading', { name: 'Boas-vindas, Morgan.' }).waitFor({ state: 'hidden' });
    console.log(`PASS registration ${viewport.width}: step focus, back navigation, validation, mandatory acceptance, exact payload, sandbox signal`);
  } finally { await page.close(); }
}

async function checkLogin(browser, viewport) {
  let loginAttempts = 0;
  const forced = { ...mock, mustChangePassword: true };
  const { page, calls } = await pageWithApi(browser, viewport, {
    'auth/login': () => ++loginAttempts === 1 ? [401, error('UNAUTHORIZED')] : [200, envelope({ token: 'mock-old-jwt', merchant: forced })],
    'auth/me': [200, envelope({ merchant: forced })],
    'auth/change-password': [200, envelope({ token: 'mock-reissued-jwt', merchant: { ...mock, mustChangePassword: false } })],
    'auth/logout': [200, envelope({})],
  });

  try {
    await navigate(page, '/?auth=login');
    await page.getByRole('heading', { name: 'Sign in to your account' }).waitFor();
    await screenshot(page, `login-${viewport.width}`);
    await a11y(page, `login ${viewport.width}`);
    const email = page.getByRole('textbox', { name: 'Email', exact: true });
    const password = page.getByLabel('Password', { exact: true });
    const submit = page.locator('form').getByRole('button', { name: 'Sign in' });
    await email.fill(tmpCredentials.email);
    await password.fill(tmpCredentials.password);
    await page.getByRole('button', { name: 'Show password · Password' }).click();
    assert.equal(await password.getAttribute('type'), 'text');
    await page.getByRole('button', { name: 'Hide password · Password' }).click();
    await submit.click();
    await page.getByRole('alert').filter({ hasText: 'Check your credentials and try again.' }).waitFor();
    if (viewport.width > 1000) await page.getByRole('checkbox', { name: 'Keep me signed in on this device' }).check();
    await submit.click();
    await page.getByRole('heading', { name: 'Set a new password' }).waitFor();
    assert.equal(calls.filter(call => call.resource === 'auth/login').length, 2);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Set a new password' }).waitFor();
    assert(calls.some(call => call.resource === 'auth/me'), 'Reload must verify the session');
    const remembered = await page.evaluate(key => ({ session: Boolean(sessionStorage.getItem(key)), device: Boolean(localStorage.getItem(key)) }), authKey);
    assert.deepEqual(remembered, viewport.width > 1000 ? { session: false, device: true } : { session: true, device: false });
    await screenshot(page, `first-password-${viewport.width}`);
    await a11y(page, `first-password ${viewport.width}`);

    if (viewport.width > 1000) {
      await page.getByLabel('Temporary password', {exact:true}).fill(tmpCredentials.password);
      await page.getByLabel('New password', {exact:true}).fill('ReplacementPass22!');
      await page.getByLabel(confirm, {exact:true}).fill('ReplacementPass22!');
      await page.getByRole('button', { name: 'Update password' }).click();
      await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).state.accessToken === 'mock-reissued-jwt', authKey);
      await page.getByRole('heading', { name: 'Set a new password' }).waitFor({ state: 'hidden' });
    } else {
      await page.getByRole('button', { name: 'Sign out' }).click();
      await page.getByRole('heading', { name: 'Sign in to your account' }).waitFor();
      assert.equal(await page.evaluate(key => sessionStorage.getItem(key), authKey), null);
      assert(calls.some(call => call.resource === 'auth/logout'));
    }
    console.log(`PASS login ${viewport.width}: labeled fields, visibility toggle, failure, session mode, nested profile and password gate`);
  } finally { await page.close(); }
}

async function checkRecovery(browser, viewport) {
  const { page, calls } = await pageWithApi(browser, viewport, {
    'auth/forgot': [202, { success: true }],
    'auth/reset': body => body.token === 'mock-invalid-token' ? [400, error('RESET_TOKEN_INVALID_OR_EXPIRED')] : [200, { success: true }],
  });
  try {
    await navigate(page, '/?auth=forgot');
    await page.getByRole('heading', { name: 'Reset your password' }).waitFor();
    await screenshot(page, `forgot-${viewport.width}`);
    await a11y(page, `forgot ${viewport.width}`);
    await page.getByRole('textbox', { name: 'Email' }).fill(tmpCredentials.email);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await page.getByRole('status').filter({hasText:'If this email is associated with an eligible account'}).waitFor();

    await navigate(page, '/reset-password?token=mock-invalid-token');
    await page.getByRole('heading', { name: 'Set a new password' }).waitFor();
    await page.waitForURL(endpoint + '/reset-password');
    assert.equal(await page.locator('meta[name=referrer]').getAttribute('content'), 'no-referrer');
    await page.getByLabel('Password', {exact:true}).fill(newPassword);
    await page.getByLabel(confirm, {exact:true}).fill(newPassword);
    await page.getByRole('button', { name: 'Update password' }).click();
    await page.getByRole('alert').filter({hasText:'This reset link is invalid or expired'}).waitFor();

    await navigate(page, '/?auth=forgot');
    await navigate(page, '/reset-password#token=mock-valid-token');
    await page.getByRole('heading', { name: 'Set a new password' }).waitFor();
    await page.waitForURL(endpoint + '/reset-password');
    await screenshot(page, `reset-${viewport.width}`);
    await a11y(page, `reset ${viewport.width}`);
    await page.getByLabel('Password', {exact:true}).fill(newPassword);
    await page.getByLabel(confirm, {exact:true}).fill(newPassword);
    await page.getByRole('button', { name: 'Update password' }).click();
    await page.getByRole('status').filter({hasText:'Your password has been updated.'}).waitFor();
    assert.deepEqual(calls.filter(call => call.resource === 'auth/reset').map(call => call.body.token), ['mock-invalid-token', 'mock-valid-token']);
    await page.getByRole('link', { name: 'Back to sign in' }).click();
    await page.getByRole('heading', { name: 'Sign in to your account' }).waitFor();
    console.log(`PASS recovery ${viewport.width}: neutral acknowledgment, URL scrub, metadata, rejected link and successful reset`);
  } finally { await page.close(); }
}

(async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await checkLogin(browser, viewport);
      await checkRegistration(browser, viewport, viewport.width < 1000);
      await checkRecovery(browser, viewport);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
