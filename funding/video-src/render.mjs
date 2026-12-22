import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 860, height: 1200 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto('http://127.0.0.1:5174/funding/detail.html', { waitUntil: 'networkidle' });
await p.waitForSelector('body[data-ready="1"]'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
const ids = await p.$$eval('section[id]', (s) => s.map((x) => x.id));
const names = { s01: '01-hero', s02: '02-story', s03: '03-why-sky', s04: '04-how-it-works', s05: '05-18-cats', s06: '06-diary', s07: '07-playground', s08: '08-for-you', s09: '09-info-faq', s10: '10-ending', s11: '11-references', s12: '05-2-only-one', s13: '07-2-fortune', s14: '08-2-roadmap', s15: '08-3-backer-gift', s16: '08-4-free-vs-pro' };
for (const id of ids) { await p.locator('#' + id).screenshot({ path: `/home/user/SkyZip/funding/images/${names[id]}.png` }); console.log(id); }
await p.screenshot({ path: '/tmp/claude-0/s/712691199616/scratchpad/fund/full.png', fullPage: true });
console.log(errs.join('\n') || 'no errors');
await b.close();
