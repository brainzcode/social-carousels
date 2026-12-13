// Deepens a picture's flat backdrop so text on it passes contrast, leaving the subject, its shadow and the grain as
// they were. The backdrop colour is the median of a band near the top; every pixel close to that colour is multiplied
// by `factor` (hue and grain kept), through a feathered mask so edges don't halo. The carousel's images/grounds.json
// records the new backdrop colour under the picture's name, so slides can use it as their ground.
//
// Run: node deepen.mjs <picture> <out.jpg> <factor> [tolerance]     e.g. node deepen.mjs images/originals/hook-1.png images/hook.jpg 0.85
// The picture is resized to 1080 x 1350 if it isn't already. Keep the untouched original; write the deepened copy.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { launch, pixelPage, dataUrlOf, bytesOf } from './lib/browser.mjs';

const [src, dest, f, t] = process.argv.slice(2);
if (!src || !dest || !f) { console.error('usage: node deepen.mjs <picture> <out.jpg> <factor 0.5-0.98> [tolerance, default 70]'); process.exit(1); }
const factor = Number(f), tol = Number(t ?? 70);
const browser = await launch();
const page = await pixelPage(browser);
const res = await page.evaluate(async ({ src, factor, tol }) => {
  const px = window.__px, img = await px.load(src);
  const c = px.draw(img, 1080, 1350), g = c.getContext('2d'), W = 1080, H = 1350;
  const data = g.getImageData(0, 0, W, H).data;
  const band = { r: [], g: [], b: [] };
  for (let y = Math.floor(H * 0.04); y < Math.floor(H * 0.12); y++) for (let x = 108; x < 972; x++) {
    const i = (y * W + x) * 4; band.r.push(data[i]); band.g.push(data[i + 1]); band.b.push(data[i + 2]);
  }
  const med = a => { a.sort((p, q) => p - q); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  const bg = [med(band.r), med(band.g), med(band.b)];
  let mask = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const d = Math.hypot(data[i * 4] - bg[0], data[i * 4 + 1] - bg[1], data[i * 4 + 2] - bg[2]);
    mask[i] = Math.min(1, Math.max(0, (tol - d) / (tol * 0.35)));   // 1 on the backdrop, 0 on the subject
  }
  // Feather: a separable Gaussian blur, sigma 3.
  const k = []; let s = 0; for (let i = -9; i <= 9; i++) { k.push(Math.exp(-0.5 * (i / 3) ** 2)); s += k[k.length - 1]; }
  const blur = (m, horiz) => { const o = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0;
      for (let j = -9; j <= 9; j++) { const xx = horiz ? Math.min(W - 1, Math.max(0, x + j)) : x, yy = horiz ? y : Math.min(H - 1, Math.max(0, y + j)); a += m[yy * W + xx] * k[j + 9]; }
      o[y * W + x] = a / s; }
    return o; };
  mask = blur(blur(mask, true), false);
  let covered = 0;
  for (let i = 0; i < W * H; i++) { const m = 1 - mask[i] * (1 - factor); covered += mask[i];
    data[i * 4] *= m; data[i * 4 + 1] *= m; data[i * 4 + 2] *= m; }
  g.putImageData(new ImageData(data, W, H), 0, 0);
  const after = g.getImageData(0, 0, W, H).data, nb = { r: [], g: [], b: [] };
  for (let y = Math.floor(H * 0.04); y < Math.floor(H * 0.12); y++) for (let x = 108; x < 972; x++) {
    const i = (y * W + x) * 4; nb.r.push(after[i]); nb.g.push(after[i + 1]); nb.b.push(after[i + 2]);
  }
  const hex = v => '#' + v.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  return { url: px.url(c, 'image/jpeg', 0.9), before: hex(bg), after: hex([med(nb.r), med(nb.g), med(nb.b)]), share: covered / (W * H) };
}, { src: dataUrlOf(resolve(src)), factor, tol });
await browser.close();
writeFileSync(resolve(dest), bytesOf(res.url));
const grounds = join(dirname(resolve(dest)), 'grounds.json');
const g = existsSync(grounds) ? JSON.parse(readFileSync(grounds, 'utf8')) : {};
g[basename(dest).replace(/\.[^.]+$/, '')] = res.after;
writeFileSync(grounds, JSON.stringify(g, null, 2));
console.log(`${basename(src)}: backdrop ${res.before} -> ${res.after}, ${(res.share * 100).toFixed(0)}% of pixels deepened -> ${dest}`);
