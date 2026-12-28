// Node, reading the components: .svelte files and .svelte.js modules (runes) compiled for the server, as the
// build compiles them for the browser. `node --import ./test/svelte.mjs …` registers it.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { compile, compileModule } from 'svelte/compiler';

registerHooks({
  load(url, context, next) {
    const svelte = url.endsWith('.svelte'), runes = url.endsWith('.svelte.js');
    if (!svelte && !runes) return next(url, context);
    const filename = fileURLToPath(url), source = fs.readFileSync(filename, 'utf8');
    const { js } = (svelte ? compile : compileModule)(source, { filename, generate: 'server' });
    return { format: 'module', source: js.code, shortCircuit: true };
  },
});
