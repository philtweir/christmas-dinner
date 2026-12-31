// The white paper, from Markdown to PDF: node docs/whitepaper/build.mjs [out.pdf]
// Front matter (key: value lines) fills the cover; `::: name` … `:::` blocks become <div class="name">;
// an image on its own line becomes a numbered figure, its alt text the caption; [@key] cites a reference.
// Printed by Playwright's Chromium.
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { chromium } from 'playwright';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, '../..');
const src = path.join(here, 'whitepaper.md');
const out = path.resolve(process.argv[2] ?? path.join(root, 'dist/whitepaper.pdf'));

let md = fs.readFileSync(src, 'utf8');
const meta = {};
md = md.replace(/^---\n([\s\S]*?)\n---\n/, (_, y) => { for (const l of y.split('\n')) { const i = l.indexOf(':'); meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } return ''; });
// Citations: [@key] or [@a; @b] in the text, numbered in order of first use. The references block lists
// `- @key: the reference`, in any order; a key cited but not listed, or listed but not cited, stops the build.
{
  const block = /^::: references\n([\s\S]*?)\n:::$/m, listed = new Map(), order = [];
  for (const l of (md.match(block)?.[1] ?? '').split('\n')) { const m = l.match(/^- @([\w-]+): (.*)$/); if (m) listed.set(m[1], m[2]); }
  md = md.replace(block, '::: references\n@@\n:::').replace(/\[(@[\w-]+(?:; ?@[\w-]+)*)\]/g, (_, ks) =>
    `[${ks.split(/; ?/).map(k => { k = k.slice(1); if (!listed.has(k)) throw new Error(`cited but not listed: @${k}`); if (!order.includes(k)) order.push(k); return order.indexOf(k) + 1; }).sort((a, b) => a - b).join(', ')}]`);
  const unused = [...listed.keys()].filter(k => !order.includes(k));
  if (unused.length) throw new Error(`listed but not cited: ${unused.map(k => '@' + k).join(', ')}`);
  md = md.replace('::: references\n@@\n:::', `::: references\n${order.map((k, i) => `${i + 1}. ${listed.get(k)}`).join('\n')}\n:::`);
}
md = md.replace(/^::: (\w+)\n([\s\S]*?)\n:::$/gm, (_, c, body) => `<div class="${c}">\n\n${body}\n\n</div>`);
let fig = 0;
const body = marked.parse(md).replace(/<p><img src="([^"]+)" alt="([^"]*)"><\/p>/g, (_, s, alt) =>
  `<figure><img src="${path.resolve(root, s)}" alt=""><figcaption><b>Figure ${++fig}.</b> ${alt}</figcaption></figure>`);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const html = `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(meta.title)}</title>
<link rel="stylesheet" href="${here}/paper.css"></head>
<body>
<section class="cover">
  <img class="logo" src="${here}/logo-cream.svg" alt="Flax &amp; Teal">
  <div class="cover-main">
    <p class="kicker">White paper</p>
    <h1>${esc(meta.title)}</h1>
    <p class="subtitle">${esc(meta.subtitle)}</p>
  </div>
  <div class="cover-foot">
    <p class="who"><b>${esc(meta.author)}</b><br>${esc(meta.org)}</p>
    <p class="when">${esc(meta.date)}<br>${esc(meta.version)}<br>${esc(meta.doi)} · ${esc(meta.licence)}</p>
  </div>
</section>
<main>${body}</main>
<footer class="colophon"><img src="${here}/logo-gold.svg" alt=""><p>Flax &amp; Teal Limited · Farset Labs, Weavers Court, Linfield Road, Belfast BT12 5GH · registered in Northern Ireland, NI617545</p></footer>
</body></html>`;
fs.mkdirSync(path.dirname(out), { recursive: true });
const htmlFile = out.replace(/\.pdf$/, '.html');
fs.writeFileSync(htmlFile, html);

// PLAYWRIGHT_CHROMIUM: a browser to print with, where Playwright's own isn't installed.
const b = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {});
const p = await b.newPage();
await p.goto('file://' + htmlFile);
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
await b.close();
console.log('wrote', out, `(${fig} figures)`);
