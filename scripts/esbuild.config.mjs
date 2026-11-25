/**
 * Wspólna konfiguracja esbuild dla wszystkich skryptów budujących.
 * Jedno źródło prawdy: src/main.tsx → assets/app.js + assets/app.css (+ assets/fonts/*).
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Dodatkowe katalogi node_modules (opcjonalnie, przez zmienną NODE_PATH). */
const nodePaths = (process.env.NODE_PATH ?? '').split(/[:;]/).filter(Boolean);

/** @type {import('esbuild').BuildOptions} */
export const baseOptions = {
  entryPoints: { app: resolve(root, 'src/main.tsx') },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  nodePaths,
  loader: { '.json': 'json', '.woff': 'file', '.woff2': 'file' },
  assetNames: 'fonts/[name]',
  logLevel: 'info',
};
