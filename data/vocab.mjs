// The kinds the page asks about, as FoodOn classes; a class is of a kind if FoodOn puts it under one.
export const ROOTS = { alcohol: ['FOODON:00001579'], pork: ['FOODON:00001038'], dairy: ['FOODON:00001256'], wheat: ['FOODON:00001141', 'FOODON:00003395'] };
const under = (vocab, c, r) => c === r || r in (vocab[c]?.under ?? {});
export const kindOf = (vocab, c) => Object.keys(ROOTS).find(k => ROOTS[k].some(r => under(vocab, c, r))) ?? null;
export function lineage(vocab, c, kind) {
  const r = ROOTS[kind].find(r => under(vocab, c, r));
  return `${c} (${vocab[c].label}) rdfs:subClassOf ${r} (${vocab[c].under[r] ?? vocab[r]?.label}), says FoodOn`;
}

// Wikidata's own path from one class up to another, as ids; null if it has none.
export function path(vocab, from, to) {
  const seen = new Set([from]); let rows = [[from]];
  while (rows.length) { const hit = rows.find(r => r.at(-1) === to); if (hit) return hit;
    rows = rows.flatMap(r => (vocab[r.at(-1)]?.parents ?? []).filter(x => !seen.has(x) && seen.add(x)).map(x => [...r, x])); }
  return null;
}
// Which of the kitchen's other appliances this one is a kind of, with the path that says so.
export const kinOf = (vocab, R, k) => Object.values(R.equipment).filter(q => q.key !== k && q.equipment_class && R.equipment[k].equipment_class).map(q => [q.key, path(vocab, R.equipment[k].equipment_class, q.equipment_class)]).filter(([, p]) => p);
export const climb = (vocab, p) => p.slice(1).map((t, i) => `${p[i]} (${vocab[p[i]].label}) wdt:P279 ${t} (${vocab[t].label}), says Wikidata`);

// ---- Where to read about a term ---------------------------------------------------------------------
// The readable page for a term we use from someone else's vocabulary; null for our own (kit:, ex:).
export const HOME = { kit: ['Wikidata', 'https://www.wikidata.org/'], food: ['FoodOn', 'https://foodon.org/'], plan: ['P-Plan', 'http://purl.org/net/p-plan'], flow: ['PROV-O', 'https://www.w3.org/TR/prov-o/'], time: ['OWL-Time', 'https://www.w3.org/TR/owl-time/'], qty: ['QUDT', 'https://qudt.org/'], ogs: ['OGS', 'https://opengastronomy.org/'] };
const RDF = { 'rdf:type': 'https://www.w3.org/TR/rdf-schema/#ch_type', 'rdfs:subClassOf': 'https://www.w3.org/TR/rdf-schema/#ch_subclassof' };
export function page(term) {
  const [p, n] = term.split(/:(.*)/s);
  if (RDF[term]) return RDF[term];
  if (term === 'foodon:has ingredient') return page('FOODON:00002420');
  // OLS rather than purl.obolibrary.org, which lands on a page of XML.
  if (/^(FOODON|UBERON|CHEBI|ENVO|PO)$/.test(p)) return `https://www.ebi.ac.uk/ols4/ontologies/foodon/${n === '00002420' ? 'properties' : 'classes'}/${encodeURIComponent(encodeURIComponent(`http://purl.obolibrary.org/obo/${p}_${n}`))}`;
  // OGS: a term goes to its entry in OGS's glossary, a property to the section of the standard that defines it.
  const g = { 'ogs-category': 'ingredient-categories', 'ogs-method': 'cooking-methods', 'ogs-course': 'courses', 'ogs-diet': 'diets' }[p];
  if (g) return `https://opengastronomy.org/glossary/${g}/#${n.replaceAll('_', '-')}`;   // its anchors: slow-cooked for slow_cooked
  if (p === 'ogs') return `https://opengastronomy.org/standard/${OGS_SPEC[n]}`;
  if (p === 'fdc') return `https://fdc.nal.usda.gov/food-details/${n}/nutrients`;
  if (p === 'wd') return `https://www.wikidata.org/wiki/${n}`;
  if (p === 'wdt') return `https://www.wikidata.org/wiki/Property:${n}`;
  return { prov: `https://www.w3.org/TR/prov-o/#${n}`, time: `https://www.w3.org/TR/owl-time/#time:${n}`, 'p-plan': `http://purl.org/net/p-plan#${n}`, qudt: `https://qudt.org/schema/qudt/${n}`, unit: `https://qudt.org/vocab/unit/${n}` }[p] ?? null;
}
const OGS_SPEC = { course: 'comp/#71-courses', category: 'comp/#72-ingredient-categories', components: 'comp/#6-composition-structure', cooking_method: 'comp/#3-cooking-methods-vocabulary',
  sweet: 'sense/#3-basic-tastes', salty: 'sense/#3-basic-tastes', fat: 'sense/#4-structural-attributes', alcohol_heat: 'sense/#4-structural-attributes', source: 'sense/#7-confidence-model', method: 'sense/#7-confidence-model' };
const TERM = /(?<![\w:/-])(ogs-(?:category|method|course|diet):[a-z_]+|ogs:[a-z_]+|fdc:\d+|foodon:has ingredient|wd:Q\d+|wdt:P\d+|(?:FOODON|UBERON|CHEBI|ENVO|PO):\d+|(?:prov|time|p-plan|qudt|unit|rdfs?):[A-Za-z][\w]*)/g;
export const terms = text => [...String(text).matchAll(TERM)].map(m => m[0]);
export const away = (url, html) => `<a class="away" href="${url}" target="_blank" rel="noopener noreferrer">${html}</a>`;
// A statement's text (already escaped) with its terms linked out, and our own records linked to their pages.
export const linked = (html, has) => html.replace(TERM, t => page(t) ? away(page(t), t) : t)
  .replace(/(?<![\w:/#-])(dish|step|equipment):([\w-]+)/g, (t, m, k) => has(m, k) ? `<a href="#explain/${m}/${k}">${t}</a>` : t);
