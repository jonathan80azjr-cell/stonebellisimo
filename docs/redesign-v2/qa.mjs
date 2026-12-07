// Interaction pass on the local preview. POST /api/contact 404s locally, so the
// wizard should land on its failure state with the details saved (no real lead is sent).
import { createRequire } from 'node:module';
const require = createRequire(process.env.HOME + '/Documents/stonebellisimo-main/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch();
const results = [];
const ok = (name, cond, extra = '') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`);
const errors = [];

// Desktop
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push('desktop: ' + e.message));
  const posts = [];
  page.on('request', r => { if (r.method() === 'POST' && r.url().includes('/api/contact')) posts.push(r.postDataJSON()); });
  await page.goto('http://localhost:5055/', { waitUntil: 'networkidle' });

  // hero chip -> wizard on step 2 with Kitchen selected
  await page.click('.chips .chip:has-text("Kitchen")');
  await page.waitForTimeout(700);
  ok('hero chip opens wizard at step 2', await page.isVisible('#wz2.active'));
  ok('hero chip preselects project', (await page.getAttribute('#wz1 .wz-opt.sel', 'onclick'))?.includes('Kitchen Countertops'));
  const wizTop = await page.evaluate(() => document.getElementById('wizard-section').getBoundingClientRect().top);
  ok('wizard scrolled into view under nav', wizTop >= 0 && wizTop < 200, `top=${Math.round(wizTop)}`);

  // walk the wizard
  await page.click('#wz2 .wz-opt:has-text("Quartz")'); ok('step 2 continue enabled', await page.isEnabled('#wz2next'));
  await page.click('#wz2next');
  await page.click('#wz3 .wz-opt:has-text("30–60")'); await page.click('#wz3next');
  await page.click('#wz4 .wz-opt:has-text("1–3 months")'); await page.click('#wz4next');
  ok('step 5 summary filled', (await page.textContent('#sumMaterial')) === 'Quartz' && (await page.textContent('#sumTimeline')) === '1–3 months');
  // validation
  await page.click('#wz5submit');
  ok('empty submit shows name + phone errors', await page.isVisible('#wzName-error') && await page.isVisible('#wzPhone-error'));
  await page.fill('#wzName', 'QA Test');
  await page.fill('#wzPhone', '2015550199');
  await page.fill('#wzEmail', 'not-an-email');
  await page.click('#wz5submit');
  ok('bad email blocked', await page.isVisible('#wzEmail-error') && posts.length === 0);
  await page.fill('#wzEmail', '');
  await page.click('#wz5submit');
  await page.waitForTimeout(800);
  ok('submit posts to /api/contact', posts.length === 1, posts[0] ? `fullName=${posts[0].fullName}, project=${posts[0].projectType}, source=${posts[0].source}` : '');
  ok('local 404 shows failure state with saved details', await page.isVisible('#wz-failure') && (await page.inputValue('#wzSavedText')).includes('QA Test'));
  await page.click('#wz-failure button');
  ok('retry returns to step 5', await page.isVisible('#wz5.active'));

  // material modal + Esc
  await page.click('.mat-slab:has-text("Granite")');
  ok('material modal opens', await page.isVisible('#matModal.open') && (await page.textContent('#modalTitle')) === 'Granite');
  await page.keyboard.press('Escape');
  ok('material modal closes on Esc', !(await page.isVisible('#matModal.open')));
  // gallery
  const before = await page.evaluate(() => document.getElementById('galScroll').scrollLeft);
  await page.click('.gal-btn[aria-label="Next photos"]'); await page.waitForTimeout(700);
  const after = await page.evaluate(() => document.getElementById('galScroll').scrollLeft);
  ok('gallery next arrow scrolls', after > before, `${before}->${after}`);
  await page.click('#galScroll .g-img >> nth=3');
  ok('gallery modal opens', await page.isVisible('#galModal.open'));
  await page.keyboard.press('Escape');
  ok('gallery modal closes on Esc', !(await page.isVisible('#galModal.open')));
  // faq
  await page.click('#faq .faq-trigger >> nth=0');
  ok('faq opens', await page.isVisible('#faq-ans-1') && (await page.getAttribute('#faq .faq-trigger >> nth=0', 'aria-expanded')) === 'true');
  // reels
  await page.evaluate(() => document.getElementById('instagram').scrollIntoView());
  await page.waitForTimeout(1500);
  const playing = await page.evaluate(() => [...document.querySelectorAll('.reel video')].filter(v => !v.paused && v.currentTime > 0).length);
  ok('reels autoplay in view', playing >= 2, `${playing} playing`);
  // links sanity
  const bad = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => { const h = a.getAttribute('href'); return h === '#' || h === ''; }).length);
  ok('no empty or # links', bad === 0, `${bad}`);
  const social = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="tiktok.com"],a[href*="instagram.com"],a[href*="facebook.com"],a[href*="pinterest.com"],a[href*="houzz.com"],a[href*="x.com"]')].map(a => a.href))]);
  ok('social links', social.length === 6, social.join(' '));
  await page.close();
}

// Mobile
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('mobile: ' + e.message));
  await page.goto('http://localhost:5055/', { waitUntil: 'networkidle' });
  ok('mobile bar hidden on hero', !(await page.evaluate(() => document.getElementById('mbar').classList.contains('show'))));
  await page.evaluate(() => window.scrollTo(0, 1600)); await page.waitForTimeout(400);
  ok('mobile bar shows after hero', await page.evaluate(() => document.getElementById('mbar').classList.contains('show')));
  await page.evaluate(() => document.getElementById('wizard-section').scrollIntoView()); await page.waitForTimeout(1200);
  ok('mobile bar hides over the wizard', !(await page.evaluate(() => document.getElementById('mbar').classList.contains('show'))));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.tap('#ham');
  ok('mobile menu opens', await page.isVisible('#mob-menu.open') && (await page.getAttribute('#ham', 'aria-expanded')) === 'true');
  await page.tap('#mob-menu a:has-text("Reviews")'); await page.waitForTimeout(800);
  ok('mobile menu link closes menu', !(await page.isVisible('#mob-menu.open')));
  for (const w of [320, 375, 768, 1024]) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(200);
    const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`no horizontal scroll at ${w}px`, o <= 0, `${o}px`);
  }
  const small = await page.evaluate(() => [...document.querySelectorAll('a,button')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 40 && !el.closest('.foot-nav,.foot-bottom,.wz-what-next,.est-alt,.reviews-footer,footer,[data-bitesites-credit],.qc-sub'); }).map(el => (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)));
  ok('tap targets >= 40px (outside inline text links)', small.length === 0, small.join(' | '));
  await ctx.close();
}
await browser.close();
console.log(results.join('\n'));
console.log('page errors:', errors.length ? errors.join('\n') : 'none');
