/**
 * Sprawdza, czy wszystkie klucze t('...') użyte w kodzie istnieją w słowniku PL.
 * (Zgodność PL ↔ EN wymusza TypeScript w src/i18n/locales/en.ts.)
 *   npm run check:i18n
 */
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pl = (await tsImport('../src/i18n/locales/pl.ts', import.meta.url)).default;
const en = (await tsImport('../src/i18n/locales/en.ts', import.meta.url)).default;

const flatten = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [p + k] : flatten(v, `${p}${k}.`)));
const plKeys = new Set(flatten(pl));
const enKeys = new Set(flatten(en));

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.tsx?$/.test(e.name)) yield p;
  }
}

let missing = 0;
for await (const file of walk(resolve(root, 'src'))) {
  const src = await readFile(file, 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
    if (!plKeys.has(m[1])) {
      console.error(`✖ ${file.replace(root, '.')}: brak klucza "${m[1]}"`);
      missing++;
    }
  }
}
for (const k of plKeys) if (!enKeys.has(k)) { console.error(`✖ brak w EN: ${k}`); missing++; }
console.log(missing ? `\n${missing} problem(ów)` : `✔ i18n OK (${plKeys.size} kluczy PL/EN)`);
process.exit(missing ? 1 : 0);
