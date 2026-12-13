// Renders every slide in a carousel's carousel.html to a 1080 x 1350 PNG with Chrome, in posting order.
// Run: node render.mjs <carousel folder> [preview|slides]
//   preview  storyboard renders, for the person to approve (default)
//   slides   the final PNGs, only after the person approves the storyboard
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './lib/browser.mjs';

const folder = resolve(process.argv[2] ?? '.');
const out = join(folder, process.argv[3] ?? 'preview');
mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/^\d.*\.png$/.test(f)) rmSync(join(out, f));

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(folder, 'carousel.html')).href, { waitUntil: 'load' });
await page.addStyleTag({ content: ':root{--scale:1 !important} .cell{width:1080px;height:1350px}' });
await page.evaluate(() => document.fonts.ready);
const slides = await page.$$('.slide');
for (const [i, slide] of slides.entries()) {
  const name = await slide.getAttribute('data-name');
  const file = join(out, `${String(i + 1).padStart(2, '0')}-${name}.png`);
  await slide.screenshot({ path: file });
  console.log(file);
}
await browser.close();
