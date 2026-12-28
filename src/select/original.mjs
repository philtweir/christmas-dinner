// A paragraph of the original, verbatim, as runs: each stretch of it with the same marks (`who`: the records that
// quote those words, or null) and the same emphasis (`em`), the original's own italics.
export function runs(p, marks) {
  const hit = new Array(p.text.length).fill(null);
  for (const [q, who] of marks) for (let i = p.text.indexOf(q); i >= 0; i = p.text.indexOf(q, i + 1)) for (let j = i; j < i + q.length; j++) (hit[j] ??= new Set()).add(who);
  const it = new Array(p.text.length).fill(false); for (const e of p.italic ?? []) it.fill(true, e.at, e.at + e.text.length);
  const key = x => `${[...(hit[x] ?? [])].sort().join(',')}|${it[x]}`, out = [];
  for (let i = 0, j; i < p.text.length; i = j) {
    for (j = i; j < p.text.length && key(j) === key(i);) j++;
    out.push({ text: p.text.slice(i, j), em: it[i], who: hit[i] ? [...hit[i]] : null });
  }
  return out;
}
