import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/* 12 Dec 2026: legal pages, website details, form consent, keyboard access, axe on every page and form step. */
const LEGAL = [
  { path: '/privacy.html', h1: 'Privacy Policy' },
  { path: '/terms.html', h1: 'Terms & Conditions' },
  { path: '/cookies.html', h1: 'Cookie Policy' },
  { path: '/refund-policy.html', h1: 'Refund & Cancellation Policy' },
];
const ALL = ['/', ...LEGAL.map((p) => p.path)];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

async function settle(page) {
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')));
  await page.waitForTimeout(1400);
}
async function axe(page, label) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  if (r.violations.length) console.log(label, r.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join(' | ')));
  expect(r.violations, label).toEqual([]);
}
async function toStep(page, n) {
  await page.selectOption('#f-service', 'Decking');
  await page.locator('.form-step[data-step="1"] [data-next]').click();
  if (n === 2) return;
  await page.locator('.form-step[data-step="2"] [data-next]').click();
}

for (const p of LEGAL) {
  test(`legal page ${p.path} loads cleanly with one h1, landmarks and a review note`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const res = await page.goto(p.path);
    expect(res.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-NZ');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.h1);
    await expect(page).toHaveTitle(new RegExp(p.h1.replace('&', '&') + ' \\| Top House Construction'));
    for (const sel of ['header', 'main#main', 'footer', 'nav[aria-label="Main"]']) await expect(page.locator(sel)).toHaveCount(1);
    await expect(page.locator('.legal-meta')).toContainText('Last updated');
    await expect(page.locator('.legal-draft')).toContainText('not formal legal advice');
    // every "On this page" link points at a real heading
    const ids = await page.locator('.legal-toc a').evaluateAll((as) => as.map((a) => a.getAttribute('href').slice(1)));
    expect(ids.length).toBeGreaterThan(4);
    for (const id of ids) await expect(page.locator('#' + id)).toHaveCount(1);
    // header links go back to the home page sections
    await expect(page.locator('.site-nav a[href="index.html#contact"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('privacy, terms, cookies and refund pages carry the key NZ law points', async ({ page }) => {
  await page.goto('/privacy.html');
  let t = await page.locator('main').innerText();
  for (const s of ['Privacy Act 2020', 'IPP 12', 'privacy.org.nz', 'Privacy Officer', '[Privacy Officer name', '20 working days', 'Unsolicited Electronic Messages Act 2007']) expect(t).toContain(s);
  await page.goto('/terms.html');
  t = await page.locator('main').innerText();
  for (const s of ['New Zealand', '$30,000 or more (including GST)', 'disclosure statement', 'Consumer Guarantees Act 1993', 'Fair Trading Act 1986', 'Building Act 2004', 'not binding']) expect(t).toContain(s);
  await page.goto('/cookies.html');
  t = await page.locator('main').innerText();
  for (const s of ['does not currently set any cookies', 'Meta Pixel', 'Google Analytics', 'cookie banner']) expect(t).toContain(s);
  await page.goto('/refund-policy.html');
  t = await page.locator('main').innerText();
  for (const s of ['does not take payments', 'Consumer Guarantees Act 1993', '362I', '12 months', '10 years', 'do not contract out', '[Cole’s deposit terms']) expect(t).toContain(s);
});

for (const path of ALL) {
  test(`footer on ${path}: legal links, website details and copyright`, async ({ page }) => {
    await page.goto(path);
    const footer = page.locator('footer.site-footer');
    for (const [href, name] of [['privacy.html', 'Privacy Policy'], ['terms.html', 'Terms & Conditions'], ['cookies.html', 'Cookie Policy'], ['refund-policy.html', 'Refund & Cancellation Policy']]) {
      const link = footer.locator(`nav[aria-label="Legal"] a[href="${href}"]`);
      await expect(link).toHaveText(name);
      const res = await page.request.get('/' + href);
      expect(res.status()).toBe(200);
    }
    const d = await footer.locator('#website-details').innerText();
    for (const s of ['Top House Construction', '[Legal entity name, e.g. Top House Construction Ltd]', '[NZBN / Company number]', '[LBP number, if applicable]', '[Physical/business address]', 'Auckland, New Zealand', '021 479 936', '[Email address]', '[Business hours]']) expect(d).toContain(s);
    await expect(footer.locator('.footer-base')).toContainText(/© 20\d\d Top House Construction/);
  });
}

for (const [vp, size] of Object.entries(VIEWPORTS)) {
  for (const path of ALL) {
    test(`axe ${vp} ${path}: no WCAG 2.1 A/AA violations`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: size, ...(vp === 'mobile' ? { isMobile: true, hasTouch: true } : {}) });
      const page = await ctx.newPage();
      await page.goto(path);
      await settle(page);
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      await axe(page, `${vp} ${path}`);
      await ctx.close();
    });
  }
  test(`axe ${vp}: all 3 quote form steps, including error states`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: size, ...(vp === 'mobile' ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    await page.goto('/');
    await settle(page);
    await page.locator('.form-step[data-step="1"] [data-next]').click(); // step 1 error
    await axe(page, `${vp} step 1 with error`);
    await toStep(page, 2);
    await axe(page, `${vp} step 2`);
    await page.locator('.form-step[data-step="2"] [data-next]').click();
    await axe(page, `${vp} step 3`);
    await page.click('[data-submit]'); // every step-3 error, consent included
    await expect(page.locator('#f-consent-err')).toBeVisible();
    await axe(page, `${vp} step 3 with errors`);
    await ctx.close();
  });
}

test('consent (JS on): required, unticked by default, blocks submission with an accessible error', async ({ page }) => {
  const external = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) external.push(r.url()); });
  await page.goto('/');
  const box = page.locator('#f-consent');
  await expect(box).not.toBeChecked();
  await expect(box).toHaveAttribute('required', '');
  await expect(box).toHaveAttribute('aria-required', 'true');
  await expect(page.locator('#f-marketing')).not.toBeChecked();
  await expect(page.locator('#f-marketing')).not.toHaveAttribute('required', '');
  await expect(page.locator('label[for="f-consent"] a[href="privacy.html"]')).toHaveCount(1);
  await expect(page.locator('label[for="f-consent"] a[href="terms.html"]')).toHaveCount(1);
  await toStep(page, 3);
  await page.fill('#f-name', 'Test Person');
  await page.fill('#f-phone', '021 123 4567');
  await page.fill('#f-email', 'test@example.com');
  await page.click('[data-submit]');
  await expect(page.locator('#f-consent-err')).toBeVisible();
  await expect(page.locator('#f-consent-err')).toContainText('Privacy Policy');
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  await expect(box).toHaveAttribute('aria-describedby', /f-consent-err/);
  await expect(box).toBeFocused();
  await expect(page.locator('#form-errors a[href="#f-consent"]')).toHaveCount(1);
  await expect(page.locator('#form-success')).toBeHidden();
  // ticking it clears the error; with the placeholder endpoint the form then says it isn't connected
  await box.check();
  await expect(page.locator('#f-consent-err')).toBeHidden();
  await page.click('[data-submit]');
  await expect(page.locator('#form-errors')).toContainText('not connected yet');
  expect(external).toEqual([]);
});

test('consent (JS off): the browser blocks submission until consent is ticked, and nothing is sent', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/');
  const start = page.url();
  await expect(page.locator('.form-noscript')).toBeVisible();
  await page.selectOption('#f-service', 'Decking');
  await page.fill('#f-name', 'Test Person');
  await page.fill('#f-phone', '021 123 4567');
  await page.fill('#f-email', 'test@example.com');
  requests.length = 0;
  await page.click('[data-submit]');
  await page.waitForTimeout(500);
  expect(await page.locator('#f-consent').evaluate((e) => e.validity.valueMissing)).toBe(true);
  expect(await page.locator('#quote-form').evaluate((f) => f.checkValidity())).toBe(false);
  expect(page.url()).toBe(start);
  await page.check('#f-consent');
  expect(await page.locator('#quote-form').evaluate((f) => f.checkValidity())).toBe(true);
  await page.click('[data-submit]');
  await page.waitForTimeout(500);
  expect(page.url()).toBe(start); // method="dialog": no navigation, no personal data in a URL
  expect(requests.filter((u) => /name=|email=|phone=/.test(u))).toEqual([]);
  await ctx.close();
});

test('suburb check transmits nothing and says so', async ({ page }) => {
  const external = [];
  page.on('request', (r) => { if (r.url().includes('?') || !r.url().startsWith('http://127.0.0.1')) external.push(r.url()); });
  await page.goto('/');
  await expect(page.locator('#area-suburb')).toHaveAttribute('aria-describedby', 'area-suburb-hint');
  await expect(page.locator('#area-suburb-hint')).toContainText('Nothing is sent or stored');
  expect(await page.locator('#area-suburb').getAttribute('name')).toBeNull();
  await page.fill('#area-suburb', 'Testville');
  await page.keyboard.press('Enter');
  await expect(page.locator('#f-suburb')).toHaveValue('Testville');
  expect(external).toEqual([]);
});

test('keyboard only: skip link, then the whole 3-step form with Enter and Space', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await expect(page.locator('.skip-link')).toHaveText('Skip to main content');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement.closest('main'))).toBe(true);

  async function tabTo(sel, max = 40) {
    for (let i = 0; i < max; i++) {
      if (await page.evaluate((s) => document.activeElement && document.activeElement.matches(s), sel)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error('could not reach ' + sel + ' by keyboard');
  }
  await page.locator('#f-service').focus();
  await page.keyboard.type('Decking');
  await expect(page.locator('#f-service')).toHaveValue('Decking');
  await tabTo('.form-step[data-step="1"] [data-next]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.form-step[data-step="2"] .form-step-title')).toBeFocused();
  await expect(page.locator('[data-step-status]')).toContainText('Step 2 of 3');
  await tabTo('#f-suburb');
  await page.keyboard.type('Testville');
  await tabTo('#f-details');
  await page.keyboard.type('Keyboard test only.');
  await tabTo('.form-step[data-step="2"] [data-back]');
  await page.keyboard.press('Space');
  await expect(page.locator('.form-step[data-step="1"] .form-step-title')).toBeFocused();
  await tabTo('.form-step[data-step="1"] [data-next]');
  await page.keyboard.press('Enter');
  await tabTo('.form-step[data-step="2"] [data-next]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.form-step[data-step="3"] .form-step-title')).toBeFocused();
  await tabTo('#f-name'); await page.keyboard.type('Test Person');
  await tabTo('#f-phone'); await page.keyboard.type('021 123 4567');
  await tabTo('#f-email'); await page.keyboard.type('test@example.com');
  await tabTo('#f-consent');
  await page.keyboard.press('Space');
  await expect(page.locator('#f-consent')).toBeChecked();
  await tabTo('[data-submit]');
  await page.keyboard.press('Enter');
  await expect(page.locator('#form-errors')).toContainText('not connected yet');
  // focus is visible on interactive controls
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(outline).not.toBe('none');
});

test('keyboard: gallery filters work with Enter and Space; focus outlines show', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  const decks = page.getByRole('button', { name: 'Decks' });
  await decks.focus();
  await page.keyboard.press('Enter');
  await expect(decks).toHaveAttribute('aria-pressed', 'true');
  const baths = page.getByRole('button', { name: 'Bathrooms' });
  await baths.focus();
  await page.keyboard.press('Space');
  await expect(baths).toHaveAttribute('aria-pressed', 'true');
  for (const sel of ['.filter-btn', '#faq summary', '#f-service', 'footer .legal-links a', '.skip-link']) {
    await page.locator(sel).first().focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const st = await page.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle + ' ' + cs.outlineWidth; });
    expect(st, sel).not.toMatch(/^none/);
  }
});

test('legal page mobile menu opens and closes with Escape', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/privacy.html');
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#site-menu')).toBeVisible();
  await expect(page.locator('#site-menu a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  await ctx.close();
});

for (const w of [1024, 1280, 1440, 1920]) {
  test(`the top bar does not cover the form card at ${w}px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await settle(page);
    for (const step of [1, 3]) {
      if (step === 3) { await toStep(page, 3); }
      await page.locator('#contact').evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const bar = document.querySelector('.site-header').getBoundingClientRect();
        const f = document.querySelector('.form-card').getBoundingClientRect();
        const title = document.querySelector('#contact-title').getBoundingClientRect();
        return { barBottom: bar.bottom, formTop: f.top, titleTop: title.top, formWidth: f.width };
      });
      expect(r.titleTop, `contact heading vs top bar at step ${step}`).toBeGreaterThanOrEqual(r.barBottom - 1);
      expect(r.formWidth).toBeGreaterThan(320);
    }
    await ctx.close();
  });
}

for (const path of LEGAL.map((p) => p.path)) {
  test(`legal text on ${path} is not covered by the top bar at 1440px`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const r = await page.evaluate(() => {
      const bar = document.querySelector('.site-header').getBoundingClientRect();
      const title = document.querySelector('.legal-title').getBoundingClientRect();
      return { barBottom: bar.bottom, titleTop: title.top };
    });
    expect(r.titleTop).toBeGreaterThanOrEqual(r.barBottom);
  });
}

test('every <img> on every page has an alt attribute; decorative ones are empty, informative ones are not', async ({ page }) => {
  for (const path of ALL) {
    await page.goto(path);
    const imgs = await page.locator('img').evaluateAll((els) => els.map((e) => ({ src: e.getAttribute('src'), alt: e.getAttribute('alt'), inLabelledLink: !!e.closest('a[aria-label]') })));
    expect(imgs.length).toBeGreaterThan(0);
    for (const i of imgs) {
      expect(i.alt, `${path} ${i.src} has no alt`).not.toBeNull();
      if (i.alt === '') expect(i.inLabelledLink, `${path} ${i.src}: empty alt only allowed inside a labelled link`).toBe(true);
    }
  }
});

test('headings: one h1 and no skipped levels on every page', async ({ page }) => {
  for (const path of ALL) {
    await page.goto(path);
    const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll((hs) => hs.filter((h) => h.offsetParent !== null || h.closest('details')).map((h) => Number(h.tagName[1])));
    expect(levels.filter((l) => l === 1).length, path).toBe(1);
    expect(levels[0], path).toBe(1);
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `${path} heading ${i}`).toBeLessThanOrEqual(1);
  }
});

test('no cookies, no web storage and no third-party requests on any page', async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const external = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) external.push(r.url()); });
  for (const path of ALL) {
    await page.goto(path);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    const store = await page.evaluate(() => ({ cookie: document.cookie, ls: localStorage.length, ss: sessionStorage.length }));
    expect(store, path).toEqual({ cookie: '', ls: 0, ss: 0 });
  }
  expect(await ctx.cookies()).toEqual([]);
  expect(external).toEqual([]);
  await ctx.close();
});

for (const w of [320, 390]) {
  test(`no horizontal overflow at ${w}px on any page; small targets are at least 24px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    for (const path of ALL) {
      await page.goto(path);
      await settle(page);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, path).toBeLessThanOrEqual(0);
      const small = await page.locator('footer .legal-links a, footer .footer-links a, .legal-toc a, .check input').evaluateAll((els) =>
        els.filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 24).length);
      expect(small, path).toBe(0);
    }
    await ctx.close();
  });
}

test('footer website details are not covered by the top bar at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of ['/', '/privacy.html']) {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    const r = await page.evaluate(() => ({
      barBottom: document.querySelector('.site-header').getBoundingClientRect().bottom,
      top: Math.min(...[...document.querySelectorAll('#website-details dd, .legal-links a, .to-top')].map((e) => e.getBoundingClientRect().top)),
    }));
    expect(r.top, path).toBeGreaterThanOrEqual(r.barBottom);
  }
});

test('consent checkbox renders as a real checkbox (not stretched like a text field)', async ({ page }) => {
  await page.goto('/');
  await toStep(page, 3);
  const box = await page.locator('#f-consent').evaluate((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, app: getComputedStyle(e).appearance }; });
  expect(box.w).toBeGreaterThanOrEqual(24);
  expect(box.w).toBeLessThanOrEqual(32);
  expect(Math.abs(box.w - box.h)).toBeLessThanOrEqual(1);
  expect(box.app).not.toBe('none');
});
