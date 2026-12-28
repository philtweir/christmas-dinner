// node --experimental-wasm-modules recipe-book/test.mjs: the corpus holds to its sources, and every page of
// the recipe book renders from it under every combination of layers, showing nothing of a layer that is off.
import fs from 'node:fs';
import { load, check } from '../data/corpus.mjs';
import * as A from 'alizarin';
import { ready, loadNames, compose, stackOf } from '../src/records.mjs';
import { book, about, coverage, backOf, backPage, isDish } from '../src/book.mjs';
// A dish's page is the components' (view/DishPage.svelte), rendered as the server would; run with
// `node --import ./test/svelte.mjs`, which compiles them.
import { render } from 'svelte/server';
import DishPage from '../src/view/DishPage.svelte';
const draw = c => isDish(c) ? render(DishPage, { props: { c, k: c.leaf } }).body.replace(/<!--[^>]*-->/g, '') : book(c);
import { back } from '../src/back.mjs';
// With STARCHES=<a Starches checkout>, the records as Starches' provider composes them are checked against ours
// under every combination, and the back as Starches lays it out against the plain table.
const S = process.env.STARCHES && await import(`${process.env.STARCHES}/packages/core/src/layered.ts`);
const starches = S && (() => { let p; return data => p ??= (() => { const keys = ['base', ...stackOf(data)];
  const pick = w => Object.fromEntries(keys.map(k => [k, data.layers[k][w]]));
  return S.createLayeredRecords(A, S.inlineLayeredSource({ layers: keys.map((key, stack) => ({ key, stack })), graphs: pick('graphs'), resources: pick('resources') }), { nameOf: id => data.keys[id]?.split('/')[1] }); })(); })();
import { ANCHOR } from '../src/pages.mjs';
import { clockFrom, isTime } from '../src/clock.mjs';
const IMAGES = load().images.dishes, PAGE_IMAGES = load().images.pages;
import { stepText } from '../src/text.mjs';
const fail = m => { console.error(m); process.exit(1); };
const r = check(load());
if (r.bad.length) fail(`corpus:\n${r.bad.join('\n')}`);
if (r.missed) fail(`${r.missed} words of the original are not held`);
const data = JSON.parse(fs.readFileSync(new URL('../dist/recipe-book-layers.json', import.meta.url), 'utf8'));
await ready; loadNames(data);
const L = data.layer_info.map(l => l.key), base = about(data), marks = Object.fromEntries(L.map(k => [k, '']));
// Each span: layer, what it folds, and from the corpus, how many values and in how many steps, and what the colophon says.
const SPANS = (C => { const acts = Object.values(C.plan.steps).map(s => s.actions.length), am = Object.values(C.qty.steps).map(s => (s.amounts ?? []).filter(a => a.value != null).length);
  const n = xs => xs.reduce((a, b) => a + b, 0), m = xs => xs.filter(Boolean).length;
  return [['plan', 'actions', n(acts), m(acts), `${n(acts)} actions, in ${m(acts)} steps`], ['qty', 'amounts', n(am), m(am), `${n(am)} amounts with a figure, in ${m(am)} steps`]]; })(load());
let pages = 0, links = 0, starchesBacks = 0, starchesFronts = 0;
for (let m = 0; m < 1 << L.length; m++) {
  const on = new Set(L.filter((_, i) => m >> i & 1)), R = await compose(data, [...on]);
  if (R.warnings.length) fail(`${[...on]}: ${R.warnings[0]}`);
  if (starches) { const S2 = await compose(data, [...on], starches(data));
    if (JSON.stringify(S2) !== JSON.stringify(R)) fail(`${[...on]}: Starches composes the records otherwise`); starchesFronts++; }
  // Alizarin frees a view model's WASM memory from a finalizer, and finalizers run only between tasks.
  await new Promise(r => setTimeout(r, 0));
  const c = leaf => ({ ...base, R, on, leaf, serving: '14:00', clock: t => String(t), text: s => stepText(R, s), marks });
  const dishes = Object.values(R.dish).filter(d => d.book);
  const drawn = new Map();   // each page's html, to check the links between them
  for (const leaf of [null, 'sources', 'timeline', 'equipment', 'shopping', ...dishes.map(d => d.key)]) {
    const h = draw(c(leaf)); pages++; drawn.set(leaf, h);
    if (/undefined|\[object Object\]|NaN/.test(h.replace(/<svg[\s\S]*?<\/svg>/g, ''))) fail(`${[...on]} ${leaf}: ${h.match(/.{60}(undefined|\[object Object\]|NaN).{20}/)?.[0]}`);
    for (const k of L) if (!on.has(k) && new RegExp(`data-l="[^"]*\\b${k}\\b`).test(h)) fail(`${[...on]} ${leaf}: shows ${k}, which is off`);
    if (leaf && R.dish[leaf]) {
      if (!h.includes(`>${R.dish[leaf].dish_name}<`)) fail(`${leaf}: no title`);
      for (const s of Object.values(R.step).filter(s => s.dishes.includes(leaf))) if (!h.includes(`id="step-${s.key}"`)) fail(`${leaf}: step ${s.key} missing`);
      // The engraving: the recipe's image (schema.org), read through the render tree, where the file-list extension
      // says it is an image; only the dishes corpus/images.json gives one, only with the recipe layer, credited
      // with where it came from (the photograph, and the rule that says how it was drawn).
      { const want = on.has('recipe') && IMAGES[leaf], fig = h.match(/<figure class="plate"[^>]*><img src="([^"]*)" alt="([^"]*)"[\s\S]*?<\/figure>/);
        if (!!fig !== !!want) fail(`${[...on]}: ${leaf}: engraving ${fig ? 'shown' : 'missing'}`);
        if (fig && (fig[1] !== want.file || fig[2] !== want.alt.replaceAll('’', '’') || /<figcaption/.test(fig[0]) || !(h.match(/<p class="credit">The picture at the head of this page: engraved by GPT Image[\s\S]*?<\/p>/)?.[0] ?? '').includes(want['@from']['*'].some(c => c.startsWith('ph-')) ? 'from a photograph' : 'from the recipe’s words alone'))) fail(`${leaf}: engraving ${fig[0].slice(0, 300)}`); }
      if ((on.has('original') || on.has('recipe')) && !h.includes('class="pv')) fail(`${leaf}: nothing says where it came from`);
    }
  }
  { const c0 = { ...base, R, on, serving: '14:00', clock: t => String(t), text: s => stepText(R, s), marks }, tl = book({ ...c0, leaf: 'timeline' }), shop = book({ ...c0, leaf: 'shopping' });
    // The timeline goes through every step its Page record lists (the pages layer): all of them, while that layer is on; else there is no page.
    const want = on.has('pages') ? Object.values(R.step).filter(s => base.stage[s.stage]) : [];
    for (const s of want) if (!tl.includes(`id="tl-${s.key}"`)) fail(`${[...on]}: the timeline misses ${s.key}`);
    if ((tl.match(/class="ev[ "]/g) ?? []).length !== want.length) fail(`${[...on]}: the timeline has the wrong number of steps`);
    if (on.has('pages') && on.has('food') && Object.values(R.step).some(s => s.dishes.length && s.uses.length) && Object.keys(R.dish).length && !/<ul class="buy">/.test(shop)) fail(`${[...on]}: no shopping list with the dietitian on`); }
  // The serving time is the reader's: with the clock on, the timeline and each dish with steps carry its field,
  // holding the time given, and every clock time counts back from it.
  if (on.has('time')) { const c1 = { ...base, R, on, serving: '18:30', clock: clockFrom('18:30'), text: s => stepText(R, s), marks }, tl = book({ ...c1, leaf: 'timeline' });
    if (/class="ev[ "]/.test(tl) && (!tl.includes('data-serving value="18:30"') || !tl.includes('>serve 18:30</text>'))) fail(`${[...on]}: the timeline doesn't show serving at 18:30`);
    if (/class="ev[ "]/.test(tl)) for (const s of Object.values(R.step).filter(s => s.at && base.stage[s.stage])) if (!tl.includes(clockFrom('18:30')(s.at.ticks))) fail(`${[...on]}: ${s.key} not at ${clockFrom('18:30')(s.at.ticks)}`);
    if (on.size === stackOf(data).length) for (const d of Object.keys(R.dish)) { const h = draw({ ...c1, leaf: d }); if (/<dl class="when">/.test(h) && !/<input[^>]*data-serving[^>]*value="18:30"/.test(h)) fail(`${[...on]}: ${d} has no serving field`); } }
  // The book's other pages: each a Page record (the pages layer), with its words, its picture where it has one,
  // and the records it goes through. Without that layer, no page, and no link anywhere to one or into one.
  if (on.has('pages')) for (const k of ['timeline', 'equipment', 'shopping']) { const P = R.page[k], h = drawn.get(k), im = PAGE_IMAGES[k];
    if (!P || !P.page_items.length) fail(`${[...on]}: no Page record for ${k}`);
    const fig = h.match(/<figure class="plate"[^>]*><img src="([^"]*)" alt="([^"]*)"/);
    if (!!fig !== !!im || (fig && (fig[1] !== im.file || fig[2] !== im.alt))) fail(`${[...on]}: ${k}: picture ${fig ? fig[1] : 'missing'}`); }
  else { if (Object.keys(R.page).length) fail(`${[...on]}: Page records with the pages layer off`);
    for (const [leaf, h] of drawn) for (const [, k] of h.matchAll(/href="#book\/(timeline|equipment|shopping)\b/g)) if (k !== leaf) fail(`${[...on]} ${leaf}: links to the ${k} page, which isn't there`); }   // its own back is still its own
  if (on.has('pages') && on.has('recipe') && !drawn.get('timeline').includes('href="#book/ham"')) fail(`${[...on]}: the timeline's words don't link to the ham`);
  // One Layer record for each layer that is on, and every source entry linked to one of them.
  if (Object.keys(R.layer).sort().join() !== [...on].sort().join()) fail(`${[...on]}: Layer records ${Object.keys(R.layer)}`);
  // The spans Alizarin's Aggregate wrote on the planner's and the scales' Layer records: the corpus's own counts,
  // and in every page's colophon while their layer is on, and only then.
  for (const [k, of, n, steps, says] of SPANS) {
    const s = R.layer[k]?.spans?.find(x => x.span_of === of);
    if (on.has(k) && (s?.span_summary?.count !== n || s.span_records !== steps)) fail(`${[...on]}: the ${k} layer's ${of} span is ${JSON.stringify(s)}, not ${n} in ${steps}`);
    for (const [leaf, h] of drawn) if (h.includes(says) !== on.has(k)) fail(`${[...on]} ${leaf}: the colophon ${on.has(k) ? 'lacks' : 'shows'} “${says}”`);
  }
  for (const m of ['dish', 'step', 'equipment', 'ingredient', 'page']) for (const r of Object.values(R[m])) for (const s of r.said) if (!on.has(s.layer)) fail(`${[...on]}: ${m}/${r.key} cites ${s.layer}, which is off`);
  for (const d of Object.values(R.dish)) if (d.unlisted && !d.unlisted_by.every(l => on.has(l) && ['food', 'ogs'].includes(l))) fail(`${[...on]}: ${d.key} unlisted by ${d.unlisted_by}`);
  // Every link to an entry on another page (an appliance, an item on the list, a step on the timeline) finds it there.
  for (const [leaf, h] of drawn) for (const [, pg, s] of h.matchAll(/href="#book\/(timeline|equipment|shopping)\/([^"]+)"/g)) { if (s === 'over') continue; links++;
    if (!drawn.get(pg).includes(`id="${ANCHOR[pg]}-${s}"`)) fail(`${[...on]} ${leaf}: links to ${pg}/${s}, which isn't there`); }
  if (!on.size && (Object.keys(R.dish).length || Object.keys(R.step).length)) fail('with every layer off there are still records');
  const cov = coverage(c(null));
  if (m === (1 << L.length) - 1 && cov.held !== cov.words) fail(`all layers on hold ${cov.held} of ${cov.words} words`);
}
// The back of the page: a column per layer, greyed when off; the resolved column is what the page reads.
let backs = 0;
for (const on of [L, [], ['original'], ['recipe', 'time'], ['pages', 'recipe', 'time'], ['plan', 'flow', 'time', 'kit', 'food', 'qty', 'ogs']].map(x => new Set(x))) {
  const R = await compose(data, [...on]);
  for (const leaf of [null, 'ham', 'turkey', 'sources', 'timeline', 'equipment', 'shopping']) {
    const c = { ...base, R, on, leaf, serving: '14:00', clock: t => String(t), text: s => stepText(R, s), marks }, recs = backOf(c), h = backPage(c, await back(c, recs)); backs++;
    // A page's own record goes at the bottom of its back, after any Layer records.
    const pageAt = recs.findIndex(([m]) => m === 'page');
    if (on.has('pages') && ['timeline', 'equipment', 'shopping'].includes(leaf) && (pageAt !== recs.length - 1 || recs[pageAt][1] !== leaf)) fail(`${[...on]} ${leaf}: its Page record isn't last on the back`);
    if (pageAt >= 0 && recs.slice(pageAt).some(([m]) => m !== 'page')) fail(`${[...on]} ${leaf}: a Page record before ${recs.slice(pageAt).find(([m]) => m !== 'page')}`);
    // The same back as Starches lays it out: the same records, the same rows, and the same links between them.
    if (starches) { const id = (m, k) => Object.keys(data.keys).find(i => data.keys[i] === `${m}/${k}`), at2 = `${[...on]} ${leaf} (Starches)`;
      const g = await starches(data).table(recs.map(([model, key, label]) => ({ model, id: id(model, key), label })), on);
      const flat = rs => rs.flatMap(r => [r, ...flat(r.children)]), rows = g.records.reduce((n, r) => n + 1 + flat(r.rows).length, 0), ids = new Set(g.records.map(r => r.id));
      if (rows !== h.match(/<tr[ >]/g).length - 1) fail(`${at2}: ${rows} rows, the table has ${h.match(/<tr[ >]/g).length - 1}`);
      if (g.columns.map(c => `${c.key}${c.on ? '' : '-'}`).join() !== ['base', ...stackOf(data)].map(k => `${k}${k === 'base' || on.has(k) ? '' : '-'}`).join()) fail(`${at2}: columns ${g.columns.map(c => c.key)}`);
      const here = g.records.flatMap(r => flat(r.rows)).flatMap(r => r.cells.flatMap(c => c.links ?? [])).filter(l => ids.has(l.id)).length;
      if (here !== (h.match(/data-goto=/g) ?? []).length) fail(`${at2}: ${here} links to records on the page, the table has ${(h.match(/data-goto=/g) ?? []).length}`);
      starchesBacks++; }
    const at = `back of ${leaf ?? 'contents'} with ${[...on].join(',') || 'nothing'}`;
    if (/undefined|\[object Object\]|NaN/.test(h)) fail(`${at}: ${h.match(/.{60}(undefined|\[object Object\]|NaN).{20}/)?.[0]}`);
    if ((h.match(/<th class="off"/g) ?? []).length !== L.length - on.size) fail(`${at}: greys the wrong columns`);
    if (!on.size && recs.length) fail(`${at}: records with every layer off`);
    for (const [m, k] of recs) if (!h.includes(`data-path="${m}/${k}"`)) fail(`${at}: no ${m}/${k}`);
    if (/<small>:[A-Za-z]/.test(h)) fail(`${at}: a term without its prefix: ${h.match(/<small>:[A-Za-z]\w*/)[0]}`);
    for (const [, id] of h.matchAll(/data-goto="([^"]+)"/g)) if (!h.includes(`id="${id}"`)) fail(`${at}: a link to ${id}, which is not on the page`);
    if (leaf === 'ham' && on.has('recipe') && !/data-goto="rec-step-/.test(h)) fail(`${at}: no links to the steps on the page`);
    const d = leaf && R.dish[leaf]?.book && !R.dish[leaf].nameless ? R.dish[leaf] : null, row = d && h.match(new RegExp(`data-path="dish/${leaf}/dish_name"[^]*?</tr>`))?.[0];
    if (d && !row?.includes(`<td class="res" title="${d.dish_name}">${d.dish_name}</td>`)) fail(`${at}: resolved name is not ${d.dish_name}`);
  }
}
// The layers nest their nodes as their ontologies group them: each path is a chain of parent nodes.
for (const [l, m, path] of [['qty', 'step', 'amounts/quantity/value'], ['qty', 'step', 'amounts/as_said/said'], ['original', 'step', 'as_written/original/original_text'], ['time', 'step', 'cooking_time/this_year/took'],
  ['kit', 'step', 'placement/vessel'], ['recipe', 'dish', 'sections/section_steps'], ['flow', 'dish', 'derivations/derivation_activity'], ['ogs', 'dish', 'dish_components/component_method'], ['food', 'ingredient', 'food/as_bought/brand'], ['food', 'dish', 'survey/survey_food'], ['ogs', 'ingredient', 'profile/basic_tastes/sweet'], ['recipe', 'step', 'equipment/equipment_alt']]) {
  const g = data.layers[l].graphs[m], id = Object.fromEntries(g.nodes.map(n => [n.alias, n.nodeid])), up = Object.fromEntries(g.edges.map(e => [e.rangenode_id, e.domainnode_id])), ps = path.split('/');
  for (let i = 1; i < ps.length; i++) if (up[id[ps[i]]] !== id[ps[i - 1]]) fail(`${l} ${m}: ${ps[i]} is not under ${ps[i - 1]}`);
}
// The base is a skeleton: its root nodes only. The recipe layer makes the models schema.org's: on top, its
// classes join the others' and its properties win.
for (const [m, g] of Object.entries(data.layers.base.graphs)) if (g.nodes.length !== 1) fail(`the base ${m} has ${g.nodes.length} nodes, not just its root`);
{ const A = await import('alizarin'), asG = g => A.staticTypes.Graph.fromJson(JSON.stringify({ graph: [g] }));
  for (const [m, a, cls, prop] of [['dish', 'dish_name', 'Recipe', 'name'], ['step', 'instruction', 'HowToStep', 'text'], ['step', 'dishes', 'HowToStep', 'isPartOf']]) for (const on of [false, true]) {
    const w = A.graphManager.graphs.get(A.graphManager.registerLayeredGraph(asG(data.layers.base.graphs[m]), [...['original', 'time'].filter(l => data.layers[l].graphs[m]).map(l => asG(data.layers[l].graphs[m])), ...on ? [asG(data.layers.recipe.graphs[m])] : []], true));
    const root = [].concat(w.getNodeObjectFromAlias(m).ontologyClass), p = w.getNodeObjectFromAlias(a).parentProperty;
    if (root.includes(`https://schema.org/${cls}`) !== on || (p === `https://schema.org/${prop}`) !== on) fail(`${m}.${a} with the recipe layer ${on ? 'on' : 'off'}: ${root} via ${p}`); } }
{ const k = clockFrom('14:00'), late = clockFrom('00:10');
  for (const [got, want] of [[k(0), '14:00'], [k(-1200), '13:40'], [k(-2 * 86400 - 300), '13:55'], [late(-1200), '23:50'], [clockFrom('23:50')(1200), '00:10']]) if (got !== want) fail(`clock: ${got}, not ${want}`);
  if (!isTime('09:05') || isTime('24:00') || isTime('9:05') || isTime(null)) fail('isTime'); }
console.log(`recipe book ok: corpus holds all ${r.words} words of the original; ${pages} pages under ${1 << L.length} layer combinations, ${links} links between them landing; ${backs} backs of pages${starchesBacks ? `, ${starchesBacks} of them laid out by Starches as by the plain table` : ''}${starchesFronts ? `; under all ${starchesFronts} combinations Starches composes the records as we do` : ''}; schema.org's terms with the recipe layer, the local ones without`);
