// The white paper's propositions (its section 2), checked: node docs/whitepaper/laws.mjs   (after `node build.mjs`)
//  1. On the book's own layers: every stack is concordant, and its reading is the union of what its layers say,
//     under every subset of the layers that hold each record, whatever the priority order.
//  2. On random stacks made to disagree: the reading follows the priority order, as the model says it must;
//     and what the implementation does when single entries do not share derived identifiers.
// Exits 1 if a proposition fails on the book's data. The random part reports; it is seeded, so it repeats.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const require = createRequire(path.join(root, 'package.json'));
const N = require('@alizarin/napi');
const d = JSON.parse(fs.readFileSync(path.join(root, 'dist/recipe-book-layers.json'), 'utf8'));
const L = [...d.layer_info].sort((a, b) => a.stack - b.stack).map(l => l.key);
const models = Object.keys(d.layers.base.graphs);
const compose = (top, base, overlays) => N.composeResourceLayers(JSON.stringify(top), base, overlays, true);
const valued = t => Object.keys(t.data).length > 0;
const canon = ts => JSON.stringify(ts.map(t => JSON.stringify([t.tileid, t.nodegroup_id, t.parenttile_id, Object.entries(t.data).sort()])).sort());
const fail = [];

// --- 1a. Concordance: no two layers give different values in one single slot (record, single group, parent).
const single = new Set();
for (const k of ['base', ...L]) for (const g of Object.values(d.layers[k].graphs)) for (const x of g.nodegroups) if (x.cardinality !== 'n') single.add(x.nodegroupid);
const slots = new Map();
let entries = 0;
for (const k of L) for (const m of models) for (const r of d.layers[k].resources[m]) for (const t of r.tiles) {
  entries++;
  if (!single.has(t.nodegroup_id)) continue;
  const s = `${r.resourceinstance.resourceinstanceid}|${t.nodegroup_id}|${t.parenttile_id}`;
  (slots.get(s) ?? slots.set(s, []).get(s)).push({ k, t });
}
const shared = [...slots.values()].filter(v => v.length > 1);
const same = shared.filter(v => new Set(v.map(x => JSON.stringify(x.t.data))).size === 1).length;
const placeholder = shared.filter(v => new Set(v.map(x => JSON.stringify(x.t.data))).size > 1 && new Set(v.filter(x => valued(x.t)).map(x => JSON.stringify(x.t.data))).size <= 1).length;
const disagree = shared.length - same - placeholder;
const derivedIds = shared.every(v => new Set(v.map(x => x.t.tileid)).size === 1);
if (disagree) fail.push(`${disagree} single slots where two layers give different values`);
if (!derivedIds) fail.push('a single slot held by two layers under different entry identifiers');

// --- 1b. Union, and off means off: for every record and every subset of the layers that hold it.
const graphsOf = new Map();
const graphs = (m, ks) => {
  const key = `${m}|${ks}`;
  if (!graphsOf.has(key)) { const g = ['base', ...ks].map(k => d.layers[k].graphs[m]).filter(Boolean); graphsOf.set(key, [JSON.stringify(g[0]), JSON.stringify(g.slice(1))]); }
  return graphsOf.get(key);
};
let records = 0, cases = 0, notUnion = 0, warned = 0, orderMatters = 0;
for (const m of models) {
  const parts = new Map();
  for (const k of L) for (const r of d.layers[k].resources[m]) { const id = r.resourceinstance.resourceinstanceid; (parts.get(id) ?? parts.set(id, []).get(id)).push([k, r]); }
  for (const held of parts.values()) {
    records++;
    for (let mask = 1; mask < (1 << held.length); mask++) {
      const on = held.filter((_, i) => mask >> i & 1), [base, overlays] = graphs(m, on.map(x => x[0]));
      const top = on.map(x => x[1]).reverse(), out = compose(top, base, overlays);
      const union = new Map();   // by entry identifier; an entry with no values gives way to one with
      for (const [, r] of on) for (const t of r.tiles) { const o = union.get(t.tileid); if (!o || !valued(o)) union.set(t.tileid, t); }
      const c = canon(out.resource.tiles);
      cases++;
      if (c !== canon([...union.values()])) notUnion++;
      if (out.warnings.length) warned++;
      if (canon(compose([...top].reverse(), base, overlays).resource.tiles) !== c) orderMatters++;
    }
  }
}
if (notUnion) fail.push(`${notUnion} readings that are not the union of their layers`);
if (warned) fail.push(`${warned} readings with warnings`);
if (orderMatters) fail.push(`${orderMatters} readings that change with the priority order`);

// --- 1c. The models: where two layers describe one field, group or link, what differs.
let fields = 0, fieldsShared = 0, termsDiffer = 0, groupsDiffer = 0, linkTermsDiffer = 0;
const twoFields = [];   // one identifier that two layers use for different fields
for (const m of models) {
  const seen = new Map(), groups = new Map(), links = new Map();
  for (const k of ['base', ...L]) {
    const g = d.layers[k].graphs[m];
    if (!g) continue;
    for (const { ontologyclass, parentproperty, ...rest } of g.nodes) {
      fields++;
      const was = seen.get(rest.nodeid), now = JSON.stringify(rest), groupOf = id => g.nodes.find(x => x.nodeid === id)?.alias;
      if (was) { fieldsShared++; if (was.now !== now) twoFields.push(`${m}.${rest.alias} (${was.k}: in ${was.group}; ${k}: in ${groupOf(rest.nodegroup_id)})`); else if (was.parentproperty !== parentproperty) termsDiffer++; }
      else seen.set(rest.nodeid, { now, parentproperty, k, group: groupOf(rest.nodegroup_id) });
    }
    for (const x of g.nodegroups) { const s = JSON.stringify(x); if (groups.has(x.nodegroupid) && groups.get(x.nodegroupid) !== s) groupsDiffer++; groups.set(x.nodegroupid, s); }
    for (const e of g.edges) { const key = `${e.domainnode_id}>${e.rangenode_id}`; if (links.has(key) && links.get(key) !== e.ontologyproperty) linkTermsDiffer++; links.set(key, e.ontologyproperty); }
  }
}
if (groupsDiffer) fail.push(`${groupsDiffer} groups that two layers describe differently`);

console.log(`the book's layers: ${records} records, ${entries} entries, ${slots.size} single slots; ${shared.length} held by more than one layer:`);
console.log(`  ${same} with identical values, ${placeholder} where the others hold an empty entry, ${disagree} in disagreement; identifiers derived: ${derivedIds}`);
console.log(`  ${cases} readings (every subset of the layers holding each record): ${notUnion} not the union, ${warned} with warnings, ${orderMatters} changed by reversing the priority order`);
console.log(`  models: ${fields} field descriptions, ${fieldsShared} of fields another layer also describes; ${termsDiffer} differ only in the property term; ${groupsDiffer} groups differ`);
if (twoFields.length) console.log(`  TO FIX: ${twoFields.length} identifier that two layers use for different fields: ${twoFields.join('; ')}`);

// --- 2. Random stacks of three layers over one record, made to disagree: a single group (two fields), a single
// group under it, and a list. `derived`: the single group's entry has one identifier in every layer.
let seed = 20261230;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const G = structuredClone(d.layers.base.graphs.dish), top = G.nodes[0];
const [S, S2, M, C] = ['a1', 'a2', 'b1', 'c1'].map(x => `00000000-0000-4000-8000-0000000000${x}`);
for (const [id, group] of [[S, S], [S2, S], [M, M], [C, C]]) G.nodes.push({ ...structuredClone(top), nodeid: id, alias: `f${id.slice(-2)}`, name: `f${id.slice(-2)}`, nodegroup_id: group, istopnode: false, datatype: 'string' });
G.nodegroups = [[S, '1', null], [M, 'n', null], [C, '1', S]].map(([nodegroupid, cardinality, parentnodegroup_id]) => ({ nodegroupid, cardinality, parentnodegroup_id, legacygroupid: null }));
const GJ = JSON.stringify(G), rid = '11111111-1111-4111-8111-111111111111';
let n = 0;
const uid = () => `22222222-2222-4222-8222-${String(++n).padStart(12, '0')}`, v = () => ({ en: { direction: 'ltr', value: `v${rnd() * 3 | 0}` } });
function layer(derived, nested) {
  const tiles = [], add = (group, data, parent = null, id = uid()) => { tiles.push({ tileid: id, nodegroup_id: group, parenttile_id: parent, resourceinstance_id: rid, sortorder: 0, data }); return id; };
  if (rnd() < 0.7) { const data = { [S]: v() }; if (rnd() < 0.5) data[S2] = v(); const p = add(S, data, null, derived ? '33333333-3333-4333-8333-333333333333' : uid()); if (nested && rnd() < 0.5) add(C, { [C]: v() }, p); }
  for (let i = rnd() * 3 | 0; i > 0; i--) add(M, { [M]: v() });
  return { resourceinstance: { resourceinstanceid: rid, graph_id: G.graphid, graph_publication_id: null, name: 'x', descriptors: {}, legacyid: null }, tiles, metadata: {} };
}
const values = ts => JSON.stringify(ts.filter(valued).map(t => JSON.stringify([t.nodegroup_id, Object.entries(t.data).sort()])).sort());
const twoInASlot = ts => { const c = {}; for (const t of ts) if (t.nodegroup_id !== M) c[`${t.nodegroup_id}|${t.parenttile_id}`] = (c[`${t.nodegroup_id}|${t.parenttile_id}`] ?? 0) + 1; return Object.values(c).some(x => x > 1); };
const f = ls => compose(ls, GJ, '[]');
console.log(`random stacks of three layers that may disagree (3,000 each):`);
for (const [derived, nested] of [[true, false], [true, true], [false, false], [false, true]]) {
  const r = { order: 0, silent: 0, lists: 0, regroup: 0, twoInASlot: 0 };
  for (let i = 0; i < 3000; i++) {
    const [a, b, c] = [layer(derived, nested), layer(derived, nested), layer(derived, nested)], abc = f([a, b, c]), ref = values(abc.resource.tiles);
    if (values(f([c, b, a]).resource.tiles) !== ref) { r.order++; if (!abc.warnings.length) r.silent++; }
    const all = x => x.filter(t => t.nodegroup_id === M).map(t => t.tileid).sort().join();
    if (all(abc.resource.tiles) !== all([...a.tiles, ...b.tiles, ...c.tiles])) r.lists++;
    if (values(f([f([a, b]).resource, c]).resource.tiles) !== ref || values(f([a, f([b, c]).resource]).resource.tiles) !== ref) r.regroup++;
    if (twoInASlot(abc.resource.tiles)) r.twoInASlot++;
  }
  console.log(`  ${derived ? 'derived' : 'separate'} identifiers${nested ? ', nested single group' : ''}: priority order changes the reading in ${r.order} (${r.silent} without a warning); lists not the union in ${r.lists}; reading a reading differs in ${r.regroup}; two entries left in one single slot in ${r.twoInASlot}`);
}

if (fail.length) { console.error(`\nFAILED on the book's layers:\n  ${fail.join('\n  ')}`); process.exit(1); }
console.log('laws ok');
