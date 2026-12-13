// Clicks the page's own "Export all slides as PNG" button (html2canvas, the path for people without code tools) and
// saves what it makes, so it can be compared with the Chrome renders. Needs internet once (html2canvas from cdnjs).
// Run: node export-test.mjs <carousel folder> [outDir]   (default outDir: <carousel>/export-test)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, bytesOf } from './lib/browser.mjs';

const folder = resolve(process.argv[2] ?? '.');
const outDir = resolve(process.argv[3] ?? join(folder, 'export-test'));
const browser = await launch();
const page = await browser.newPage({ acceptDownloads: true });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(pathToFileURL(join(folder, 'carousel.html')).href, { waitUntil: 'load' });
const count = await page.$$eval('.slide', s => s.length);
await page.click('#all');
await page.waitForFunction(n => document.querySelectorAll('#out img').length === n, count, { timeout: 180000 });
const imgs = await page.$$eval('#out img', list => list.map(i => ({ name: i.alt, w: i.naturalWidth, h: i.naturalHeight, src: i.src })));
mkdirSync(outDir, { recursive: true });
for (const i of imgs) {
  writeFileSync(join(outDir, i.name), bytesOf(i.src));
  console.log(`${i.name} ${i.w}x${i.h}`);
}
console.log(`${imgs.length} of ${count} exported to ${outDir}; page errors: ${errors.length ? errors.join(' | ') : 'none'}`);
await browser.close();
if (errors.length || imgs.length !== count) process.exit(1);
