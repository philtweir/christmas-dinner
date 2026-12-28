// The recipe book's records, as the active layers describe them: each composed by Alizarin from the
// base and the overlays that are on, by a layered provider (Starches' in the Starches build, else ours, below,
// which gives the same). Then, from the
// composed records alone, what the pages read: what each dish contains (FoodOn) and its components
// (OGS), worked out from its steps' ingredients. `said` on every record: where each value came from, each
// entry with the layer whose Layer record it links to.
import * as A from 'alizarin';
import { kindOf } from '../data/vocab.mjs';
import { ready as linkedTextReady } from '@alizarin/linked-text';
import { ready as datetimeReady } from '@alizarin/datetime';
import { ready as fileListReady } from '@alizarin/filelist';

const T = A.staticTypes;
export const parts = [A.wasmReady, linkedTextReady, datetimeReady, fileListReady];   // Alizarin and its extensions, each ready once its WASM has loaded
export const ready = Promise.all(parts);   // each extension registers once its WASM has loaded
export const MODELS = ['dish', 'equipment', 'ingredient', 'step', 'layer', 'page'];
/** Told as each model of a stack is composed (the waiting view's progress): `report(done, of, model)`. */
export const composing = { report: null };
const GROUPS = ['actions', 'amounts', 'methods', 'original', 'sections', 'derivations', 'dish_components', 'sources', 'spans', 'unlisted', 'vocabularies'];
// The stack, from the bottom: corpus/layers.json's order, as each Layer record holds it. The recipe layer
// re-declares the base's nodes in schema.org's terms, so it goes on top: its terms win.
export const stackOf = data => [...data.layer_info].sort((a, b) => a.stack - b.stack).map(l => l.key);
const isGroup = a => GROUPS.includes(a);

export function loadNames(data) {
  const all = Object.values(data.layers).flatMap(l => [...l.resources.dish, ...l.resources.equipment, ...l.resources.layer]).filter(r => r.resourceinstance.descriptors?.en);
  A.staticStore.registry.mergeFromResourcesJson(JSON.stringify(all), true, true);
}
// Each graph parsed once, as a stack is registered again and again: a quarter of a registration's time, and
// Alizarin frees a parsed graph's WASM memory only when JS collects it, which a small JS object leaves late.
const parsed = new WeakMap();
const asGraph = g => { if (!parsed.has(g)) parsed.set(g, T.Graph.fromJson(JSON.stringify({ graph: [g] }))); return parsed.get(g); };

// Alizarin holds one layered graph per base graph, a registration replacing the last and refusing the replaced
// model's instances. So whatever needs a stack's merged model (`withModel`) has that stack registered, unless it
// still is (by us, not replaced since), and runs alone, before any other stack can be.
const registered = new Map();
let queue = Promise.resolve();
const exclusive = fn => { const run = queue.then(fn, fn); queue = run.catch(() => {}); return run; };
function modelOf(data, name, stack) {
  const key = String(stack), last = registered.get(name);
  if (last?.key === key && A.graphManager.graphs.get(last.id) === last.wrapper) return last.wrapper;
  const graphs = stack.map(k => data.layers[k].graphs[name]).filter(Boolean);
  const id = A.graphManager.registerLayeredGraph(asGraph(graphs[0]), graphs.slice(1).map(asGraph), true);
  registered.set(name, { key, id, wrapper: A.graphManager.graphs.get(id) });
  return registered.get(name).wrapper;
}
/** Runs `fn` over Alizarin's model of the stack's graphs for one model, merged, registered for it. */
export const withModel = (data, name, stack, fn) => exclusive(async () => fn(modelOf(data, name, stack)));

// Our own layered provider, for the build without Starches: as Starches' (@starches/core/layered) gives, every
// record of a model under the base and the layers on, each with its composed resource and `use`, which runs a
// function over its view model (under `withModel`).
export function bookLayered(data) {
  return {
    async records(name, on) {
      const stack = ['base', ...stackOf(data).filter(k => [...on].includes(k))], parts = new Map();
      const graphs = stack.map(k => data.layers[k].graphs[name]).filter(Boolean);
      for (const k of stack) for (const r of data.layers[k].resources[name]) { const id = r.resourceinstance.resourceinstanceid; parts.set(id, [r, ...(parts.get(id) ?? [])]); }
      return [...parts].map(([id, layers]) => { const { resource, warnings } = A.composeResourceLayers(layers, graphs[0], graphs.slice(1), true);
        const use = fn => withModel(data, name, stack, async w => fn(await w.fromStaticResource(T.Resource.create({ ...resource, tiles_loaded: true }), false, false)));
        return { id, record: { resource, warnings, use } }; });
    },
  };
}

// A step's text as the stack renders it: the filled-in fields and the parts of its instruction; and the same
// text as Alizarin's render tree gives it (`rendered`), the parts the dish page's components draw.
const shownOf = record => record.use(async vm => {
  const shown = (await vm.forDisplayJson(true, 'en')).root.instruction;   // first: this runs the on_render function
  const en = (await vm.forJson(true)).root.instruction?.instruction_rendered?.en;
  // A text with no links or fills is a plain text node there, not parts.
  const node = en?.value ? (await vm.toRenderJson({ language: 'en' })).instruction?.instruction_rendered : null, tree = node?.parts ?? (node?.text != null ? [node.text] : null);
  return { shown: shown ?? {}, parts: en?.value ? en.parts ?? [en.value] : [], rendered: tree ?? [] };   // no text without the recipe layer
});
// A record's picture as the render tree gives it: each file a `file` part, which the file-list extension marks as an
// image (or not) by its type; the images alone. And a page's words: its linked text, a link a part.
const rendered = (record, fill) => record.use(async vm => { if (fill) await vm.forDisplayJson(true, 'en'); return vm.toRenderJson({ language: 'en' }); });   // the display runs a page's on_render function first
const picturesOf = tree => [].concat(tree.image ?? []).flat().filter(p => p?.['@kind'] === 'file' && p.image).map(p => ({ url: p.url, alt: p.alt_text ?? p.text, title: p.text }));
const partsOf = (data, node) => (node?.parts ?? (node?.text != null ? [node.text] : [])).map(p => typeof p === 'string' ? p : p['@kind'] === 'resource_reference' ? { link: data.keys[p.id], title: p.title } : { text: p.text });
const plain = v => Array.isArray(v) ? v.map(x => x.resourceId ?? x) : v?.en ? v.en.value : v;

/** The records the pages read, composed by `layered` (a layered provider: Starches', or ours) for the layers on. */
export async function compose(data, on, layered = bookLayered(data)) {
  const stack = ['base', ...stackOf(data).filter(k => on.includes(k))], out = { warnings: [] };
  const inBook = new Set(data.book);
  for (const model of MODELS) {
    if (composing.report) { composing.report(MODELS.indexOf(model), MODELS.length, model); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); }   // a frame, so the bar shows it
    const graphs = stack.map(k => data.layers[k].graphs[model]).filter(Boolean);
    const alias = Object.fromEntries(graphs.flatMap(g => g.nodes).map(n => [n.nodeid, n.alias]));
    const show = model === 'step' && graphs.some(g => g.nodes.some(n => n.alias === 'instruction'));   // only a layer with a text has one
    out[model] = {};
    for (const { id, record } of await layered.records(model, on)) {
      const { resource, warnings } = record;
      out.warnings.push(...warnings);
      const rec = { id, key: data.keys[id].split('/')[1], said: [], ...(model === 'dish' ? { book: inBook.has(id) } : {}) };
      for (const t of resource.tiles) {
        const g = alias[t.nodegroup_id], into = isGroup(g) ? {} : rec;
        for (const [n, v] of Object.entries(t.data)) if (v != null) into[g === 'sources' ? alias[n].replace(/^source_/, '') : alias[n]] = plain(v);
        if (g === 'sources') { const { layer, ...x } = into; rec.said.push({ layer: data.keys[layer[0]].split('/')[1], ...x }); }
        else if (into !== rec) (rec[g] ??= []).push(into);
      }
      if (model === 'step') { const { shown, parts, rendered } = show ? await shownOf(record) : { shown: {}, parts: [], rendered: [] }; rec.shown = shown; rec.parts = parts.map(p => typeof p === 'string' ? p : p.datatype === 'resource-instance' ? { link: data.keys[p.value[0].resourceId].split('/')[1], label: p.label } : { field: alias[p.node] });
        rec.rendered = rendered.map(p => typeof p === 'string' ? p : p['@kind'] === 'resource_reference' ? { link: data.keys[p.id].split('/')[1], title: p.title } : { text: p.text }); }
      if (rec.image || rec.page_text) { const tree = await rendered(record, !!rec.page_text);
        if (rec.image) { const credit = rec.image[0]?.attribution?.en?.value; rec.image = picturesOf(tree); if (rec.image[0]) rec.image[0].credit = credit; }
        if (rec.page_text) rec.page_text = partsOf(data, tree.page_text?.page_rendered); }
      out[model][rec.key] = rec;
    }
  }
  composing.report?.(MODELS.length, MODELS.length, null);
  const key = id => data.keys[id].split('/')[1];
  // A dish's unlisted notes: the note (they agree), and the layers that added it.
  for (const d of Object.values(out.dish)) { const u = d.unlisted ?? []; d.unlisted_by = u.flatMap(x => (x.unlisted_by ?? []).map(key)); d.unlisted = u[0]?.unlisted_note; }
  for (const q of Object.values(out.equipment)) q.equipment_name ??= q.key;
  for (const p of Object.values(out.page)) p.page_items = (p.page_items ?? []).map(id => data.keys[id]);   // the records it goes through, in order, as model/key
  for (const s of Object.values(out.step)) {
    for (const f of ['dishes', 'equipment', 'equipment_alt', 'preceded_by', 'uses', 'components']) s[f] = (s[f] ?? []).map(key);
    s.amounts ??= []; s.methods ??= []; s.original ??= []; (s.actions ??= []).sort((a, b) => a.action_no - b.action_no);
  }
  // What each dish contains and its components: what its steps use, by FoodOn and by OGS.
  for (const d of Object.values(out.dish)) {
    if (!d.dish_name) Object.assign(d, { dish_name: d.key[0].toUpperCase() + d.key.slice(1).replaceAll('-', ' '), nameless: true });   // no layer on names it: its key
    d.derived_from = (d.derived_from ?? []).map(key); d.alternative_to = (d.alternative_to ?? []).map(key);
    const own = Object.values(out.step).filter(s => s.dishes.includes(d.key)), I = out.ingredient;
    d.contains = [...new Set(own.flatMap(s => s.uses))].map(i => { const x = I[i] ?? {}, k = kindOf(data.vocab, x.food_class);
      return { ingredient: i, food_class: x.food_class, food_label: x.food_label, kind: k ?? x.food_kind, kind_from: k ? 'vocabulary' : 'us', assumed: x.read, told: x.told, brand: x.brand, state: x.state, parts: x.parts }; });
    d.components = [...new Set(own.flatMap(s => s.components))].map(i => ({ ingredient: i, ...Object.fromEntries(Object.entries(I[i] ?? {}).filter(([k]) => !['id', 'key', 'said'].includes(k))) }));
  }
  return out;
}

// Where a field's value came from: [{ layer, kind, ref, quote }], from the record's own `said`.
export const sourcesOf = (rec, field) => (rec?.said ?? []).filter(s => s.field === field);
