#!/usr/bin/env node
// Fails the build if any client name or domain appears in dist/.
// Clients are never named on the site. The names themselves are kept out of the repo:
//   - locally: one term per line in .private-client-terms (gitignored)
//   - on Netlify: the PRIVATE_CLIENT_TERMS environment variable (comma or newline separated)
import { readdir, readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const TEXT_EXT = new Set(['.html', '.xml', '.txt', '.json', '.js', '.mjs', '.css', '.svg', '.webmanifest', '.map']);

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    out.push(...(e.isDirectory() ? await walk(p) : [p]));
  }
  return out;
}

const fromFile = await readFile(join(ROOT, '.private-client-terms'), 'utf8').catch(() => '');
const raw = [fromFile, process.env.PRIVATE_CLIENT_TERMS ?? ''].join('\n');
const terms = [...new Set(raw.split(/[\n,]/).map((t) => t.replace(/#.*/, '').trim().toLowerCase()).filter((t) => t.length >= 4))];

if (terms.length === 0) {
  console.log('[leak-check] No client terms found (.private-client-terms or PRIVATE_CLIENT_TERMS). Skipped.');
  process.exit(0);
}

const files = await walk(DIST).catch(() => {
  console.error('[leak-check] dist/ not found. Run `astro build` first.');
  process.exit(1);
});
const hits = [];
for (const f of files) {
  const buf = await readFile(f);
  const hay = (TEXT_EXT.has(extname(f).toLowerCase()) ? buf.toString('utf8') : buf.toString('latin1')).toLowerCase();
  terms.forEach((term, i) => {
    const at = hay.indexOf(term);
    // Print the term's index, not the term, so build logs never contain a client name.
    if (at !== -1) hits.push(`  ${f.replace(ROOT, '')}  (term #${i + 1} of the private list)`);
  });
}

if (hits.length) {
  console.error(`[leak-check] FAILED: ${hits.length} client reference(s) found in dist/\n${hits.join('\n')}`);
  process.exit(1);
}
console.log(`[leak-check] OK: ${terms.length} private terms checked across ${files.length} files.`);
