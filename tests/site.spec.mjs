import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const H1 = 'Quality Construction Services Across Auckland';
const ORDER = ['hero', 'intro', 'services', 'why', 'deck-repair', 'quote-includes', 'materials', 'bathrooms', 'one-person', 'process', 'guarantee', 'gallery', 'reviews', 'areas', 'faq', 'contact'];

test('phone link and CTAs are present', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="tel:+6421479936"]').first()).toBeVisible();
  expect(await page.locator('a[href="tel:+6421479936"]').count()).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole('link', { name: 'Get a free quote' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: H1 })).toBeVisible();
  expect(await page.locator('h1').count()).toBe(1);
  await expect(page.locator('.hero-logo')).toHaveAttribute('alt', 'Top House Construction');
  await expect(page).toHaveTitle('Auckland Deck Builders | Top House Construction');
});

test('no leftover forbidden claims or invented facts', async ({ page }) => {
  await page.goto('/');
  // Confirm notes and the FAQ question are allowed to mention a guarantee; nothing else may.
  const text = (await page.evaluate(() => {
    const b = document.body.cloneNode(true);
    // [data-ph] and .confirm hold bracketed placeholders that Cole must confirm; they are not claims
    b.querySelectorAll('.confirm, [data-ph], summary, script').forEach((n) => n.remove());
    return b.textContent;
  })).toLowerCase();
  for (const bad of ['years of experience', 'award', '5-star', 'five star', 'testimonial', 'guarantee', 'lorem']) {
    expect(text).not.toContain(bad);
  }
});

test('JSON-LD parses and has telephone + areaServed', async ({ page }) => {
  await page.goto('/');
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(ld['@type']).toBe('GeneralContractor');
  expect(ld.telephone).toBe('+6421479936');
  expect(ld.areaServed.name).toBe('Auckland');
});

test('axe: no WCAG A/AA violations (incl. colour contrast)', async ({ page }) => {
  await page.goto('/');
  // reveal everything so contrast is measured on final-state text
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')));
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  console.log(r.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).slice(0, 6).join(' | ')));
  expect(r.violations).toEqual([]);
});

test('reduced motion: content visible, no parallax transform', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/');
  const op = await page.locator('.why-card').first().evaluate((e) => getComputedStyle(e).opacity);
  expect(op).toBe('1');
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  const tr = await page.locator('[data-parallax]').evaluate((e) => getComputedStyle(e).transform);
  expect(tr === 'none' || tr === 'matrix(1, 0, 0, 1, 0, 0)').toBeTruthy();
  await ctx.close();
});

test('mobile menu opens, traps focus, closes on Escape', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-menu')).toBeVisible();
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
  const inside = await page.evaluate(() => {
    const a = document.activeElement;
    return !!(a.closest('#site-menu') || a.closest('.mobile-bar'));
  });
  expect(inside).toBeTruthy();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
  // no horizontal scroll
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(390);
  await ctx.close();
});

test('service links pre-select the service', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-service="Bathroom remodel"]').click();
  await expect(page.locator('#f-service')).toHaveValue('Bathroom remodel');
});

test('desktop header is a horizontal top bar and turns solid navy after scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const logo = page.locator('.logo-link');
  const nav = page.locator('.site-nav');
  await expect(logo).toBeVisible();
  await expect(nav).toBeVisible();
  const layout = await page.evaluate(() => {
    const logoBox = document.querySelector('.logo-link').getBoundingClientRect();
    const navBox = document.querySelector('.site-nav').getBoundingClientRect();
    const links = document.querySelector('.site-nav ul').getBoundingClientRect();
    const actions = document.querySelector('.nav-actions').getBoundingClientRect();
    const bar = document.querySelector('.header-bar').getBoundingClientRect();
    return {
      logoLeft: logoBox.left,
      linksLeft: links.left,
      actionsLeft: actions.left,
      barHeight: bar.height,
      navTop: navBox.top,
      wrapped: links.height > 48 || actions.height > 56,
    };
  });
  expect(layout.logoLeft).toBeLessThan(layout.linksLeft);
  expect(layout.linksLeft).toBeLessThan(layout.actionsLeft);
  expect(layout.navTop).toBeLessThan(80);
  expect(layout.wrapped).toBe(false);
  await page.evaluate(() => { const el = document.getElementById('services'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20); });
  await page.waitForTimeout(400);
  await expect(page.locator('[data-header]')).toHaveClass(/is-scrolled/);
  const scrolledBg = await page.locator('[data-header]').evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(scrolledBg).toMatch(/^rgba\(18, 29, 64, 0\.9[0-9]+\)$/);
  const heading = await page.locator('#services h2, #services .h2').first().evaluate((e) => e.getBoundingClientRect().top);
  const barBottom = await page.locator('.site-header').evaluate((e) => e.getBoundingClientRect().bottom);
  expect(heading).toBeGreaterThan(barBottom);
});

test('mobile header keeps the compact quote, call and menu controls', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('.logo-link')).toBeVisible();
  await expect(page.locator('.site-nav')).toBeHidden();
  await expect(page.locator('.mobile-bar')).toBeVisible();
  await page.evaluate(() => { const el = document.getElementById('services'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20); });
  await page.waitForTimeout(400);
  await expect(page.locator('[data-header]')).toHaveClass(/is-scrolled/);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(390);
  await ctx.close();
});

test('Who we are stacks PROPERLY under A DECK DONE, larger, and it fits at 390px', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  const title = page.locator('#intro-title');
  const accent = title.locator('.script');
  await title.evaluate((e) => e.classList.add('is-in'));
  const display = await accent.evaluate((e) => getComputedStyle(e).display);
  expect(display).toBe('block');
  const sizes = await page.evaluate(() => {
    const h = document.getElementById('intro-title');
    const first = h.childNodes[0];
    const range = document.createRange();
    range.setStart(first, 0);
    range.setEnd(first, first.textContent.length);
    const line = range.getBoundingClientRect();
    const accent = h.querySelector('.script').getBoundingClientRect();
    const wrap = h.closest('.wrap').getBoundingClientRect();
    return {
      lineTop: line.top, lineBottom: line.bottom,
      accentTop: accent.top,
      fontFirst: parseFloat(getComputedStyle(h).fontSize),
      fontAccent: parseFloat(getComputedStyle(h.querySelector('.script')).fontSize),
      overflow: h.scrollWidth > h.clientWidth + 1 || accent.right > wrap.right + 1,
      docOverflow: document.documentElement.scrollWidth > 390,
    };
  });
  expect(sizes.accentTop).toBeGreaterThan(sizes.lineTop + 8);
  expect(sizes.fontAccent / sizes.fontFirst).toBeGreaterThanOrEqual(1.25);
  expect(sizes.fontAccent / sizes.fontFirst).toBeLessThanOrEqual(1.41);
  expect(sizes.overflow).toBeFalsy();
  expect(sizes.docOverflow).toBeFalsy();
  await ctx.close();
});

test('copy sections: the 5 new sections exist and the page follows the COPY.md order', async ({ page }) => {
  await page.goto('/');
  for (const id of ['deck-repair', 'quote-includes', 'materials', 'bathrooms', 'one-person']) {
    await expect(page.locator('section#' + id)).toHaveCount(1);
    await expect(page.locator('section#' + id + ' h2')).toBeVisible();
  }
  const ids = await page.evaluate(() => [...document.querySelectorAll('main > section[id]')].map((s) => s.id));
  expect(ids).toEqual(ORDER);
});

test('FAQ: 10 accordions that open and close with the keyboard', async ({ page }) => {
  await page.goto('/');
  const items = page.locator('#faq details');
  await expect(items).toHaveCount(10);
  const first = items.first();
  await first.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(first).toHaveAttribute('open', '');
  await expect(first.locator('p')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(first).not.toHaveAttribute('open', '');
});

test('confirm placeholders match CONFIRM-LIST.md and are visibly marked', async ({ page }) => {
  await page.goto('/');
  const md = readFileSync(new URL('../CONFIRM-LIST.md', import.meta.url), 'utf8');
  const listed = [...md.matchAll(/^\| (C\d{2}) \|/gm)].map((m) => m[1])
    // C01-C04 were taken off the page at Sam's request (2026-12-08) but stay on the list for Cole.
    // C52/C53 (LBP, company name/NZBN) became plain placeholders in the footer "Website details" block (2026-12-12).
    .filter((id) => !['C01', 'C02', 'C03', 'C04', 'C52', 'C53'].includes(id));
  const onPage = await page.evaluate(() => [...document.querySelectorAll('[data-confirm]')].map((e) => e.dataset.confirm));
  expect(listed.length).toBeGreaterThan(0);
  expect([...onPage].sort()).toEqual([...listed].sort());
  expect(new Set(onPage).size).toBe(onPage.length);
  // every one carries a visible "[Confirm: ...]" note and a dashed outline
  const bad = await page.evaluate(() => [...document.querySelectorAll('[data-confirm]')].filter((e) => {
    const note = e.querySelector('.confirm-note');
    return !note || !/^\[Confirm: .+\]$/.test(note.textContent.trim()) || getComputedStyle(e).borderTopStyle !== 'dashed';
  }).map((e) => e.dataset.confirm));
  expect(bad).toEqual([]);
  // no raw markers left in the page
  const html = await page.content();
  expect(html).not.toContain('[[');
  expect(html).not.toContain('CONFIRM WITH COLE');
});

test('materials: cards on desktop, keyboard tablist on mobile', async ({ browser }) => {
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p1 = await desk.newPage();
  await p1.goto('/');
  await expect(p1.locator('[data-tablist]')).toBeHidden();
  for (const id of ['mat-pine', 'mat-kwila', 'mat-composite']) await expect(p1.locator('#' + id)).toBeVisible();
  await desk.close();

  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await mob.newPage();
  await page.goto('/');
  const tabs = page.getByRole('tab');
  await expect(tabs).toHaveCount(3);
  await expect(page.locator('#mat-pine')).toBeVisible();
  await expect(page.locator('#mat-kwila')).toBeHidden();
  await tabs.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-kwila')).toBeFocused();
  await expect(page.locator('#tab-kwila')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#mat-kwila')).toBeVisible();
  await expect(page.locator('#mat-pine')).toBeHidden();
  await page.keyboard.press('End');
  await expect(page.locator('#mat-composite')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(page.locator('#mat-pine')).toBeVisible();
  await mob.close();
});

test('choosing Decking shows the optional new-or-replacement question', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#field-decktype')).toBeHidden();
  await page.selectOption('#f-service', 'Decking');
  await expect(page.locator('#field-decktype')).toBeVisible();
  await page.selectOption('#f-service', 'Other');
  await expect(page.locator('#field-decktype')).toBeHidden();
});

test('axe at 390px mobile (materials tablist active): no WCAG A/AA violations', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')));
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  console.log(r.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target.join(' ')).slice(0, 6).join(' | ')));
  expect(r.violations).toEqual([]);
  await ctx.close();
});


/* ---------- Competitor-feature pass (10 Dec 2026) ---------- */

for (const [w, h] of [[1440, 900], [1100, 800], [768, 900], [700, 900]]) {
  test(`trust strip is fully visible, not covered by the curved intro, at ${w}px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.goto('/');
    const items = page.locator('.strip-list li');
    await expect(items).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await items.nth(i).evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const box = await items.nth(i).evaluate((el) => {
        const r = el.getBoundingClientRect();
        // the point in the middle of each text block must belong to the strip, not to the intro section on top of it
        const top = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + r.height / 2);
        const bottomPoint = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.bottom - 1);
        return { ok: !!top && !!top.closest('.strip'), okBottom: !!bottomPoint && !!bottomPoint.closest('.strip') };
      });
      expect(box.ok, `strip item ${i} covered`).toBeTruthy();
      expect(box.okBottom, `strip item ${i} bottom covered`).toBeTruthy();
    }
    await ctx.close();
  });
}

test('proof band keeps the three restored items and adds a placeholder promise', async ({ page }) => {
  await page.goto('/');
  const t = await page.locator('.strip-list').innerText();
  expect(t).toContain('Free, no obligation');
  expect(t).toContain('Auckland');
  expect(t).toContain('[LBP number, if applicable]');
  expect(t).toContain('[Workmanship guarantee, if offered]');
});

test('guarantee, reviews and areas are placeholders, never presented as fact', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#guarantee [data-confirm]')).toHaveCount(2);
  await expect(page.locator('#reviews .review')).toHaveCount(3);
  const reviews = await page.locator('#reviews .review').allInnerTexts();
  for (const r of reviews) expect(r).toContain('[Client review to come');
  // no rating stars or invented scores in the reviews section
  const txt = await page.locator('#reviews').innerText();
  expect(txt).not.toMatch(/[\u2605\u2606]|\b[1-5]\.\d\b|\b\d+ reviews\b/);
  await expect(page.locator('#areas [data-confirm="C56"] .area-chips li')).toHaveCount(6);
  const chips = await page.locator('#areas .area-chips li').allInnerTexts();
  for (const c of chips) expect(c).toBe('[Area]');
});

test('gallery filter: buttons show and hide tiles, announce the result, keep state accessible', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-in')));
  const bar = page.locator('[data-filter-bar]');
  await expect(bar).toBeVisible();
  const tiles = page.locator('[data-gallery] li');
  await expect(tiles.locator('visible=true')).toHaveCount(7);
  await bar.getByRole('button', { name: 'Bathrooms' }).click();
  await expect(tiles.locator('visible=true')).toHaveCount(1);
  await expect(bar.getByRole('button', { name: 'Bathrooms' })).toHaveAttribute('aria-pressed', 'true');
  await expect(bar.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-filter-status]')).toContainText('bathrooms');
  await bar.getByRole('button', { name: 'Decks' }).click();
  await expect(tiles.locator('visible=true')).toHaveCount(5);
  await bar.getByRole('button', { name: 'All' }).click();
  await expect(tiles.locator('visible=true')).toHaveCount(7);
});

test('suburb check fills the quote form suburb and sends nothing', async ({ page }) => {
  const external = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1')) external.push(r.url()); });
  await page.goto('/');
  await page.fill('#area-suburb', 'Testville');
  await page.click('[data-area-go]');
  await expect(page.locator('#f-suburb')).toHaveValue('Testville');
  expect(external).toEqual([]);
});

test('quote form is a 3-step flow with a progress list and a "handy to have ready" list', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-progress] li')).toHaveCount(3);
  await expect(page.locator('[data-progress] li[aria-current="step"]')).toHaveCount(1);
  await expect(page.locator('.form-step.is-current')).toHaveCount(1);
  await expect(page.locator('[data-submit]')).toBeHidden();
  await expect(page.locator('.ready li')).toHaveCount(4);
  // Next is blocked until a service is chosen
  await page.locator('.form-step[data-step="1"] [data-next]').click();
  await expect(page.locator('#f-service-err')).toBeVisible();
  await expect(page.locator('.form-step[data-step="1"]')).toHaveClass(/is-current/);
  await page.selectOption('#f-service', 'Bathroom remodel');
  await page.locator('.form-step[data-step="1"] [data-next]').click();
  await expect(page.locator('.form-step[data-step="2"]')).toHaveClass(/is-current/);
  await expect(page.locator('[data-progress] li[aria-current="step"]')).toHaveAttribute('data-progress-step', '2');
  await expect(page.locator('.form-step[data-step="2"] .form-step-title')).toBeFocused();
  await page.locator('.form-step[data-step="2"] [data-back]').click();
  await expect(page.locator('.form-step[data-step="1"]')).toHaveClass(/is-current/);
  await expect(page.locator('#f-service')).toHaveValue('Bathroom remodel');
});

test('without JS every form step is visible (progressive enhancement)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  for (const id of ['#f-service', '#f-suburb', '#f-name', '#f-phone', '#f-email']) await expect(page.locator(id)).toBeVisible();
  await expect(page.locator('[data-submit]')).toBeVisible();
  await expect(page.locator('[data-next]').first()).toBeHidden();
  await ctx.close();
});

test('mobile: no horizontal scroll, new sections fit at 390px, form step fits', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
  for (const id of ['guarantee', 'reviews', 'areas']) await expect(page.locator('#' + id + ' h2')).toBeAttached();
  await ctx.close();
});
