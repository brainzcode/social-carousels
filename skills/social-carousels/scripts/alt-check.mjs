// Checks that each slide's alt text (posting.md, section "## Alt text", one numbered line per slide) carries every
// phrase the slide shows, so alt text doesn't drift when a layout's words change. Swipe cues, page counters and the
// brand's own furniture are skipped (brand.json "alt.skip" adds more). It flags; a person fixes the alt text.
// Run: node alt-check.mjs <carousel folder> [...more]     Exit code 1 if anything is missing.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { slideFragments, sections } from './lib/text.mjs';
import { findBrand } from './lib/carousel.mjs';

const SKIP = [/^(swipe|swipe →|next|next →|keep reading →|continued →|turn over|turn the page|the end)$/i, /^\d+\s*\/\s*\d+$/, /^\d{1,2}$/,
  /^[a-z]$/i, /^[ivx]+\.$/i, /^example$/i, /^next:.*/i];
const norm = t => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/^\s*\d+\.\s+/, '').toLowerCase()
  .replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();

let missing = 0;
for (const arg of process.argv.slice(2)) {
  const dir = resolve(arg), page = join(dir, 'carousel.html'), posting = join(dir, 'posting.md');
  if (!existsSync(page) || !existsSync(posting)) { console.log(`${arg}: needs carousel.html and posting.md`); missing++; continue; }
  let extra = [];
  try { const b = JSON.parse(readFileSync(findBrand(dir), 'utf8')); extra = [b.name, b.website, ...(b.alt?.skip ?? [])].filter(Boolean); } catch {}
  const skip = t => SKIP.some(r => r.test(t)) || extra.some(e => e.toLowerCase() === t.toLowerCase());
  const altSection = sections(readFileSync(posting, 'utf8'))['Alt text'] ?? '';
  const alts = [...altSection.matchAll(/^\d+\.\s+(.+)$/gm)].map(m => norm(m[1]));
  slideFragments(readFileSync(page, 'utf8')).forEach((frags, i) => {
    const alt = alts[i] ?? '';
    for (const f of frags) {
      const n = norm(f);
      if (n.length < 3 || skip(f)) continue;
      if (!alt.includes(n)) { console.log(`${arg} slide ${i + 1}: alt text lacks “${f}”`); missing++; }
    }
  });
}
console.log(`${missing} missing phrase(s)`);
process.exit(missing ? 1 : 0);
