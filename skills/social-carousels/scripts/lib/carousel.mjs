// Shared parts for carousel pages. A carousel's build.mjs imports these, defines its slides and any extra CSS, and
// calls writePage(). Every part here was tested in both export paths: Chrome through render.mjs, and the page's own
// "Export all slides as PNG" button (html2canvas), which is what someone without code tools uses.
//
// Rules carried in the code, because html2canvas draws these wrongly otherwise:
// - hard offset shadows are real layers (.sh), never CSS box-shadow on rounded shapes;
// - doodle and highlight svgs sit inside a positioned element (an svg positioned directly gets cropped);
// - images and fonts are data URLs (no tainted canvas when the page is opened from disk);
// - numbered lists are written out ("1.") rather than <ol> markers; no writing-mode, mix-blend-mode, backdrop-filter,
//   filter: blur or clip-path on text.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, isAbsolute, sep } from 'node:path';

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

// What goes into the page as it is, and what doesn't: arguments named html, css, style, extra and markHtml are markup
// written in build.mjs and are used as written. Plain text from a brief, a brand file or anywhere else goes through
// esc(), as the brand's name and website, slide captions and the page note do here.
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Only image and font files are read into a page, so a path in brand.json or a build can't pull in anything else.
export const dataUrl = file => {
  const mime = MIME[String(file).split('.').pop().toLowerCase()];
  if (!mime) throw new Error(`${file}: not an image or font file (${Object.keys(MIME).join(', ')})`);
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`;
};

// A file named in brand.json (logo, fonts) or by a build (images) must sit inside its folder: no absolute paths and
// no climbing out with "..".
export function within(base, rel, what) {
  const r = relative(resolve(base), resolve(base, String(rel)));
  if (!r || r === '..' || r.startsWith('..' + sep) || isAbsolute(r)) throw new Error(`${what} "${rel}" must be a file inside ${base}`);
  return resolve(base, String(rel));
}

// Brand values that end up inside style attributes and CSS are checked, so a stray quote or bracket can't break out.
const COLOR = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\d\s.,%\/a-z+-]*\))$/i;
const FONT_NAME = /^[^"'\\<>;{}]+$/, FONT_VALUE = /^[\w .%-]+$/;

// An SVG file as a data URL whose root element states width and height (from its viewBox when it has none).
export function svgWithSize(file) {
  let t = readFileSync(file, 'utf8');
  const root = t.match(/<svg\b[^>]*>/)?.[0];
  const vb = root?.match(/viewBox="[\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
  if (root && vb && !/\swidth="/.test(root) && !/\sheight="/.test(root)) t = t.replace(root, root.replace(/^<svg/, `<svg width="${vb[1]}" height="${vb[2]}"`));
  return `data:image/svg+xml;base64,${Buffer.from(t).toString('base64')}`;
}

// Width / height of an image file: an SVG's width and height or viewBox, a PNG's header, a JPEG's frame. 1 if unknown.
export function imageAspect(file) {
  const buf = readFileSync(file);
  if (/\.svg$/i.test(file)) {
    const t = buf.toString('utf8'), num = n => parseFloat(n);
    const w = t.match(/<svg[^>]*\swidth="([\d.]+)/)?.[1], h = t.match(/<svg[^>]*\sheight="([\d.]+)/)?.[1];
    if (w && h) return num(w) / num(h);
    const vb = t.match(/viewBox="[\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
    return vb ? num(vb[1]) / num(vb[2]) : 1;
  }
  if (buf.readUInt32BE(0) === 0x89504e47) return buf.readUInt32BE(16) / buf.readUInt32BE(20);
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i < buf.length - 9;) {
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) return buf.readUInt16BE(i + 7) / buf.readUInt16BE(i + 5);
      i += 2 + len;
    }
  }
  return 1;
}

// The brand file sits in the carousel folder or any folder above it (usually the folder that holds all carousels).
export function findBrand(dir) {
  let d = resolve(dir);
  for (;;) {
    const f = join(d, 'brand.json');
    if (existsSync(f)) return f;
    const up = dirname(d);
    if (up === d) throw new Error(`no brand.json in ${dir} or above it; copy templates/brand.json and fill it in`);
    d = up;
  }
}

// Everything a build needs from the brand: colors, the logo mark, the top bar, fonts as CSS, and an image loader.
export function brandKit(dir) {
  const file = findBrand(dir), base = dirname(file);
  const brand = JSON.parse(readFileSync(file, 'utf8'));
  const C = { ink: '#111111', paper: '#FFFFFF', accent: '#FF5436', accentInk: '#111111', shadow: '#111111', ...brand.colors };
  for (const [key, value] of Object.entries(C)) {
    if (!COLOR.test(String(value))) throw new Error(`brand.json colors.${key}: "${value}" is not a CSS color (use hex, like #FF5436)`);
  }
  const logoFile = brand.logo ? within(base, brand.logo, 'brand.json logo') : null;
  // An SVG logo with only a viewBox has no intrinsic size, and the export button then draws a zoomed-in corner of it,
  // so its own width and height are written in from the viewBox.
  const logoUrl = logoFile && existsSync(logoFile) ? (/\.svg$/i.test(logoFile) ? svgWithSize(logoFile) : dataUrl(logoFile)) : null;
  const logoAspect = logoUrl ? imageAspect(logoFile) : 1;
  const initial = esc((brand.name ?? '?').trim()[0]?.toUpperCase() ?? '?');
  // The mark: the brand's own logo file, or a monogram square when there is none.
  // A logo is an <img> at the lockup's height and its own width (read from the file), so a wordmark stays legible and
  // both exports draw it the same (the export button mishandles object-fit and SVG backgrounds).
  const mark = (size, square = C.accent, glyph = C.accentInk) => logoUrl
    ? `<img src="${logoUrl}" width="${Math.round(size * Math.min(5, logoAspect))}" height="${size}" alt="" style="display:block">`
    : `<svg viewBox="0 0 34 34" width="${size}" height="${size}" aria-hidden="true"><rect width="34" height="34" rx="8" fill="${square}"/><text x="17" y="24" text-anchor="middle" font-family="${esc(brand.display || 'Arial')}" font-weight="700" font-size="20" fill="${glyph}">${initial}</text></svg>`;
  const top = (color, square, glyph) => `<div class="top" style="color:${color}"><span class="brand"><span class="m">${mark(44, square, glyph)}</span>${esc(brand.name)}</span><span class="url">${esc(brand.website)}</span></div>`;
  const fontCss = (brand.fonts ?? []).map(f => {
    if (!FONT_NAME.test(String(f.family))) throw new Error(`brand.json font family "${f.family}": letters, numbers and spaces only`);
    for (const v of [f.weight, f.style]) if (v != null && !FONT_VALUE.test(String(v))) throw new Error(`brand.json font value "${v}" is not a CSS font weight or style`);
    const p = within(base, f.file, 'brand.json font file');
    if (!existsSync(p)) { console.warn(`font file missing: ${p} (falls back to system fonts)`); return ''; }
    return `@font-face { font-family: "${f.family}"; src: url("${dataUrl(p)}"); font-weight: ${f.weight ?? '400 700'}; font-style: ${f.style ?? 'normal'}; }`;
  }).join('\n');
  const groundsFile = join(dir, 'images', 'grounds.json');
  const grounds = existsSync(groundsFile) ? JSON.parse(readFileSync(groundsFile, 'utf8')) : {};
  const img = name => dataUrl(within(join(dir, 'images'), name, 'image'));
  return { brand, C, mark, top, fontCss, grounds, img };
}

// A hard offset shadow layer for the element that follows it inside the same positioned wrapper. Its color is the
// brand's `shadow` unless one is given; pick one that differs from both the element and the ground behind it.
export const sh = (radius, offset = 9, color = '') => `<i class="sh" style="border-radius:${radius};left:${offset}px;top:${offset}px;right:-${offset}px;bottom:-${offset}px${color ? `;background:${color}` : ''}"></i>`;

// Swipe button; `icon` is a small inline svg (the carousel's recurring object), or '' for none.
export const swipe = (fill, text, iconSvg = '', label = 'Swipe →', shadow = '') => `<div class="swipew">${sh('999px', 6, shadow)}<div class="swipe" style="background:${fill};color:${text}">${iconSvg ? `<span class="sp">${iconSvg}</span>` : ''}<span>${label}</span></div></div>`;

// Name-tag highlight behind one phrase.
export const tag = (text, fill, color, shadow = '') => `<span class="tagw">${sh('8px', 9, shadow)}<span class="tag" style="background:${fill};color:${color}">${text}</span></span>`;

// Hand-drawn highlight devices. Each is an svg layer inside the word's own inline-block box (behind the text for the
// marker and the circle, over it for the strike). The box can't break across lines, so highlight a short phrase
// (one to three words) or wrap each word separately.
// highlight(word, svgInner, viewBox, box, { front, style }) makes a new device for a carousel's own system:
// e.g. highlight('Saturday', '<path d="M2 30h196" stroke="#0E4B50" stroke-width="6"/>', '0 0 200 40', 'left:0;right:0;top:70%;height:30%').
const layer = (inner, viewBox, box, front = false) => `<span class="hla" style="${box};z-index:${front ? 1 : -1}"><svg viewBox="${viewBox}" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">${inner}</svg></span>`;
const wrap = (word, art, style = '') => `<span class="hlw" style="${style}">${art}${word}</span>`;
export const highlight = (word, inner, viewBox, box, { front = false, style = '' } = {}) => wrap(word, layer(inner, viewBox, box, front), style);
export const strike = (word, color) => wrap(word, layer(`<path d="M3 23c46-5 120-9 194-6" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`, '0 0 200 40', 'left:-3%;right:-3%;top:-12%;height:44%', true));
export const marker = (word, fill, color) => wrap(word, layer(`<path d="M2 9c40-4 120-6 196-3l-1 26c-70 3-140 4-194 2z" fill="${fill}"/>`, '0 0 200 40', 'left:-2%;right:-2%;top:-6%;height:118%'), `color:${color}`);
export const circled = (word, color) => wrap(word, layer(`<path d="M18 22C30 6 150 2 186 14c16 6 12 18-8 22-50 9-150 7-168-4-10-6-4-15 14-19 30-6 90-8 130-5" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`, '0 0 200 44', 'left:-9%;right:-9%;top:-14%;height:132%'));
export const underline = (word, color, top = '80%') => wrap(word, layer(`<path d="M4 15c40-8 92-11 192-6" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"/>`, '0 0 200 24', `left:-1%;right:-1%;top:${top};height:20%`));

export const ICON = {
  chat: '<path d="M4 6.5C4 5.1 5.1 4 6.5 4h11C18.9 4 20 5.1 20 6.5v7c0 1.4-1.1 2.5-2.5 2.5H10l-4.5 4v-4.2C4.6 15.5 4 14.6 4 13.5z"/><path d="M9 10h.01M12 10h.01M15 10h.01"/>',
  question: '<path d="M8.8 8.6a3.3 3.3 0 1 1 4.6 3c-.9.4-1.4 1.1-1.4 2.1v.6"/><path d="M12 18.4h.01"/>',
  glass: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.2 5.2"/>',
  pin: '<path d="M12 21s-6.2-6-6.2-11a6.2 6.2 0 0 1 12.4 0c0 5-6.2 11-6.2 11z"/><circle cx="12" cy="10" r="2.1"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.2"/><path d="M11 18h2"/>',
  heart: '<path d="M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4z"/>',
  loop: '<path d="M2.5 15c3.5 0 6-1.3 7.6-3.4 1.4-1.9.6-4.4-1.4-4.4-2.2 0-3 3-1 4.6 2.6 2.1 8.5 1.6 13.8-1.8"/><path d="M18.4 7.9l3.1 2.1-2.1 3.1"/>',
  tick: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  ring: '<path d="M6.5 4.5h4l1.2 3.4-2 1.4a10 10 0 0 0 5 5l1.4-2 3.4 1.2v4a1.6 1.6 0 0 1-1.7 1.6C10.4 18.6 5.4 13.6 4.9 6.2a1.6 1.6 0 0 1 1.6-1.7z"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4M9.5 12h6M9.5 15h6M9.5 18h4"/>',
  flower: '<circle cx="12" cy="9" r="2.2"/><path d="M12 6.8c-1.2-2.6 1.2-3.8 2.4-2.6 1.2 1.2 0 3.6-2.4 4.8M12 6.8c1.2-2.6-1.2-3.8-2.4-2.6-1.2 1.2 0 3.6 2.4 4.8M12 11.2V20M12 16c-2.4-.4-3.8-1.8-4-4M12 17.5c2.2-.3 3.6-1.5 3.9-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
};
export const doodle = (name, x, y, size, color, rot = 0) => `<div class="dd" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;transform:rotate(${rot}deg)"><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg></div>`;
export const icon = (name, size, color, width = 1.8) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

// Input-bar call to action: an address field and a button.
export const inputBar = (address, action, top, { fill, text, field = '#FFFFFF', fieldText = '#111111', shadow = '' }) => `<div class="ibw" style="top:${top}px">${sh('16px', 9, shadow)}<div class="ib" style="background:${field}"><span class="ib-a" style="color:${fieldText}">${address}</span><span class="ib-b" style="background:${fill};color:${text}">${action}</span></div></div>`;

// Page and slide CSS. `kit` is brandKit(dir); `display` and `serif` are the brand's font families.
export const baseCss = kit => {
  const display = kit.brand.display ? `"${kit.brand.display}", ` : '';
  const serif = kit.brand.serif ? `"${kit.brand.serif}", ` : '';
  return `
${kit.fontCss}
:root { --scale: .3; }
body { margin: 0; padding: 32px; background: #f2f3f5; font-family: system-ui, sans-serif; color: #111; }
h1 { font-size: 20px; margin: 0 0 8px; }
.page-note { max-width: 70ch; margin: 0 0 24px; line-height: 1.5; }
.bar-top { display: flex; gap: 12px; margin: 0 0 24px; flex-wrap: wrap; }
.bar-top button { font: inherit; font-weight: 600; padding: 12px 18px; border: 0; background: #111; color: #fff; cursor: pointer; }
.board { display: flex; flex-wrap: wrap; gap: 20px; }
.cell { width: calc(1080px * var(--scale)); height: calc(1350px * var(--scale)); overflow: hidden; position: relative; }
.cell .slide { transform: scale(var(--scale)); transform-origin: 0 0; }
.cap { font-size: 13px; margin-top: 6px; }
#out { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 32px; }
#out img { width: 216px; height: 270px; display: block; }
#out a { font-size: 13px; }

.slide { width: 1080px; height: 1350px; position: relative; overflow: hidden; box-sizing: border-box; font-family: ${display}"Arial Black", Arial, sans-serif; }
.slide p, .slide h2, .slide ol, .slide ul { margin: 0; }
.pic { position: absolute; left: 0; top: 0; width: 1080px; height: 1350px; display: block; }
.top { position: absolute; left: 72px; right: 72px; top: 72px; height: 44px; display: flex; align-items: center; justify-content: space-between; font-weight: 700; }
.top .brand { display: flex; align-items: center; gap: 14px; font-size: 34px; letter-spacing: -0.03em; }
.top .m { display: block; width: 44px; height: 44px; }
.top .url { font-size: 26px; font-weight: 600; letter-spacing: -0.01em; }
.h { position: absolute; left: 72px; right: 72px; font-weight: 700; font-size: 100px; line-height: 1.04; letter-spacing: -0.035em; }
.serif { font-family: ${serif}Georgia, serif; font-style: italic; font-weight: 400; letter-spacing: -0.015em; }
.sh { position: absolute; display: block; background: ${kit.C.shadow}; }
.tagw { display: inline-block; position: relative; transform: rotate(-2deg); }
.tag { position: relative; display: inline-block; padding: 0 .16em .04em; border-radius: 8px; line-height: 1.02; }
.hlw { position: relative; display: inline-block; z-index: 0; line-height: 1.12; }
.hla { position: absolute; display: block; }
.sub { position: absolute; left: 72px; font-size: 38px; line-height: 1.22; font-weight: 500; letter-spacing: -0.012em; }
.cap-b { position: absolute; left: 72px; bottom: 64px; font-size: 30px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; margin: 0; }
.swipew { position: absolute; right: 72px; bottom: 64px; }
.swipe { position: relative; height: 60px; display: flex; align-items: center; gap: 10px; padding: 0 26px; border-radius: 999px; font-size: 26px; font-weight: 700; white-space: nowrap; }
.swipe .sp { display: block; margin: -10px 0 0 -10px; }
.dd { position: absolute; }
.ibw { position: absolute; left: 72px; right: 72px; height: 120px; }
.ib { position: relative; height: 120px; display: flex; border-radius: 16px; overflow: hidden; }
.ib-a { flex: 1; display: flex; align-items: center; padding: 0 40px; font-size: 46px; font-weight: 700; letter-spacing: -0.03em; }
.ib-b { display: flex; align-items: center; padding: 0 40px; font-size: 38px; font-weight: 700; letter-spacing: -0.02em; white-space: nowrap; }
`;
};

const exportScript = `
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script>
async function exportSlide(slide, i) {
  const holder = document.createElement('div');
  holder.style.cssText = 'position:fixed;left:-20000px;top:0;width:1080px;height:1350px;';
  const copy = slide.cloneNode(true);
  copy.style.transform = 'none';
  holder.appendChild(copy);
  document.body.appendChild(holder);
  await document.fonts.ready;
  const canvas = await html2canvas(copy, { width: 1080, height: 1350, scale: 1, backgroundColor: null, useCORS: true });
  holder.remove();
  const url = canvas.toDataURL('image/png');
  const name = \`\${String(i + 1).padStart(2, '0')}-\${slide.dataset.name || 'slide'}.png\`;
  const out = document.getElementById('out');
  const box = document.createElement('div');
  const pic = document.createElement('img'); pic.alt = name; pic.src = url;
  const link = document.createElement('a'); link.href = url; link.download = name; link.textContent = name;
  box.append(pic, link);
  out.appendChild(box);
  try { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); } catch (e) {}
}
document.getElementById('all').addEventListener('click', async (e) => {
  const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Exporting…';
  document.getElementById('out').innerHTML = '';
  const slides = [...document.querySelectorAll('.slide')];
  for (let i = 0; i < slides.length; i++) await exportSlide(slides[i], i);
  btn.disabled = false; btn.textContent = 'Export all slides as PNG';
});
</script>`;

// slides: [{ name, cap, html }] where html starts with <div class="slide" ...>. The name becomes the PNG's file name, so
// it is letters, numbers, hyphens and underscores; the title, note and caption are plain text and are escaped.
export function writePage(dir, { title, note = '', slides, css }) {
  for (const s of slides) {
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,60}$/.test(String(s.name))) throw new Error(`slide name "${s.name}": use letters, numbers and hyphens (it becomes the PNG's file name)`);
  }
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Carousel: ${esc(title)}</title>
<style>${css}</style>
</head>
<body>
<h1>${esc(title)}</h1>
<p class="page-note">${esc(note)}</p>
<div class="bar-top"><button id="all">Export all slides as PNG</button></div>
<div class="board">
${slides.map((s, i) => `<figure style="margin:0"><div class="cell">${s.html.replace('<div class="slide"', () => `<div class="slide" data-name="${s.name}"`)}</div><figcaption class="cap">${i + 1}. ${esc(s.cap)}</figcaption></figure>`).join('\n')}
</div>
<div id="out"></div>
${exportScript}
</body>
</html>
`;
  writeFileSync(join(dir, 'carousel.html'), html);
  console.log(`carousel.html: ${slides.length} slides, ${(html.length / 1024 / 1024).toFixed(1)} MB`);
}
