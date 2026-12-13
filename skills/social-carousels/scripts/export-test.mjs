// Clicks the page's own "Export all slides as PNG" button (html2canvas, the path for people without code tools), saves
// what it makes, and compares each slide with the Chrome render in <carousel>/preview/ (run render.mjs first). The
// button loads html2canvas from cdnjs, so this needs an internet connection.
// Run: node export-test.mjs <carousel folder> [outDir]   (default outDir: <carousel>/export-test)
// Text anti-aliasing differs a little between the two paths; a slide where more than 3% of pixels differ clearly
// (summed RGB difference over 40) is flagged for a person to look at, and so is a page error.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, pixelPage, dataUrlOf, bytesOf } from './lib/browser.mjs';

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
const kit = await pixelPage(browser);
let flagged = 0;
for (const i of imgs) {
  writeFileSync(join(outDir, i.name), bytesOf(i.src));
  const ref = join(folder, 'preview', i.name);
  let note = '(no preview render to compare with)';
  if (existsSync(ref)) {
    const share = await kit.evaluate(async ({ a, b }) => {
      const px = window.__px, [ia, ib] = [await px.load(a), await px.load(b)];
      if (ia.naturalWidth !== ib.naturalWidth || ia.naturalHeight !== ib.naturalHeight) return -1;
      const da = px.pixels(px.draw(ia, ia.naturalWidth, ia.naturalHeight)), db = px.pixels(px.draw(ib, ib.naturalWidth, ib.naturalHeight));
      let n = 0;
      for (let k = 0; k < da.length; k += 4) if (Math.abs(da[k] - db[k]) + Math.abs(da[k + 1] - db[k + 1]) + Math.abs(da[k + 2] - db[k + 2]) > 40) n++;
      return n / (da.length / 4);
    }, { a: i.src, b: dataUrlOf(ref) });
    if (share < 0) { note = 'size differs from the Chrome render  << look at it'; flagged++; }
    else { const bad = share > 0.03; if (bad) flagged++; note = `${(share * 100).toFixed(2)}% of pixels differ from the Chrome render${bad ? '  << look at it' : ''}`; }
  }
  console.log(`${i.name} ${i.w}x${i.h}  ${note}`);
}
console.log(`${imgs.length} of ${count} exported to ${outDir}; page errors: ${errors.length ? errors.join(' | ') : 'none'}`);
await browser.close();
if (errors.length || imgs.length !== count || flagged) process.exit(1);
