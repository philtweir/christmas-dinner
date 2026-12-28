// Questions answered from the composed records alone. Each answer says which layer gave each line,
// and which layers it lacks.
export const steps = R => Object.values(R.step);
export const name = (R, k) => R.dish[k]?.dish_name ?? k;
export const list = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;
export const lower = s => s[0].toLowerCase() + s.slice(1);

// What a dish is a merge of: the dishes (not juices) it was derived from.
export const mergedFrom = (R, k) => R.dish[k].derived_from.filter(d => R.dish[d].family);

// Steps that occupy an appliance when dinner is `ticks` seconds from serving (negative: before).
export function occupying(R, appliance, ticks) {
  return steps(R).filter(s => s.equipment.includes(appliance) && s.at && s.at.ticks <= ticks && (s.at.ticks === ticks || s.holds_until === 'serve'));
}
// A dish's first step that always happens: soaking the ham, only if it needs it, isn't where it starts.
export const start = (R, d) => { const own = steps(R).filter(s => s.dishes.includes(d)); return own.find(s => !s.optional) ?? own[0]; };
// Steps that don't always happen: the soup's, only if there is soup; soaking the ham, only if it needs it.
export const ifNeeded = (R, s) => !s.optional ? '' : (d => d ? `only if there is ${lower(name(R, d))}` : 'only if needed')(s.dishes.find(d => R.dish[d]?.optional));
export const parts = (R, s) => s.dishes.flatMap(d => { const m = mergedFrom(R, d); return m.length ? m : [d]; });

export function pinch(R, on) {
  const missing = ['time', 'kit'].filter(k => !on.has(k));
  if (missing.length) return { missing };
  const T = -1200, oven = occupying(R, 'oven', T), fry = occupying(R, 'airfryer', T), n = R.equipment.airfryer.compartments;
  const comps = oven.flatMap(s => parts(R, s)), micro = occupying(R, 'microwave', -300);
  const lines = [
    ['time', `${steps(R).filter(s => s.at?.ticks === T).length} steps begin at the same instant, 20 minutes before serving. The meat tray went in up to 10 minutes earlier.`, steps(R).filter(s => s.at?.ticks === T).map(s => ['time', 'step', s.key, 'at'])],
    ['kit', `They hold two appliances until serving. The airfryer has ${n} compartments and ${fry.length} are taken; the oven has ${oven.length} vessels in it.`, [['kit', 'equipment', 'airfryer', 'compartments'], ...[...fry, ...oven].map(s => ['kit', 'step', s.key, 'holds_until'])]],
  ];
  if (on.has('flow')) lines.push(['flow', `One of those vessels is a merge: ${list(mergedFrom(R, 'meat-tray').map(d => lower(name(R, d))))} in one tray. So the oven is finishing ${comps.length} components, not ${oven.flatMap(s => s.dishes).length}.`, [['flow', 'dish', 'meat-tray', 'derived_from']]]);
  return { lines, answer: `The airfryer is full, and the oven holds ${on.has('flow') ? `${comps.length} components` : `${comps.length} recorded dishes`} in ${oven.length} vessels.`,
    warn: [`Nothing records how many vessels the oven can take, so nobody can say whether ${oven.length} fit.`,
      `At 5 minutes before, ${list(micro.map(s => lower(name(R, s.dishes[0]))))} both want the microwave.`],
    better: on.has('flow') ? null : 'flow' };
}

export function late(R, on, dish) {
  if (!on.has('flow') && !on.has('plan')) return { missing: ['flow', 'plan'], any: true };
  const lines = [], hit = new Set();
  if (on.has('flow')) {
    const seen = new Set([dish]);
    for (let grew = true; grew;) { grew = false; for (const d of Object.values(R.dish)) if (!seen.has(d.key) && d.derived_from.some(x => seen.has(x))) { seen.add(d.key); grew = true; } }
    seen.delete(dish);
    const juices = [...seen].filter(d => !R.dish[d].family), made = [...seen].filter(d => R.dish[d].family);
    made.forEach(d => hit.add(d));
    const proof = [...juices, ...made].map(d => ['flow', 'dish', d, 'derived_from']);
    lines.push(['flow', made.length ? `${list(made.map(d => name(R, d)))} ${made.length > 1 ? 'are' : 'is'} made from it${juices.length ? `, partly through the ${list(juices.map(d => lower(name(R, d))))}` : ''}.` : 'Nothing else is made from it.', proof]);
    const beside = [...new Set(made.flatMap(d => mergedFrom(R, d)))].filter(d => d !== dish);
    if (beside.length) { lines.push(['flow', `${list(beside.map(d => name(R, d)))} would wait too: they share a tray with it.`, [['flow', 'dish', 'meat-tray', 'derived_from']]]); beside.forEach(d => hit.add(d)); }
  }
  if (on.has('plan')) {
    const first = start(R, dish), blocked = new Set([first.key]);
    for (let grew = true; grew;) { grew = false; for (const s of steps(R)) if (!blocked.has(s.key) && s.preceded_by.some(p => blocked.has(p))) { blocked.add(s.key); grew = true; } }
    blocked.delete(first.key);
    const others = [...new Set([...blocked].flatMap(k => R.step[k].dishes))].filter(d => d !== dish);
    others.forEach(d => hit.add(d));
    lines.push(['plan', `${blocked.size || 'No'} later step${blocked.size === 1 ? '' : 's'} must wait for its first one${others.length ? `, touching ${list(others.map(d => lower(name(R, d))))}` : ''}.`, [...blocked].map(k => ['plan', 'step', k, 'preceded_by'])]);
  }
  hit.delete(dish);
  return { lines, hit, answer: hit.size ? `${hit.size} other dish${hit.size > 1 ? 'es' : ''} would be held up.` : 'Nothing else would be held up.', better: ['flow', 'plan'].find(k => !on.has(k)) };
}

// Which dishes contain a kind of food: said by the dish itself, carried through what it was made
// from, or met in the same tray or vessel. dish -> { how: own|made|beside, via }
export function carriers(R, on, kind) {
  const found = new Map();
  if (!on.has('food')) return found;
  for (const d of Object.values(R.dish)) { const c = d.contains.find(c => c.kind === kind); if (c) found.set(d.key, { how: 'own', via: c }); }
  return spread(R, on, found);
}
// What OGS's rules for a diet rule out: a dish with an ingredient in a category the diet excludes, and what
// that dish goes into or shares a dish with. The rules are OGS's own, read from its vocabulary.
export function breaks(R, on, vocab, diet) {
  const found = new Map(), out = new Set(vocab[`ogs-diet:${diet}`].excludes.map(c => `ogs-category:${c}`));
  if (!on.has('ogs')) return found;
  for (const d of Object.values(R.dish)) { const c = d.components.find(c => out.has(c.category)); if (c) found.set(d.key, { how: 'own', via: c }); }
  return spread(R, on, found);
}
function spread(R, on, found) {
  if (on.has('flow')) {
    for (let grew = true; grew;) { grew = false; for (const d of Object.values(R.dish)) { const via = !found.has(d.key) && d.derived_from.find(x => found.has(x)); if (via) { found.set(d.key, { how: 'made', via }); grew = true; } } }
    // Its fellows in a merge meet it only now, so this doesn't pass back to what they made earlier.
    const direct = new Set(found.keys());
    for (const d of Object.values(R.dish)) { const m = mergedFrom(R, d.key), via = m.find(x => direct.has(x)); if (via) for (const x of m) if (!found.has(x)) found.set(x, { how: 'beside', via }); }
  }
  // Two dishes a single step puts in the oven together end up as one.
  if (on.has('kit')) { const direct = new Set(found.keys()); for (const s of steps(R)) if (s.holds_until && s.dishes.length > 1) { const via = s.dishes.find(x => direct.has(x)); if (via) for (const x of s.dishes) if (!found.has(x)) found.set(x, { how: 'beside', via }); } }
  return found;
}
export const DIETS = ['vegetarian', 'pescatarian', 'alcohol_free'];
export const dietName = (vocab, d) => vocab[`ogs-diet:${d}`].label.replace('_', '-');
const cat = (vocab, c) => vocab[c.category].label, Cap = s => s[0].toUpperCase() + s.slice(1), lows = (R, ds) => list(ds.map(d => lower(name(R, d))));
// Whether what is in a dish is known: its own ingredients, or (with PROV-O) everything it was made from.
export const known = (R, d, seen = new Set()) => { const x = R.dish[d]; if (x.unlisted || x.not_listed || seen.has(d)) return false; seen.add(d); return x.components.length > 0 || x.derived_from.length > 0 && x.derived_from.every(y => known(R, y, seen)); };
// Who can have what, by OGS's rules for one diet.
export function diet(R, on, vocab, which) {
  if (!on.has('ogs')) return { missing: ['ogs'] };
  const f = [...breaks(R, on, vocab, which)].filter(([d]) => R.dish[d].family), by = how => f.filter(([, x]) => x.how === how).map(([d]) => d), own = by('own'), made = by('made'), beside = by('beside');
  const rule = vocab[`ogs-diet:${which}`], label = dietName(vocab, which);
  const lines = [['ogs', `OGS says ${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label} diet excludes ${list(rule.excludes)}${rule.allergens.length ? `, and the allergens ${list(rule.allergens)}` : ''}.`, []]];
  const why = d => R.dish[d].components.filter(c => rule.excludes.includes(cat(vocab, c))).map(c => `${c.ingredient}${lower(name(R, d)) === c.ingredient ? '' : ` in the ${lower(name(R, d))}`} (${cat(vocab, c)})`).join(' and ');
  if (own.length) { const t = list(own.map(why)); lines.push(['ogs', `${t[0].toUpperCase()}${t.slice(1)}.`, own.flatMap(d => R.dish[d].components.filter(c => rule.excludes.includes(cat(vocab, c))).map(c => ['ogs', 'dish', d, 'components', `"${c.ingredient}" ${c.category}`]))]); }
  if (made.length) lines.push(['flow', `${Cap(lows(R, made))} ${made.length > 1 ? 'are' : 'is'} made from one of those.`, made.map(d => ['flow', 'dish', d, 'derived_from'])]);
  for (const layer of ['flow', 'kit']) { const b = beside.filter(d => Object.values(R.dish).some(x => mergedFrom(R, x.key).includes(d)) === (layer === 'flow')); if (b.length) lines.push([layer, `${Cap(lows(R, b))} ${b.length > 1 ? 'finish' : 'finishes'} in the same dish as the ${lows(R, [...new Set(b.map(d => f.find(([k]) => k === d)[1].via))])}.`, layer === 'flow' ? [['flow', 'dish', 'meat-tray', 'derived_from']] : steps(R).filter(s => s.dishes.some(d => b.includes(d)) && s.holds_until).map(s => ['kit', 'step', s.key, 'holds_until'])]); }
  const bad = new Set(f.map(([d]) => d)), unknown = Object.values(R.dish).filter(d => d.family && !bad.has(d.key) && !known(R, d.key)).map(d => d.key);
  const fine = Object.values(R.dish).filter(d => d.family && !bad.has(d.key) && !unknown.includes(d.key)).map(d => d.key), warn = [];
  const other = [...new Set(fine.flatMap(d => R.dish[d].components.filter(c => c.category === 'ogs-category:other').map(c => c.ingredient)))];
  if (other.length && rule.excludes.some(c => ['meat', 'poultry', 'fish', 'seafood', 'dairy', 'egg'].includes(c))) warn.push(`OGS files the ${list(other)} under “other”, which no diet excludes. The recipe doesn’t say what ${other.length > 1 ? 'they are' : 'it is'} made from.`);
  if (unknown.length) warn.push(`Not known: ${list(unknown.map(d => lower(name(R, d))))}. The recipe doesn’t say what is in ${unknown.length > 1 ? 'them' : 'it'}.`);
  warn.push('By the categories alone: OGS’s other diets also need allergens, which aren’t recorded here. Don’t rely on it for an allergy.');
  return { lines, hit: bad, answer: `${bad.size ? `Not ${label}: ${list([...own, ...made, ...beside].map(d => lower(name(R, d))))}.` : `Nothing is ruled out.`} Fine by OGS’s rules: ${list(fine.map(d => lower(name(R, d))))}.`, warn, better: bad.size ? ['flow', 'kit'].find(k => !on.has(k)) : null };
}
export const KINDS = { alcohol: 'alcohol', pork: 'pork', dairy: 'dairy', wheat: 'wheat' };
export const unlisted = R => Object.values(R.dish).filter(d => d.unlisted).map(d => d.key);

export function contains(R, on, kind) {
  if (!on.has('food')) return { missing: ['food'] };
  const f = [...carriers(R, on, kind)].filter(([d]) => R.dish[d].family), by = how => f.filter(([, x]) => x.how === how).map(([d]) => d), own = by('own'), made = by('made'), beside = by('beside');
  const lines = [['food', `FoodOn classes these as ${kind}: ${own.map(d => R.dish[d].contains.filter(c => c.kind === kind).map(c => `${c.ingredient}${lower(name(R, d)) === c.ingredient ? '' : ` in the ${lower(name(R, d))}`}`).join(' and ')).join('; ')}.`, own.map(d => ['food', 'dish', d, 'contains'])]];
  if (made.length) lines.push(['flow', `${list(made.map(d => name(R, d)))} ${made.length > 1 ? 'have' : 'has'} it too, through what ${made.length > 1 ? 'they were' : 'it was'} made from.`, made.map(d => ['flow', 'dish', d, 'derived_from'])]);
  for (const layer of ['flow', 'kit']) { const b = beside.filter(d => Object.values(R.dish).some(x => mergedFrom(R, x.key).includes(d)) === (layer === 'flow')); if (b.length) lines.push([layer, `${list(b.map(d => name(R, d)))} ${b.length > 1 ? 'finish' : 'finishes'} in the same dish as ${list([...new Set(b.map(d => lower(name(R, f.find(([k]) => k === d)[1].via))))])}.`, layer === 'flow' ? [['flow', 'dish', 'meat-tray', 'derived_from']] : steps(R).filter(s => s.dishes.some(d => b.includes(d)) && s.holds_until).map(s => ['kit', 'step', s.key, 'holds_until'])]); }
  const none = unlisted(R).filter(d => !own.includes(d)), warn = [];
  if (kind === 'alcohol') warn.push('The brandy goes in just before the syrup comes off the boil. Nothing says how much is left, so the fruit salad stays on the list.');
  const beyond = own.flatMap(d => R.dish[d].contains.filter(c => c.kind === kind && c.assumed)), said = c => `${c.ingredient} (${c.assumed})`;
  const guess = beyond.filter(c => !c.told).map(said), told = beyond.filter(c => c.told);
  if (guess.length) warn.push(`Assumed, not in the recipe: ${[...new Set(guess)].join('; ')}.`);
  if (told.length) warn.push(`Not in the recipe, but confirmed by ${told[0].told.split(',')[0]}: ${[...new Set(told.map(said))].join('; ')}.`);
  if (none.length) warn.push(`Not known: ${list(none.map(d => lower(name(R, d))))}. The recipe doesn’t list what is in ${none.length > 1 ? 'them' : 'it'}.`);
  warn.push('Read from the recipe’s words, not from packets. Don’t rely on it for an allergy.');
  return { lines, hit: new Set(f.map(([d]) => d)), answer: [['In', own], ['Carried over into', made], ['Only sharing a dish with it', beside]].filter(([, x]) => x.length).map(([w, x]) => `${w}: ${list(x.map(d => lower(name(R, d))))}.`).join(' '), warn, better: ['flow', 'kit'].find(k => !on.has(k)) };
}

// What no single layer says about a dish: [sentence, the layers it took].
export function together(R, on, dish) {
  const out = [], n = d => lower(name(R, d));
  if (on.has('food')) for (const kind of Object.keys(KINDS)) { const c = carriers(R, on, kind).get(dish); if (c && c.how !== 'own') out.push([c.how === 'made' ? `Carries ${kind}, through the ${n(c.via)}.` : `Ends up in one dish with the ${n(c.via)}, so it meets ${kind}.`, ['food', on.has('flow') && (c.how === 'made' || Object.values(R.dish).some(x => mergedFrom(R, x.key).includes(dish))) ? 'flow' : 'kit']]); }
  if (on.has('time') && on.has('kit')) for (const s of steps(R)) if (s.at && parts(R, s).includes(dish)) {
    const t = (s.at_latest ?? s.at).ticks, q = s.equipment[0], all = occupying(R, q, t), cap = R.equipment[q].compartments, others = all.filter(x => x !== s).flatMap(x => parts(R, x)).map(n);
    if (others.length) out.push([`${-t / 60} minutes before serving it shares the ${R.equipment[q].equipment_name.toLowerCase()} with the ${list(others)}.${cap && all.length >= cap ? ' That fills it.' : ''}`, ['time', 'kit']]);
  }
  return out;
}

// The dish as schema.org would publish it: a rendering of what is known, not new knowledge.
export function recipe(R, dish) {
  const d = R.dish[dish], ss = steps(R).filter(s => s.dishes.includes(dish));
  const ingredients = [...d.derived_from.map(x => lower(name(R, x))), ...d.contains.map(c => { const a = ss.flatMap(s => s.amounts).filter(a => a.of_what === c.ingredient); return a.length ? a.map(a => measure(a, 1, true)).join(' and ') : c.ingredient; })];
  return { '@context': 'https://schema.org', '@type': 'Recipe', name: d.dish_name, ...(ingredients.length ? { recipeIngredient: [...new Set(ingredients)] } : {}),
    tool: [...new Set(ss.map(s => R.equipment[s.equipment[0]].equipment_name))].map(name => ({ '@type': 'HowToTool', name })),
    recipeInstructions: ss.map(s => ({ '@type': 'HowToStep', text: s.shown.instruction_rendered.replace(/\{\{#[^}]*\}\}/g, '…') })) };
}

// ---- Amounts ---------------------------------------------------------------------------------------
const UNIT = { 'unit:OZ': ['oz', 28.35, 'g'], 'unit:PINT_UK': ['pint', 568.26, 'ml'], 'unit:MilliL': ['ml', 1, 'ml'], 'unit:TBSP': ['tbsp', 1, 'tbsp'], 'unit:LB': ['lb', 1, 'lb'], 'unit:NUM': ['', 1, ''] };
const LOOSE = new Set(['to taste', 'if possible']);   // said, but not an amount
const num = n => { const w = Math.floor(n), f = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[n - w]; return f ? `${w || ''}${f}` : String(+n.toFixed(1)); };
const some = (lo, hi, unit) => `${num(lo)}${hi > lo ? ` to ${num(hi)}` : ''}${unit ? ` ${unit}` : ''}`;
// One amount as the recipe has it: "½ oz", "a small knob".
export function measure(a, times = 1, name = false) {
  const it = name ? ` ${a.of_what}` : '';
  if (a.words) return LOOSE.has(a.words) ? `${a.of_what ? (name ? `${a.of_what}, ` : '') : ''}${a.words}` : `${a.words}${name ? `${/knob/.test(a.words) ? ' of' : ''}${it}` : ''}`;
  const u = [a.measure === 'large' ? 'large' : null, UNIT[a.unit][0] || (a.measure && a.measure !== 'large' ? a.measure + (a.value * times > 1 ? 's' : '') : null)].filter(Boolean).join(' ');
  return `${a.about ? 'about ' : ''}${some(a.value * times, (a.value_to ?? a.value) * times, u)}${it}`;
}
// Everything to buy: each ingredient once, with the dishes that want it and what they want in total.
export function shopping(R, times = 1) {
  const items = new Map(), n = d => lower(name(R, d));
  // One line for each thing to buy. Two names FoodOn gives the same class are one thing: a carrot for the ham and the carrots.
  for (const d of Object.values(R.dish)) for (const c of d.contains) if (c.ingredient !== 'water') { const k = c.food_class ?? c.ingredient; if (!items.has(k)) items.set(k, { ingredient: c.ingredient, names: new Set(), dishes: [] }); const it = items.get(k); it.names.add(c.ingredient); if (c.ingredient.length > it.ingredient.length) it.ingredient = c.ingredient; if (!it.dishes.includes(d.key)) it.dishes.push(d.key); }
  for (const it of items.values()) {
    const sums = new Map(), words = [], given = new Set(); it.parts = []; let about = false, amount = false;
    for (const s of steps(R)) for (const a of s.amounts) if (it.names.has(a.of_what)) {
      given.add(s.key); it.parts.push(`${n(s.dishes[0])} ${measure(a, times)}`);
      if (a.words) { words.push(`${a.words}${times > 1 && !LOOSE.has(a.words) ? ` (×${num(times)})` : ''}`); if (!LOOSE.has(a.words)) amount = true; continue; }
      const [, by, unit] = UNIT[a.unit], k = unit || a.measure || '', t = sums.get(k) ?? [0, 0]; about ||= !!a.about;
      sums.set(k, [t[0] + a.value * by * times, t[1] + (a.value_to ?? a.value) * by * times]);
    }
    // Where a step uses it but gives no amount. With the plan layer that is known step by step (the ham takes cloves
    // twice, the second time with no amount); without it, only dish by dish.
    const takes = s => s.actions.some(a => a.takes.split(' + ').some(t => it.names.has(t))), byStep = steps(R).some(s => s.actions.length);
    const short = byStep ? [...new Set(steps(R).filter(s => takes(s) && !given.has(s.key)).flatMap(s => s.dishes))] : it.dishes.filter(d => !steps(R).some(s => given.has(s.key) && s.dishes.includes(d)));
    const nice = (x, u) => u === 'ml' || u === 'g' ? Math.round(x) : x;
    const total = [...sums].map(([u, [lo, hi]]) => `${about ? 'about ' : ''}${some(nice(lo, u), nice(hi, u), ['tin', 'slice', 'spoonful'].includes(u) && hi > 1 ? `${u}s` : u)}`);
    it.known = amount || total.length > 0; it.total = [...total, ...words, ...(short.length && (total.length || words.length) ? [`some for the ${list(short.map(n))}`] : [])].join(' + ');
  }
  return [...items.values()].sort((a, b) => a.ingredient.localeCompare(b.ingredient));
}
