// Checks that each slide's alt text (posting.md, section "## Alt text", one numbered line per slide) carries every
// phrase the slide shows, as whole words, so alt text doesn't drift when a layout's words change. Swipe cues, page
// counters ("2 / 5"), single digits and the brand's own furniture are skipped; brand.json "alt.skip" adds more for the
// brand, and a "## Alt skip" section in posting.md (one phrase per line) adds more for one carousel. Figures of two or
// more digits and prices ("30", "£45") are checked.
// It flags; a person fixes the alt text.
// Run: node alt-check.mjs <carousel folder> [...more]     Exit code 1 if anything is missing.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { slideFragments, sections } from './lib/text.mjs';
import { findBrand } from './lib/carousel.mjs';

const SKIP = [/^(swipe|swipe →|next|next →|keep reading →|continued →|turn over|turn the page|the end)$/i, /^\d+\s*\/\s*\d+$/, /^\d$/,
  /^[a-z]$/i, /^[ivx]+\.$/i, /^example$/i, /^next:.*/i];
// Lower case, straight quotes, a leading "1. " dropped, punctuation turned to spaces. Currency and percent signs are
// kept as their own words, so "£45" must appear in the alt text as "£45".
export const norm = t => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/^\s*\d+\.\s+/, '').toLowerCase()
  .replace(/([£$€¥%])/g, ' $1 ').replace(/[^\p{L}\p{N}'£$€¥% ]+/gu, ' ').replace(/\s+/g, ' ').trim();

// Phrases on each slide that its alt line lacks: [{ slide, phrase }].
export function missingPhrases(html, posting, extraSkip = []) {
  const parts = sections(posting);
  const local = (parts['Alt skip'] ?? '').split('\n').map(l => l.replace(/^[-*]\s*/, '').trim()).filter(Boolean);
  const skip = t => SKIP.some(r => r.test(t)) || [...extraSkip, ...local].some(e => e.toLowerCase() === t.toLowerCase());
  const altSection = parts['Alt text'] ?? '';
  const alts = [...altSection.matchAll(/^\d+\.\s+(.+)$/gm)].map(m => ` ${norm(m[1])} `);
  const missing = [];
  slideFragments(html).forEach((frags, i) => {
    const alt = alts[i] ?? '';
    for (const f of frags) {
      const n = norm(f);
      if (!n || skip(f) || (n.length < 3 && !/\d/.test(n))) continue;
      if (!alt.includes(` ${n} `)) missing.push({ slide: i + 1, phrase: f });   // whole words only
    }
  });
  return missing;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let total = 0;
  for (const arg of process.argv.slice(2)) {
    const dir = resolve(arg), page = join(dir, 'carousel.html'), posting = join(dir, 'posting.md');
    if (!existsSync(page) || !existsSync(posting)) { console.log(`${arg}: needs carousel.html and posting.md`); total++; continue; }
    let extra = [];
    try { const b = JSON.parse(readFileSync(findBrand(dir), 'utf8')); extra = [b.name, b.website, ...(b.alt?.skip ?? [])].filter(Boolean); } catch {}
    for (const m of missingPhrases(readFileSync(page, 'utf8'), readFileSync(posting, 'utf8'), extra)) {
      console.log(`${arg} slide ${m.slide}: alt text lacks “${m.phrase}”`);
      total++;
    }
  }
  console.log(`${total} missing phrase(s)`);
  process.exit(total ? 1 : 0);
}
