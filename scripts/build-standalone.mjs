/**
 * Wersja „na pendrive”: dist-standalone/civis-sim.html – JEDEN plik HTML
 * z wbudowanym JS, CSS i fontami, uruchamiany dwuklikiem (bez serwera i internetu).
 *
 *   npm run build:standalone
 */
import { build } from 'esbuild';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { baseOptions, root } from './esbuild.config.mjs';

const tmp = resolve(root, 'dist-standalone/.tmp');
await rm(tmp, { recursive: true, force: true });
await build({
  ...baseOptions,
  outdir: tmp,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { ...baseOptions.loader, '.woff': 'dataurl', '.woff2': 'dataurl' },
});

const js = await readFile(resolve(tmp, 'app.js'), 'utf8');
const css = await readFile(resolve(tmp, 'app.css'), 'utf8');
let html = await readFile(resolve(root, 'index.html'), 'utf8');

const SCRIPT_TAG = '<script type="module" src="./assets/app.js"></script>';
const STYLE_TAG = '<link rel="stylesheet" href="./assets/app.css" />';
if (!html.includes(SCRIPT_TAG) || !html.includes(STYLE_TAG)) throw new Error('index.html: nie znaleziono znaczników assets/app.js i assets/app.css');

const safeJs = js.replace(/<\/script/gi, '<\\/script');
html = html.replace(SCRIPT_TAG, () => `<script type="module">${safeJs}</script>`).replace(STYLE_TAG, () => `<style>${css}</style>`);

await mkdir(resolve(root, 'dist-standalone'), { recursive: true });
await writeFile(resolve(root, 'dist-standalone/civis-sim.html'), html);
await rm(tmp, { recursive: true, force: true });
console.log(`✔ dist-standalone/civis-sim.html (${(html.length / 1024).toFixed(0)} KB)`);
