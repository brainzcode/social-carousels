// Contrast of each text block against the picture pixels actually behind it. Picture slides have vignettes, floors and
// grain, so the color behind a caption is not the hex the caption asked for. For every region, this reports the text
// color's WCAG ratio against the median pixel and against the worst 5 percent (the lightest pixels for light text,
// the darkest for dark text).
//
// Measure the picture itself, before any text is on it (a rendered slide contains the text, so its darkest or lightest
// pixels would be the text's own color and every ratio would read 1:1). For a full-bleed picture at 1080 x 1350 the
// box is the text block's place on the slide.
// Run: node text-contrast.mjs regions.json
// regions.json: [{ "image": "07-group-chat/images/hook.jpg", "label": "caption", "box": [x0, y0, x1, y1],
//                  "text": "#FFFFFF" }, ...]   (paths relative to regions.json; box in the image's own pixels)
// Exit code 1 if any worst-5% ratio is under 4.5:1, or under 3:1 for a region marked large (text 60 px and up):
// "large": true, or the word "large" in its label.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { launch, pixelPage, dataUrlOf } from './lib/browser.mjs';
import { lum, hexRgb, ratio } from './contrast.mjs';

const file = resolve(process.argv[2]);
const rows = JSON.parse(readFileSync(file, 'utf8'));
const browser = await launch();
const page = await pixelPage(browser);
let lowest = Infinity, failed = false;
for (const row of rows) {
  const px = await page.evaluate(async ({ src, box }) => {
    const img = await window.__px.load(src);
    const c = window.__px.canvas(img.naturalWidth, img.naturalHeight);
    c.getContext('2d').drawImage(img, 0, 0);
    const [x0, y0, x1, y1] = box;
    return Array.from(c.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data);
  }, { src: dataUrlOf(join(dirname(file), row.image)), box: row.box });
  const pixels = [];
  for (let i = 0; i < px.length; i += 4) pixels.push([px[i], px[i + 1], px[i + 2]]);
  const text = hexRgb(row.text), light = lum(text) > 0.5;
  pixels.sort((a, b) => lum(a) - lum(b));
  const median = pixels[pixels.length >> 1];
  const worst = pixels[Math.floor(pixels.length * (light ? 0.95 : 0.05))];
  const rMed = ratio(text, median), rWorst = ratio(text, worst);
  const min = row.large || /\blarge\b/i.test(row.label ?? '') ? 3 : 4.5;
  if (rWorst < min) failed = true;
  lowest = Math.min(lowest, rWorst);
  console.log(`${row.image.padEnd(36)} ${(row.label ?? '').padEnd(16)} median ${rMed.toFixed(2).padStart(5)}:1  worst 5% ${rWorst.toFixed(2).padStart(5)}:1${rWorst < min ? `  << below ${min}` : ''}`);
}
await browser.close();
console.log(`lowest worst-5% ratio: ${lowest.toFixed(2)}:1`);
process.exit(failed ? 1 : 0);
