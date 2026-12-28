// node recipe-book/shots.mjs <dir>: the recipe book in a browser, on a desktop and a phone: no errors, nothing
// wider than the phone, every dish page and the original line by line, the gaps a layer leaves, and the back of a page.
import fs from 'node:fs';
import { chromium } from 'playwright';
const dir = process.argv[2]; if (!dir) throw Error('usage: node recipe-book/shots.mjs <dir>');
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), errs = [];
const url = new URL('../dist/recipe-book.html', import.meta.url).href;
for (const [name, viewport] of [['wide', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  const p = await b.newPage({ viewport });
  p.on('pageerror', e => errs.push(`${name}: ${e.message}`)); p.on('console', m => m.type() === 'error' && errs.push(`${name}: ${m.text()}`));
  await p.goto(`${url}#book`); await p.waitForSelector('body[data-ready]', { timeout: 60000 });
  const dishes = await p.$$eval('.toc a', as => as.map(a => a.hash.slice(6)));
  for (const k of ['', ...dishes.map(d => `/${d}`), '/sources', '/timeline', '/equipment', '/shopping']) {
    await p.evaluate(h => { location.hash = h; }, `#book${k}`); await p.waitForTimeout(150);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) errs.push(`${name} #book${k}: ${over}px too wide`);
    if (['', '/ham', '/sources', '/timeline', '/equipment', '/shopping'].includes(k)) await p.screenshot({ path: `${dir}/book${k.replace('/', '-')}-${name}.png`, fullPage: true });
  }
  await p.evaluate(() => { location.hash = '#book/ham'; }); await p.waitForTimeout(150);
  await p.click('.bsw [data-toggle=time]'); await p.click('.bsw [data-toggle=kit]'); await p.waitForTimeout(400);
  if ((await p.$$('.gap')).length !== 3) errs.push(`${name}: the ham with time and kit off should show 3 gaps`);
  await p.click('.gap'); await p.waitForTimeout(400);
  if ((await p.$$('.gap')).length >= 3) errs.push(`${name}: a gap didn't turn its layer on`);
  // A link to an entry on another page goes there, and to the entry.
  await p.evaluate(() => { location.hash = '#book/ham'; }); await p.waitForTimeout(300);
  const x = p.locator('.need a.xref').first(), dest = await x.getAttribute('href', { timeout: 5000 }).catch(() => null);
  if (!dest) errs.push(`${name}: no link from the ham to the equipment page`);
  else { await x.click(); await p.waitForTimeout(500); const ok = await p.evaluate(d => location.hash === d && document.querySelector('.flash') !== null, dest); if (!ok) errs.push(`${name}: ${dest} didn't reach its entry`); }
  await p.evaluate(() => { location.hash = '#book/ham'; }); await p.waitForTimeout(300);
  // Turned over: the tree and its columns, greyed for the layers that are off, and back again.
  await p.click('.turn'); await p.waitForSelector('.tree', { timeout: 20000 });
  const grey = await p.$$eval('.tree thead th.off span', s => s.map(x => x.textContent).join()), off = await p.$$eval('.tabs [aria-pressed=false]', s => s.map(x => x.dataset.toggle).join());
  if (grey !== off || !grey) errs.push(`${name}: the back greys ${grey || 'nothing'}, but ${off || 'nothing'} is off`);
  // Only the sources start folded; a group opens and folds with a click.
  const hid = await p.$$eval('.tree tr[hidden]', r => r.map(x => x.dataset.path));
  if (!hid.length || hid.some(x => !/\/sources\//.test(x))) errs.push(`${name}: the back should start with only the sources folded`);
  await p.click('.tree [data-fold]:not([data-fold$="/sources"])');
  if (await p.$$eval('.tree tr[hidden]', r => r.length) <= hid.length) errs.push(`${name}: a group on the back didn't fold`);
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) errs.push(`${name} back of the ham: ${wide}px too wide`);
  // A link to a record on the page goes to its row.
  const link = p.locator('.tree td.res a[data-goto]:visible').first(), to = await link.getAttribute('data-goto', { timeout: 5000 }).catch(() => null);
  if (!to) errs.push(`${name}: no links between records on the back`);
  else { await link.click(); await p.waitForTimeout(300); if (!await p.$eval(`#${to}`, r => r.classList.contains('flash'))) errs.push(`${name}: the link to ${to} didn't reach its row`); }
  await p.screenshot({ path: `${dir}/back-ham-${name}.png` });
  await p.click('.turn'); await p.waitForSelector('.method');
  await p.close();
}
await b.close();
console.log(errs.length ? errs.join('\n') : 'recipe book browser ok');
if (errs.length) process.exit(1);
