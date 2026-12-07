// Full-page screenshot split into readable segments.
import { createRequire } from 'node:module';
const require = createRequire(process.env.HOME + '/Documents/stonebellisimo-main/package.json');
const { chromium } = require('playwright');
const [,, name = 'desktop', w = '1440', seg = '1800'] = process.argv;
const browser = await chromium.launch();
const mobile = Number(w) < 800;
const ctx = await browser.newContext({ viewport: { width: Number(w), height: 900 }, isMobile: mobile, hasTouch: mobile });
const page = await ctx.newPage();
const notFound = [];
page.on('response', r => { if (r.status() >= 400) notFound.push(r.status() + ' ' + r.url()); });
await page.goto('http://localhost:5055/', { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
  for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); }
  document.querySelectorAll('.r,.r2,.r3').forEach(el => el.classList.add('in'));
  document.getElementById('mbar')?.classList.remove('show');
  window.scrollTo(0, 0);
});
await page.evaluate(() => Promise.all([...document.images].map(img => img.complete ? 0 : new Promise(r => { img.onload = img.onerror = r; setTimeout(r, 8000); }))));
await page.waitForTimeout(800);
const h = await page.evaluate(() => document.documentElement.scrollHeight);
let i = 0;
for (let y = 0; y < h; y += Number(seg)) {
  await page.screenshot({ path: `/tmp/sb-redesign/shots/${name}-${String(i++).padStart(2, '0')}.png`, fullPage: true, clip: { x: 0, y, width: Number(w), height: Math.min(Number(seg), h - y) } });
}
console.log(name, 'segments:', i, 'height:', h);
console.log('4xx/5xx:', [...new Set(notFound)].join('\n'));
await browser.close();
