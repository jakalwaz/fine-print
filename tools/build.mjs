import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';

await build({ entryPoints: { app: 'src/main.js' }, outdir: 'site', bundle: true, minify: true, format: 'iife', target: 'es2022' });
for (const folder of ['fonts', 'vendor']) mkdirSync(`site/${folder}`, { recursive: true });
for (const [from, to] of [
  ['@fontsource-variable/stix-two-text/files/stix-two-text-latin-wght-normal.woff2', 'fonts/stix-two-text.woff2'],
  ['@fontsource-variable/stix-two-text/LICENSE', 'fonts/LICENSE-stix-two-text.txt'],
  ['@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2', 'fonts/public-sans.woff2'],
  ['@fontsource-variable/public-sans/LICENSE', 'fonts/LICENSE-public-sans.txt'],
  ['@fontsource/nanum-pen-script/files/nanum-pen-script-latin-400-normal.woff2', 'fonts/nanum-pen-script.woff2'],
  ['@fontsource/nanum-pen-script/LICENSE', 'fonts/LICENSE-nanum-pen-script.txt'],
  ['pdfjs-dist/legacy/build/pdf.min.mjs', 'vendor/pdf.js'],
  ['pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'vendor/pdf.worker.js'],
  ['pdfjs-dist/LICENSE', 'vendor/LICENSE-pdfjs.txt'],
]) copyFileSync(`node_modules/${from}`, `site/${to}`);
