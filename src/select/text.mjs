// A step's text, as pieces for the components to draw, from Alizarin's render tree of it (the structured form
// of its render elements): the links to the dishes' pages and the appliances', the values a layer filled
// (underlined in its colour), a gap for one no active layer fills (a button that turns that layer on), and the
// original's emphasis. Without the recipe layer there is no text of ours: the step reads in the words it came
// from, verbatim; without those too, as the planner's breakdown of it into actions.
//
// A piece is `{ text }`, with `href` (and `cls`, `title`) a link, `fill: layer` a filled value, `gap: layer`
// the button for a missing one, `said` (and `doc`) a quoted line; any of them `em: [at, length]`, emphasised.
import { href, onPage } from '../pages.mjs';

export const FIELD = { duration: ['time', 'how long?'], setting: ['kit', 'what setting?'] };   // which layer fills an embed
export const NAME = { plan: 'the planner', flow: 'the cook', time: 'the clock', kit: 'the kitchen', qty: 'the scales', food: 'a dietitian', ogs: 'a menu' };
const gap = f => ({ gap: FIELD[f][0], text: FIELD[f][1], title: `Turn on what ${NAME[FIELD[f][0]]} knows` });
const gaps = text => text.split(/(\{\{#\.(?:duration|setting)\}\})/).filter(Boolean).map(t => t.startsWith('{{#.') ? gap(t.slice(4, -2)) : { text: t });
const midSentence = prev => typeof prev !== 'string' || /[^.:!?]\s*$/.test(prev);

/** A step's text: `{ mode: 'rendered' | 'words' | 'actions', pieces }`. */
export function stepText(R, s) {
  if (!s.rendered.length) {
    if (s.original.length || !s.actions?.length) return { mode: 'words', pieces: emphasise(s.original.flatMap((o, i) => [...i ? [{ text: ' ' }] : [], { text: o.original_text, said: true, doc: o.original_ref.startsWith('c-') }]), s) };
    return { mode: 'actions', pieces: s.actions.flatMap((a, i) => [...i ? [{ text: '. ' }] : [], ...action(a.phrase, s)]).concat({ text: '.' }) };
  }
  const parts = s.rendered, last = parts.findLastIndex(p => typeof p === 'string' && s.setting && p.includes(s.setting));
  return { mode: 'rendered', pieces: emphasise(parts.flatMap((p, i) => {
    if (typeof p !== 'string' && p.link) {   // not a string's own .link(), an old HTML method
      const d = R.dish[p.link], l0 = p.title ?? d?.dish_name ?? R.equipment[p.link]?.equipment_name ?? p.link;
      const text = i && midSentence(parts[i - 1]) ? l0[0].toLowerCase() + l0.slice(1) : l0;   // mid-sentence, as a word
      return [d?.book ? { text, href: `#book/${p.link}` } : R.equipment[p.link] && onPage(R, 'equipment', 'equipment', p.link) ? { text, href: href('equipment', p.link), cls: 'xref', title: 'On the equipment page' } : { text }];
    }
    if (typeof p !== 'string') {   // an embedded value: which field, by what the stack shows for it
      const f = Object.keys(FIELD).find(f => s.shown[f] === p.text);
      return [f ? { text: p.text, fill: FIELD[f][0] } : { text: p.text }];
    }
    // A setting is filled in as plain text: the last place the text has it, if its instruction embeds one.
    if (i === last && s.instruction?.includes('{{#.setting}}')) { const at = p.lastIndexOf(s.setting); return [...gaps(p.slice(0, at)), { text: s.setting, fill: 'kit' }, ...gaps(p.slice(at + s.setting.length))]; }
    return gaps(p);
  }), s) };
}

// One of the planner's actions: its phrase, with the setting filled or a gap, starting with a capital.
function action(phrase, s) {
  const at = phrase.indexOf('{{#.setting}}');
  const ps = at < 0 ? [{ text: phrase }] : [{ text: phrase.slice(0, at) }, s.setting ? { text: s.setting, fill: 'kit' } : gap('setting'), { text: phrase.slice(at + 13) }];
  if (ps[0].text && !ps[0].fill && !ps[0].gap) ps[0] = { text: ps[0].text[0].toUpperCase() + ps[0].text.slice(1) };
  return ps.filter(p => p.text);
}

// The original's emphasis: each word it stresses, the first time the text has it as a word.
function emphasise(pieces, s) {
  for (const w of (s.emphasis ?? '').split('|').filter(Boolean)) {
    const re = new RegExp(`(^|[^\\w])(${w})(?!\\w)`, 'i');
    const p = pieces.find(x => !x.em && re.test(x.text));
    if (p) { const m = p.text.match(re); p.em = [m.index + m[1].length, m[2].length]; }
  }
  return pieces;
}
