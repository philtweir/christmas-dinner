// A step's text, as Alizarin rendered it: links to the dishes' pages, values a layer filled underlined in its
// colour, a gap for one no active layer can fill (a button that turns that layer on), and the original's emphasis.
import { esc } from './esc.mjs';
import { href, onPage } from './pages.mjs';
const FIELD = { duration: ['time', 'how long?'], setting: ['kit', 'what setting?'] };   // which layer fills an embed
const NAME = { plan: 'the planner', flow: 'the cook', time: 'the clock', kit: 'the kitchen', qty: 'the scales', food: 'a dietitian', ogs: 'a menu' };
// Without the recipe layer there is no text of ours: the step reads in the words it came from, verbatim.
const words = s => s.original.map(o => `<q class="said${o.original_ref.startsWith('c-') ? ' doc' : ''}" title="${o.original_ref.startsWith('c-') ? 'From the step-by-step doc' : 'From the original'}">${esc(o.original_text)}</q>`).join(' ');
const stress = (h, s) => { for (const w of (s.emphasis ?? '').split('|').filter(Boolean)) h = h.replace(new RegExp(`(^|[^\\w<])(${w})(?![\\w>])`, 'i'), '$1<em>$2</em>'); return h; };
// Without those words too, the planner's own breakdown of the step: its actions, in order.
const actions = s => `<span class="acts" data-l="plan">${s.actions.map(a => esc(a.phrase).replace('{{#.setting}}', s.setting ? `<span class="fill" style="border-color:var(--kit)">${esc(s.setting)}</span>` : `<button class="gap" data-on="kit" style="color:var(--kit)" title="Turn on what ${NAME.kit} knows">what setting?</button>`)).map(x => x[0].toUpperCase() + x.slice(1)).join('. ')}.</span>`;
export function stepText(R, s) {
  if (!s.parts.length) return s.original.length || !s.actions?.length ? stress(words(s), s) : actions(s);
  const last = s.parts.findLastIndex(p => typeof p === 'string' && s.setting && p.includes(s.setting));
  let h = s.parts.map((p, i) => {
    if (typeof p !== 'string' && p.link) { const d = R.dish[p.link], l0 = p.label ?? d?.dish_name ?? R.equipment[p.link]?.equipment_name ?? p.link, l = i && /[^.:!?]\s*$/.test(s.parts[i - 1]) ? l0[0].toLowerCase() + l0.slice(1) : l0;   // mid-sentence, as a word
      return d?.book ? `<a href="#book/${esc(p.link)}">${esc(l)}</a>` : R.equipment[p.link] && onPage(R, 'equipment', 'equipment', p.link) ? `<a class="xref" href="${href('equipment', p.link)}" title="On the equipment page">${esc(l)}</a>` : esc(l); }
    if (typeof p !== 'string') return `<span class="fill" style="border-color:var(--${FIELD[p.field][0]})">${esc(s.shown[p.field])}</span>`;
    let t = esc(p);
    if (i === last && s.instruction?.includes('{{#.setting}}')) { const at = t.lastIndexOf(esc(s.setting)); t = `${t.slice(0, at)}<span class="fill" style="border-color:var(--kit)">${esc(s.setting)}</span>${t.slice(at + esc(s.setting).length)}`; }
    for (const [f, [layer, ask]] of Object.entries(FIELD)) t = t.replaceAll(esc(`{{#.${f}}}`), `<button class="gap" data-on="${layer}" style="color:var(--${layer})" title="Turn on what ${NAME[layer]} knows">${ask}</button>`);
    return t;
  }).join('');
  return stress(h, s);
}
