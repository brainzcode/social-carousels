// Every platform's files for one carousel, from its 1080 x 1350 slides.
//
// Run: node platforms.mjs <carousel folder> [slides|preview]
//
// Writes <carousel>/platforms/:
//   4x5-1080x1350/    Instagram feed, Threads, Facebook feed (the slides as made)
//   linkedin-<name>.pdf  LinkedIn document post, one page per slide
//   1x1-1080x1080/    Facebook carousel ads, X (four images per post)
//   9x16-1080x1920/   TikTok photo mode, Instagram and Facebook Stories, WhatsApp Status
//   2x3-1000x1500/    Pinterest
//
// A new shape never crops or stretches a slide: the slide is placed whole and its own backdrop is extended to fill the
// rest (see lib/extend.mjs). 9:16 places the slide high, leaving more room at the bottom, where TikTok and Stories put
// their captions and buttons.
import { mkdirSync, readdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { launch, pixelPage, dataUrlOf, bytesOf } from './lib/browser.mjs';
import { extendFactory } from './lib/extend.mjs';

const folder = resolve(process.argv[2] ?? '.');
const source = process.argv[3] ?? 'slides';
const files = readdirSync(join(folder, source)).filter(f => /^\d.*\.png$/i.test(f) && f !== 'contact-sheet.png').sort();
if (!files.length) { console.error(`no slides in ${join(folder, source)}`); process.exit(1); }

const out = join(folder, 'platforms');
const dirs = { feed: '4x5-1080x1350', square: '1x1-1080x1080', tall: '9x16-1080x1920', pin: '2x3-1000x1500' };
// Start each folder empty of earlier slides, so a renamed or dropped slide can't be posted by mistake.
for (const d of Object.values(dirs)) {
  mkdirSync(join(out, d), { recursive: true });
  for (const f of readdirSync(join(out, d))) if (/^\d.*\.png$/i.test(f)) rmSync(join(out, d, f));
}
for (const f of readdirSync(out)) if (/^linkedin-.*\.pdf$/.test(f)) rmSync(join(out, f));

const browser = await launch();
const page = await pixelPage(browser, { __ext: extendFactory });
for (const f of files) {
  const src = join(folder, source, f);
  const shots = await page.evaluate(async src => {
    const px = window.__px, X = window.__ext;
    const img = await px.load(src);
    if (img.naturalWidth !== 1080 || img.naturalHeight !== 1350) throw new Error(`slide is ${img.naturalWidth}x${img.naturalHeight}, not 1080x1350`);
    const shape = (w, h, fn) => {
      const base = X.fromRGBA(px.pixels(px.draw(img, w, h)), w, h);
      const ext = fn(base);
      return px.url(px.fromRGBA(X.toRGBA(ext), ext.w, ext.h));
    };
    return {
      square: shape(864, 1080, a => X.extendHorizontal(a, 108, 108)),   // the slide at 80%, backdrop 108 px each side
      tall: shape(1080, 1350, a => X.extendVertical(a, 200, 370)),      // the slide whole, 200 px above, 370 below
      pin: shape(1000, 1250, a => X.extendVertical(a, 110, 140)),       // the slide at 1000 x 1250, 110 above, 140 below
    };
  }, dataUrlOf(src));
  copyFileSync(src, join(out, dirs.feed, f));
  for (const k of ['square', 'tall', 'pin']) writeFileSync(join(out, dirs[k], f), bytesOf(shots[k]));
}
await page.close();

// LinkedIn document: one 1080 x 1350 page per slide.
const doc = await browser.newPage();
await doc.setContent(`<!doctype html><html><head><style>@page{size:11.25in 14.0625in;margin:0}html,body{margin:0}
img{display:block;width:1080px;height:1350px;break-after:page}</style></head><body>${files.map(f => `<img src="${dataUrlOf(join(folder, source, f))}">`).join('')}</body></html>`);
await doc.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
const name = basename(folder).replace(/^\d+-/, '');
// 1080 x 1350 CSS pixels is 11.25 x 14.0625 inches (Chrome rounds the page height to about 1013 points).
await doc.pdf({ path: join(out, `linkedin-${name}.pdf`), width: '11.25in', height: '14.0625in', printBackground: true });
await browser.close();
console.log(`${basename(folder)}: ${files.length} slides from ${source}/ -> ${out}`);
