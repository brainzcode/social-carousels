// WCAG 2.2 contrast ratio of color pairs. Never judge contrast by eye.
// Run: node contrast.mjs '#111111:#FFD23F:headline on sunny' '#FFFFFF:#165DD7:caption on cobalt' ...
// Exit code 1 if any pair is under 4.5:1 (3:1 for pairs labeled "large", text 60 px and up).
import { pathToFileURL } from 'node:url';

export const lum = rgb => {
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = rgb.map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const hexRgb = h => h.replace('#', '').match(/../g).map(x => parseInt(x, 16));
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let fail = false;
  for (const arg of process.argv.slice(2)) {
    const [fg, bg, ...rest] = arg.split(':'), label = rest.join(':');   // a label may hold colons ("6:30")
    const r = ratio(hexRgb(fg), hexRgb(bg)), min = /large/i.test(label) ? 3 : 4.5;
    if (r < min) fail = true;
    console.log(`${label.padEnd(30)} ${fg} on ${bg}  ${r.toFixed(2)}:1${r < min ? `  << below ${min}` : ''}`);
  }
  process.exit(fail ? 1 : 0);
}
