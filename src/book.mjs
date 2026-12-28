// The recipe book, from the corpus: a contents page, a page per dish, and a page that walks the
// original line by line. Each layer appears as a book convention, and only when it is on. Every value
// on a page carries where it came from (hover it): written in the original, corrected by Phil, told
// since, read by us, worked out, or from a vocabulary. Readings still to confirm get a numbered note.
import { steps, name, list, lower, start, ifNeeded, measure, breaks, known, shopping } from './reason.mjs';
import { PAGES, timelinePage, equipmentPage, shoppingPage, backOfPage, toEntry } from './pages.mjs';
import { symbol } from './back.mjs';
import { esc } from './esc.mjs';
import { sourcesOf } from './records.mjs';

// The tabs: each layer's name and what it knows, in tab order, from corpus/layers.json (as its Layer record holds it).
export const tabsOf = data => [...data.layer_info].sort((a, b) => a.tab - b.tab).map(l => [l.key, l.name, l.knows]);
const HEAT = ['oven', 'hob', 'slow-cooker', 'airfryer', 'microwave'];
const ORDER = ['starter', 'meat', 'potatoes', 'veg', 'sides', 'sauce', 'dessert'];
export const cap = s => s && s[0].toUpperCase() + s.slice(1);
const the = (R, ks) => list(ks.map(k => lower(name(R, k))));
export const page = (R, k) => R.dish[k]?.book ? `<a href="#book/${esc(k)}">${esc(lower(name(R, k)))}</a>` : esc(lower(name(R, k)));
export const L = (ks, html) => `<span data-l="${ks}">${html}</span>`;
export const dur = t => { const m = Math.round(t / 60), h = Math.floor(m / 60); return [h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') || '0 min'; };

// ---- Where things come from ---------------------------------------------------------------------------
const RANK = ['step-doc', 'ours', 'corrected', 'told', 'computed', 'vocab', 'written'];
export const HOW = { written: 'in the original', corrected: 'Phil’s correction, in the step-by-step doc', 'step-doc': 'in the step-by-step doc; who said it isn’t recorded', told: 'told by Phil since', ours: 'our reading', computed: 'worked out', vocab: 'from a vocabulary' };
const VOCAB = { 'vocab:foodon': 'FoodOn', 'vocab:usda': 'USDA FoodData Central', 'vocab:ogs': 'the Open Gastronomy Standard', 'vocab:wikidata': 'Wikidata' };
export function provenance(c) {
  const notes = [], seen = new Map(), R = c.readings;
  const note = (kind, ref, text) => { if (!seen.has(ref)) { notes.push({ kind, ref, text }); seen.set(ref, notes.length); } return `<sup class="r ${kind}">${seen.get(ref)}</sup>`; };
  // One value, wrapped with its sources: a tooltip always, a mark and a note when it goes beyond the words.
  const pv = (rec, field, html, srcs = sourcesOf(rec, field)) => {
    if (!srcs.length) return html;
    const kind = RANK.find(k => srcs.some(s => s.kind === k)), open = srcs.some(s => s.kind === 'ours' && R[s.ref]?.open);
    const title = [...new Map(srcs.map(s => [`${s.ref}|${s.quote}`, s])).values()].map(s => `${cap(HOW[s.kind])}${s.kind === 'vocab' ? ` (${VOCAB[s.ref] ?? s.ref})` : ''}: ${s.kind === 'written' || s.kind === 'corrected' || s.kind === 'step-doc' ? `“${s.quote}”` : s.quote}`).join('\n');
    const sups = [...new Set(srcs.filter(s => ['told', 'corrected', 'step-doc'].includes(s.kind) || s.kind === 'ours' && R[s.ref]?.open).map(s => s.ref))]
      .map(ref => { const s = srcs.find(x => x.ref === ref); return note(s.kind === 'ours' ? 'confirm' : s.kind, ref, s.kind === 'told' ? `${esc(c.told[ref].text)} <i>(${esc(c.told[ref].by)}, ${esc(c.told[ref].on)})</i>` : s.kind === 'ours' ? `${esc(s.quote)} <i>(${esc(ref)})</i>` : `“${esc(s.quote)}” <i>(${s.kind === 'corrected' ? 'Phil’s edit' : 'author not recorded'})</i>`); }).join('<sup class="r">,</sup>');
    return `<span class="pv k-${kind}${open ? ' open' : ''}" title="${esc(title)}" tabindex="0">${html}</span>${sups}`;
  };
  return { pv, notes, note };
}

export function tabs(c) {
  return `<nav class="tabs" aria-label="Layers"><ul>${c.TABS.map(([k, plain, what]) => `<li><button type="button" data-toggle="${k}" aria-pressed="${c.on.has(k)}" aria-label="${plain}: ${what}"><svg viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">${c.marks[k]}</svg></button><span class="tip" aria-hidden="true"><b>${plain}</b> <i>${what}</i></span></li>`).join('')}</ul></nav>`;
}
export function colophon(c) {
  return `<footer class="colo"><p>Every piece of this page comes from one of nine layers: the family’s own lines, the recipe as we wrote it out, and seven more. Switch one off and its piece goes; switch them all off and the page is empty, because underneath there are only the shapes of the records. Hover anything to see where it came from: the original’s own words, Phil’s corrections and what they have told us since, our readings, or what is worked out from them.</p>
    <ul class="bsw">${c.TABS.map(([k, plain, what]) => `<li><button type="button" data-toggle="${k}" aria-pressed="${c.on.has(k)}"><svg viewBox="0 0 28 28" width="20" height="20" aria-hidden="true">${c.marks[k]}</svg><span><span class="nm">${plain}</span> <span class="what">${what}</span></span></button></li>`).join('')}</ul>
    <div class="ctl"><button class="lnk" data-all="1">All on</button><button class="lnk" data-only="original">Only the family’s lines</button><button class="lnk" data-all="">All off</button><a class="lnk" href="#book/sources">The original, line by line</a>${Object.entries(PAGES).map(([k, t]) => `<a class="lnk" href="#book/${k}">${t}</a>`).join('')}</div></footer>`;
}

// ---- Contents -----------------------------------------------------------------------------------------
function contents(c) {
  const { R, on, data } = c, ds = Object.values(R.dish).filter(d => d.book);
  const group = d => on.has('ogs') && d.course ? data.vocab[d.course].label.replaceAll('_', ' ') : d.family ?? 'the dishes';
  const groups = [...new Set(ds.sort((a, b) => ORDER.indexOf(a.family) - ORDER.indexOf(b.family)).map(group))];
  const row = d => { const s = start(R, d.key); return `<li><a href="#book/${esc(d.key)}">${esc(d.dish_name)}</a><span class="dots"></span><span class="pg">${s ? esc(c.stage[s.stage].label) : 'no steps of its own'}${on.has('time') && s?.at ? L('time', `, ${c.clock(s.at.ticks)}`) : ''}</span>${d.optional ? '<small> if wanted</small>' : ''}</li>`; };
  const cov = coverage(c);
  if (!ds.length) return `<div class="book">${tabs(c)}<article class="leaf contents"><header class="rhead"><span>Christmas dinner</span><span>Contents</span></header><h1 class="title">The dinner</h1><p class="head">Nothing here: no layer that is on has the dishes. Switch on what the family wrote, what a recipe site knows, what a dietitian knows or what a menu knows to fill the book.</p>${colophon(c)}</article></div>`;
  return `<div class="book">${tabs(c)}<article class="leaf contents">
    <header class="rhead"><span>Christmas dinner</span><span>${on.has('ogs') ? L('ogs', 'Courses') : 'Contents'}</span></header>
    <h1 class="title">The dinner</h1>
    <p class="head">${ds.length} dishes, each on its own page${on.has('original') ? ', in the family’s words' : on.has('recipe') ? ', as the recipe writes them out' : on.has('plan') ? ', as the planner breaks them down' : ''}. ${on.has('time') ? L('time', `Times are counted back from serving, shown here for dinner at ${esc(c.serving)} (an example: the recipe fixes no time).`) : 'Switch on the clock to count the times back from serving.'}</p>
    <div class="toc">${groups.map(g => `<section><h2>${esc(cap(g))}</h2><ol>${ds.filter(d => group(d) === g).map(row).join('')}</ol></section>`).join('')}${more(c)}</div>
    <p class="cov"><a href="#book/sources">The original, line by line</a>: ${cov.held} of its ${cov.words} words are held by the records these layers give${cov.held < cov.words ? '; switch layers on to hold the rest' : ''}. ${c.open.length} readings of ours are still to confirm.</p>
    ${colophon(c)}</article></div>`;
}

// The book's other pages, and what each holds with these layers.
function more(c) {
  const { R, on } = c, first = steps(R).filter(s => c.stage[s.stage]).sort((a, b) => c.stage[a.stage].order - c.stage[b.stage].order)[0], n = Object.keys(R.equipment).length;
  const what = { timeline: first ? `from ${lower(c.stage[first.stage].label)}` : 'needs the steps', equipment: n ? `${n} things` : 'needs the kitchen', shopping: on.has('food') ? `${shopping(R).filter(i => i.dishes.some(d => R.dish[d])).length} to buy` : 'needs a dietitian' };
  return `<section class="also"><h2>Also in this book</h2><ol>${Object.entries(PAGES).map(([k, t]) => `<li><a href="#book/${k}">${t}</a><span class="dots"></span><span class="pg">${esc(what[k])}</span></li>`).join('')}</ol></section>`;
}

// ---- The flavour wheel ----------------------------------------------------------------------------------
const KNOWN = [['sweet', 'sweet'], ['salty', 'salty'], ['fat', 'fat'], ['alcohol_heat', 'alcohol']], UNKNOWN = ['sour', 'bitter', 'umami', 'aroma'];
function wheel(c, rec) {
  const rows = rec.components.filter(x => x.taste_source), none = rec.components.filter(x => !x.taste_source).map(x => x.ingredient);
  if (!rows.length) return `<section class="wheel" data-l="ogs"><h2>What is in each ingredient</h2><p class="fig">${none.length ? `No figures: nothing in USDA is close enough to the ${esc(list(none))}.` : `No wheel: the ${esc(lower(rec.dish_name))} lists no ingredients of its own${rec.derived_from.length ? ', only what it is made from' : ''}.`}</p></section>`;
  const cx = 135, cy = 112, r = 88, ang = i => Math.PI + (i + .5) * Math.PI / 4, P = (i, v) => [cx + r * v / 10 * Math.cos(ang(i)), cy + r * v / 10 * Math.sin(ang(i))], f = n => n.toFixed(1);
  const anchor = a => Math.cos(a) < -.3 ? 'end' : Math.cos(a) > .3 ? 'start' : 'middle';
  let s = `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#d7ccb8" stroke-width="1.2"/></pattern></defs>`
    + `<path d="M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy} Z" fill="url(#hatch)"/><path class="spoke u" d="M${cx - r} ${cy} A${r} ${r} 0 0 0 ${cx + r} ${cy}" fill="none"/>`
    + [2.5, 5, 7.5, 10].map(v => `<path class="ring" d="M${cx - r * v / 10} ${cy} A${r * v / 10} ${r * v / 10} 0 0 1 ${cx + r * v / 10} ${cy}"/>`).join('')
    + `<line class="spoke" x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}"/>`
    + KNOWN.map(([, t], i) => { const [x, y] = P(i, 10), [lx, ly] = P(i, 11.9); return `<line class="spoke" x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}"/><text class="ax" x="${f(lx)}" y="${f(ly + 4)}" text-anchor="${anchor(ang(i))}">${t}</text>`; }).join('')
    + UNKNOWN.map((t, j) => { const a = (3 - j + .5) * Math.PI / 4, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); return `<line class="spoke u" x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}"/><text class="ax u" x="${f(cx + (r + 11) * Math.cos(a))}" y="${f(cy + (r + 11) * Math.sin(a) + 6)}" text-anchor="${anchor(a)}">${t} ?</text>`; }).join('')
    + `<text class="unk" x="${cx}" y="${cy + 32}" text-anchor="middle">no open figures</text><text class="unk" x="${cx}" y="${cy + 45}" text-anchor="middle">for this half</text>`
    + rows.map(x => { const pts = KNOWN.map(([k], i) => P(i, x[k] ?? 0)); return `<g data-ing="${esc(x.ingredient)}"><path class="ln" d="M${pts.map(p => p.map(f).join(' ')).join(' L')}"/>${pts.map((p, i) => `<circle class="pt" cx="${f(p[0])}" cy="${f(p[1])}" r="2.1"/><text class="val" x="${f(p[0] + 8 * Math.cos(ang(i)))}" y="${f(p[1] + 8 * Math.sin(ang(i)) + 3.5)}" text-anchor="${Math.cos(ang(i)) < 0 ? 'end' : 'start'}">${x[KNOWN[i][0]] ?? 0}</text>`).join('')}</g>`; }).join('');
  const near = rows.filter(x => x.near).map(x => `the ${esc(x.ingredient)} is matched to ${esc(lower(x.near))}`);
  return `<section class="wheel" data-l="ogs"><h2>What is in each ingredient</h2><svg viewBox="0 0 270 225" role="img" aria-label="Sweet, salty, fat and alcohol for each ingredient; sour, bitter, umami and aroma unknown">${s}</svg>
    <table class="wt"><thead><tr><th>per 100 g, 0–10</th>${KNOWN.map(([, t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr class="r" data-ing="${esc(x.ingredient)}" tabindex="0" title="${esc(`USDA FoodData Central ${x.taste_source}: ${x.per_100g}`)}"><td>${esc(x.ingredient)}</td>${KNOWN.map(([k]) => `<td>${x[k] ?? 0}</td>`).join('')}</tr>`).join('')}${none.map(n => `<tr class="nf"><td>${esc(n)}</td><td colspan="4">no figures</td></tr>`).join('')}</tbody></table>
    <p class="fig"><b>Composition, not taste.</b> Each line is one ingredient on its own: USDA’s figures per 100 g, ranked against every food USDA lists, so a 9 for salty means more sodium than nine in ten of them. Nothing weighs them by how much goes in, so they are not added up into a shape for the dish.</p>
    <p class="fig">A 0 is a measurement. Nothing open measures sourness, bitterness, umami or aroma, so that half is blank, not zero.${near.length ? ` Close, not the same: ${list(near)}.` : ''}</p></section>`;
}

// The notes at the foot of a page: the numbered marks its values carry, by kind, and what was never recorded.
export function notesSection(notes, never = []) {
  const fn = kind => notes.map((n, i) => [n, i + 1]).filter(([n]) => n.kind === kind).map(([n, i]) => `<li><span>${i}</span><span>${n.text}</span></li>`).join('');
  return `<section class="notes"><p class="legend"><b>How each thing is known.</b> Hover anything for its source. With the recipe layer on, the steps are written out in our words; with it off, they are the original’s own lines, quoted; with both off, they are the planner’s breakdown into actions. A numbered note is a remark from the recipe, Phil’s correction or what they have told us since, a line from the step-by-step doc, or a reading of ours still to confirm. What was never recorded is listed.</p>
    <div class="fn">${[['confirm', 'Our readings, to confirm'], ['step-doc', 'From the step-by-step doc'], ['corrected', 'Phil’s corrections'], ['told', 'Told, not written'], ['page', 'From the recipe']].filter(([k2]) => notes.some(n => n.kind === k2)).map(([k2, h]) => `<div><h3>${h}</h3><ol>${fn(k2)}</ol></div>`).join('')}
    ${never.length ? `<div class="never"><h3>Never recorded</h3><ul>${[...new Set(never)].map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''}</div></section>`;
}

// ---- The original's lines a page renders ------------------------------------------------------------------
// Each paragraph of the original once, verbatim, its emphasis kept, with the words these steps render marked.
function verbatim(c, p, marks, link) {
  const hit = new Array(p.text.length).fill(null);
  for (const [q, who] of marks) for (let i = p.text.indexOf(q); i >= 0; i = p.text.indexOf(q, i + 1)) for (let j = i; j < i + q.length; j++) (hit[j] ??= new Set()).add(who);
  const it = new Array(p.text.length).fill(false); for (const e of p.italic ?? []) it.fill(true, e.at, e.at + e.text.length);
  let h = '', i = 0;
  while (i < p.text.length) {
    let j = i; const key = x => `${[...(hit[x] ?? [])].sort().join(',')}|${it[x]}`; while (j < p.text.length && key(j) === key(i)) j++;
    let t = esc(p.text.slice(i, j)); if (it[i]) t = `<em>${t}</em>`;
    h += hit[i] ? `<mark${link ? ` title="${esc([...hit[i]].map(link).join(', '))}"` : ''}>${t}</mark>` : `<span class="rest">${t}</span>`; i = j;
  }
  return h;
}
function original(c, own) {
  const quotes = own.flatMap(s => s.original.map(o => [{ ref: o.original_ref, quote: o.original_text }, s]));
  const G = c.sources.original, by = new Map();
  for (const [x, s] of quotes) { if (!by.has(x.ref)) by.set(x.ref, []); by.get(x.ref).push([x.quote, s.key]); }
  const paras = G.filter(p => by.has(p.id)), doc = c.sources.step_doc.filter(d => by.has(d.id));
  if (!paras.length && !doc.length) return '';
  const head = p => p.section ? G.find(h => h.id === p.section).text : '';
  return `<section class="orig"><h2>In the original</h2><p class="legend">The family’s own lines, exactly as written. The marked words are this page’s; the rest belongs to other dishes.</p>
    ${paras.map(p => `<blockquote><cite>${esc(head(p))}</cite>${verbatim(c, p, by.get(p.id))}</blockquote>`).join('')}
    ${doc.length ? `<p class="legend">And from the step-by-step doc:</p>${doc.map(d => `<blockquote class="doc"><cite>${d.by ? `${esc(d.by)}’s edit` : 'author not recorded'}</cite><mark>${esc(d.text)}</mark></blockquote>`).join('')}` : ''}</section>`;
}

// ---- A dish's page -----------------------------------------------------------------------------------
function dishPage(c, k) {
  const { R, on, data } = c, V = data.vocab, rec = R.dish[k], own = steps(R).filter(s => s.dishes.includes(k)).sort((a, b) => c.stage[a.stage].order - c.stage[b.stage].order);
  const no = new Map(own.map((s, i) => [s.key, i + 1])), never = [];
  const { pv, notes, note } = provenance(c);
  const course = on.has('ogs') && rec.course ? L('ogs', pv(rec, 'course', esc(cap(V[rec.course].label.replaceAll('_', ' '))))) : '';
  const worked = { field: 'diet', kind: 'computed', ref: 'rule:diet', quote: 'From the OGS categories of what is in it, and what it is made from, by OGS’s own diet rules.' };
  const mark = (w, yes, no2, unknown) => { const b = breaks(R, on, V, w).get(k); return b ? no2(b) : known(R, k) ? yes : unknown; };
  const diet = on.has('ogs') ? [mark('vegetarian', 'Vegetarian, by OGS’s rules', b => `Not vegetarian${b.how === 'own' ? `: the ${esc(b.via.ingredient)}` : b.how === 'made' ? `, through the ${esc(lower(name(R, b.via)))}` : `: it shares a dish with the ${esc(lower(name(R, b.via)))}`}`, 'Vegetarian? Not known'),
    mark('alcohol_free', 'No alcohol listed', b => `Alcohol${b.how === 'own' ? `: the ${esc(b.via.ingredient)}` : ` through the ${esc(lower(name(R, b.via)))}`}`, null)].filter(Boolean).map(d => pv(null, null, d, [worked])) : [];
  // Headnote: the dish's own note, then (with PROV-O) what it is made of and where it goes.
  const made = rec.derived_from.filter(x => R.dish[x]), goes = Object.values(R.dish).filter(d => d.derived_from.includes(k)).map(d => d.key);
  const flowLine = !on.has('flow') ? '' : [made.length && pv(rec, 'derived_from', `Made from the ${made.map(x => page(R, x)).join(made.length > 2 ? ', ' : ' and ')}.`),
    ...goes.map(g => R.dish[g].book ? pv(R.dish[g], 'derived_from', `It goes into the ${page(R, g)}.`) : pv(R.dish[g], 'derived_from', `Its ${page(R, g)} go${/s$/.test(name(R, g)) ? '' : 'es'} into the ${list(Object.values(R.dish).filter(d => d.derived_from.includes(g)).map(d => page(R, d.key)))}.`))].filter(Boolean).join(' ');
  const head = [rec.note && L('recipe', pv(rec, 'note', esc(rec.note))), rec.alternative_to?.length && L('recipe', pv(rec, 'alternative_to', `An alternative to the ${page(R, rec.alternative_to[0])}.`)), flowLine && L('flow', flowLine)].filter(Boolean).join(' ');
  // When: the stages are the base records'; clock times come with OWL-Time.
  const st = s => { const g = c.stage[s.stage]; return pv(null, null, `${esc(lower(g.label))}${g.day ? ` <span class="day">(${esc(g.day)})</span>` : ''}`, [...sourcesOf(s, 'stage'), ...g.said.map(x => ({ ...x }))]); };
  const first = start(R, k), last = own.at(-1);
  const when = own.length ? [['Begin', `${st(first)}${on.has('time') && first.at ? L('time', `, ${pv(first, 'at', c.clock(first.at.ticks))}`) : ''}`],
    ...(last !== first ? [['Last step', `${st(last)}${on.has('time') && last.at ? L('time', `, ${pv(last, 'at', c.clock(last.at.ticks))}`) : ''}`]] : []),
    ...(on.has('time') ? [['Serve', L('time', `${esc(c.serving)}, an example`)]] : [])] : [];
  // You will need: the places (base), the vessels (kit).
  const places = [...new Set(own.flatMap(s => [s.equipment[0], ...s.equipment_alt]))].filter(Boolean);
  const need = places.map(q => { const ss = own.filter(s => s.equipment[0] === q), alt = own.find(s => s.equipment_alt.includes(q));
    const to = html => toEntry('equipment', q, html, 'On the equipment page');
    return alt && !ss.length ? pv(alt, 'equipment_alt', `or the ${to(esc(R.equipment[q].called ?? R.equipment[q].equipment_name.toLowerCase()))}`) : pv(null, null, to(esc(R.equipment[q].equipment_name.toLowerCase())), ss.flatMap(s => sourcesOf(s, 'equipment'))); });
  const vessels = on.has('kit') ? own.filter(s => s.vessel).map(s => L('kit', pv(s, 'vessel', esc(s.vessel)))) : [];
  // Ingredients: amounts (QUDT) by step, and what each is (FoodOn) on hover.
  const cls = i => rec.contains.find(x => x.ingredient === i), ingRec = i => R.ingredient[i];
  const onList = new Set(on.has('food') ? shopping(R).flatMap(x => [...x.names]) : []);   // what the shopping list has, to link to
  const ing = i => { const x = on.has('food') && cls(i), words = `${x?.brand ? `${esc(x.brand)} ` : ''}${x?.state ? `${esc(x.state)} ` : ''}${esc(i)}`, label = onList.has(i) ? toEntry('shopping', i, words, 'On the shopping list') : words;
    if (!x?.food_class) return x ? pv(ingRec(i), 'brand', label) : esc(i);
    const srcs = [...sourcesOf(ingRec(i), 'food_class'), ...sourcesOf(ingRec(i), 'brand'), ...sourcesOf(ingRec(i), 'state'), { field: 'food_class', kind: 'vocab', ref: 'vocab:foodon', quote: `${x.food_label} (${x.food_class})` }];
    return `<span class="ing" data-l="food">${pv(null, null, label, srcs)}</span>${x.parts ? `<small class="parts">${pv(ingRec(i), 'parts', esc(x.parts))}</small>` : ''}`; };
  const groups = on.has('qty') ? own.filter(s => s.amounts.length).map(s => [s, s.amounts]) : [];
  const listed = new Set(groups.flatMap(([, as]) => as.map(a => a.of_what)));
  const rest = on.has('food') ? rec.contains.map(x => x.ingredient).filter(i => !listed.has(i)) : [];
  if (on.has('qty') && on.has('food')) for (const i of rest) never.push(`How much ${esc(i)}.`);
  const ings = groups.length || rest.length ? `<section><h2>Ingredients</h2><ul class="ings">${groups.map(([s, as]) => `${groups.length > 1 || rest.length ? `<li class="grp">${on.has('plan') ? L('plan', `For step ${no.get(s.key)}`) : `For ${esc(lower(c.stage[s.stage].label))}`}</li>` : ''}${as.map(a => `<li class="i" data-l="qty"><span>${ing(a.of_what)}</span><span class="bamt">${pv(s, `amount of ${a.of_what}`, esc(measure(a)))}</span></li>`).join('')}`).join('')}${rest.length ? `${groups.length ? `<li class="grp">${on.has('qty') ? 'No amount given' : 'In it'}</li>` : ''}${rest.map(i => `<li class="i" data-l="food"><span>${ing(i)}</span><span class="bamt">${on.has('qty') ? '<i class="none">not given</i>' : ''}</span></li>`).join('')}` : ''}</ul></section>` : '';
  // Method: the family's words, with the layers' furniture in the margin.
  const method = own.map(s => {
    const after = on.has('plan') ? s.preceded_by.map(p => no.has(p) ? `step ${no.get(p)}` : `<a href="#book/${esc(R.step[p].dishes.find(d => R.dish[d]?.book) ?? '')}">${esc(p.replaceAll('-', ' '))}</a>`) : [];
    const heat = HEAT.includes(s.equipment[0]);
    if (on.has('time') && heat && !s.duration && !s.at && !s.took) never.push(`How long step ${no.get(s.key)} takes.`);
    const guide = on.has('time') && s.guide_per_lb ? (() => { const lb = +(s.took_for?.match(/(\d+(?:\.\d+)?)\s*lb/)?.[1] ?? NaN), by = lb * s.guide_per_lb.ticks + (s.guide_over?.ticks ?? 0);
      return L('time', `<span class="guide">${pv(s, 'guide_per_lb', `The bag’s guide: ${dur(s.guide_per_lb.ticks)} a pound and ${dur(s.guide_over.ticks)} over.`)} ${s.took ? pv(s, 'took', `This year ${esc(s.took_for.replace(/, this year$/, ''))} took ${dur(s.took.ticks)}`) : ''}${lb ? pv(null, null, `; by the guide it would have taken ${dur(by)}`, [{ field: 'guide', kind: 'computed', ref: 'rule:guide', quote: `${lb} lb × ${dur(s.guide_per_lb.ticks)} + ${dur(s.guide_over.ticks)}` }]) : ''}.</span>`); })() : '';
    const eq = q => toEntry('equipment', q, esc(R.equipment[q].equipment_name.toLowerCase()), 'On the equipment page');
    const margin = [`<span class="stage">${pv(s, 'stage', toEntry('timeline', s.key, esc(c.stage[s.stage].label), 'On the timeline'))}</span>`, s.optional && pv(s, 'optional', esc(ifNeeded(R, s))),
      [s.equipment[0] && L('recipe', `${pv(s, 'equipment', eq(s.equipment[0]))}${s.equipment_alt.length ? pv(s, 'equipment_alt', ` or ${toEntry('equipment', s.equipment_alt[0], esc(R.equipment[s.equipment_alt[0]].called ?? R.equipment[s.equipment_alt[0]].equipment_name.toLowerCase()))}`) : ''}`), on.has('kit') && s.setting && L('kit', pv(s, 'setting', esc(s.setting)))].filter(Boolean).join(', '),
      on.has('kit') && s.vessel && L('kit', pv(s, 'vessel', esc(s.vessel))),
      on.has('time') && s.at && L('time', pv(s, 'at', `${c.clock(s.at.ticks)}${s.at_latest ? `–${c.clock(s.at_latest.ticks)}` : ''}`)),
      on.has('time') && s.duration && L('time', pv(s, 'duration', esc(s.shown.duration))),
      on.has('time') && s.soaks && L('time', pv(s, 'soaks', `left ${esc(s.soaks)}`)),
      on.has('kit') && s.holds_until && L('kit', pv(s, 'holds_until', `stays in until ${s.holds_until === 'serve' ? 'serving' : esc(s.holds_until)}`)),
      s.dishes.length > 1 && `with the ${the(R, s.dishes.filter(x => x !== k))}`].filter(Boolean);
    return `<li class="bstep${on.has('plan') ? '' : ' unnumbered'}" id="step-${esc(s.key)}"><div class="margin">${margin.map(m => `<span>${m}</span>`).join('')}</div>${on.has('plan') ? `<span class="no" data-l="plan">${pv(s, 'preceded_by', String(no.get(s.key)))}</span>` : ''}
      <p class="txt">${s.parts.length ? L('recipe', pv(s, 'instruction', c.text(s))) : c.text(s)}${s.note ? L('recipe', note('page', `note-${s.key}`, pv(s, 'note', esc(s.note)))) : ''}${guide}${after.length ? L('plan', `<span class="after">After ${list(after)}.</span>`) : ''}</p></li>`;
  }).join('');
  if (on.has('time')) never.push('When dinner is: the recipe fixes no serving time.');
  const body = `<div class="body"><div class="side">${places.length || vessels.length ? `<section><h2>You will need</h2><p class="need">${places.length ? L('recipe', need.join(', ')) : ''}${places.length && vessels.length ? '; ' : ''}${vessels.join(', ')}</p></section>` : ''}${ings}${on.has('ogs') ? wheel(c, rec) : ''}</div>
      <div class="method"><h2>Method</h2>${own.length ? `<ol class="steps">${method}</ol>` : steps(R).some(s => s.dishes.length) ? `<p>No steps of its own${made.length && on.has('flow') ? `: it is put together from the ${made.map(x => page(R, x)).join(', ')}` : ''}.</p>` : '<p>Which steps belong to this dish is in what the family wrote, what a recipe site knows and what the planner knows; switch one on.</p>'}</div></div>`;
  const footnotes = notesSection(notes, never);
  return `<div class="book">${tabs(c)}<article class="leaf" aria-label="${esc(rec.dish_name)}">
    <header class="rhead"><span>${rec.family ? L('recipe', pv(rec, 'family', esc(cap(rec.family)))) : ''}</span><a href="#book">Contents</a><span>${course}</span></header>
    <div class="btop"><div class="diet">${diet.map(d => L('ogs', `<span>${d}</span>`)).join('')}</div><h1 class="title">${pv(rec, 'dish_name', esc(rec.dish_name))}</h1>
      ${head ? `<p class="head">${head}</p>` : ''}${when.length ? `<dl class="when">${when.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</div>
    ${body}${footnotes}${original(c, own)}${colophon(c)}</article></div>`;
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
    <p class="head">The family’s Google Doc, exactly as written. Every marked word is held by a record in the layers switched on; hover it to see which. ${cov.held === cov.words ? `All ${cov.words} words are held.` : `${cov.held} of ${cov.words} words are held; the dashed ones need a layer that is off.`}</p>
    <div class="lines">${G.map(p => p.kind === 'h' ? `<h2>${verbatim(c, p, (cov.by.get(p.id) ?? []).map(([q, r]) => [q, who(r)]), x => x)}</h2>` : `<p class="${p.kind}">${verbatim(c, p, (cov.by.get(p.id) ?? []).map(([q, r]) => [q, who(r)]), x => x)}</p>`).join('')}</div>
    <section class="beyond"><h2>Beyond the original</h2>
      <h3>Told by Phil since</h3><ul>${c.sources.told.map(t => `<li>${esc(t.text)} <i>(${esc(t.on)})</i>${links(uses(t.id))}</li>`).join('')}</ul>
      <h3>From the step-by-step doc</h3><ul>${c.sources.step_doc.map(d => `<li>“${esc(d.text)}” <i>(${d.by ? `${esc(d.by)}’s edit` : 'author not recorded: to confirm'})</i>${links(uses(d.id))}</li>`).join('')}</ul>
      <h3>Our readings, to confirm</h3><ol class="check">${c.open.map(r => `<li><b>${esc(r.id)}</b> ${esc(r.text)}${links(uses(r.id))}</li>`).join('')}</ol>
      <p class="legend">The same list, with where each is used, is <code>corpus/CHECKLIST.md</code>.</p></section>
    ${colophon(c)}</article></div>`;
}

// The folded corner, top left: turns the page over to the records behind it, and back.
const corner = (k, over) => `<a class="turn${over ? ' back' : ''}" href="#book/${esc(k ?? '')}${over ? '' : '/over'}" aria-label="${over ? 'Turn the page back' : 'Turn the page over: the records behind it'}" title="${over ? 'Turn the page back' : 'Turn over: the records behind this page'}">${over ? '' : '<span class="hint" aria-hidden="true">Turn over for the records</span>'}</a>`;
export function book(c) {
  const k = c.leaf, h = k === 'sources' ? sourcesPage(c) : k === 'timeline' ? timelinePage(c) : k === 'equipment' ? equipmentPage(c) : k === 'shopping' ? shoppingPage(c) : k && c.R.dish[k]?.book ? dishPage(c, k) : contents(c);
  return h.replace(/(<article class="leaf[^>]*>)/, `$1${corner(k, false)}`);
}
// What the back of a page shows: a dish page, its dish and its steps in order; any other page, every dish in the book.
export function backOf(c) {
  if (PAGES[c.leaf]) return backOfPage(c, c.leaf);
  const { R } = c, k = c.leaf && R.dish[c.leaf]?.book ? c.leaf : null, at = s => c.stage[s.stage]?.order ?? 0;
  if (!k) return [...Object.values(R.dish).filter(d => d.book).map(d => ['dish', d.key, d.dish_name]), ...Object.values(R.layer).sort((a, b) => a.layer_stack - b.layer_stack).map(l => ['layer', l.key, cap(l.layer_name)])];   // the dishes, then the layers they come from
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
