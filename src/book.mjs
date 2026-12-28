// The recipe book, from the corpus: a contents page, a page per dish, and a page that walks the
// original line by line. Each layer appears as a book convention, and only when it is on. Every value
// on a page carries where it came from (hover it): written in the original, corrected, told
// since, read by us, worked out, or from a vocabulary. Readings still to confirm get a numbered note.
// A dish's page is drawn by components (view/DishPage.svelte, from select/dish.mjs); the rest, here, as strings.
import { steps, name, list, lower, start, shopping } from './reason.mjs';
import { PAGES, timelinePage, equipmentPage, shoppingPage, backOfPage, toBuy } from './pages.mjs';
import { symbol } from './back.mjs';
import { esc } from './esc.mjs';
import { notebook, NOTE_KINDS, NOTES_LEGEND } from './select/known.mjs';
import { runs } from './select/original.mjs';
import { sourcesOf } from './records.mjs';

// The tabs: each layer's name and what it knows, in tab order, from corpus/layers.json (as its Layer record holds it).
export const tabsOf = data => [...data.layer_info].sort((a, b) => a.tab - b.tab).map(l => [l.key, l.name, l.knows]);
const ORDER = ['starter', 'meat', 'potatoes', 'veg', 'sides', 'sauce', 'dessert'];
export const cap = s => s && s[0].toUpperCase() + s.slice(1);
export const page = (R, k) => R.dish[k]?.book ? `<a href="#book/${esc(k)}">${esc(lower(name(R, k)))}</a>` : esc(lower(name(R, k)));
export const L = (ks, html) => `<span data-l="${ks}">${html}</span>`;
export const dur = t => { const m = Math.round(t / 60), h = Math.floor(m / 60); return [h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') || '0 min'; };

// ---- Where things come from ---------------------------------------------------------------------------
// A value wrapped with its sources (select/known.mjs): a tooltip always, a mark and a note when it goes beyond the words.
export const wrap = (k, html) => !k ? html : `<span class="pv k-${k.kind}${k.open ? ' open' : ''}" title="${esc(k.title)}" tabindex="0">${html}</span>${k.sups.map(s => `<sup class="r ${s.kind}">${s.n}</sup>`).join('<sup class="r">,</sup>')}`;
export function provenance(c) {
  const { known, notes } = notebook(c);
  return { pv: (rec, field, html, srcs) => wrap(known(rec, field, srcs), html), notes };
}
const noteHtml = s => s.told != null ? `${esc(s.told)} <i>(${esc(s.on)})</i>` : s.reading != null ? `${esc(s.reading)} <i>(${esc(s.ref)})</i>` : `“${esc(s.quote)}” <i>(${s.who})</i>`;

export function tabs(c) {
  return `<nav class="tabs" aria-label="Layers"><ul>${c.TABS.map(([k, plain, what]) => `<li><button type="button" data-toggle="${k}" aria-pressed="${c.on.has(k)}" aria-label="${plain}: ${what}"><svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">${c.marks[k]}</svg></button><span class="tip" aria-hidden="true"><b>${plain}</b> <i>${what}</i></span></li>`).join('')}</ul></nav>`;
}
// What a layer that is on covers, from its Layer record's spans: worked out by Alizarin's Aggregate function when
// the book was built (data/build-data.mjs), and marked so. Only numbers fold: an amount in words isn't counted.
// The amounts' figures are in different units, so their least and most say nothing; an action's number is its place.
const SPAN = { actions: (n, x) => [`${n} actions`, `at most ${x.max} in one step`], amounts: n => [`${n} amounts with a figure`] };
const spans = (c, k) => (c.R.layer[k]?.spans ?? []).filter(s => s.span_summary && SPAN[s.span_of]).map(s => {
  const [shown, more] = SPAN[s.span_of](s.span_summary.count, s.span_summary), how = sourcesOf(c.R.layer[k], 'span_summary')[0]?.quote;   // the Layer record says how
  return ` <span class="span pv k-computed" title="${esc(`Worked out: ${how}${more ? ` Here, ${more}.` : ''}`)}">${shown}, in ${s.span_records} steps</span>`; }).join('');
// A picture's credit at the foot, and what it was drawn from (html, its sources on hover): the picture itself has no caption.
export function colophon(c, credit, from) {
  return `<footer class="colo">${credit ? `<p class="credit">The picture at the head of this page: ${esc(credit[0].toLowerCase() + credit.slice(1))}${from ? `, ${from}` : ''}.</p>` : ''}<p>Every piece of this page comes from one of ten layers: the original’s own lines, the recipe as we wrote it out, and eight more. Switch one off and its piece goes; switch them all off and the page is empty, because underneath there are only the shapes of the records. Hover anything to see where it came from: the original’s own words, the corrections and what we have been told since, our readings, or what is worked out from them.</p>
    <ul class="bsw">${c.TABS.map(([k, plain, what]) => `<li><button type="button" data-toggle="${k}" aria-pressed="${c.on.has(k)}"><svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">${c.marks[k]}</svg><span><span class="nm">${plain}</span> <span class="what">${what}</span>${spans(c, k)}</span></button></li>`).join('')}</ul>
    <div class="ctl"><button class="lnk" data-all="1">All on</button><button class="lnk" data-only="original">Only the original’s lines</button><button class="lnk" data-all="">All off</button><a class="lnk" href="#book/sources">The original, line by line</a>${Object.entries(PAGES).filter(([k]) => c.R?.page?.[k]).map(([k, t]) => `<a class="lnk" href="#book/${k}">${t}</a>`).join('')}</div></footer>`;
}

// ---- Contents -----------------------------------------------------------------------------------------
function contents(c) {
  const { R, on, data } = c, ds = Object.values(R.dish).filter(d => d.book);
  const group = d => on.has('ogs') && d.course ? data.vocab[d.course].label.replaceAll('_', ' ') : d.family ?? 'the dishes';
  const groups = [...new Set(ds.sort((a, b) => ORDER.indexOf(a.family) - ORDER.indexOf(b.family)).map(group))];
  const row = d => { const s = start(R, d.key); return `<li><a href="#book/${esc(d.key)}">${esc(d.dish_name)}</a><span class="dots"></span><span class="pg">${s ? esc(c.stage[s.stage].label) : 'no steps of its own'}${on.has('time') && s?.at ? L('time', `, ${c.clock(s.at.ticks)}`) : ''}</span>${d.optional ? '<small> if wanted</small>' : ''}</li>`; };
  const cov = coverage(c);
  if (!ds.length) return `<div class="book">${tabs(c)}<article class="leaf contents"><header class="rhead"><span>Christmas dinner</span><span>Contents</span></header><h1 class="title">The dinner</h1><p class="head">Nothing here: no layer that is on has the dishes. Switch on what the original says, what a recipe site knows, what a dietitian knows or what a menu knows to fill the book.</p>${colophon(c)}</article></div>`;
  return `<div class="book">${tabs(c)}<article class="leaf contents">
    <header class="rhead"><span>Christmas dinner</span><span>${on.has('ogs') ? L('ogs', 'Courses') : 'Contents'}</span></header>
    <h1 class="title">The dinner</h1>
    <p class="head">${ds.length} dishes, each on its own page${on.has('original') ? ', in the original’s words' : on.has('recipe') ? ', as the recipe writes them out' : on.has('plan') ? ', as the planner breaks them down' : ''}. ${on.has('time') ? L('time', `Times are counted back from serving, shown here for dinner at ${esc(c.serving)} (an example: the recipe fixes no time).`) : 'Switch on the clock to count the times back from serving.'}</p>
    <div class="toc">${groups.map(g => `<section><h2>${esc(cap(g))}</h2><ol>${ds.filter(d => group(d) === g).map(row).join('')}</ol></section>`).join('')}${more(c)}</div>
    <p class="cov"><a href="#book/sources">The original, line by line</a>: ${cov.held} of its ${cov.words} words are held by the records these layers give${cov.held < cov.words ? '; switch layers on to hold the rest' : ''}. ${c.open.length} readings of ours are still to confirm.</p>
    ${colophon(c)}</article></div>`;
}

// The book's other pages, and what each holds with these layers.
function more(c) {
  const { R, on } = c, first = steps(R).filter(s => c.stage[s.stage]).sort((a, b) => c.stage[a.stage].order - c.stage[b.stage].order)[0], n = Object.keys(R.equipment).length;
  const what = { timeline: first ? `from ${lower(c.stage[first.stage].label)}` : 'needs the steps', equipment: n ? `${n} things` : 'needs the kitchen', shopping: on.has('food') ? `${toBuy(R).filter(i => i.dishes.some(d => R.dish[d])).length} to buy` : 'needs a dietitian' };
  if (!R.page || !Object.keys(R.page).length) return `<section class="also"><h2>Also in this book</h2><p class="legend">The timeline, the equipment and the shopping list are in what the book’s pages hold; switch it on.</p></section>`;
  return `<section class="also"><h2>Also in this book</h2><ol>${Object.entries(PAGES).filter(([k]) => R.page[k]).map(([k, t]) => `<li><a href="#book/${k}">${t}</a><span class="dots"></span><span class="pg">${esc(what[k])}</span></li>`).join('')}</ol></section>`;
}

// The notes at the foot of a page: the numbered marks its values carry, by kind, and what was never recorded.
export function notesSection(notes, never = []) {
  const fn = kind => notes.map((n, i) => [n, i + 1]).filter(([n]) => n.kind === kind).map(([n, i]) => `<li><span>${i}</span><span>${noteHtml(n.say)}</span></li>`).join('');
  return `<section class="notes"><p class="legend"><b>How each thing is known.</b> ${NOTES_LEGEND}</p>
    <div class="fn">${NOTE_KINDS.filter(([k2]) => notes.some(n => n.kind === k2)).map(([k2, h]) => `<div><h3>${h}</h3><ol>${fn(k2)}</ol></div>`).join('')}
    ${never.length ? `<div class="never"><h3>Never recorded</h3><ul>${[...new Set(never)].map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}</div></section>`;
}

// ---- The original's lines a page renders ------------------------------------------------------------------
// A paragraph of the original once, verbatim, its emphasis kept, with the words the records quote marked.
function verbatim(p, marks, link) {
  return runs(p, marks).map(r => { const t = r.em ? `<em>${esc(r.text)}</em>` : esc(r.text);
    return r.who ? `<mark${link ? ` title="${esc(r.who.map(link).join(', '))}"` : ''}>${t}</mark>` : `<span class="rest">${t}</span>`; }).join('');
}

// ---- The original, line by line ---------------------------------------------------------------------------
// Which of the original's words the composed records hold: every quote any record cites, in any layer on.
export function coverage(c) {
  const by = new Map(), all = [...Object.values(c.R.step), ...Object.values(c.R.dish), ...Object.values(c.R.equipment), ...Object.values(c.R.ingredient)];
  for (const r of all) for (const s of r.said ?? []) if (s.kind === 'written') { if (!by.has(s.ref)) by.set(s.ref, []); by.get(s.ref).push([s.quote, r]); }
  for (const g of c.stages) for (const s of g.said) if (s.kind === 'written') { if (!by.has(s.ref)) by.set(s.ref, []); by.get(s.ref).push([s.quote, { key: g.key, stage: true }]); }
  let words = 0, held = 0;
  for (const p of c.sources.original) { const hit = new Array(p.text.length).fill(false);
    for (const [q] of by.get(p.id) ?? []) for (let i = p.text.indexOf(q); i >= 0; i = p.text.indexOf(q, i + 1)) hit.fill(true, i, i + q.length);
    for (const m of p.text.matchAll(/[\p{L}\p{N}¾]+/gu)) { words++; if (hit[m.index]) held++; } }
  return { by, words, held };
}
function sourcesPage(c) {
  const { R } = c, cov = coverage(c), G = c.sources.original;
  const who = r => r.isStage ? `the ${c.stage[r.key].label.toLowerCase()} stage` : r.dishes ? `${r.dishes.length ? `${name(R, r.dishes.find(d => R.dish[d]?.book) ?? r.dishes[0])}: ` : 'step: '}${r.key.replaceAll('-', ' ')}` : R.dish[r.key] ? name(R, r.key) : r.key;
  // The pages a source shows on: a step's dishes, a dish itself, the dishes an ingredient is in or an appliance is used for.
  const pagesOf = r => r.dishes ? r.dishes.filter(d => R.dish[d]?.book) : R.dish[r.key]?.book ? [r.key] : R.ingredient[r.key] ? Object.values(R.dish).filter(d => d.book && d.contains.concat(d.components).some(x => x.ingredient === r.key)).map(d => d.key)
    : R.equipment[r.key] ? [...new Set(Object.values(R.step).filter(s => s.equipment.includes(r.key) || s.equipment_alt.includes(r.key)).flatMap(s => s.dishes.filter(d => R.dish[d]?.book)))] : [];
  const uses = ref => { if (ref === 'r-step-doc-authors') return [...new Set(c.sources.step_doc.flatMap(d => uses(d.id)))]; const n = new Set(); for (const r of [...Object.values(R.step), ...Object.values(R.dish), ...Object.values(R.equipment), ...Object.values(R.ingredient)]) if (r.said.some(s => s.ref === ref)) pagesOf(r).forEach(d => n.add(d)); return [...n]; };
  const links = ds => ds.length ? ` <span class="on">On ${list(ds.map(d => `<a href="#book/${esc(d)}">${esc(lower(name(R, d)))}</a>`))}.</span>` : ' <span class="on">Not on any page with these layers.</span>';
  return `<div class="book">${tabs(c)}<article class="leaf sources">
    <header class="rhead"><span>Christmas dinner</span><a href="#book">Contents</a><span>Sources</span></header>
    <h1 class="title">The original, line by line</h1>
    <p class="head">The original Google Doc, exactly as written. Every marked word is held by a record in the layers switched on; hover it to see which. ${cov.held === cov.words ? `All ${cov.words} words are held.` : `${cov.held} of ${cov.words} words are held; the dashed ones need a layer that is off.`}</p>
    <div class="lines">${G.map(p => p.kind === 'h' ? `<h2>${verbatim(p, (cov.by.get(p.id) ?? []).map(([q, r]) => [q, who(r)]), x => x)}</h2>` : `<p class="${p.kind}">${verbatim(p, (cov.by.get(p.id) ?? []).map(([q, r]) => [q, who(r)]), x => x)}</p>`).join('')}</div>
    <section class="beyond"><h2>Beyond the original</h2>
      <h3>Told since</h3><ul>${c.sources.told.map(t => `<li>${esc(t.text)} <i>(${esc(t.on)})</i>${links(uses(t.id))}</li>`).join('')}</ul>
      <h3>From the step-by-step doc</h3><ul>${c.sources.step_doc.map(d => `<li>“${esc(d.text)}” <i>(${d.corrected ? 'a correction' : 'not yet confirmed'})</i>${links(uses(d.id))}</li>`).join('')}</ul>
      <h3>Our readings, to confirm</h3><ol class="check">${c.open.map(r => `<li><b>${esc(r.id)}</b> ${esc(r.text)}${links(uses(r.id))}</li>`).join('')}</ol>
      <p class="legend">The same list, with where each is used, is <code>corpus/CHECKLIST.md</code>.</p></section>
    ${colophon(c)}</article></div>`;
}

// The folded corner, top left: turns the page over to the records behind it, and back.
const corner = (k, over) => `<a class="turn${over ? ' back' : ''}" href="#book/${esc(k ?? '')}${over ? '' : '/over'}" aria-label="${over ? 'Turn the page back' : 'Turn the page over: the records behind it'}" title="${over ? 'Turn the page back' : 'Turn over: the records behind this page'}">${over ? '' : '<span class="hint" aria-hidden="true">Turn over for the records</span>'}</a>`;
/** Whether the page is a dish's: drawn by components, not here. */
export const isDish = c => !!(c.leaf && c.R.dish[c.leaf]?.book);
export function book(c) {
  const k = c.leaf;
  if (isDish(c)) throw new Error(`${k} is a dish: its page is view/DishPage.svelte`);
  const h = k === 'sources' ? sourcesPage(c) : k === 'timeline' ? timelinePage(c) : k === 'equipment' ? equipmentPage(c) : k === 'shopping' ? shoppingPage(c) : contents(c);
  return h.replace(/(<article class="leaf[^>]*>)/, `$1${corner(k, false)}`);
}
// What the back of a page shows: a dish page, its dish and its steps in order; any other page, every dish in the book.
export function backOf(c) {
  if (PAGES[c.leaf]) return backOfPage(c, c.leaf);
  const { R } = c, k = c.leaf && R.dish[c.leaf]?.book ? c.leaf : null, at = s => c.stage[s.stage]?.order ?? 0;
  if (!k) return [...Object.values(R.dish).filter(d => d.book).map(d => ['dish', d.key, d.dish_name]), ...Object.values(R.layer).sort((a, b) => a.layer_stack - b.layer_stack).map(l => ['layer', l.key, cap(l.layer_name)]), ...Object.values(R.page ?? {}).map(p => ['page', p.key, p.page_name])];   // the dishes, the layers they come from, then the book's other pages
  const own = Object.values(R.step).filter(s => s.dishes.includes(k)).sort((a, b) => at(a) - at(b)), uniq = xs => [...new Set(xs)];
  return [['dish', k, R.dish[k].dish_name], ...own.map(s => ['step', s.key, cap(s.key.replaceAll('-', ' '))]),
    ...uniq(own.flatMap(s => [...s.equipment, ...s.equipment_alt])).map(q => ['equipment', q, cap(R.equipment[q]?.equipment_name ?? q)]),
    ...uniq(own.flatMap(s => s.uses)).map(i => ['ingredient', i, cap(R.ingredient[i]?.ingredient_name ?? i)])];
}
export function backPage(c, table) {
  const k = c.leaf, title = k === 'sources' ? 'The original, line by line' : PAGES[k] ?? (k && c.R.dish[k]?.book ? c.R.dish[k].dish_name : 'Contents');
  return `<div class="book">${tabs(c)}<article class="leaf over">${corner(k, true)}<header class="rhead"><span>The back of the page</span><a href="#book/${esc(k ?? '')}">Turn back</a><span>${esc(title)}</span></header>
    <p class="legend">The records behind this page, as Alizarin holds them. Down the left, the nodegroups the layers that are on give each record, nested as its ontology groups them, with the term each is known by. Each record, and each link to one, carries its model’s symbol: ${symbol('dish')} a dish, ${symbol('step')} a step, ${symbol('equipment')} a place or tool, ${symbol('ingredient')} an ingredient, ${symbol('layer')} a layer. Across, one column for each layer, from the bottom of the stack, with what that layer holds on its own; a layer whose tab is off is greyed. On the right, what Alizarin resolves from the layers that are on: where two hold the same nodegroup, the upper one wins.</p>
    ${table}</article></div>`;
}

// What every page reads beside the composed records: the stages, the sources and our readings.
export function about(data) {
  const TABS = tabsOf(data);
  return { data, TABS, tab: Object.fromEntries(TABS.map(([k, p, w]) => [k, `${p}: ${w}`])), stage: Object.fromEntries(data.stages.map(s => [s.key, s])), stages: data.stages, sources: data.sources,
    told: Object.fromEntries(data.sources.told.map(t => [t.id, t])), readings: Object.fromEntries(data.readings.map(r => [r.id, { ...r, open: r.confirm && !r.confirmed }])),
    open: data.readings.filter(r => r.confirm && !r.confirmed) };
}
