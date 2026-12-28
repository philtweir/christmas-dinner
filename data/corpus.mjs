// The corpus (../corpus), read and held to its sources. check() proves three things:
//   every citation resolves, and every quote is really in what it quotes;
//   every word of the original is quoted somewhere, so nothing in it is lost;
//   every value has a source: cited in `@from`, or found in the lines its step renders.
// It also writes CHECKLIST.md: the readings still to confirm, and where each is used.
import fs from 'node:fs';
const DIR = new URL('../corpus/', import.meta.url);
export const FILES = ['sources', 'readings', 'layers', 'base', 'plan', 'flow', 'time', 'kit', 'qty', 'food', 'ogs', 'images', 'pages'];
export const load = () => Object.fromEntries(FILES.map(f => [f, JSON.parse(fs.readFileSync(new URL(`${f}.json`, DIR), 'utf8'))]));

export const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9¾]/g, '');
// One citation, as the page shows it: { kind, ref, quote?, text, by?, on? }
export function resolver(C) {
  const G = Object.fromEntries(C.sources.original.map(p => [p.id, p])), D = Object.fromEntries(C.sources.step_doc.map(p => [p.id, p]));
  const T = Object.fromEntries(C.sources.told.map(p => [p.id, p])), PH = Object.fromEntries((C.sources.photos ?? []).map(p => [p.id, p])), RD = Object.fromEntries(C.readings.readings.map(p => [p.id, p]));
  return cite => {
    const [ref, quote] = cite.split('|');
    if (G[ref]) { if (quote && !G[ref].text.includes(quote)) throw Error(`not in ${ref}: "${quote}"`); return { kind: 'written', ref, quote: quote ?? G[ref].text, text: G[ref].text }; }
    if (D[ref]) { if (quote && !D[ref].text.includes(quote)) throw Error(`not in ${ref}: "${quote}"`); return { kind: D[ref].corrected ? 'corrected' : 'step-doc', ref, quote: quote ?? D[ref].text, text: D[ref].text, by: D[ref].by }; }
    if (T[ref]) return { kind: 'told', ref, text: T[ref].text, on: T[ref].on };
    if (PH[ref]) return { kind: 'photo', ref, text: PH[ref].text, on: PH[ref].on };
    if (RD[ref]) return { kind: 'ours', ref, text: RD[ref].text, open: RD[ref].confirm && !RD[ref].confirmed };
    if (ref.startsWith('vocab:')) return { kind: 'vocab', ref, text: { foodon: 'FoodOn', usda: 'USDA FoodData Central', ogs: 'the Open Gastronomy Standard', wikidata: 'Wikidata' }[ref.slice(6)] ?? ref.slice(6) };
    if (ref.startsWith('rule:')) return { kind: 'computed', ref, text: RULES[ref.slice(5)] ?? ref.slice(5) };
    throw Error(`unknown source ${cite}`);
  };
}
export const RULES = {
  'no-ingredients': 'The original names no ingredients for it.',
  'step-order': 'A step comes after the nearest step that makes something it takes, and after the last step on each of its dishes.',
  'contains': 'A dish contains what its steps use.',
  'made-from': 'A dish is made from what it is assembled from, and from the juices it uses.',
  'category': 'An ingredient takes the first OGS category whose FoodOn class FoodOn puts it under.',
  'taste': 'USDA’s figure per 100 g, ranked against every food USDA lists, as 0 to 10.',
  'shopping': 'Each ingredient once, its amounts added up across every step that gives one.',
  'sections': 'A recipe’s instructions are its steps, a section for each stage of the day, in the order of the day.',
  'supplies': 'A recipe’s ingredients are what its steps use.',
  'components': 'A dish’s components are the ingredients its steps use and the dishes it is made from.',
  'component-method': 'A component’s cooking method is the last method applied to it, or to what is made from it, in the steps that use it; where a step makes several things, only those named after it carry it on.',
  'derivation': 'A dish comes from another by the step that makes it (a juice) or the step of its own that uses the other.',
  'illustration': 'An engraving drawn by GPT Image in the manner of Mrs Beeton’s Book of Household Management (1861): from a photograph of the dish where there is one, else from the recipe’s own words alone; its paper then taken out, so the ink sits on the page.',
  'page-items': 'A page goes through every record of the kinds it draws on: the timeline every step, in the order of the day; the equipment page every piece of equipment and every step, for when each is used; the shopping list every ingredient and every step, for the amounts.',
  'span': 'Folded by Alizarin’s Aggregate function when the book is built, over the layer’s own records: how many values it gives, in how many records, the least and the most.',
};

// Every citation in a value, wherever it sits.
function* cites(x, path = []) {
  if (Array.isArray(x)) { for (const [i, v] of x.entries()) yield* cites(v, [...path, v?.key ?? i]); return; }
  if (!x || typeof x !== 'object') return;
  for (const [k, v] of Object.entries(x)) {
    if (k === '@from') for (const [f, cs] of Object.entries(v)) for (const c of cs) yield [c, [...path, f].join('.')];
    else if (k === 'lines') for (const c of v) yield [c, [...path, 'lines'].join('.')];
    else yield* cites(v, [...path, k]);
  }
}

export function check(C, { write = false } = {}) {
  const bad = [], cite = resolver(C), uses = new Map();
  // 1. Every citation resolves; note where each is used.
  for (const f of FILES.slice(1)) for (const [c, at] of cites(C[f])) { try { cite(c); } catch (e) { bad.push(`${f}: ${at}: ${e.message}`); continue; } const r = c.split('|')[0]; if (!uses.has(r)) uses.set(r, []); uses.get(r).push(`${f}: ${at}`); }
  // 2. Every word of the original is quoted. Amounts quote their step's lines too.
  const quotes = new Map(C.sources.original.map(p => [p.id, []]));
  const add = c => { const [ref, q] = c.split('|'); if (quotes.has(ref)) quotes.get(ref).push(q ?? C.sources.original.find(p => p.id === ref).text); };
  for (const f of FILES.slice(1)) for (const [c] of cites(C[f])) add(c);
  const lines = Object.fromEntries(C.base.steps.map(s => [s.key, s.lines]));
  for (const [k, { amounts }] of Object.entries(C.qty.steps)) for (const a of amounts) { const p = lines[k].find(l => l.includes('|') && l.split('|')[1].includes(a.said)); if (!p) bad.push(`qty: ${k}: "${a.said}" isn't in the step's lines`); }
  const coverage = C.sources.original.map(p => {
    const hit = new Array(p.text.length).fill(false);
    for (const q of quotes.get(p.id)) for (let i = p.text.indexOf(q); i >= 0; i = p.text.indexOf(q, i + 1)) hit.fill(true, i, i + q.length);
    const missed = [...p.text.matchAll(/[\p{L}\p{N}¾]+/gu)].filter(m => !hit[m.index]).map(m => m[0]);
    return { id: p.id, words: [...p.text.matchAll(/[\p{L}\p{N}¾]+/gu)].length, missed };
  });
  for (const c of coverage) if (c.missed.length) bad.push(`${c.id}: not quoted anywhere: ${c.missed.join(' ')}`);
  // 3. Every value has a source.
  const label = Object.fromEntries([...C.base.dishes, ...C.base.equipment, ...C.flow.juices].map(d => [d.key, d.label]));
  const inLines = (ls, v) => { const t = norm(ls.map(l => { const [ref, q] = l.split('|'); return q ?? cite(ref).text; }).join(' ')), n = norm(v); return n && [n, n.replace(/e?s$/, ''), `${n}s`].some(x => x && t.includes(x)); };
  const need = (where, rec, skip, ls = rec.lines ?? []) => { for (const [f, v] of Object.entries(rec)) { if (['key', 'lines', '@from', '_about', ...skip].includes(f) || v == null) continue; const from = rec['@from']?.[f] ?? rec['@from']?.['*']; if (from?.length) continue;
    if ([].concat(v).every(x => typeof x !== 'object' && (inLines(ls, label[x] ?? x) || label[x] && inLines(ls, x)))) continue; bad.push(`${where}: ${f} = ${JSON.stringify(v)} has no source`); } };
  for (const s of C.base.stages) need(`stage ${s.key}`, s, ['order']);
  for (const e of C.base.equipment) need(`equipment ${e.key}`, e, []);
  for (const d of C.base.dishes) need(`dish ${d.key}`, d, []);
  for (const s of C.base.steps) { if (!s.lines?.length) bad.push(`step ${s.key}: no lines`); need(`step ${s.key}`, s, ['text']); }
  for (const f of ['time', 'kit', 'plan']) for (const [k, r] of Object.entries(C[f].steps)) need(`${f} ${k}`, r, ['actions'], lines[k]);
  for (const [k, r] of Object.entries(C.food.steps)) for (const i of r.uses) if (!inLines(lines[k], i) && !C.food.ingredients[i]?.['@from']?.name) bad.push(`food ${k}: ${i} isn't in the step's lines`);
  for (const [k, r] of Object.entries(C.food.ingredients)) need(`ingredient ${k}`, r, []);
  for (const [k, r] of Object.entries(C.food.dishes)) need(`food dish ${k}`, r, []);
  for (const j of C.flow.juices) need(`juice ${j.key}`, j, []);
  for (const [k, r] of Object.entries(C.flow.dishes)) need(`flow dish ${k}`, r, []);
  for (const [k, r] of Object.entries(C.kit.equipment)) need(`kit ${k}`, r, []);
  for (const [k, r] of Object.entries(C.pages.pages)) { need(`page ${k}`, r, []); for (const [, m, x] of r.text.matchAll(/\[\[(\w+)\/([\w-]+)\]\]/g)) if (!(m === 'dish' ? C.base.dishes : m === 'equipment' ? C.base.equipment : m === 'step' ? C.base.steps : []).some(d => d.key === x)) bad.push(`page ${k}: no ${m}/${x}`); }
  for (const [k, r] of [...Object.entries(C.images.dishes), ...Object.entries(C.images.pages ?? {})]) { if (!C.base.dishes.some(d => d.key === k) && !C.pages.pages[k]) bad.push(`image ${k}: no such dish or page`); need(`image ${k}`, r, []);
    if (!(r['@from']?.['*'] ?? []).includes('rule:illustration')) bad.push(`image ${k}: doesn't say how it was drawn (rule:illustration)`); }
  // 4. The actions quote their step, and take only what is there.
  const text = s => s.text.replace(/\[\[([^\]]+)\]\]/g, (_, k) => label[k.split('/')[1]]).toLowerCase();
  const order = Object.fromEntries(C.base.stages.map(s => [s.key, s.order])), made = new Set();
  for (const s of [...C.base.steps].map((s, i) => ({ ...s, i })).sort((a, b) => order[a.stage] - order[b.stage] || a.i - b.i)) {
    const t = text(s), own = new Set(C.food.steps[s.key].uses);
    for (const a of C.plan.steps[s.key].actions) {
      if (!t.includes(a.phrase.toLowerCase())) bad.push(`plan ${s.key}: "${a.phrase}" isn't in the step`);
      for (const x of a.takes) if (!made.has(x) && !own.has(x)) bad.push(`plan ${s.key}: "${x}" isn't made before "${a.phrase}"`);
      for (const x of a.makes ?? []) made.add(x);
    }
    for (const i of own) if (!C.plan.steps[s.key].actions.some(a => a.takes.includes(i))) bad.push(`plan ${s.key}: nothing uses the ${i}`);
    const said = [...(C.qty.steps[s.key]?.amounts ?? []).map(a => a.said), ...(C.plan.steps[s.key].figures ?? []), C.kit.steps[s.key]?.setting ?? '', ...Object.values(C.time.steps[s.key]?.['@from'] ?? {}).flat()].join(' ');
    for (const n of t.replace(/\{\{[^}]*\}\}/g, '').match(/\d+(\.\d+)?/g) ?? []) if (!said.includes(n)) bad.push(`${s.key}: the number ${n} in the text has no amount, figure or setting`);
  }
  const words = coverage.reduce((a, c) => a + c.words, 0), missed = coverage.reduce((a, c) => a + c.missed.length, 0);
  const result = { bad, words, missed, uses, coverage };
  if (write) fs.writeFileSync(new URL('CHECKLIST.md', DIR), checklist(C, result));
  return result;
}

// ---- The confirmation checklist -----------------------------------------------------------------------
function checklist(C, { uses, words, missed }) {
  const where = r => { const u = uses.get(r) ?? []; const ks = [...new Set(u.map(x => x.replace(/^(\w+): (steps\.|dishes\.|stages\.|equipment\.)?/, '$1 ').split('.')[0]))]; return ks.length ? ` — used by ${ks.length > 6 ? `${ks.slice(0, 6).join(', ')} and ${ks.length - 6} more` : ks.join(', ')}` : ' — not used'; };
  const open = C.readings.readings.filter(r => r.confirm && !r.confirmed), groups = [...new Set(open.map(r => r.group))];
  const doc = C.sources.step_doc;
  return `# Confirmation checklist

Generated by \`data/check.mjs\` from \`corpus/\`; don't edit by hand. Tick an item by
setting \`"confirmed": "<who>, <date>"\` on it in \`readings.json\` (or, for a step-doc line, by
adding it to \`told\` in \`sources.json\`), then run the check again.

${missed ? `**${missed} of the original’s ${words} words are not yet held.**` : `All ${words} words of the original are held: each is quoted by at least one record.`}

## Readings of ours to confirm (${open.length})

${groups.map(g => `### ${g}\n\n${open.filter(r => r.group === g).map(r => `- [ ] **${r.id}**: ${r.text}${where(r.id)}`).join('\n')}`).join('\n\n')}

## Lines from the step-by-step doc that go beyond the original (${doc.length})

These are held, and cited where they are used. Please confirm each, and who said it.

${doc.map(d => `- [ ] **${d.id}** (${d.corrected ? 'a correction, by the doc’s edit ids' : 'not yet confirmed'}): “${d.text}”${where(d.id)}`).join('\n')}

## Still to look up

${Object.entries(C.kit.equipment).filter(([, e]) => !e.wikidata).map(([k]) => `- [ ] The ${k}’s Wikidata item.`).join('\n')}

## Confirmed

${C.sources.told.map(t => `- [x] **${t.id}** (${t.on}): ${t.text}`).join('\n')}
${C.readings.readings.filter(r => r.confirmed).map(r => `- [x] **${r.id}** (${r.confirmed}): ${r.text}`).join('\n')}

## Ours, recorded, not asked

Plain readings and our own matches. Each is cited where it is used; say if any is wrong.

${C.readings.readings.filter(r => !r.confirm).map(r => `- **${r.id}**: ${r.text}${where(r.id)}`).join('\n')}
`;
}
