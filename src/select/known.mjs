// Where each value on a page came from, as data: what both the string pages and the Svelte components draw.
// A value's sources give it an underline (the strongest kind among them), a tooltip listing them all, and a
// numbered note for each that goes beyond the words: a remark Phil made since, his correction, a line of the
// step-by-step doc, or a reading of ours still to confirm. A page numbers its notes as it first meets them.
import { sourcesOf } from '../records.mjs';

const RANK = ['step-doc', 'ours', 'corrected', 'told', 'computed', 'vocab', 'written'];
export const HOW = { written: 'in the original', corrected: 'Phil’s correction, in the step-by-step doc', 'step-doc': 'in the step-by-step doc; who said it isn’t recorded', told: 'told by Phil since', ours: 'our reading', computed: 'worked out', vocab: 'from a vocabulary' };
const VOCAB = { 'vocab:foodon': 'FoodOn', 'vocab:usda': 'USDA FoodData Central', 'vocab:ogs': 'the Open Gastronomy Standard', 'vocab:wikidata': 'Wikidata' };
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const QUOTED = ['written', 'corrected', 'step-doc'];

// The notes at a page's foot, in this order, each kind under its heading.
export const NOTE_KINDS = [['confirm', 'Our readings, to confirm'], ['step-doc', 'From the step-by-step doc'], ['corrected', 'Phil’s corrections'], ['told', 'Told, not written'], ['page', 'From the recipe']];
export const NOTES_LEGEND = 'Hover anything for its source. With the recipe layer on, the steps are written out in our words; with it off, they are the original’s own lines, quoted; with both off, they are the planner’s breakdown into actions. A numbered note is a remark from the recipe, Phil’s correction or what they have told us since, a line from the step-by-step doc, or a reading of ours still to confirm. What was never recorded is listed.';

/**
 * A page's notebook. `known(rec, field, srcs?)` gives a value's provenance, `{ kind, open, title, sups }`
 * (`sups`: its note numbers, `[{ kind, n }]`), or null when nothing is recorded for it; `note(kind, ref, say)`
 * numbers a note of the page's own; `notes` lists them all, `[{ kind, ref, say }]`, in number order. A note's
 * `say` is what it reads: `{ told, by, on }`, `{ reading, ref }`, `{ quote, who }`, or what the page gave.
 */
export function notebook(c) {
  const notes = [], seen = new Map(), R = c.readings;
  const note = (kind, ref, say) => { if (!seen.has(ref)) { notes.push({ kind, ref, say }); seen.set(ref, notes.length); } return seen.get(ref); };
  const said = (s, ref) => s.kind === 'told' ? { told: c.told[ref].text, by: c.told[ref].by, on: c.told[ref].on }
    : s.kind === 'ours' ? { reading: s.quote, ref } : { quote: s.quote, who: s.kind === 'corrected' ? 'Phil’s edit' : 'author not recorded' };
  const known = (rec, field, srcs = sourcesOf(rec, field)) => {
    if (!srcs.length) return null;
    const kind = RANK.find(k => srcs.some(s => s.kind === k)), open = srcs.some(s => s.kind === 'ours' && R[s.ref]?.open);
    const title = [...new Map(srcs.map(s => [`${s.ref}|${s.quote}`, s])).values()].map(s => `${cap(HOW[s.kind])}${s.kind === 'vocab' ? ` (${VOCAB[s.ref] ?? s.ref})` : ''}: ${QUOTED.includes(s.kind) ? `“${s.quote}”` : s.quote}`).join('\n');
    const sups = [...new Set(srcs.filter(s => ['told', 'corrected', 'step-doc'].includes(s.kind) || s.kind === 'ours' && R[s.ref]?.open).map(s => s.ref))]
      .map(ref => { const s = srcs.find(x => x.ref === ref), k = s.kind === 'ours' ? 'confirm' : s.kind; return { kind: k, n: note(k, ref, said(s, ref)) }; });
    return { kind, open, title, sups };
  };
  return { known, note, notes };
}
