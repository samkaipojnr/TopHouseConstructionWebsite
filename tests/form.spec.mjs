import { test, expect } from '@playwright/test';

/* The form is tested with a MOCKED fetch/route only. Nothing is ever posted to a real endpoint. */
const MOCK_URL = 'https://formspree.io/f/mockmock';

async function setup(page, overrides = {}) {
  await page.addInitScript((o) => {
    window.__thcRequests = [];
    // Patch the config the moment js/config.js assigns it, so it is in place before form.js runs.
    let cfg;
    Object.defineProperty(window, 'THC_CONFIG', {
      configurable: true,
      get: () => cfg,
      set: (v) => { cfg = Object.assign(v, o); },
    });
  }, overrides);
  // Fail loudly if anything tries to reach the network outside localhost.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => {
    const u = route.request().url(); if (u.startsWith(MOCK_URL) || u === 'https://api.web3forms.com/submit') return route.fallback();
    return route.abort();
  });
  await page.goto('/');
}

/* The form is 3 steps: 1 project (service), 2 details (suburb, notes, photo), 3 contact (name, phone, email).
   goStep(page, n) walks a valid form forward to step n; fillValid() leaves it on step 3, ready to submit. */
async function goStep(page, n) {
  await page.selectOption('#f-service', 'Decking');
  await page.locator('.form-step[data-step="1"] [data-next]').click();
  if (n === 2) return;
  await page.fill('#f-suburb', 'Testville');
  await page.fill('#f-details', 'Mock test only.');
  await page.locator('.form-step[data-step="2"] [data-next]').click();
}
async function fillValid(page) {
  await goStep(page, 3);
  await page.fill('#f-name', 'Test Person');
  await page.fill('#f-phone', '021 123 4567');
  await page.fill('#f-email', 'test@example.com');
  await page.check('#f-consent');
}

test('shows accessible errors for an empty submit and posts nothing', async ({ page }) => {
  let posted = 0;
  await page.route(MOCK_URL, (r) => { posted++; r.fulfill({ status: 200, body: '{"ok":true}' }); });
  await setup(page, { formspreeEndpoint: MOCK_URL });
  // step 1: Next is blocked until a service is chosen
  await page.locator('.form-step[data-step="1"] [data-next]').click();
  await expect(page.locator('#f-service-err')).toContainText('choose');
  await expect(page.locator('#f-service')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#f-service')).toBeFocused();
  // step 3: an empty submit lists every problem
  await goStep(page, 3);
  await page.click('[data-submit]');
  const summary = page.locator('#form-errors');
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('Please fix the highlighted fields');
  await expect(page.locator('#f-name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#f-name-err')).toBeVisible();
  await expect(page.locator('#f-phone-err')).toContainText('phone number');
  await expect(page.locator('#f-email-err')).toContainText('email');
  await expect(page.locator('#f-name')).toBeFocused();
  expect(posted).toBe(0);
});

test('rejects a malformed email and phone', async ({ page }) => {
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.fill('#f-email', 'not-an-email');
  await page.fill('#f-phone', '12');
  await page.click('[data-submit]');
  await expect(page.locator('#f-email-err')).toContainText("doesn't look right");
  await expect(page.locator('#f-phone-err')).toContainText("doesn't look like a phone number");
});

test('success state with a mocked 200 response', async ({ page }) => {
  let body = null;
  await page.route(MOCK_URL, async (r) => {
    body = r.request().postData();
    await r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.click('[data-submit]');
  const ok = page.locator('#form-success');
  await expect(ok).toBeVisible();
  await expect(ok).toContainText("Thanks, we've got your request");
  await expect(page.locator('#quote-form')).toBeHidden();
  await expect(ok).toBeFocused();
  expect(body).toContain('Test Person');
  expect(body).toContain('Decking');
});

test('error state with a mocked 500 response, form stays filled', async ({ page }) => {
  await page.route(MOCK_URL, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom"}' }));
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.click('[data-submit]');
  await expect(page.locator('#form-errors')).toContainText("didn't send");
  await expect(page.locator('#form-errors')).toContainText('021 479 936');
  await expect(page.locator('#quote-form')).toBeVisible();
  await expect(page.locator('#f-name')).toHaveValue('Test Person');
  await expect(page.locator('[data-submit]')).toBeEnabled();
});

test('error state when the network fails', async ({ page }) => {
  await page.route(MOCK_URL, (r) => r.abort());
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.click('[data-submit]');
  await expect(page.locator('#form-errors')).toContainText("didn't send");
});

test('honeypot: a filled trap field sends nothing', async ({ page }) => {
  let posted = 0;
  await page.route(MOCK_URL, (r) => { posted++; r.fulfill({ status: 200, body: '{}' }); });
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.evaluate(() => { document.getElementById('f-hp').value = 'spam'; });
  await page.click('[data-submit]');
  await expect(page.locator('#form-success')).toBeVisible();
  expect(posted).toBe(0);
});

test('placeholder endpoint: refuses to send and says so', async ({ page }) => {
  let posted = 0;
  page.on('request', (req) => { if (!req.url().startsWith('http://127.0.0.1')) posted++; });
  await setup(page);
  await fillValid(page);
  await page.click('[data-submit]');
  await expect(page.locator('#form-errors')).toContainText('not connected yet');
  expect(posted).toBe(0);
});

test('web3forms provider uses the botcheck honeypot and sends the access key', async ({ page }) => {
  const W3 = 'https://api.web3forms.com/submit';
  let body = '';
  await page.route(W3, (r) => { body = r.request().postData() || ''; r.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' }); });
  await setup(page, { provider: 'web3forms', web3formsEndpoint: W3, web3formsAccessKey: 'mock-key-0000' });
  await expect(page.locator('#f-hp')).toHaveAttribute('name', 'botcheck');
  await fillValid(page);
  await page.click('[data-submit]');
  await expect(page.locator('#form-success')).toBeVisible();
  expect(body).toContain('mock-key-0000');
});

test('photo upload field is hidden unless enabled in config', async ({ page }) => {
  await setup(page);
  await goStep(page, 2);
  await expect(page.locator('.form-step[data-step="2"]')).toHaveClass(/is-current/);
  await expect(page.locator('#field-photo')).toBeHidden();
  await page.close();
});

test('photo upload field appears when enabled and is validated', async ({ page }) => {
  await page.route(MOCK_URL, (r) => r.fulfill({ status: 200, body: '{"ok":true}' }));
  await setup(page, { formspreeEndpoint: MOCK_URL, enableFileUpload: true });
  await goStep(page, 2);
  await expect(page.locator('#field-photo')).toBeVisible();
  await page.setInputFiles('#f-photo', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await page.locator('.form-step[data-step="2"] [data-next]').click();
  await expect(page.locator('#f-photo-err')).toContainText('JPG, PNG or WebP');
  await expect(page.locator('.form-step[data-step="2"]')).toHaveClass(/is-current/);
  await page.setInputFiles('#f-photo', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from([137, 80, 78, 71]) });
  await page.locator('.form-step[data-step="2"] [data-next]').click();
  await page.fill('#f-name', 'Test Person');
  await page.fill('#f-phone', '021 123 4567');
  await page.fill('#f-email', 'test@example.com');
  await page.check('#f-consent');
  await page.click('[data-submit]');
  await expect(page.locator('#form-success')).toBeVisible();
});

test('Enter on an early step moves to the next step instead of submitting', async ({ page }) => {
  let posted = 0;
  await page.route(MOCK_URL, (r) => { posted++; r.fulfill({ status: 200, body: '{}' }); });
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await goStep(page, 2);
  await page.focus('#f-suburb');
  await page.keyboard.press('Enter');
  await expect(page.locator('.form-step[data-step="3"]')).toHaveClass(/is-current/);
  expect(posted).toBe(0);
});

test('"Send another request" returns to step 1 with an empty form', async ({ page }) => {
  await page.route(MOCK_URL, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await setup(page, { formspreeEndpoint: MOCK_URL });
  await fillValid(page);
  await page.click('[data-submit]');
  await expect(page.locator('#form-success')).toBeVisible();
  await page.click('[data-form-reset]');
  await expect(page.locator('.form-step[data-step="1"]')).toHaveClass(/is-current/);
  await expect(page.locator('#f-service')).toBeFocused();
  await expect(page.locator('#f-service')).toHaveValue('');
});
