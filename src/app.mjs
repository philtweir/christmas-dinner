// recipe-book.html: the recipe book alone, drawn from the corpus composed for the active layers.
import { ready, parts, composing, loadNames } from './records.mjs';
import { esc } from './esc.mjs';
import { book, about, backOf, backPage, isDish } from './book.mjs';
import { bookState } from './state.svelte.js';
import { showDish, hideDish } from './view/mount.svelte.js';
import { back } from './back.mjs';
// Starches' layered provider, site instance and layered record; or (built without Starches) ours and the plain table.
import { GRID, gridTable, showGrid, layered, site } from 'rb-starches';
import { PAGES, ANCHOR } from './pages.mjs';
import { stepText } from './text.mjs';
import { clockFrom } from './clock.mjs';
import art from 'rb-art';   // the engravings, by page key (build.mjs)

// The definitions: inline in the single-file page, else fetched from where the page names (a bundle's definitions/).
// The waiting view's bar, through what start-up does: the records fetched (by bytes, in a bundle), Alizarin and its
// extensions started, each model composed, the first page laid out. It only goes forward.
const bar = document.getElementById('boot'), said = document.getElementById('boot-step');
let shown = 0;
const progress = (to, what) => { if (!bar || to < shown) return; shown = to; bar.value = to; bar.max = 1; if (what) said.textContent = what; };
const dataEl = document.getElementById('data');
async function fetchData(src) {   // read as it comes, so the bar can follow it
  const r = await fetch(new URL(src, document.baseURI)); if (!r.ok) throw new Error(`${src}: ${r.status}`);
  const all = Number(r.headers.get('content-length')) || 0, reader = r.body?.getReader(); if (!all || !reader) return r.json();
  const chunks = []; let got = 0;
  for (let c; !(c = await reader.read()).done;) { chunks.push(c.value); got += c.value.length; progress(0.35 * Math.min(1, got / all), `Fetching the records: ${(got / 1048576).toFixed(1)} of ${(all / 1048576).toFixed(1)} MB`); }
  return JSON.parse(new TextDecoder().decode(await new Blob(chunks).arrayBuffer()));
}
progress(0.02, 'Fetching the records');
const data = dataEl.dataset.src ? await fetchData(dataEl.dataset.src) : JSON.parse(dataEl.textContent);
progress(0.35, 'Starting Alizarin');
let started = 0;
for (const p of parts) p.then(() => { started++; progress(0.35 + 0.2 * started / parts.length, started < parts.length ? `Starting Alizarin: ${started} of ${parts.length}` : 'Started Alizarin'); });
const MODEL = { dish: 'the dishes', equipment: 'the equipment', ingredient: 'the ingredients', step: 'the steps', layer: 'the layers', page: 'the pages' };
composing.report = (done, of, model) => progress(0.55 + 0.4 * done / of, model ? `Composing ${MODEL[model]}` : 'Laying out the page');
const $ = id => document.getElementById(id);
const MARKS = {
  pages: '<path d="M4 7c3-1.5 6-1.5 10 0v15c-4-1.5-7-1.5-10 0zM14 7c4-1.5 7-1.5 10 0v15c-3-1.5-6-1.5-10 0z" fill="none" stroke="#3F6E7A" stroke-width="1.75" stroke-linejoin="round"/>',
  original: '<path d="M6 17c0-5 2-8 6-9M15 17c0-5 2-8 6-9" fill="none" stroke="#6B4E3D" stroke-width="2" stroke-linecap="round"/><circle cx="8.5" cy="18" r="2.6" fill="#6B4E3D"/><circle cx="17.5" cy="18" r="2.6" fill="#6B4E3D"/>',
  recipe: '<path d="M7 4h11l4 4v16H7z" fill="none" stroke="#8A5A2B" stroke-width="1.75" stroke-linejoin="round"/><path d="M10.5 12h8M10.5 16h8M10.5 20h5" stroke="#8A5A2B" stroke-width="1.75" stroke-linecap="round"/>',
  ogs: '<path d="M8 4v7a3 3 0 0 0 6 0V4M11 4v20" fill="none" stroke="#5C7317" stroke-width="1.75" stroke-linecap="round"/><path d="M20 24V4c-3 2-4 7-4 11h4" fill="none" stroke="#5C7317" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"/>',
  qty: '<path d="M5 22h18M8 22V9h12v13M8 13h4M8 17h4" fill="none" stroke="#5B6470" stroke-width="1.75" stroke-linecap="round"/>',
  food: '<circle cx="9" cy="14" r="7" fill="#A552B8"/><circle cx="21" cy="14" r="6" fill="none" stroke="#A552B8" stroke-width="1.75"/>',
  kit: '<path d="M3 10h6v8H3zM11 10h6v8h-6zM19 10h6v8h-6z" fill="#00897B"/>',
  time: '<circle cx="14" cy="14" r="9" fill="none" stroke="#A87000" stroke-width="1.75"/><path d="M14 8v6l4 3" fill="none" stroke="#A87000" stroke-width="1.75" stroke-linecap="round"/>',
  flow: '<path d="M4 21C6 9 15 7 22 8" fill="none" stroke="#A3283A" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/><path d="M24 8l-6-3v6z" fill="#A3283A"/>',
  plan: '<circle cx="8" cy="14" r="5.5" fill="none" stroke="#2A4FA2" stroke-width="1.75"/><path d="M14 14h7" stroke="#2A4FA2" stroke-width="2" stroke-linecap="round"/><path d="M26 14l-6-3.5v7z" fill="#2A4FA2"/>',
};
const base = about(data);
let serving, clock;   // the reader's serving time, from the state (below), and clock times counted back from it
let R = null, on = new Set(), drawn = 0, hashDrawn = null;
const folded = new Set();   // on the back: the nodegroups folded shut
const leaf = () => { const [v, k] = location.hash.slice(1).split('/'); return v === 'book' ? k || null : null; };
const over = () => location.hash.slice(1).split('/')[2] === 'over';
// A page's own anchor: #book/equipment/oven, #book/shopping/carrot, #book/timeline/glaze-ham: the entry, on its page.
const anchor = () => { const [v, k, a] = location.hash.slice(1).split('/'); return v === 'book' && a && a !== 'over' ? `${ANCHOR[k] ?? 'x'}-${a}` : null; };
const flash = el => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };

// A page, drawn for the records and the address: a dish's by its components (view/DishPage.svelte), the rest as
// strings; the back of any page as Starches' tree grid, or (built without Starches) our table.
async function draw() {
  const k = leaf(), c = { ...base, R, on, leaf: k, serving, clock, text: s => stepText(R, s), marks: MARKS, art }, mine = ++drawn;
  if (!over() && isDish(c)) { showDish($('view'), c, k); }
  else {
    const grid = over() && GRID ? await gridTable(c, backOf(c)) : null;
    const h = over() ? backPage(c, grid ? '<div class="grid"><rb-backtree></rb-backtree></div>' : await back(c, backOf(c))) : book(c);
    if (mine !== drawn) return;
    // The serving field the reader is typing in stays, moved into the new page, so its focus and caret do too.
    const typing = document.activeElement?.matches?.('[data-serving]') ? document.activeElement : null;
    hideDish(); $('view').innerHTML = h; fold();
    if (typing) { $('view').querySelector('[data-serving]')?.replaceWith(typing); typing.focus(); }
    if (grid) await showGrid($('view').querySelector('rb-backtree'), c, grid);
  }
  document.title = k === 'sources' ? 'The original, line by line' : PAGES[k] ? `${PAGES[k]} · The recipe book` : k && R.dish[k] ? `${R.dish[k].dish_name} · The recipe book` : 'The recipe book';
}
// Switching a layer is the site's `layers` event: the keys of the layers now on. The book redraws on it, as
// anything else on the page listening may.
let state;   // once Alizarin is ready: bookState, below
const setLayers = next => state.setLayers(next);
const toggle = (k, to = !on.has(k)) => { const next = new Set(on); to ? next.add(k) : next.delete(k); return setLayers(next); };
// Folding on the back: every nodegroup starts open but the sources (where each value came from), which start
// shut, their count showing; click a group's name to shut or open it.
function fold() {
  const rows = [...document.querySelectorAll('.tree tr[data-path]')];
  for (const r of rows) if (r.dataset.shut && !folded.has(`open:${r.dataset.path}`)) folded.add(r.dataset.path);
  for (const r of rows) r.hidden = [...folded].some(p => r.dataset.path.startsWith(`${p}/`));
  for (const b of document.querySelectorAll('.tree [data-fold]')) b.setAttribute('aria-expanded', !folded.has(b.dataset.fold));
}
document.addEventListener('click', e => {
  // On the back: a link to a record on the page goes to its row.
  const go = e.target.closest('a[data-goto]');   // the plain table's (Starches' element handles its own)
  if (go) { e.preventDefault(); const row = document.getElementById(go.dataset.goto); if (!row) return;
    row.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    flash(row); return; }
  const f = e.target.closest('[data-fold]');
  if (f) { const p = f.dataset.fold; folded.has(p) ? (folded.delete(p), folded.add(`open:${p}`)) : (folded.add(p), folded.delete(`open:${p}`)); return fold(); }
  const b = e.target.closest('[data-toggle],[data-on],[data-all],[data-only]'); if (!b || !R) return;
  const d = b.dataset, focus = d.toggle && document.activeElement === b ? `[data-toggle="${d.toggle}"]` : null;
  (d.toggle ? toggle(d.toggle) : d.on ? toggle(d.on, true) : setLayers(new Set(state.stack.filter(k => d.only ? k === d.only : d.all))))
    .then(() => { if (focus) document.querySelector(`.tabs ${focus}`)?.focus(); });
});
const pick = e => { const w = e.target.closest?.('.wheel'); if (!w) return; const g = e.type === 'mouseout' || e.type === 'focusout' ? null : e.target.closest('[data-ing]')?.dataset.ing ?? null;
  w.classList.toggle('dim', !!g); w.querySelectorAll('[data-ing]').forEach(x => x.classList.toggle('on', x.dataset.ing === g)); };
for (const t of ['mouseover', 'mouseout', 'focusin', 'focusout']) document.addEventListener(t, pick);
// Setting the serving time: any page's field, once the reader is done with it (Enter, or leaving it), not on each
// change, which comes with each part typed (the hour, then the minutes) and would redraw the page between them.
const serve = e => { if (e.target.matches?.('[data-serving]')) state?.setServing(e.target.value); };
document.addEventListener('focusout', serve);
document.addEventListener('keydown', e => { if (e.key === 'Enter') serve(e); });
// Going to a page: to its anchor, if the address names one, else to its top.
const arrive = () => { const a = anchor() && document.getElementById(anchor()); if (a) { a.scrollIntoView({ block: 'center' }); flash(a); } else if (hashDrawn !== null) scrollTo(0, 0); };
try {
  await ready; loadNames(data);
  state = bookState(data, layered, site);
  state.watch(async (records, hash, t) => {
    R = records.R; on = records.on; serving = t; clock = clockFrom(t); await draw();
    if (hash !== hashDrawn) { arrive(); hashDrawn = hash; }
    if (!document.body.dataset.ready) { composing.report = null; document.body.dataset.ready = '1'; setTimeout(() => { document.body.dataset.hinted = '1'; }, 4000); }   // the corner lifts on the first page only
  });
}
catch (e) { $('view').textContent = `The recipe book could not start: ${e?.message ?? e}`; throw e; }
