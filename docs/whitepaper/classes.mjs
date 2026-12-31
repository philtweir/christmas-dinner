// Do the layers agree about what things are? laws.mjs checks that no two layers give one slot different values;
// this checks their classes, against the axioms the ontologies' publishers state (axioms.json).
//
//   node docs/whitepaper/classes.mjs        (after `node build.mjs`)
//
// Three ways of putting the layers together are compared:
//   flat           every layer's statements about one identifier are about one thing
//   one graph each a layer's statements are about that layer's own thing, and nothing is inferred across layers
//   identity       for each model, only the layers that relations.json relates to the base by owl:sameAs are about
//                  one thing (the paper's section 3)
// It is a check for one kind of contradiction, not a full reasoner: a thing's classes are those it is given and
// those the domains and ranges of its properties imply, with every class above them; it is contradictory if two of
// those are declared disjoint. A contradiction in the flat reading is a finding, not a failure, and is printed.
// It exits 1 only if a layer contradicts itself under the published axioms, or relations.json claims an identity
// that the axioms and alignments refute.
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const { layers } = read('../../dist/recipe-book-layers.json');
const axioms = read('axioms.json');
const { alignments } = read('alignments.json');
const relations = read('relations.json');

const index = pairs => pairs.reduce((m, [a, b]) => m.set(a, [...(m.get(a) ?? []), b]), new Map());
const above = up => { const known = new Map(); return start => {
  if (!known.has(start)) { const seen = new Set([start]); for (const t of seen) for (const b of up.get(t) ?? []) seen.add(b); known.set(start, seen); }
  return known.get(start); }; };
const [domain, range] = [index(axioms.domain), index(axioms.range)];
const propertiesAbove = above(index(axioms.subPropertyOf));
const list = x => (x == null ? [] : Array.isArray(x) ? x : [x]);
const short = iri => iri.split(/[/#]/).pop();

// Every statement of a class: thing -> [{ layer, class, why }]. A thing is a record, or a group's entry.
const things = new Map(), names = new Map();
const say = (thing, layer, cls, why) => things.set(thing, [...(things.get(thing) ?? []), { layer, class: cls, why }]);
for (const [layer, { graphs, resources }] of Object.entries(layers)) for (const [model, graph] of Object.entries(graphs)) {
  const nodes = new Map(graph.nodes.map(n => [n.nodeid, n])), root = graph.nodes.find(n => n.istopnode);
  const into = new Map(graph.edges.map(e => [e.rangenode_id, e]));
  for (const { resourceinstance: { resourceinstanceid: id, name }, tiles } of resources[model] ?? []) {
    names.set(id, `${model} "${name}"`);
    for (const c of list(root.ontologyclass)) say(id, layer, c, 'as its class');
    const byId = new Map(tiles.map(t => [t.tileid, t]));
    const thingAt = (nodeid, tile) => {
      const group = nodes.get(nodeid).nodegroup_id;
      if (group == null) return id;
      let t = tile; while (t && t.nodegroup_id !== group) t = byId.get(t.parenttile_id);
      return t && `${t.tileid}/${nodeid}`;
    };
    for (const tile of tiles) for (const node of graph.nodes) {
      if (node.nodegroup_id !== tile.nodegroup_id || node === root) continue;
      const value = tile.data[node.nodeid], semantic = node.datatype === 'semantic';
      if (!semantic && (value == null || value === '' || (typeof value === 'object' && !Object.keys(value).length))) continue;
      const edge = into.get(node.nodeid), subject = thingAt(edge.domainnode_id, tile);
      if (!subject) continue;
      const objects = semantic ? [`${tile.tileid}/${node.nodeid}`]
        : node.datatype.startsWith('resource-instance') ? list(value).map(v => v.resourceId) : [];
      for (const p of edge.ontologyproperty ? propertiesAbove(edge.ontologyproperty) : []) {
        for (const c of domain.get(p) ?? []) say(subject, layer, c, `by using ${short(p)}`);
        for (const o of objects) for (const c of range.get(p) ?? []) say(o, layer, c, `as the value of ${short(p)}`);
      }
      for (const o of objects) { names.has(o) || names.set(o, `${model}.${node.alias}`); for (const c of list(node.ontologyclass)) say(o, layer, c, 'as its class'); }
    }
  }
}

function clashes(extra, flat) {
  const classesAbove = above(index([...axioms.subClassOf, ...extra]));
  const found = [];
  for (const [thing, statements] of things) for (const [a, b] of axioms.disjointWith)
    for (const x of statements) if (classesAbove(x.class).has(a))
      for (const y of statements) if ((flat || x.layer === y.layer) && classesAbove(y.class).has(b))
        found.push({ thing, layers: [...new Set([x.layer, y.layer])].filter(l => l !== 'base').sort(), axiom: `${short(a)} / ${short(b)}`,
          reason: [x, y].map(s => `${short(s.class)} ${s.why}`).join(', and ') });
  return found;
}

const switchable = Object.keys(layers).filter(l => l !== 'base');
const combinations = 2 ** switchable.length;
let failed = false;
console.log(`${switchable.length} layers and the base; ${things.size} things (records and their entries); axioms from ${axioms.sources.map(s => s.name).join(', ')}, read ${axioms.read}`);
for (const [title, extra] of [['published axioms only', []], [`and ${alignments.length} alignments of our own`, alignments.map(a => [a.class, a.beneath])]]) {
  const flat = clashes(extra, true), apart = clashes(extra, false);
  const sets = [...new Set(flat.map(c => c.layers.join('+')))].map(s => s.split('+').filter(Boolean));
  const smallest = sets.filter(s => !sets.some(t => t.length < s.length && t.every(l => s.includes(l))));
  let clashing = 0;
  for (let on = 0; on < combinations; on++) if (smallest.some(s => s.every(l => on >> switchable.indexOf(l) & 1))) clashing++;
  const count = found => new Set(found.map(c => c.thing)).size;
  console.log(`${title}:`);
  console.log(`  flat: ${count(flat)} things contradictory, under ${clashing} of ${combinations} combinations of layers; one graph each: ${count(apart)}`);
  const kinds = new Map(); // by axiom and model
  for (const c of flat) { const k = `${(names.get(c.thing) ?? '').split(/[ .]/)[0]}, ${c.axiom}`; kinds.set(k, [...(kinds.get(k) ?? []), c]); }
  for (const [k, found] of kinds) {
    const example = found.find(c => c.layers.length === 2) ?? found[0];
    console.log(`    ${k}: ${count(found)}; e.g. ${names.get(example.thing)}, ${example.layers.join(' with ')}: ${example.reason}`);
    console.log(`      between ${[...new Set(found.map(c => c.layers.join('+')))].join(', ')}`);
  }
  if (!extra.length && apart.length) failed = true;
}

// The identity subset, model by model: the base and the layers whose relation to it is owl:sameAs.
const SAME = 'http://www.w3.org/2002/07/owl#sameAs';
const modelOf = new Map();   // record -> model
for (const { resources } of Object.values(layers)) for (const [m, rs] of Object.entries(resources)) for (const r of rs) modelOf.set(r.resourceinstance.resourceinstanceid, m);
const speaks = new Map(Object.keys(layers.base.graphs).map(m => [m, new Set()]));   // model -> layers that describe or point to its records
for (const [thing, statements] of things) if (modelOf.has(thing)) for (const s of statements) speaks.get(modelOf.get(thing)).add(s.layer);
const relation = (layer, model) => relations.except.find(e => e.layer === layer && e.model === model)?.property ?? relations.default;
const everywhere = [...speaks].reduce((n, [, ls]) => n + ls.size, 0);
console.log(`identity subsets, from relations.json (${everywhere} layer and model pairs, ${relations.except.length} of them not owl:sameAs):`);
for (const [title, extra] of [['base kinds not defined', []], ['base kinds defined, by the alignments', alignments.map(a => [a.class, a.beneath])]]) {
  const classesAbove = above(index([...axioms.subClassOf, ...extra]));
  console.log(`  ${title}:`);
  for (const [model, ls] of speaks) {
    const kind = list(layers.base.graphs[model].nodes.find(n => n.istopnode).ontologyclass);
    const records = [...things].filter(([t]) => modelOf.get(t) === model);
    // For each record and axiom, the layers that put it on each side; the base's kind is always there.
    const sides = records.flatMap(([thing, st]) => axioms.disjointWith.map(ab => [thing, ...ab.map(side =>
      [...kind.map(c => ({ layer: 'base', class: c })), ...st].filter(s => classesAbove(s.class).has(side)).map(s => s.layer))])).filter(([, a, b]) => a.length && b.length);
    const refuted = on => new Set(sides.filter(([, a, b]) => [a, b].every(side => side.some(l => l === 'base' || on.has(l)))).map(([t]) => t)).size;
    const all = [...ls], same = all.filter(l => relation(l, model) === SAME);
    const holds = Array.from({ length: 2 ** all.length }, (_, i) => all.filter((_, k) => i >> k & 1)).filter(s => !refuted(new Set(s)));
    const maximal = holds.filter(s => !holds.some(t => t.length > s.length && s.every(l => t.includes(l))));
    const n = refuted(new Set(same));
    console.log(`    ${model}: owl:sameAs for all ${all.length} layers refuted on ${refuted(ls)} of ${records.length} records; for the ${same.length} stated, on ${n}; `
      + `${maximal.length} maximal consistent set${maximal.length > 1 ? 's' : ''}, leaving out ${maximal.map(s => all.filter(l => !s.includes(l)).join('+') || 'none').join(' or ')}`);
    if (n) failed = true;
  }
}
console.log(failed ? 'a layer contradicts itself, or a stated identity is refuted' : 'classes ok: no layer contradicts itself, and no stated identity is refuted');
process.exit(failed ? 1 : 0);
