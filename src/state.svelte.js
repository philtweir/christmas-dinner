// The book's state, flowing one way. Three things change it: the site's `layers` event (a tab, a toggle, or
// anything else on the page that sends it), the address, and the serving time the reader sets. From the layers that are on, the records are
// composed (Alizarin, through the layered provider); from the records and the address, the page is drawn; a
// page's values are selectors over those (select/), worked out again when they change.
import { compose } from './records.mjs';
import { SERVING, isTime } from './clock.mjs';

// The serving time is the reader's, kept in this browser between visits.
const KEPT = 'recipe-book:serving';
const kept = () => { try { const s = localStorage.getItem(KEPT); return isTime(s) ? s : SERVING; } catch { return SERVING; } };

export function bookState(data, layered, site) {
  const stack = data.layer_info.map(l => l.key);   // every layer, from corpus/layers.json
  let on = $state.raw(stack), hash = $state(location.hash), serving = $state(kept());
  // The records for the layers on, with those layers: composed again when they change, the last asked for winning.
  let records = $state.raw(null), asked = 0;
  site.on('layers', keys => { on = keys; });
  addEventListener('hashchange', () => { hash = location.hash; });
  $effect.root(() => {
    $effect(() => {
      const keys = on, mine = ++asked;
      compose(data, keys, layered(data)).then(R => { if (mine === asked) records = { R, on: new Set(keys) }; });
    });
  });
  // Who waits for the page to show the layers now on (a toggle, to keep its focus).
  let waiting = [];
  return {
    stack,
    get on() { return on; },
    get serving() { return serving; },
    /** Set the serving time (HH:MM): the records stay as they are; every clock time is worked out again. */
    setServing(t) { if (!isTime(t) || t === serving) return; serving = t; try { localStorage.setItem(KEPT, t); } catch {} },
    /** Switch layers: the `layers` event, as anything else on the page would send it. */
    setLayers(keys) { site.emit('layers', stack.filter(k => keys.has(k))); return new Promise(r => waiting.push(r)); },
    /** Runs `draw(records, hash, serving)` now and whenever the records, the address or the serving time change. */
    watch(draw) {
      $effect.root(() => {
        $effect(() => {
          const r = records, h = hash, t = serving;
          if (!r) return;
          // Drawn after the effect, not in it: components mounted inside an effect would be its children, and
          // destroyed each time it runs again.
          queueMicrotask(async () => {
            await draw(r, h, t);
            if ([...r.on].join() !== on.join()) return;   // newer layers are on their way
            const done = waiting; waiting = [];
            for (const resolve of done) resolve();
          });
        });
      });
    },
  };
}
