// Clock times. The time layer gives each step's time as seconds from serving (Alizarin's relative time, its epoch
// `serving`); the recipe fixes no serving time, so the reader sets one, and every clock time counts back from it.
export const SERVING = '14:00';   // until the reader sets their own
export const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
/** A step's clock time, `ticks` seconds from serving at `serving` (HH:MM), on a 24-hour clock. */
export const clockFrom = serving => ticks => {
  const [h, m] = serving.split(':').map(Number), t = ((h * 60 + m + Math.round(ticks / 60)) % 1440 + 1440) % 1440;
  return `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
/** The field that sets it, wherever a page shows the serving time. */
export const servingField = serving => `<input type="time" class="serving" data-serving value="${isTime(serving) ? serving : SERVING}" step="300" aria-label="Serving time" title="Set when you serve: every clock time counts back from it">`;
