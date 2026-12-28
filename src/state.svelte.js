// The book's state, flowing one way. Two things change it: the site's `layers` event (a tab, a toggle, or
// anything else on the page that sends it) and the address. From the layers that are on, the records are
// composed (Alizarin, through the layered provider); from the records and the address, the page is drawn; a
// page's values are selectors over those (select/), worked out again when they change.
import { compose } from './records.mjs';

export function bookState(data, layered, site) {
  const stack = data.layer_info.map(l => l.key);   // every layer, from corpus/layers.json
  let on = $state.raw(stack), hash = $state(location.hash);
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
    /** Switch layers: the `layers` event, as anything else on the page would send it. */
    setLayers(keys) { site.emit('layers', stack.filter(k => keys.has(k))); return new Promise(r => waiting.push(r)); },
    /** Runs `draw(records, hash)` now and whenever the records or the address change. */
    watch(draw) {
      $effect.root(() => {
        $effect(() => {
          const r = records, h = hash;
          if (!r) return;
          // Drawn after the effect, not in it: components mounted inside an effect would be its children, and
          // destroyed each time it runs again.
          queueMicrotask(async () => {
            await draw(r, h);
            if ([...r.on].join() !== on.join()) return;   // newer layers are on their way
            const done = waiting; waiting = [];
            for (const resolve of done) resolve();
          });
        });
      });
    },
  };
}
