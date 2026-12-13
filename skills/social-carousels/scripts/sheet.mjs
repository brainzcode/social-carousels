// Contact sheet of one carousel's renders, side by side, to look at the set as a whole.
// Run: node sheet.mjs <carousel folder> [preview|slides] [width per slide, default 432]
// Writes <carousel>/<source>/contact-sheet.png.
import { readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, pixelPage, dataUrlOf, bytesOf } from './lib/browser.mjs';

const folder = resolve(process.argv[2] ?? '.');
const source = process.argv[3] ?? 'preview';
const w = Number(process.argv[4] ?? 432), h = Math.round(w * 1350 / 1080), gap = 12;
const files = readdirSync(join(folder, source)).filter(f => /^\d.*\.png$/.test(f)).sort();
const browser = await launch();
const page = await pixelPage(browser);
const url = await page.evaluate(async ({ srcs, w, h, gap }) => {
  const px = window.__px, c = px.canvas(srcs.length * (w + gap) - gap, h), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const [i, s] of srcs.entries()) g.drawImage(await px.load(s), i * (w + gap), 0, w, h);
  return px.url(c);
}, { srcs: files.map(f => dataUrlOf(join(folder, source, f))), w, h, gap });
await browser.close();
const out = join(folder, source, 'contact-sheet.png');
writeFileSync(out, bytesOf(url));
console.log(out);
