// The recipe book on Starches (its `next` line, from a checkout named at build time:
// STARCHES=… node recipe-book/build.mjs). Starches composes every record, front and back, from the layers that
// are on (@starches/core/layered, over Alizarin); a layer switched on or off is its `layers` event, on the
// page's site instance (@starches/core); and it lays the back of the page out layer by layer
// (<starches-layered-record>, a W3C APG treegrid). We give it our data, our symbols, our prefixes and the
// book's look. AGPL-3.0, as Starches is.
import * as A from 'alizarin';
import { createLayeredRecords, inlineLayeredSource } from '@starches/core/layered';
import { siteInstance } from 'starches-instance';
import { LayeredRecord } from 'starches-layered-record';
import { css, unsafeCSS } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { symbol, NS } from './back.mjs';
import { stackOf } from './records.mjs';

export const GRID = true;
/** The page's site instance: the book emits `layers` on it, and redraws on it. */
export const site = siteInstance();

const LOOK = `
  tbody tr, tbody tr:nth-child(even) { background: transparent; }
  table { font: 12px/18px var(--mono); }
  th, td { padding: 1px 8px; }
  thead th { font-weight: 500; padding: 6px 8px; vertical-align: bottom; }
  thead th svg { display: block; margin-bottom: 2px; }
  td.rec:first-child b { font: 600 15px/20px Fraunces, Georgia, serif; }
  svg.sym { vertical-align: -3px; margin: 0 4px 0 2px; color: var(--soft); }
  td.rec svg.sym { color: var(--ink); margin-left: 6px; }
  thead .off svg { opacity: .35; }
`;

// Ours: the book's typography over Starches' element; its colours come from the tokens the page sets.
class BackTree extends LayeredRecord {
  static styles = [...LayeredRecord.styles, css`${unsafeCSS(LOOK)}`];
}
if (!customElements.get('rb-backtree')) customElements.define('rb-backtree', BackTree);

// The layers as Starches takes them: the base, then the book's layers in their stack order.
let provider = null;
export function layered(data) {
  if (!provider) {
    const keys = ['base', ...stackOf(data)];
    const layers = keys.map((key, stack) => ({ key, stack, name: key === 'base' ? 'the base: the records’ shapes only' : data.layer_info.find(l => l.key === key)?.name }));
    const pick = what => Object.fromEntries(keys.map(k => [k, data.layers[k][what]]));
    // A linked record Alizarin has no name for (a step, an ingredient) goes by its key, as on the plain table.
    provider = createLayeredRecords(A, inlineLayeredSource({ layers, graphs: pick('graphs'), resources: pick('resources') }), { nameOf: id => data.keys[id]?.split('/')[1] });
  }
  return provider;
}

/** The records behind a page, laid out by Starches: [model, key, name] each. */
export async function gridTable(c, recs) {
  const id = (m, k) => Object.keys(c.data.keys).find(i => c.data.keys[i] === `${m}/${k}`);
  return layered(c.data).table(recs.map(([model, key, label]) => ({ model, id: id(model, key), label })), c.on);
}

/** Puts the table in the page's <rb-backtree>, with our hooks. */
export function showGrid(el, c, table) {
  Object.assign(el, {
    prefixes: Object.fromEntries(NS.map(([iri, p]) => [p, iri])),
    shut: ['sources'],
    icon: m => unsafeHTML(symbol(m)),   // our own constant SVGs
    layerIcon: l => l === 'base' ? '' : unsafeHTML(`<svg viewBox="0 0 28 28" width="18" height="18" aria-hidden="true">${c.marks[l]}</svg>`),
    label: 'The records behind this page',
    table,
  });
  return el.updateComplete;
}
