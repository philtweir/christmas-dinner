// The book as it looks: every page under a set of layer combinations, screenshot, against a baseline.
//
//   node test/visual.mjs baseline [page.html]   shoot .baseline/ (default: dist/recipe-book-treegrid.html)
//   node test/visual.mjs compare  [page.html]   shoot .shots/ and compare each with .baseline/, pixel for pixel;
//                                               a difference is written beside it as <name>.diff.png
//
// Set CHROMIUM to use a browser Playwright didn't install.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const [, , mode = 'compare', file = 'dist/recipe-book-treegrid.html'] = process.argv;
if (!['baseline', 'compare'].includes(mode)) throw new Error(`mode: baseline or compare, not ${mode}`);
const here = f => new URL(`../${f}`, import.meta.url).pathname;
const dir = here(mode === 'baseline' ? '.baseline' : '.shots');
const url = new URL(file, `file://${here('')}`).href;
const data = JSON.parse(fs.readFileSync(here('dist/recipe-book-layers.json'), 'utf8'));
const dishes = data.book.map(id => data.keys[id].split('/')[1]);

// The layers on, as a reader sets them: [the button clicked, ...]; each list starts from the page as it was.
const COMBOS = {
  all: ['[data-all="1"]'],
  none: ['[data-all=""]'],
  original: ['[data-only="original"]'],
  'original-recipe': ['[data-only="original"]', '[data-toggle="recipe"]'],
  'no-kit': ['[data-all="1"]', '[data-toggle="kit"]'],
};
const PAGES = ['', 'sources', 'timeline', 'equipment', 'shopping', ...dishes, '/over', 'pate/over', 'timeline/over'];
const SHOTS = [
  ...PAGES.flatMap(p => ['wide', 'phone'].map(v => ({ combo: 'all', page: p, view: v }))),
  ...Object.keys(COMBOS).filter(c => c !== 'all').flatMap(c => ['', ...dishes].map(p => ({ combo: c, page: p, view: 'wide' }))),
];
const VIEWS = { wide: { width: 1400, height: 1000 }, phone: { width: 390, height: 844 } };
const nameOf = s => `${s.view}-${s.combo}-${s.page.replaceAll('/', '_') || 'contents'}`;

// Until the page has drawn and stopped changing.
async function settled(p) {
  let last = '';
  for (let same = 0; same < 3;) {
    await p.waitForTimeout(120);
    const now = await p.evaluate(() => document.getElementById('view').innerHTML + (document.querySelector('rb-backtree')?.shadowRoot?.innerHTML ?? ''));
    same = now === last ? same + 1 : 0;
    last = now;
  }
  await p.evaluate(() => document.fonts.ready);
}

// One shot: the whole page, or for a page taller than TALL, screen-high slices (Chromium leaves tiles of a very
// tall full-page capture unpainted, a different few each time). Gives the files written.
const TALL = 12000;
async function shoot(p, name) {
  const [height, view] = await p.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
  if (height <= TALL) {
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
    return [`${name}.png`];
  }
  const parts = [];
  for (let y = 0, i = 0; y < height; y += view, i++) {
    await p.evaluate(top => scrollTo(0, top), y);
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const f = `${name}.${String(i).padStart(3, '0')}.png`;
    await p.screenshot({ path: `${dir}/${f}` });
    parts.push(f);
  }
  return parts;
}

fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
const files = {};
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const errors = [];
for (const view of Object.keys(VIEWS)) for (const combo of Object.keys(COMBOS)) {
  const shots = SHOTS.filter(s => s.view === view && s.combo === combo);
  if (!shots.length) continue;
  const p = await browser.newPage({ viewport: VIEWS[view] });
  p.on('pageerror', e => errors.push(`${view} ${combo}: ${e.message}`));
  await p.goto(`${url}#book`);
  await p.waitForSelector('body[data-ready]', { timeout: 60000 });
  await p.evaluate(() => { document.body.dataset.hinted = '1'; });   // the corner's first-page hint, lifted as after 4 s
  for (const button of COMBOS[combo]) { await p.locator(button).first().click(); await settled(p); }
  // As a reader moves on: the pointer off the controls (no hover labels), nothing focused.
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.activeElement?.blur());
  await settled(p);
  for (const s of shots) {
    await p.evaluate(h => { location.hash = h; }, `#book/${s.page}`);
    await settled(p);
    files[nameOf(s)] = await shoot(p, nameOf(s));
  }
  await p.close();
}
await browser.close();
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
fs.writeFileSync(`${dir}/shots.json`, JSON.stringify(files, null, 1));

if (mode === 'baseline') { console.log(`${SHOTS.length} shots in .baseline/`); process.exit(0); }
const base = JSON.parse(fs.readFileSync(`${here('.baseline')}/shots.json`, 'utf8'));
const differ = [];
for (const [n, parts] of Object.entries(files)) {
  if (base[n]?.length !== parts.length) { differ.push(`${n}: ${base[n]?.length ?? 0} slices became ${parts.length}`); continue; }
  let px = 0;
  for (const f of parts) {
    const a = PNG.sync.read(fs.readFileSync(`${here('.baseline')}/${f}`)), b = PNG.sync.read(fs.readFileSync(`${dir}/${f}`));
    if (a.width !== b.width || a.height !== b.height) { differ.push(`${f}: ${a.width}×${a.height} became ${b.width}×${b.height}`); continue; }
    const diff = new PNG({ width: a.width, height: a.height });
    // Anti-aliased pixels aside (the renderer varies them run to run), any change in colour counts.
    const d = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.05 });
    if (d) { px += d; fs.writeFileSync(`${dir}/${f.replace(/\.png$/, '.diff.png')}`, PNG.sync.write(diff)); }
  }
  if (px) differ.push(`${n}: ${px} pixels`);
}
console.log(differ.length ? `${differ.length} of ${SHOTS.length} differ:\n${differ.join('\n')}` : `all ${SHOTS.length} shots match the baseline`);
process.exit(differ.length ? 1 : 0);
