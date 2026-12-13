// What a page can and can't take in (Socket's audit, 2026-12-13): plain text from a brief or brand.json is escaped,
// files named in brand.json or a build stay inside their folder and must be images or fonts, brand values that land in
// CSS are checked, and a slide's name (its PNG file name) can't carry a path or markup. Slide html stays as written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brandKit, writePage, dataUrl, esc } from '../skills/social-carousels/scripts/lib/carousel.mjs';
import { lockup } from '../skills/social-carousels/scripts/lib/extra.mjs';
import { slideFragments } from '../skills/social-carousels/scripts/lib/text.mjs';

const PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
function project(brand, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'sc-safety-')), dir = join(root, '01-test');
  mkdirSync(join(dir, 'images'), { recursive: true });
  writeFileSync(join(root, 'brand.json'), JSON.stringify({ name: 'Brand', website: 'example.com', ...brand }));
  for (const [name, body] of Object.entries(files)) writeFileSync(join(root, name), body);
  return { root, dir };
}

test('the brand name and website are escaped, and read back as typed', () => {
  const { dir } = project({ name: 'Smith & Co <b>', website: 'smith.co"x' });
  const kit = brandKit(dir);
  const bar = kit.top('#111111');
  assert.ok(bar.includes('Smith &amp; Co &lt;b&gt;') && bar.includes('smith.co&quot;x'), bar);
  writePage(dir, { title: 't', slides: [{ name: 'one', cap: 'c', html: `<div class="slide">${bar}</div>` }], css: '' });
  const words = slideFragments(readFileSync(join(dir, 'carousel.html'), 'utf8'))[0];
  assert.ok(words.includes('Smith & Co <b>'), words.join(' | '));
});

test('the note and captions are escaped; slide html is kept as written', () => {
  const { dir } = project({});
  writePage(dir, { title: 'T', note: '<script>alert(1)</script>', css: '',
    slides: [{ name: 'hook', cap: '<img src=x onerror=alert(1)>', html: '<div class="slide"><h2>Big <em>line</em></h2></div>' }] });
  const html = readFileSync(join(dir, 'carousel.html'), 'utf8');
  assert.ok(!html.includes('<script>alert(1)') && !html.includes('<img src=x'), 'note or caption went in unescaped');
  assert.ok(html.includes('<h2>Big <em>line</em></h2>'), 'slide html must stay as written');
});

test('a slide name is a plain file name', () => {
  const { dir } = project({});
  for (const name of ['../../x', 'a"><b>', 'a b', '']) {
    assert.throws(() => writePage(dir, { title: 't', css: '', slides: [{ name, cap: 'c', html: '<div class="slide"></div>' }] }), /slide name/);
  }
  writePage(dir, { title: 't', css: '', slides: [{ name: 'hook-1', cap: 'c', html: '<div class="slide"></div>' }] });
});

test('brand.json files stay inside the project and must be images or fonts', () => {
  assert.throws(() => brandKit(project({ logo: '../outside.png' }).dir), /must be a file inside/);
  assert.throws(() => brandKit(project({ logo: '/etc/hosts' }).dir), /must be a file inside/);
  assert.throws(() => brandKit(project({ logo: 'notes.txt' }, { 'notes.txt': 'secret' }).dir), /not an image or font/);
  assert.ok(brandKit(project({ logo: 'logo.png' }, { 'logo.png': PNG }).dir).mark(44).includes('data:image/png;base64,'));
  assert.throws(() => brandKit(project({ fonts: [{ family: 'X', file: '../x.woff2' }] }).dir), /must be a file inside/);
  const { dir } = project({});
  writeFileSync(join(dir, 'images', 'a.png'), PNG);
  const kit = brandKit(dir);
  assert.ok(kit.img('a.png').startsWith('data:image/png;base64,'));
  assert.throws(() => kit.img('../../brand.json'), /must be a file inside|not an image or font/);
  assert.throws(() => dataUrl(join(dir, '..', 'brand.json')), /not an image or font/);
});

test('brand values that land in CSS are checked', () => {
  assert.throws(() => brandKit(project({ colors: { accent: 'red;"><script>' } }).dir), /not a CSS color/);
  assert.throws(() => brandKit(project({ fonts: [{ family: 'X</style><script>', file: 'x.woff2' }] }).dir), /font family/);
  assert.throws(() => brandKit(project({ fonts: [{ family: 'X', file: 'x.woff2', weight: '400;}' }] }).dir), /font value/);
  for (const c of ['#FF5436', '#fff', 'white', 'rgb(10, 20, 30)', 'rgba(0,0,0,.5)', 'hsl(20deg 80% 50%)']) {
    brandKit(project({ colors: { accent: c } }).dir);
  }
});

test('lockup escapes its text but keeps the mark markup', () => {
  const out = lockup('<svg></svg>', 'Smith & Co', '#111111');
  assert.ok(out.includes('<svg></svg>') && out.includes('Smith &amp; Co'), out);
  assert.equal(esc('a"<b>&'), 'a&quot;&lt;b&gt;&amp;');
});
