// The build without a Starches checkout: our own layered provider (records.mjs) composes the records, a
// plain event target carries the `layers` event, and the back of the page stays a plain table.
import { bookLayered } from './records.mjs';

export const GRID = false;
export const gridTable = async () => null;
export const showGrid = async () => {};
let provider = null;
export const layered = data => provider ??= bookLayered(data);
const target = new EventTarget();
export const site = {
  on: (name, fn) => { const l = e => fn(e.detail); target.addEventListener(name, l); return () => target.removeEventListener(name, l); },
  emit: (name, detail) => target.dispatchEvent(new CustomEvent(name, { detail })),
};
