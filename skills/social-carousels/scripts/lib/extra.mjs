// Small shared helpers. Each carousel keeps its own visual system in its build.mjs; these are only plumbing (photo
// crops, a brand lockup, an LED dot-matrix font, an Example badge) so the systems don't each re-type it. Same export
// rules as carousel.mjs: crops are background images with background-size (html2canvas ignores object-fit), svgs sit
// inside positioned divs, shadows are layers.
// markHtml, style and extra are markup written in build.mjs and are used as written; plain text is escaped.
import { esc } from './carousel.mjs';

// A photo crop: `src` is a data URL; `pos` the background-position; `zoom` the background width as % of the box.
export const crop = (src, { x, y, w, h, pos = '50% 50%', zoom = 100, radius = 0, style = '' }) =>
  `<div class="crop" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${radius}px;background-image:url('${src}');background-size:${zoom}% auto;background-position:${pos};${style}"></div>`;

// Brand lockup: the mark (kit.mark(size, square, glyph)) and the wordmark or the address.
export const lockup = (markHtml, text, color, extra = '') =>
  `<div class="lku" style="color:${color};${extra}">${markHtml}<span>${esc(text)}</span></div>`;

// "Example" badge, for any made-up answer, name or figure shown on a slide.
export const example = (fill, color, extra = '') => `<span class="exb" style="background:${fill};color:${color};${extra}">Example</span>`;

// 5 x 7 dot-matrix font for scoreboard text.
const F = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
  3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
  6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
  9: '01110100011000101111000010001001100', '?': '01110100010000100010001000000000100', '/': '00001000010001000100010001000010000',
  '.': '00000000000000000000000000110001100', '-': '00000000000000011111000000000000000', ' ': '00000000000000000000000000000000000',
};
// LED text as an svg: lit dots in `color`, unlit dots in `dim` (or none), `p` the dot pitch in px.
export function led(text, p, color, dim = null) {
  const chars = [...text.toUpperCase()];
  const cols = chars.length * 6 - 1, w = cols * p, h = 7 * p, r = p * 0.36;
  let dots = '';
  chars.forEach((ch, i) => {
    const g = F[ch] ?? F[' '];
    for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
      const on = g[row * 5 + col] === '1';
      if (!on && !dim) continue;
      dots += `<circle cx="${(i * 6 + col) * p + p / 2}" cy="${row * p + p / 2}" r="${r}" fill="${on ? color : dim}"/>`;
    }
  });
  return { svg: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${dots}</svg>`, w, h };
}

export const extraCss = `
.crop { position: absolute; background-repeat: no-repeat; }
.lku { position: absolute; display: flex; align-items: center; gap: 12px; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
.lku svg { display: block; }
.exb { display: inline-block; padding: 4px 14px; border-radius: 999px; font-size: 26px; font-weight: 700; letter-spacing: 0; line-height: 1.2; }
.abs { position: absolute; }
`;
