import { chromium } from '@playwright/test';
import fs from 'fs';
fs.mkdirSync('screenshots', { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });

async function shot(page, path) {
  await page.screenshot({ path, animations: 'disabled' });
}

async function run(name, vp, mobile) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: !!mobile, isMobile: !!mobile, timezoneId: 'Pacific/Auckland' });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:8766/');
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  await shot(p, `screenshots/${name}-hero.png`);
  if (name === 'desktop-1440') {
    await p.evaluate(() => document.getElementById('why').scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(800);
    const head = p.locator('#why .section-head');
    await head.screenshot({ path: 'screenshots/desktop-1440-why-heading.png', animations: 'disabled' });
  }
  // Scrolled header over a light-grey section
  await p.evaluate(() => { const el = document.getElementById('services'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 20); });
  await p.waitForTimeout(700);
  await shot(p, `screenshots/${name}-scrolled-header.png`);
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += vp.height * 0.6) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(120); }
  await p.waitForTimeout(800);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `screenshots/${name}-full.png`, fullPage: true, animations: 'disabled' });
  await ctx.close();
}

await run('desktop-1440', { width: 1440, height: 900 }, false);
await run('mobile-390', { width: 390, height: 844 }, true);
await b.close();
