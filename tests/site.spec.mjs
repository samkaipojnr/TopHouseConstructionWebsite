import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('phone link and CTAs are present', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="tel:+6421479936"]').first()).toBeVisible();
  expect(await page.locator('a[href="tel:+6421479936"]').count()).toBeGreaterThanOrEqual(4);
  await expect(page.getByRole('link', { name: 'Get a free quote' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Top House Construction, decking builders in Auckland' })).toBeVisible();
});

test('no leftover forbidden claims or invented facts', async ({ page }) => {
  await page.goto('/');
  const text = (await page.locator('body').innerText()).toLowerCase();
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

test('header is panel-free, buttons sit above the links, corner logo appears after scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const logo = page.locator('.logo-link');
  const nav = page.locator('.site-nav');
  const logoBg = await logo.evaluate((e) => getComputedStyle(e).backgroundColor);
  const navBg = await nav.evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(['rgba(0, 0, 0, 0)', 'transparent']).toContain(logoBg);
  expect(['rgba(0, 0, 0, 0)', 'transparent']).toContain(navBg);
  const order = await nav.evaluate((e) => [...e.children].map((c) => c.className || c.tagName.toLowerCase()));
  expect(order[0]).toContain('nav-actions');
  expect(order[1]).toBe('ul');
  await expect(logo).toHaveCSS('opacity', '0');
  await page.evaluate(() => { const el = document.getElementById('services'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20); });
  await page.waitForTimeout(400);
  await expect(page.locator('[data-header]')).toHaveClass(/is-scrolled/);
  await expect(logo).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-header]')).toHaveAttribute('data-on', 'light');
  await expect(page.locator('.logo-on-light')).toBeVisible();
});

test('mobile logo has no navy tile and is hidden at the top of the page', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto('/');
  const logo = page.locator('.logo-link');
  const bg = await logo.evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(['rgba(0, 0, 0, 0)', 'transparent']).toContain(bg);
  await expect(logo).toHaveCSS('opacity', '0');
  await page.evaluate(() => { const el = document.getElementById('services'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20); });
  await page.waitForTimeout(400);
  await expect(page.locator('[data-header]')).toHaveAttribute('data-on', 'light');
  await expect(page.locator('.logo-on-light')).toBeVisible();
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
