import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = resolve(root, 'app/src/main/assets/web');
const indexPath = resolve(outDir, 'index.html');

// Remove the 512px web/store icon from APK assets and replace the HTML icon tags
// with an inline empty icon so Android WebView never triggers FileNotFoundException
// on web/icon-512.png or falls back to /favicon.ico.
rmSync(resolve(outDir, 'icon-512.png'), { force: true });

let html = readFileSync(indexPath, 'utf8');
html = html.replace(
  /<link\s+rel=["']icon["'][^>]*href=["']\.\/icon-512\.png["'][^>]*\/?>/gi,
  '<link rel="icon" href="data:," />',
);
html = html.replace(
  /[ \t]*<link\s+rel=["']apple-touch-icon["'][^>]*href=["']\.\/icon-512\.png["'][^>]*\/?>[ \t]*\r?\n?/gi,
  '',
);

if (html.includes('icon-512.png')) {
  throw new Error(`Android index.html still references icon-512.png: ${indexPath}`);
}

writeFileSync(indexPath, html, 'utf8');
