// The pages drawn by components (so far, a dish's): mounted once into the view, then handed each new context.
import { mount, unmount, flushSync } from 'svelte';
import DishPage from './DishPage.svelte';

let shown = null, c = $state.raw(null), k = $state.raw(null);
const props = { get c() { return c; }, get k() { return k; } };

/** Shows the dish `key`'s page in `target`, drawn for `context`; once this returns, it is drawn. */
export function showDish(target, context, key) {
  c = context; k = key;
  if (!shown) { target.replaceChildren(); shown = mount(DishPage, { target, props }); }
  flushSync();
}
/** Takes the components' page away, for a page drawn as a string. */
export function hideDish() { if (shown) { unmount(shown); shown = null; } }
