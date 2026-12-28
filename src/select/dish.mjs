// A dish's page, as data: everything it shows, from the composed records and the layers that are on, each value
// with where it came from (`known`). The components draw it; nothing here is markup. A link is
// `{ text, href?, cls?, title? }`; a value with its provenance is `{ text, known }`.
//
// The page's notes are numbered as their values are first met, in the order the string page met them: the
// heading's lines from the cook first, a step's timing guide before its margin. Kept so, the numbers are the same.
import { steps, name, list, lower, start, ifNeeded, measure, breaks, known as listsIngredients, shopping } from '../reason.mjs';
import { sourcesOf } from '../records.mjs';
import { href, onPage, toBuy } from '../pages.mjs';
import { notebook } from './known.mjs';
import { stepText } from './text.mjs';
import { runs } from './original.mjs';
import { fileOf, drawnFrom } from '../art.mjs';
import { wrap } from '../book.mjs';
import { esc } from '../esc.mjs';

const HEAT = ['oven', 'hob', 'slow-cooker', 'airfryer', 'microwave'];
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const dur = t => { const m = Math.round(t / 60), h = Math.floor(m / 60); return [h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') || '0 min'; };
const MODEL = { equipment: 'equipment', timeline: 'step', shopping: 'ingredient' };
// A link to an entry on another page, where that page goes through the record; else the words alone.
const entry = (R, pg, k, text, title) => onPage(R, pg, MODEL[pg], k) ? { text, href: href(pg, k), cls: 'xref', title } : { text };

export function dishPage(c, k) {
  const { R, on, data } = c, V = data.vocab, rec = R.dish[k];
  const own = steps(R).filter(s => s.dishes.includes(k)).sort((a, b) => c.stage[a.stage].order - c.stage[b.stage].order);
  const no = new Map(own.map((s, i) => [s.key, i + 1])), never = [];
  const { known, note, notes } = notebook(c);
  const page = x => R.dish[x]?.book ? { text: lower(name(R, x)), href: `#book/${x}` } : { text: lower(name(R, x)) };
  const eqName = q => R.equipment[q].equipment_name.toLowerCase();

  const course = on.has('ogs') && rec.course ? { text: cap(V[rec.course].label.replaceAll('_', ' ')), known: known(rec, 'course') } : null;

  // Its diet, by OGS's rules: worked out from what is in it and what it is made from.
  const worked = [{ field: 'diet', kind: 'computed', ref: 'rule:diet', quote: 'From the OGS categories of what is in it, and what it is made from, by OGS’s own diet rules.' }];
  const mark = (w, yes, no2, unknown) => { const b = breaks(R, on, V, w).get(k); return b ? no2(b) : listsIngredients(R, k) ? yes : unknown; };
  const diet = on.has('ogs') ? [
    mark('vegetarian', 'Vegetarian, by OGS’s rules', b => `Not vegetarian${b.how === 'own' ? `: the ${b.via.ingredient}` : b.how === 'made' ? `, through the ${lower(name(R, b.via))}` : `: it shares a dish with the ${lower(name(R, b.via))}`}`, 'Vegetarian? Not known'),
    mark('alcohol_free', 'No alcohol listed', b => `Alcohol${b.how === 'own' ? `: the ${b.via.ingredient}` : ` through the ${lower(name(R, b.via))}`}`, null),
  ].filter(Boolean).map(text => ({ text, known: known(null, null, worked) })) : [];

  // The headnote: the dish's own note, what it is an alternative to, and (from the cook) what it is made of and where it goes.
  const made = rec.derived_from.filter(x => R.dish[x]), goes = Object.values(R.dish).filter(d => d.derived_from.includes(k)).map(d => d.key);
  const flow = !on.has('flow') ? [] : [
    ...made.length ? [{ made: made.map(page), and: made.length > 2 ? ', ' : ' and ', known: known(rec, 'derived_from') }] : [],
    ...goes.map(g => R.dish[g].book ? { into: page(g), known: known(R.dish[g], 'derived_from') }
      : { its: page(g), verb: /s$/.test(name(R, g)) ? 'go' : 'goes', into: Object.values(R.dish).filter(d => d.derived_from.includes(g)).map(d => page(d.key)), known: known(R.dish[g], 'derived_from') }),
  ];
  const headnote = rec.note ? { text: rec.note, known: known(rec, 'note') } : null;
  const alternative = rec.alternative_to?.length ? { to: page(rec.alternative_to[0]), known: known(rec, 'alternative_to') } : null;

  // When: the stages are the base records'; clock times come with OWL-Time.
  const stage = s => { const g = c.stage[s.stage]; return { text: lower(g.label), day: g.day, known: known(null, null, [...sourcesOf(s, 'stage'), ...g.said.map(x => ({ ...x }))]) }; };
  const at = s => on.has('time') && s.at ? { text: c.clock(s.at.ticks), known: known(s, 'at') } : null;
  const first = start(R, k), last = own.at(-1);
  const when = !own.length ? [] : [{ term: 'Begin', stage: stage(first), at: at(first) },
    ...last !== first ? [{ term: 'Last step', stage: stage(last), at: at(last) }] : [],
    ...on.has('time') ? [{ term: 'Serve', serve: c.serving }] : []];

  // You will need: the places (base), the vessels (kit).
  const places = [...new Set(own.flatMap(s => [s.equipment[0], ...s.equipment_alt]))].filter(Boolean);
  const need = places.map(q => {
    const ss = own.filter(s => s.equipment[0] === q), alt = own.find(s => s.equipment_alt.includes(q));
    return alt && !ss.length ? { or: true, link: entry(R, 'equipment', q, R.equipment[q].called ?? eqName(q), 'On the equipment page'), known: known(alt, 'equipment_alt') }
      : { link: entry(R, 'equipment', q, eqName(q), 'On the equipment page'), known: known(null, null, ss.flatMap(s => sourcesOf(s, 'equipment'))) };
  });
  const vessels = on.has('kit') ? own.filter(s => s.vessel).map(s => ({ text: s.vessel, known: known(s, 'vessel') })) : [];

  // Ingredients: amounts (QUDT) by step, and what each is (FoodOn) on hover.
  const onList = new Set(on.has('food') ? toBuy(R).flatMap(x => [...x.names]) : []);   // what the shopping list has, to link to
  const ing = i => {
    const x = on.has('food') && rec.contains.find(y => y.ingredient === i), I = R.ingredient[i];
    if (!x) return { label: { text: i } };
    const words = `${x.brand ? `${x.brand} ` : ''}${x.state ? `${x.state} ` : ''}${i}`, label = onList.has(i) ? entry(R, 'shopping', i, words, 'On the shopping list') : { text: words };
    if (!x.food_class) return { label, known: known(I, 'brand') };
    const srcs = [...sourcesOf(I, 'food_class'), ...sourcesOf(I, 'brand'), ...sourcesOf(I, 'state'), { field: 'food_class', kind: 'vocab', ref: 'vocab:foodon', quote: `${x.food_label} (${x.food_class})` }];
    return { food: true, label, known: known(null, null, srcs), parts: x.parts ? { text: x.parts, known: known(I, 'parts') } : null };
  };
  const amounts = on.has('qty') ? own.filter(s => s.amounts.length) : [];
  const listed = new Set(amounts.flatMap(s => s.amounts.map(a => a.of_what)));
  const rest = on.has('food') ? rec.contains.map(x => x.ingredient).filter(i => !listed.has(i)) : [];
  if (on.has('qty') && on.has('food')) for (const i of rest) never.push(`How much ${i}.`);
  const headed = amounts.length > 1 || rest.length > 0;
  const ingredients = [
    ...amounts.map(s => ({ head: headed ? (on.has('plan') ? { plan: `For step ${no.get(s.key)}` } : { text: `For ${lower(c.stage[s.stage].label)}` }) : null,
      items: s.amounts.map(a => ({ qty: true, ing: ing(a.of_what), amount: { text: measure(a), known: known(s, `amount of ${a.of_what}`) } })) })),
    ...rest.length ? [{ head: amounts.length ? { text: on.has('qty') ? 'No amount given' : 'In it' } : null, items: rest.map(i => ({ ing: ing(i), none: on.has('qty') })) }] : [],
  ];

  // Method: the original's words, with the layers' furniture in the margin.
  const method = own.map(s => {
    const after = on.has('plan') ? s.preceded_by.map(p => no.has(p) ? { text: `step ${no.get(p)}` } : { text: p.replaceAll('-', ' '), href: `#book/${R.step[p].dishes.find(d => R.dish[d]?.book) ?? ''}` }) : [];
    if (on.has('time') && HEAT.includes(s.equipment[0]) && !s.duration && !s.at && !s.took) never.push(`How long step ${no.get(s.key)} takes.`);
    const lb = +(s.took_for?.match(/(\d+(?:\.\d+)?)\s*lb/)?.[1] ?? NaN);
    const guide = on.has('time') && s.guide_per_lb ? {
      bag: { text: `The bag’s guide: ${dur(s.guide_per_lb.ticks)} a pound and ${dur(s.guide_over.ticks)} over.`, known: known(s, 'guide_per_lb') },
      took: s.took ? { text: `This year ${s.took_for.replace(/, this year$/, '')} took ${dur(s.took.ticks)}`, known: known(s, 'took') } : null,
      by: lb ? { text: `; by the guide it would have taken ${dur(lb * s.guide_per_lb.ticks + (s.guide_over?.ticks ?? 0))}`, known: known(null, null, [{ field: 'guide', kind: 'computed', ref: 'rule:guide', quote: `${lb} lb × ${dur(s.guide_per_lb.ticks)} + ${dur(s.guide_over.ticks)}` }]) } : null,
    } : null;
    const alt = s.equipment_alt[0];
    const margin = {
      stage: { link: entry(R, 'timeline', s.key, c.stage[s.stage].label, 'On the timeline'), known: known(s, 'stage') },
      optional: s.optional ? { text: ifNeeded(R, s), known: known(s, 'optional') } : null,
      equipment: s.equipment[0] ? { link: entry(R, 'equipment', s.equipment[0], eqName(s.equipment[0]), 'On the equipment page'), known: known(s, 'equipment'),
        alt: alt ? { link: entry(R, 'equipment', alt, R.equipment[alt].called ?? eqName(alt)), known: known(s, 'equipment_alt') } : null } : null,
      setting: on.has('kit') && s.setting ? { text: s.setting, known: known(s, 'setting') } : null,
      vessel: on.has('kit') && s.vessel ? { text: s.vessel, known: known(s, 'vessel') } : null,
      at: on.has('time') && s.at ? { text: `${c.clock(s.at.ticks)}${s.at_latest ? `–${c.clock(s.at_latest.ticks)}` : ''}`, known: known(s, 'at') } : null,
      duration: on.has('time') && s.duration ? { text: s.shown.duration, known: known(s, 'duration') } : null,
      soaks: on.has('time') && s.soaks ? { text: `left ${s.soaks}`, known: known(s, 'soaks') } : null,
      holds: on.has('kit') && s.holds_until ? { text: `stays in until ${s.holds_until === 'serve' ? 'serving' : s.holds_until}`, known: known(s, 'holds_until') } : null,
      with: s.dishes.length > 1 ? `with the ${list(s.dishes.filter(x => x !== k).map(x => lower(name(R, x))))}` : null,
    };
    const number = on.has('plan') ? { text: String(no.get(s.key)), known: known(s, 'preceded_by') } : null;
    const text = { ...stepText(R, s), known: s.rendered.length ? known(s, 'instruction') : null };
    const remark = s.note ? (k2 => ({ n: note('page', `note-${s.key}`, { text: s.note, known: k2 }) }))(known(s, 'note')) : null;
    return { key: s.key, margin, number, text, remark, guide, after };
  });
  if (on.has('time')) never.push('When dinner is: the recipe fixes no serving time.');

  // In the original: each paragraph its steps quote, once, verbatim, with the words they quote marked.
  const by = new Map();
  for (const s of own) for (const o of s.original) { if (!by.has(o.original_ref)) by.set(o.original_ref, []); by.get(o.original_ref).push([o.original_text, s.key]); }
  const G = c.sources.original, head = p => p.section ? G.find(h => h.id === p.section).text : '';
  const original = { paras: G.filter(p => by.has(p.id)).map(p => ({ cite: head(p), runs: runs(p, by.get(p.id)) })),
    doc: c.sources.step_doc.filter(d => by.has(d.id)).map(d => ({ cite: d.corrected ? 'a correction' : 'not yet confirmed', text: d.text })) };

  // The engraving at its head: the recipe's image (schema.org), from the photograph or the recipe's words, as its sources say.
  const pic = rec.image?.[0], engraving = pic ? { src: fileOf(c.art, pic.url), alt: pic.alt, credit: pic.credit, from: wrap(known(rec, 'image'), esc(drawnFrom(sourcesOf(rec, 'image')))) } : null;
  return {
    key: k, name: rec.dish_name, engraving,
    course, diet, flow, headnote, alternative, when, need, vessels, ingredients, method, never,
    family: rec.family ? { text: cap(rec.family), known: known(rec, 'family') } : null,
    title: { text: rec.dish_name, known: known(rec, 'dish_name') },
    wheel: on.has('ogs') ? { rows: rec.components.filter(x => x.taste_source), none: rec.components.filter(x => !x.taste_source).map(x => x.ingredient), dish: lower(rec.dish_name), madeFrom: rec.derived_from.length > 0 } : null,
    // No steps of its own: what it is put together from, or which layers say which steps are whose.
    stepless: own.length ? null : steps(R).some(s => s.dishes.length) ? { from: made.length && on.has('flow') ? made.map(page) : [] } : { none: true },
    notes, original: original.paras.length || original.doc.length ? original : null,
  };
}
