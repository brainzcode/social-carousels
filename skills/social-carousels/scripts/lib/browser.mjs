// Starts Chrome through Playwright. The only package the scripts need is playwright-core (or playwright); the browser is
// the person's installed Google Chrome, or one Playwright downloaded, or CHROME_PATH.
//
// Where Playwright is found, in order: PLAYWRIGHT_FROM (a folder or package.json whose node_modules has it), then the
// normal Node lookup from this folder (scripts/node_modules after `npm install` in scripts/, or a parent project).
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const SETUP = `Playwright is not installed for these scripts.
Ask the person before installing anything, then one of:
  npm install --prefix "<skill folder>/scripts"      (installs playwright-core, about 10 MB; uses their Chrome)
  PLAYWRIGHT_FROM=/path/to/a/project node ...         (reuse a project that already has playwright)`;

const NO_BROWSER = `No browser found. Either install Google Chrome, set CHROME_PATH to a Chrome or Chromium binary,
or (ask the person first; about 150 MB) run: npx playwright install chromium`;

async function loadPlaywright() {
  const from = process.env.PLAYWRIGHT_FROM;
  if (from) {
    const base = from.endsWith('.json') ? from : join(from, 'package.json');
    const req = createRequire(resolve(base));
    for (const name of ['playwright-core', 'playwright']) { try { return req(name); } catch {} }
  }
  for (const name of ['playwright-core', 'playwright']) { try { return await import(name); } catch {} }
  console.error(SETUP);
  process.exit(2);
}

export async function launch() {
  const { chromium } = await loadPlaywright();
  const tries = [];
  if (process.env.CHROME_PATH) tries.push({ executablePath: process.env.CHROME_PATH });
  tries.push({ channel: 'chrome' }, {});
  for (const opts of tries) {
    try { return await chromium.launch(opts); } catch {}
  }
  console.error(NO_BROWSER);
  process.exit(2);
}

export const dataUrlOf = file => {
  const type = /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg';
  return `data:${type};base64,${readFileSync(file).toString('base64')}`;
};
export const bytesOf = url => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
export const exists = existsSync;

// In-page helpers: load an image, draw it resized onto a canvas, read pixels, encode.
const pixelKit = () => ({
  load: src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; }),
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  draw(img, w, h) {
    const c = this.canvas(w, h), g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    return c;
  },
  pixels(c) { return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; },
  fromRGBA(rgba, w, h) { const c = this.canvas(w, h); c.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0); return c; },
  url(c, type = 'image/png', q) { return c.toDataURL(type, q); },
});

// A blank page with the pixel kit (and any factories passed) installed as window globals.
export async function pixelPage(browser, factories = {}) {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');
  let src = `window.__px = (${pixelKit.toString()})();`;
  for (const [name, fn] of Object.entries(factories)) src += `\nwindow.${name} = (${fn.toString()})();`;
  await page.addScriptTag({ content: src });
  return page;
}
