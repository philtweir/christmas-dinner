// node build.mjs: corpus/ -> dist/, the recipe book.
//
//   node build.mjs                      dist/recipe-book.html, one file, the back of the page a plain table
//   STARCHES=<checkout> node build.mjs  dist/recipe-book-treegrid.html, one file, on Starches (its `next` line):
//                                       Starches composes the records, carries the layers event and draws the back
//   STARCHES=<checkout> BUNDLE=<dir> node build.mjs
//                                       a folder a static host serves as it is (GitHub Pages, at any path):
//                                       index.html, app.js, Alizarin's WASM and its extensions' beside app.js, and
//                                       the definitions in definitions/, fetched once the page loads
//
//   DEBUG=1 with any of these                  the script unminified, to read a stack trace
//
// A single file has Alizarin and its extensions each with its WASM inlined (their `/inline` builds); a bundle
// takes their plain builds, which fetch each WASM from beside the script.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import sveltePlugin from 'esbuild-svelte';

const here = f => new URL(f, import.meta.url).pathname;
const nm = f => here(`node_modules/${f}`);
const starches = process.env.STARCHES, bundle = process.env.BUNDLE;
const out = starches ? 'recipe-book-treegrid.html' : 'recipe-book.html';
const DEFINITIONS = here('dist/recipe-book-layers.json');
const WASM = ['alizarin/dist/alizarin_bg.wasm', '@alizarin/linked-text/dist/alizarin_linked_text_wasm_bg.wasm', '@alizarin/datetime/dist/alizarin_datetime_wasm_bg.wasm', '@alizarin/filelist/dist/alizarin_filelist_wasm_bg.wasm'];

fs.mkdirSync(here('dist'), { recursive: true });
execFileSync(process.execPath, [here('data/build-data.mjs'), DEFINITIONS], { stdio: 'inherit' });

const alias = {
  ...!bundle && {
    alizarin: nm('alizarin/dist/alizarin.inline.js'),
    '@alizarin/linked-text': nm('@alizarin/linked-text/dist/linked-text.inline.js'),
    '@alizarin/datetime': nm('@alizarin/datetime/dist/datetime.inline.js'),
    '@alizarin/filelist': nm('@alizarin/filelist/dist/filelist.inline.js'),
  },
  'rb-starches': here(starches ? 'src/starches.mjs' : 'src/plain.mjs'),
  ...starches && {
    '@starches/core/layered': `${starches}/packages/core/src/layered.ts`,
    'starches-layered-record': `${starches}/packages/components/src/components/record/layered-record/layered-record.ts`,
    'starches-instance': `${starches}/packages/core/src/create-instance.ts`,
    '@starches/contracts/runtime': `${starches}/packages/contracts/src/runtime.ts`,
    '@starches/contracts': `${starches}/packages/contracts/src/runtime.ts`,
  },
};
// The engravings (art/ink/, made by art/ink.py): `rb-art` maps the address a record gives a picture (art/<name>.webp)
// to its source: inline in a single file; in a bundle, the file itself, beside the script (art/).
const ART = (im => [...Object.values(im.dishes), ...Object.values(im.pages ?? {})])(JSON.parse(fs.readFileSync(here('corpus/images.json'), 'utf8'))).map(i => i.file.replace(/^art\//, '')).sort();   // the files a record names, no others
const art = { name: 'rb-art', setup(b) {
  b.onResolve({ filter: /^rb-art$/ }, () => ({ path: 'rb-art', namespace: 'rb-art' }));
  b.onLoad({ filter: /.*/, namespace: 'rb-art' }, () => ({ loader: 'js', contents: `export default ${JSON.stringify(Object.fromEntries(ART.map(f =>
    [`art/${f}`, bundle ? `art/${f}` : `data:image/webp;base64,${fs.readFileSync(here(`art/ink/${f}`)).toString('base64')}`])))};` }));
} };
const js = (await build({
  entryPoints: [here('src/app.mjs')], bundle: true, format: 'esm', write: false, logLevel: 'error', minify: !process.env.DEBUG, alias,
  nodePaths: [here('node_modules')],
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },   // as Starches compiles its components
  external: ['fs', 'path', 'url', 'module', 'crypto', '@alizarin/napi', '@alizarin/linked-text-napi', '@alizarin/datetime-napi', '@alizarin/filelist-napi'],
  // The components (src/view/*.svelte) and the modules with runes (*.svelte.js), compiled for the browser.
  plugins: [art, sveltePlugin({ compilerOptions: { css: 'external' } })], mainFields: ['svelte', 'browser', 'module', 'main'], conditions: ['svelte', 'browser'],
})).outputFiles[0].text;

const css = fs.readFileSync(here('src/book.css'), 'utf8');
const page = fs.readFileSync(here('src/page.html'), 'utf8').replace('/*BOOK*/', () => css);
const safe = s => s.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
const mb = f => `${(fs.statSync(f).size / 1e6).toFixed(2)} MB`;

if (bundle) {
  fs.rmSync(bundle, { recursive: true, force: true });
  fs.mkdirSync(`${bundle}/definitions`, { recursive: true });
  fs.writeFileSync(`${bundle}/index.html`, page.replace('<script type="application/json" id="data">/*DATA*/</script><script type="module">/*APP*/</script>',
    '<script type="application/json" id="data" data-src="definitions/recipe-book-layers.json"></script><script type="module" src="app.js"></script>'));
  fs.writeFileSync(`${bundle}/app.js`, js);
  for (const f of WASM) fs.copyFileSync(nm(f), `${bundle}/${f.split('/').pop()}`);
  fs.copyFileSync(DEFINITIONS, `${bundle}/definitions/recipe-book-layers.json`);
  if (ART.length) { fs.mkdirSync(`${bundle}/art`); for (const f of ART) fs.copyFileSync(here(`art/ink/${f}`), `${bundle}/art/${f}`); }
  fs.writeFileSync(`${bundle}/.nojekyll`, '');   // GitHub Pages: serve the files as they are
  for (const f of fs.readdirSync(bundle, { recursive: true }).sort()) if (fs.statSync(`${bundle}/${f}`).isFile()) console.log(`${bundle}/${f} ${mb(`${bundle}/${f}`)}`);
} else {
  fs.writeFileSync(here(`dist/${out}`), page.replace('/*DATA*/', () => safe(fs.readFileSync(DEFINITIONS, 'utf8'))).replace('/*APP*/', () => safe(js)));
  console.log(`dist/${out} ${mb(here(`dist/${out}`))}`);
}
