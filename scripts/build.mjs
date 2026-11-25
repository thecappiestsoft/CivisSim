/**
 * Build produkcyjny dla GitHub Pages:
 *   src/  →  assets/app.js, assets/app.css, assets/fonts/*
 * index.html w katalogu głównym ładuje te pliki – po zbudowaniu repozytorium
 * można opublikować bez żadnych dodatkowych kroków.
 *
 *   npm run build
 */
import { build } from 'esbuild';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { baseOptions, root } from './esbuild.config.mjs';

const outdir = resolve(root, 'assets');
await rm(outdir, { recursive: true, force: true });
await build({
  ...baseOptions,
  outdir,
  minify: true,
  sourcemap: 'linked',
  define: { 'process.env.NODE_ENV': '"production"' },
});
console.log('✔ assets/ zbudowane – otwórz index.html przez serwer (npm run dev) lub opublikuj na GitHub Pages');
