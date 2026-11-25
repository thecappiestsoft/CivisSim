/**
 * Tryb deweloperski: przebudowuje assets/ przy każdej zmianie w src/
 * i serwuje katalog główny (index.html) pod http://localhost:5173.
 * Po zapisaniu pliku wystarczy odświeżyć stronę (F5).
 *
 *   npm run dev
 */
import { context } from 'esbuild';
import { resolve } from 'node:path';
import { baseOptions, root } from './esbuild.config.mjs';

const ctx = await context({
  ...baseOptions,
  outdir: resolve(root, 'assets'),
  sourcemap: 'inline',
  define: { 'process.env.NODE_ENV': '"development"' },
});
await ctx.watch();
const { port } = await ctx.serve({ servedir: root, port: Number(process.env.PORT ?? 5173) });
console.log(`\n  CivisSim (dev) → http://localhost:${port}/\n  Zmiany w src/ są przebudowywane automatycznie – odśwież stronę.\n`);
