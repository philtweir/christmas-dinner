// The book's other pages: the equipment, the shopping list and the timeline of the whole meal. Like the dish
// pages, each draws only on the layers that are on, says which layer gave each piece, and says where every value
// came from (hover it). Each page is drawn from the composed records alone.
import { steps, name, list, lower, shopping, unlisted, ifNeeded } from './reason.mjs';
import { esc } from './esc.mjs';
import { tabs, colophon, provenance, notesSection, L, page, cap, dur } from './book.mjs';
import { servingField } from './clock.mjs';
import { fileOf, drawnFrom } from './art.mjs';
import { sourcesOf } from './records.mjs';

export const PAGES = { timeline: 'The timeline', equipment: 'Equipment', shopping: 'The shopping list' };
// Each page's entries can be linked to: #book/<page>/<slug> goes to the element with id <ANCHOR>-<slug>.
export const ANCHOR = { timeline: 'tl', equipment: 'kit', shopping: 'buy' };
export const slug = k => String(k).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const id = (pg, k) => `${ANCHOR[pg]}-${slug(k)}`;
export const href = (pg, k) => `#book/${pg}/${slug(k)}`;
// A link to an entry on another page: an appliance, an ingredient on the list, a step on the timeline.
export const toEntry = (pg, k, html, title) => `<a class="xref" href="${href(pg, k)}"${title ? ` title="${esc(title)}"` : ''}>${html}</a>`;
const stepName = s => cap(s.key.replaceAll('-', ' '));
// Each page draws on its Page record (the pages layer): its words, its picture, and the records it goes through,
// which are all it loops over. Without the layer there is no page, and nothing links to one.
const listed = (R, pg, model) => new Set((R.page?.[pg]?.page_items ?? []).filter(x => x.startsWith(`${model}/`)).map(x => x.slice(model.length + 1)));
/** Whether a page goes through a record, so has an entry for it to link to. */
export const onPage = (R, pg, model, k) => !!R.page?.[pg]?.page_items.includes(`${model}/${k}`);
// The records, with only the steps the page goes through.
const within = (R, pg) => { const ss = listed(R, pg, 'step'); return { ...R, step: Object.fromEntries(Object.entries(R.step).filter(([k]) => ss.has(k))) }; };
/** The shopping list's lines: each thing to buy the page goes through, from the steps it goes through. */
export const toBuy = R => { const is = listed(R, 'shopping', 'ingredient'); return shopping(within(R, 'shopping')).filter(i => [...i.names].some(n => is.has(n))); };
const NO_PAGE = 'Nothing here: what this page goes through is in what the book’s pages hold; switch it on.';
// A page's words, from its record: its linked text, each link to the record it names.
const words = (c, p, pv) => L('pages', pv(p, 'page_text', p.page_text.map(x => typeof x === 'string' ? esc(x) : x.link.startsWith('dish/') ? page(c.R, x.link.slice(5)) : esc(x.title)).join('')));
// Its picture, as a dish page's: the engraving and its credit, with where it came from.
// Its credit goes at the foot of the page, with the rest of what the page says of where it comes from.
const plate = (c, p, pv) => { const i = p?.image?.[0]; return i ? [`<figure class="plate" data-l="pages"><img src="${esc(fileOf(c.art, i.url))}" alt="${esc(i.alt)}" width="1500" height="500" decoding="async"></figure>`, i.credit, pv(p, 'image', esc(drawnFrom(sourcesOf(p, 'image'))))] : []; };
const dishOf = (R, s) => s.dishes.find(d => R.dish[d]?.book) ?? s.dishes[0];
const inOrder = (c, ss) => ss.filter(s => c.stage[s.stage]).sort((a, b) => c.stage[a.stage].order - c.stage[b.stage].order || (a.at?.ticks ?? 0) - (b.at?.ticks ?? 0));
const leaf = (c, cls, run, title, lede, body = '', notes = [], [pic = '', credit, from] = []) => `<div class="book">${tabs(c)}<article class="leaf ${cls}" aria-label="${esc(title)}">
  <header class="rhead"><span>Christmas dinner</span><a href="#book">Contents</a><span>${run}</span></header>${pic}
  <h1 class="title">${esc(title)}</h1><p class="head">${lede}</p>${body}${notes?.length ? notesSection(notes) : ''}${colophon(c, credit, from)}</article></div>`;
const computed = (ref, quote) => [{ field: ref, kind: 'computed', ref: `rule:${ref}`, quote }];

// ---- The timeline: the whole meal, day by day, and the last hour as a chart ----------------------------------
// The last hour: one lane an appliance (or a dish, without the recipe), each step from when it starts; a solid bar
// for its window, a pale one while it stays in until serving, a dot when it is a moment.
function lastHour(c, ss) {
  const { R, on } = c, timed = ss.filter(s => s.at && s.at.ticks < 0 && s.at.ticks >= -3 * 3600);
  if (!timed.length) return '';
  const lo = Math.floor((Math.min(...timed.map(s => s.at.ticks)) - 300) / 300) * 300, W = 680, left = 104, right = 46, x = t => left + (t - lo) / -lo * (W - left - right);
  const lane = s => on.has('recipe') && s.equipment[0] ? R.equipment[s.equipment[0]].equipment_name : name(R, dishOf(R, s));
  const lanes = [...new Set(timed.map(lane))], rows = [], ends = new Map();
  for (const s of timed) {   // within a lane, a row each, so no two labels overlap
    const l = lane(s), x0 = x(s.at.ticks), label = name(R, dishOf(R, s)), free = (ends.get(l) ?? []).findIndex(e => e < x0 - 4), at = free < 0 ? (ends.get(l) ?? []).length : free;
    const row = ends.get(l) ?? []; row[at] = x0 + 12 + label.length * 6.2; ends.set(l, row); rows.push({ s, l, at, label });
  }
  let y = 34; const top = {}; for (const l of lanes) { top[l] = y; y += Math.max(1, ends.get(l).length) * 19 + 12; }
  const ticks = []; for (let t = lo; t <= 0; t += 300) ticks.push(t);
  const svg = `<svg viewBox="0 0 ${W} ${y + 4}" role="img" aria-label="The last ${dur(-lo)} before serving: when each appliance is in use">
    ${ticks.map(t => `<line class="tk${t % 900 ? '' : ' q'}" x1="${x(t).toFixed(1)}" y1="22" x2="${x(t).toFixed(1)}" y2="${y - 6}"/>${t % 900 ? '' : `<text class="tl" x="${x(t).toFixed(1)}" y="14" text-anchor="middle">${t ? c.clock(t) : ''}</text>`}`).join('')}
    <line class="srv" x1="${x(0)}" y1="18" x2="${x(0)}" y2="${y - 6}"/><text class="tl srv" x="${x(0) - 4}" y="14" text-anchor="end">serve ${esc(c.serving)}</text>
    ${lanes.map(l => `<text class="ln" x="0" y="${top[l] + 12}">${esc(l.toLowerCase())}</text><line class="lane" x1="${left}" y1="${top[l] - 6}" x2="${x(0)}" y2="${top[l] - 6}"/>`).join('')}
    ${rows.map(({ s, l, at, label }) => { const yy = top[l] + at * 19 + 8, x0 = x(s.at.ticks), x1 = s.at_latest ? x(s.at_latest.ticks) : s.duration ? x(s.at.ticks + s.duration.ticks) : x0, d = dishOf(R, s);
      return `<a href="#book/${esc(d)}"><title>${esc(`${stepName(s)}: ${c.stage[s.stage].label}, ${c.clock(s.at.ticks)}${s.at_latest ? `–${c.clock(s.at_latest.ticks)}` : ''}${s.holds_until === 'serve' ? ', then stays in until serving' : ''}`)}</title>
        ${s.holds_until === 'serve' ? `<line class="hold" x1="${x1.toFixed(1)}" y1="${yy}" x2="${x(0).toFixed(1)}" y2="${yy}"/>` : ''}${x1 > x0 ? `<line class="win" x1="${x0.toFixed(1)}" y1="${yy}" x2="${x1.toFixed(1)}" y2="${yy}"/>` : ''}<circle class="pt" cx="${x0.toFixed(1)}" cy="${yy}" r="3.6"/>
        <text class="lb" x="${(x0 + 7).toFixed(1)}" y="${yy - 5}">${esc(lower(label))}</text></a>`; }).join('')}</svg>`;
  return `<section class="hour" data-l="time${on.has('recipe') ? ' recipe' : ''}"><h2>The last ${esc(dur(-lo))}</h2><div class="scroll">${svg}</div>
    <p class="legend">Clock times count back from serving at ${servingField(c.serving)}, which you can change. A dot is when a step starts; a solid line, the window it may start in; a pale line, while it stays in until serving.${on.has('recipe') ? '' : ' Switch on what a recipe site knows to see it by appliance.'}</p></section>`;
}
export function timelinePage(c) {
  const { R, on } = c, { pv, notes, note } = provenance(c), P = R.page?.timeline;
  if (!P) return leaf(c, 'timeline', 'The timeline', 'The timeline', NO_PAGE);
  const all = inOrder(c, steps(within(R, 'timeline'))), lede = words(c, P, pv), pic = plate(c, P, pv);
  if (!all.length) return leaf(c, 'timeline', 'The timeline', 'The timeline', 'Nothing here yet: when each step happens is in what the original says, what a recipe site knows and what the planner knows; switch one on.', '', [], pic);
  const days = [...new Set(all.map(s => c.stage[s.stage].day))];
  const event = s => { const d = dishOf(R, s), q = s.equipment[0], qn = q && esc(R.equipment[q].equipment_name.toLowerCase());
    const where = [on.has('recipe') && q && L('recipe', pv(s, 'equipment', onPage(R, 'equipment', 'equipment', q) ? toEntry('equipment', q, qn, 'On the equipment page') : qn)), on.has('kit') && s.setting && L('kit', pv(s, 'setting', esc(s.setting))),
      on.has('time') && s.duration && L('time', pv(s, 'duration', esc(s.shown.duration ?? dur(s.duration.ticks)))), s.optional && pv(s, 'optional', esc(ifNeeded(R, s))),
      on.has('kit') && s.holds_until && L('kit', pv(s, 'holds_until', `stays in until ${s.holds_until === 'serve' ? 'serving' : esc(s.holds_until)}`))].filter(Boolean);
    return `<li class="ev${s.optional ? ' opt' : ''}" id="${id('timeline', s.key)}"><span class="t">${on.has('time') && s.at ? L('time', pv(s, 'at', `${c.clock(s.at.ticks)}${s.at_latest ? `–${c.clock(s.at_latest.ticks)}` : ''}`)) : ''}</span>
      <div><p class="who">${d ? pv(s, 'dishes', s.dishes.map(x => page(R, x)).join(', ')) : ''}${where.length ? ` <span class="where">${where.join(', ')}</span>` : ''}</p><p class="txt">${s.parts.length ? L('recipe', pv(s, 'instruction', c.text(s))) : c.text(s)}</p></div></li>`; };
  const body = `${on.has('time') ? lastHour(c, all) : `<p class="legend">Switch on what the clock knows for the times, and a chart of the last hour.</p>`}
    ${days.map(day => `<section class="tday"><h2>${esc(cap(day))}</h2>${c.stages.filter(g => g.day === day && all.some(s => s.stage === g.key)).map(g => `<h3 class="stg">${pv(null, null, esc(g.label), g.said)}</h3><ol class="tl">${all.filter(s => s.stage === g.key).map(event).join('')}</ol>`).join('')}</section>`).join('')}`;
  return leaf(c, 'timeline', 'The timeline', 'The timeline', lede, body, notes, pic);
}

// ---- Equipment: what each thing is, and when it is busy ----------------------------------------------------
export function equipmentPage(c) {
  const { R, on, data } = c, { pv, notes } = provenance(c), P = R.page?.equipment;
  if (!P) return leaf(c, 'kitpage', 'Equipment', 'Equipment', NO_PAGE);
  const all = inOrder(c, steps(within(R, 'equipment'))), qs = [...listed(R, 'equipment', 'equipment')].map(k => R.equipment[k]).filter(Boolean), pic = plate(c, P, pv);
  if (!qs.length) return leaf(c, 'kitpage', 'Equipment', 'Equipment', 'Nothing here: no layer that is on has the kitchen. Switch on what the original says, what a recipe site knows or what the kitchen knows.', '', [], pic);
  const uses = q => all.filter(s => s.equipment.includes(q.key) || s.equipment_alt.includes(q.key)), linked = all.some(s => s.equipment.length);
  const busy = qs.filter(q => uses(q).length), stages = c.stages.filter(g => busy.some(q => uses(q).some(s => s.stage === g.key)));
  // When each is in use: an appliance a row, a stage of the day a column, the dishes in it in each cell.
  const grid = !linked ? `<p class="legend">Which step uses what is in what a recipe site knows; switch it on to see when each is busy.</p>` : `<section class="busy" data-l="recipe"><h2>When each is in use</h2><div class="scroll"><table>
    <thead><tr><th></th>${stages.map((g, i) => `<th scope="col">${g.day && g.day !== stages[i - 1]?.day ? `<small>${esc(g.day)}</small>` : ''}<span>${esc(g.label)}</span></th>`).join('')}</tr></thead>
    <tbody>${busy.map(q => `<tr><th scope="row">${toEntry('equipment', q.key, esc(q.equipment_name))}</th>${stages.map(g => { const ss = uses(q).filter(s => s.stage === g.key);
      const ds = [...new Set(ss.map(s => dishOf(R, s)))];   // a dish once a cell, however many of its steps
      return `<td>${ds.map(d => { const its = ss.filter(s => dishOf(R, s) === d), alt = its.every(s => s.equipment_alt.includes(q.key));
        return `<a class="use${alt ? ' alt' : ''}" href="#book/${esc(d)}" title="${esc(its.map(s => `${stepName(s)}${alt ? ' (or this)' : ''}${on.has('kit') && s.setting ? `, ${s.setting}` : ''}`).join('; '))}">${esc(lower(name(R, d)))}</a>`; }).join('')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  const entry = q => { const us = uses(q), wd = q.equipment_class?.replace(/^wd:/, '');
    const facts = [q.called && L('recipe', pv(q, 'called', `also called ${esc(q.called)}`)),
      on.has('kit') && wd && L('kit', pv(q, 'equipment_class', `<a href="https://www.wikidata.org/wiki/${esc(wd)}">${esc(data.vocab[q.equipment_class]?.label ?? wd)}</a> on Wikidata`)),
      on.has('kit') && q.compartments && L('kit', pv(q, 'compartments', `${q.compartments} compartments`)),
      on.has('kit') && q.usual_setting && L('kit', pv(q, 'usual_setting', `usually ${esc(q.usual_setting)}`))].filter(Boolean);
    const row = s => `<li><span class="w">${onPage(R, 'timeline', 'step', s.key) ? toEntry('timeline', s.key, esc(c.stage[s.stage].label), 'On the timeline') : esc(c.stage[s.stage].label)}${on.has('time') && s.at ? L('time', `, ${pv(s, 'at', c.clock(s.at.ticks))}`) : ''}</span><span class="d">${page(R, dishOf(R, s))}${s.equipment_alt.includes(q.key) ? ' <i>(or this)</i>' : ''}</span><span class="h">${[on.has('kit') && s.setting && L('kit', pv(s, 'setting', esc(s.setting))), on.has('time') && s.duration && L('time', pv(s, 'duration', esc(s.shown.duration ?? dur(s.duration.ticks)))), on.has('kit') && s.vessel && L('kit', pv(s, 'vessel', `in the ${esc(s.vessel)}`))].filter(Boolean).join(', ')}</span></li>`;
    return `<section class="thing" id="${id('equipment', q.key)}"><h2>${pv(q, 'equipment_name', esc(q.equipment_name))}</h2>${facts.length ? `<p class="facts">${facts.join('<span class="sep"> · </span>')}</p>` : ''}${us.length ? L('recipe', `<ol class="uses">${us.map(row).join('')}</ol>`) : linked ? '<p class="facts"><i>No step uses it.</i></p>' : ''}</section>`; };
  const lede = `${qs.length} things to cook with${linked ? `, ${busy.length} of them busy on the way to dinner` : ''}. ${linked ? words(c, P, pv) : ''}`;
  const html = `${grid}<div class="things">${qs.map(entry).join('')}</div>`;
  return leaf(c, 'kitpage', 'Equipment', 'Equipment', lede, html, notes, pic);
}

// ---- The shopping list: each thing once, added up across the dishes ------------------------------------------
export function shoppingPage(c) {
  const { R, on, data } = c, { pv, notes } = provenance(c), P = R.page?.shopping;
  if (!P) return leaf(c, 'shop', 'The shopping list', 'The shopping list', NO_PAGE);
  if (!on.has('food')) return leaf(c, 'shop', 'The shopping list', 'The shopping list', 'The steps are sentences until a dietitian picks the ingredients out of them: switch on what a dietitian knows.', '', [], plate(c, P, pv));
  const items = toBuy(R).filter(i => i.dishes.some(d => R.dish[d])), cat = i => on.has('ogs') ? [...i.names].map(n => R.ingredient[n]?.category).find(Boolean) : null;
  if (!items.length) return leaf(c, 'shop', 'The shopping list', 'The shopping list', 'Nothing to list yet: which dish each ingredient is for comes through the steps, and which steps belong to which dish is in what the original says, what a recipe site knows and what the planner knows; switch one on.', '', [], plate(c, P, pv));
  const extra = items.filter(i => i.dishes.every(d => R.dish[d]?.optional)), main = items.filter(i => !extra.includes(i));
  const label = k => cap((data.vocab[k]?.label ?? k.replace(/^.*:/, '')).replaceAll('_', ' '));
  const groups = on.has('ogs') ? [...new Set(main.map(cat).map(k => k ?? ''))].sort((a, b) => !a - !b || label(a).localeCompare(label(b))).map(k => [k ? L('ogs', label(k)) : 'No category', main.filter(i => (cat(i) ?? '') === k)]) : [['', main]];
  const wanted = [...new Set(extra.flatMap(i => i.dishes))].map(d => lower(name(R, d)));
  if (extra.length) groups.push([`Only if there is ${esc(list(wanted))}`, extra]);
  const row = i => { const rec = R.ingredient[i.ingredient];
    const amt = !on.has('qty') ? '' : i.total ? L('qty', pv(null, null, esc(i.total), computed('shopping', i.parts.length ? `Added up: ${i.parts.join('; ')}` : 'As the recipe has it'))) : L('qty', '<i class="none">no amount given</i>');
    return `<li id="${id('shopping', i.ingredient)}">${[...i.names].filter(n => slug(n) !== slug(i.ingredient)).map(n => `<span id="${id('shopping', n)}"></span>`).join('')}<span class="box" aria-hidden="true"></span><span class="nm">${pv(rec, 'food_class', esc(cap(i.ingredient)))}</span><span class="dots"></span><span class="amt">${amt}</span><small class="for">for the ${list(i.dishes.map(d => page(R, d)))}</small></li>`; };
  const whole = unlisted(R).filter(d => R.dish[d]?.book);
  const lede = `${items.length} things to buy, each once, for ${new Set(items.flatMap(i => i.dishes)).size} dishes. ${on.has('qty') ? words(c, P, pv) : 'Switch on what the scales know for the amounts.'}${on.has('ogs') ? ' Grouped by what the menu calls each.' : ''}`;
  const body = `<div class="list">${groups.map(([h, is]) => `<section>${h ? `<h2>${h}</h2>` : ''}<ul class="buy">${is.map(row).join('')}</ul></section>`).join('')}</div>
    ${whole.length ? `<p class="legend">${pv(null, null, `Bought whole: the ${list(whole.map(d => page(R, d)))}. The recipe doesn’t say what is in ${whole.length > 1 ? 'them' : 'it'}.`, computed('no-ingredients', 'The original names no ingredients for it.'))}</p>` : ''}`;
  return leaf(c, 'shop', 'The shopping list', 'The shopping list', lede, body, notes, plate(c, P, pv));
}

// What the back of each of these pages shows: the records it is drawn from.
export function backOfPage(c, k) {
  const { R } = c, cap0 = s => cap(s), P = R.page?.[k];
  if (!P) return [];
  const own = ['page', k, P.page_name ?? PAGES[k]];   // what the page goes through, then the page's own record, at the bottom
  if (k === 'equipment') return [...[...listed(R, k, 'equipment')].filter(q => R.equipment[q]).map(q => ['equipment', q, R.equipment[q].equipment_name]), own];
  if (k === 'shopping') return [...[...new Set(toBuy(R).flatMap(i => [...i.names]))].filter(i => R.ingredient[i]).map(i => ['ingredient', i, cap0(R.ingredient[i].ingredient_name ?? i)]), own];
  return [...inOrder(c, steps(within(R, k))).map(s => ['step', s.key, stepName(s)]), own];
}
