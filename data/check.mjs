// node recipe-book/check.mjs: holds the corpus to its sources and rewrites corpus/CHECKLIST.md.
import { load, check } from './corpus.mjs';
const r = check(load(), { write: true });
if (r.bad.length) { console.error(r.bad.join('\n')); console.error(`\n${r.bad.length} problems`); process.exit(1); }
console.log(`corpus ok: ${r.words - r.missed} of ${r.words} words of the original held; every value has a source`);
