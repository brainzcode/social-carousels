// Deepens a picture's backdrop so light text on it passes contrast, leaving the subject as it was. Try a darker text
// color first: on a light photo, dark text usually passes with no retouch at all. Deepen when the text must stay light.
//
// The backdrop is the hue of a band near the top. Every pixel of that hue (the floor, its shading and the shadows cast
// on it, which are the same hue, only darker) is multiplied by `factor`, so shadows darken with the floor instead of
// glowing. Pixels of other hues (a white cup, a face, a red car) and grey pixels are left alone; the mask is feathered so
// edges don't halo. A subject the same hue as the backdrop darkens with it, so check the result.
//
// The picture is cropped to 4:5 (centered) and sized to 1080 x 1350, never stretched. The output's folder gets a
// grounds.json entry with the new backdrop color, under the output's name, so write the output into the carousel's
// images/ folder (that is where build.mjs reads grounds.json). A factor of 1 changes nothing and only records the
// ground, for a picture you don't need to deepen.
//
// Run: node deepen.mjs <picture> <out.jpg> <factor> [hue tolerance in degrees, default 16]
//      e.g. node deepen.mjs images/originals/hook-1.png images/hook.jpg 0.85
// Factors from 0.8 to 0.95 keep the backdrop recognisably its color; below about 0.7 it turns into a different color.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { launch, pixelPage, dataUrlOf, bytesOf } from './lib/browser.mjs';
import { deepenFactory } from './lib/deepen.mjs';

const [src, dest, f, t] = process.argv.slice(2);
if (!src || !dest || !f) { console.error('usage: node deepen.mjs <picture> <out.jpg> <factor 0.5-1> [hue tolerance, default 16]'); process.exit(1); }
const factor = Number(f), tol = Number(t ?? 16);
if (!(factor > 0 && factor <= 1)) { console.error('factor must be above 0 and at most 1'); process.exit(1); }
if (basename(dirname(resolve(dest))) !== 'images') console.warn(`note: ${dest} is not in an images/ folder, so build.mjs won't read the grounds.json written beside it`);

const browser = await launch();
const page = await pixelPage(browser, { __deep: deepenFactory });
const res = await page.evaluate(async ({ src, factor, tol }) => {
  const px = window.__px, img = await px.load(src), W = 1080, H = 1350;
  // Cover-crop to 4:5, centered: the picture keeps its proportions.
  const c = px.canvas(W, H), g = c.getContext('2d');
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  const cropped = Math.abs(img.naturalWidth / img.naturalHeight - W / H) > 0.01;
  const r = window.__deep.deepen(g.getImageData(0, 0, W, H).data, W, H, factor, tol);
  g.putImageData(new ImageData(r.out, W, H), 0, 0);
  return { url: px.url(c, 'image/jpeg', 0.9), before: r.before, after: r.after, share: r.share, cropped, size: [img.naturalWidth, img.naturalHeight], skinShare: r.skinShare, skinPixels: r.skinPixels, skinToneGround: r.skinToneGround };
}, { src: dataUrlOf(resolve(src)), factor, tol });
await browser.close();
writeFileSync(resolve(dest), bytesOf(res.url));
const grounds = join(dirname(resolve(dest)), 'grounds.json');
const gj = existsSync(grounds) ? JSON.parse(readFileSync(grounds, 'utf8')) : {};
gj[basename(dest).replace(/\.[^.]+$/, '')] = res.after;
writeFileSync(grounds, JSON.stringify(gj, null, 2));
console.log(`${basename(src)}${res.cropped ? ` (${res.size.join('x')}, cropped to 4:5)` : ''}: backdrop ${res.before} -> ${res.after}, ${(res.share * 100).toFixed(0)}% of pixels deepened -> ${dest}`);
if (res.skinToneGround) console.warn('note: this backdrop is close to skin tones, so faces and hands can\'t be told from it by color. If there is a person in the picture, compare their face and hands with the original at full size.');
else if (res.skinPixels > 0.01 && res.skinShare > 0.1) console.warn(`warning: ${(res.skinShare * 100).toFixed(0)}% of skin-toned pixels were darkened too. If there is a person in the picture, look at their face and hands; if they changed, use a darker text color instead, or a lower hue tolerance.`);
