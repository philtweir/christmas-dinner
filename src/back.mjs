// The back of the page: the records behind it, as Alizarin holds them. A tree of the nodegroups the active
// layers give, then one column per layer, bottom of the stack on the left, each with what that layer alone
// holds (greyed when its tab is off), and on the right what Alizarin resolves from the active layers.
import * as A from 'alizarin';
import { esc } from './esc.mjs';
import { stackOf, withModel } from './records.mjs';

const T = A.staticTypes;
export const NS = [['https://schema.org/', 'schema'], ['http://purl.org/net/p-plan#', 'p-plan'], ['http://www.w3.org/ns/prov#', 'prov'], ['http://www.w3.org/2006/time#', 'time'],
  ['http://qudt.org/schema/qudt/', 'qudt'], ['http://purl.obolibrary.org/obo/', 'obo'], ['https://opengastronomy.org/', 'ogs'], ['https://example.org/kit#', 'kit'],
  ['https://example.org/recipe-book#', 'ex'], ['http://www.w3.org/1999/02/22-rdf-syntax-ns#', 'rdf'], ['http://www.w3.org/2000/01/rdf-schema#', 'rdfs'], ['http://www.w3.org/ns/dcat#', 'dcat'], ['http://purl.org/dc/terms/', 'dct']];
const curie = iri => { if (!iri) return ''; const [ns, p] = NS.find(([n]) => iri.startsWith(n)) ?? ['', '']; return `${p}:${iri.split(/[#/]/).pop()}`; };
const curies = v => (Array.isArray(v) ? v : String(v ?? '').split(',')).filter(Boolean).map(curie).join(' + ');

// A symbol for each model, beside a record's name and beside every link to one: a plate, steps, a pot, a sprig, a stack, a leaf of paper.
const SYMBOL = {
  dish: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
  layer: '<path d="M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
  step: '<path d="M3 20h6v-5h6v-5h6V4"/>',
  equipment: '<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2 11h3M19 11h3M9 6.5h6"/>',
  ingredient: '<path d="M5 19C5 11 10 6 19 5c0 8-5 13-14 14zM5 19l8-8"/>',
  page: '<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7"/>' };
export const symbol = m => `<svg class="sym" viewBox="0 0 24 24" width="15" height="15" role="img" aria-label="${m}"><title>${m}</title><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SYMBOL[m]}</g></svg>`;
const held = new Map();
// What a stack of layers holds for one record, in Alizarin's display form: { root, cls } (null: nothing held).
function show(data, model, stack, id) {
  const gs = stack.map(l => data.layers[l].graphs[model]).filter(Boolean), rs = stack.map(l => data.layers[l].resources[model]?.find(r => r.resourceinstance.resourceinstanceid === id)).filter(Boolean).reverse();
  return withModel(data, model, stack, async w => {
    const cls = curies(w.getNodeObjectFromAlias(model).ontologyClass);
    if (!rs.length) return { root: null, cls };
    const { resource } = A.composeResourceLayers(rs, gs[0], gs.slice(1), true);
    const vm = await w.fromStaticResource(T.Resource.create({ ...resource, tiles_loaded: true }), false, false);
    return { root: (await vm.forDisplayJson(true, 'en')).root, cls };
  });
}
const alone = (data, model, l, id) => {   // a layer on its own, over the base: the same whatever is switched on
  const k = `${model}/${l}/${id}`;
  if (!held.has(k)) held.set(k, data.layers[l].graphs[model] || l === 'base' ? show(data, model, l === 'base' ? ['base'] : ['base', l], id) : Promise.resolve(null));
  return held.get(k);
};

// The nodegroups the active layers give, as a tree: every layer's node with one alias is the same node.
function tree(data, model, stack) { return withModel(data, model, stack, w => {
  const gs = stack.map(l => data.layers[l].graphs[model]).filter(Boolean), nodes = new Map(), kids = new Map(), card = new Map();
  for (const g of gs) {
    for (const n of g.nodes) if (!nodes.has(n.nodeid)) nodes.set(n.nodeid, n);
    for (const ng of g.nodegroups ?? []) card.set(ng.nodegroupid, ng.cardinality);
    for (const e of g.edges) { const ks = kids.get(e.domainnode_id) ?? []; if (!ks.includes(e.rangenode_id)) kids.set(e.domainnode_id, [...ks, e.rangenode_id]); }
  }
  const modelOf = Object.fromEntries(Object.entries(data.layers.base.graphs).map(([m, g]) => [g.graphid, m]));
  const grow = id => { const n = nodes.get(id); return { alias: n.alias, semantic: n.datatype === 'semantic', many: n.nodegroup_id === id && card.get(id) === 'n', to: modelOf[n.config?.graphs?.[0]?.graphid], tos: (n.config?.graphs ?? []).map(g => modelOf[g.graphid]),
    prop: curie(w.getNodeObjectFromAlias(n.alias).parentProperty), kids: (kids.get(id) ?? []).filter(k => nodes.has(k)).map(grow) }; };
  return grow(gs[0].nodes.find(n => n.istopnode).nodeid);
}); }

// A value as text: a localised string's, an entry's own, or (a summary an Aggregate wrote) the object, as JSON.
const text = v => v == null || v === '' ? '' : Array.isArray(v) ? v.map(text).filter(Boolean).join(', ')
  : typeof v === 'object' ? ['_', 'en', 'value', 'label'].some(k => k in v) ? text(v._ ?? v.en?.value ?? v.en ?? v.value ?? v.label ?? '') : JSON.stringify(v) : String(v);
const own = v => v && typeof v === 'object' && !Array.isArray(v) ? v._ ?? (v.en != null ? v : null) : v;   // a node with children carries its own value as _
// Rows: [{ pre, label, prop, path, fold, cells }], cells one per column (layers, then the resolved one).
function rows(node, ctxs, path, out, pre = '', last = true, top = true) {
  const vs = ctxs.map(c => c?.[node.alias]), here = top ? '' : `${pre}${last ? '└─ ' : '├─ '}`, under = top ? '' : `${pre}${last ? '   ' : '│  '}`;
  const label = node.alias.replaceAll('_', ' ');
  if (node.many) {
    const list = vs.map(v => Array.isArray(v) ? v : v != null ? [v] : []);
    // A row per entry, read straight across: each layer's entry beside the resolved one it became (they are the
    // same tile, so the same values), then any entry a layer holds that nothing resolved to (an off layer's).
    const res = list.at(-1), grid = res.map(r => list.map((_, c) => c === list.length - 1 ? r : undefined)), key = x => JSON.stringify(x);
    list.slice(0, -1).forEach((col, c) => { const free = new Set(res.keys());
      for (const x of col) { const i = [...free].find(j => key(res[j]) === key(x)); if (i === undefined) { const row = list.map(() => undefined); row[c] = x; grid.push(row); } else { free.delete(i); grid[i][c] = x; } } });
    const n = grid.length;
    out.push({ pre: here, label, prop: node.prop, path, fold: n > 0 && node.kids.length > 0, shut: node.alias === 'sources', cells: list.map(v => v.length ? `${v.length} ×` : '') });
    for (let i = 0; i < n; i++) {
      const at = grid[i];
      if (!node.kids.length || !node.semantic) { out.push({ pre: `${under}${i === n - 1 ? '└─ ' : '├─ '}`, label: `${i + 1}`, path: `${path}/${i}`, cells: at.map(v => text(own(v))) }); continue; }
      out.push({ pre: `${under}${i === n - 1 ? '└─ ' : '├─ '}`, label: `${i + 1}`, path: `${path}/${i}`, cells: at.map(() => '') });
      node.kids.forEach((k, j) => rows(k, at, `${path}/${i}/${k.alias}`, out, `${under}${i === n - 1 ? '   ' : '│  '}`, j === node.kids.length - 1, false));
    }
    return;
  }
  out.push({ pre: here, label, prop: node.prop, path, to: node.to, tos: node.tos, cells: vs.map(v => node.semantic ? '' : node.to ? [].concat(own(v) ?? []).map(text).filter(Boolean) : text(node.kids.length ? own(v) : v)) });   // a leaf's value is its own
  node.kids.forEach((k, j) => rows(k, vs, `${path}/${k.alias}`, out, under, j === node.kids.length - 1, false));
}

// The back of a page: the records it draws on, each a tree with its columns. Worked out once, then drawn as a table
// (back). The treegrid build has Starches lay the same records out instead (starches.mjs).
async function prepare(c, records) {
  const { data, on } = c, COLS = ['base', ...stackOf(data)], active = COLS.filter(l => l === 'base' || on.has(l)), out = [];
  for (const [model, key, name] of records) {
    const id = Object.keys(data.keys).find(i => data.keys[i] === `${model}/${key}`);
    const cols = await Promise.all(COLS.map(l => alone(data, model, l, id))), now = await show(data, model, active, id);
    const all = [...cols, now], rs = [];
    out.push({ pre: '', label: name, model, path: `${model}/${key}`, root: true, cells: all.map(x => x && (x.root || x === now) ? x.cls : '') });
    (await tree(data, model, active)).kids.forEach((k, j, ks) => rows(k, all.map(x => x?.root), `${model}/${key}/${k.alias}`, rs, '', j === ks.length - 1, false));
    out.push(...rs);
  }
  const named = v => v.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, id => data.keys[id]?.split('/')[1] ?? id);   // a link to a record no layer names: its key
  for (const r of out) r.cells = r.cells.map(v => Array.isArray(v) ? v.map(named) : named(v));
  // A link goes to its record's row, where that record is on this page: found by its key, or by the name a layer gives it.
  const here = new Set(records.map(([m, k]) => `${m}/${k}`)), byName = new Map();
  for (const l of Object.values(data.layers)) for (const rs of Object.values(l.resources)) for (const r of rs) { const id = r.resourceinstance.resourceinstanceid, n = r.resourceinstance.descriptors?.en?.name; if (n && data.keys[id]) byName.set(`${data.keys[id].split('/')[0]}|${n}`, data.keys[id]); }
  const target = (m, label) => [`${m}/${label}`, byName.get(`${m}|${label}`)].find(x => x && here.has(x));
  // go: the data-goto value for a record's path. A list may link to several models (a page's items): its target is in whichever has it.
  const cell = (r, v, go) => !Array.isArray(v) ? esc(v) : !v.length ? '' : symbol(r.to) + v.map(x => { const t2 = (r.tos ?? [r.to]).map(m => target(m, x)).find(Boolean); return t2 ? `<a class="go" href="#" data-goto="${esc(go(t2))}">${esc(x)}</a>` : esc(x); }).join(', ');
  const cls = i => i === COLS.length ? 'res' : COLS[i] === 'base' || on.has(COLS[i]) ? '' : 'off';
  const mark = l => l === 'base' ? '' : `<svg viewBox="0 0 28 28" width="18" height="18" aria-hidden="true">${c.marks[l]}</svg>`;
  const title = l => l === 'base' ? 'the base: the records’ shapes only' : c.tab[l];
  return { COLS, out, cell, cls, mark, title };
}

export async function back(c, records) {
  const { COLS, out, cell, cls, mark, title } = await prepare(c, records);
  const head = `<tr><th class="t">Nodegroup</th>${COLS.map((l, i) => `<th class="${cls(i)}" title="${esc(title(l))}">${mark(l)}<span>${l}</span></th>`).join('')}<th class="res"><span>resolved</span></th></tr>`;
  const go = p => `rec-${p.replace('/', '-')}`;
  const body = out.map(r => `<tr${r.root ? ` class="rec" id="rec-${esc(r.path.replace('/', '-'))}"` : ''} data-path="${esc(r.path)}"${r.fold && r.shut ? ' data-shut="1"' : ''}><th class="t"><span class="pre">${esc(r.pre)}</span>${r.fold ? `<button type="button" class="fold" data-fold="${esc(r.path)}" aria-expanded="true">${esc(r.label)}</button>` : `<b>${esc(r.label)}</b>`}${r.prop ? ` <small>${esc(r.prop)}</small>` : ''}${r.root ? ` ${symbol(r.model)}<small>${r.model}</small>` : ''}</th>${r.cells.map((v, i) => `<td class="${cls(i)}"${v?.length ? ` title="${esc([].concat(v).join(', '))}"` : ''}>${cell(r, v, go)}</td>`).join('')}</tr>`).join('');
  return `<div class="grid"><table class="tree"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
