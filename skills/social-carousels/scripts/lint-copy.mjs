// Checks a carousel's words (the slides in carousel.html, and posting.md) against copy rules: words that make text read
// as machine-written, the brand's own banned words and competitor names, restricted words used outside their allowed
// phrases, emoji, and too many em dashes. It flags; a person reads each flag.
// Run: node lint-copy.mjs <carousel folder> [...more]      Rules: brand.json "copy" (see references/brand.md).
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { slideFragments } from './lib/text.mjs';
import { findBrand } from './lib/carousel.mjs';

export const DEFAULT_BANNED = [
  'stands as', 'testament', 'underscore', 'highlighting', 'showcasing', 'pivotal', 'crucial', 'vibrant', 'tapestry',
  'landscape', 'delve', 'intricate', 'meticulous', 'garner', 'bolster', 'groundbreaking', 'renowned', 'nestled',
  'in the heart of', 'profound', 'myriad', 'plethora', 'multifaceted', 'comprehensive', 'robust', 'leverage', 'utilize',
  'facilitate', 'boasts', 'exemplif', 'commitment to', 'world-class', 'cutting-edge', 'state-of-the-art', 'unparalleled',
  'second to none', 'it is worth noting', "it's worth noting", "it's important to note", "in today's", 'in an era',
  'when it comes to', 'at the end of the day', 'fostering', 'cultivating', 'encompassing', 'seamless', 'game-changer',
  'game changer', 'unlock', 'elevate', 'supercharge', 'revolutioniz', 'harness', 'empower', 'realm', 'journey',
];
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/gu;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function lint(text, rules = {}) {
  const low = text.toLowerCase(), flags = [];
  const ctx = (i, len) => text.slice(Math.max(0, i - 40), i + len + 40).replace(/\n/g, ' ');
  const banned = [...(rules.useDefaults === false ? [] : DEFAULT_BANNED), ...(rules.banned ?? [])];
  for (const w of banned) for (const m of low.matchAll(new RegExp(`(?<![a-z])${esc(w.toLowerCase())}`, 'g'))) flags.push(`banned “${w}”: …${ctx(m.index, w.length)}…`);
  for (const c of rules.competitors ?? []) if (new RegExp(`(?<![a-z])${esc(c.toLowerCase())}(?![a-z])`).test(low)) flags.push(`competitor “${c}”`);
  for (const r of rules.restricted ?? []) {
    const ok = (r.allowedIn ?? []).map(a => a.toLowerCase());
    for (const m of low.matchAll(new RegExp(`(?<![a-z])${esc(r.word.toLowerCase())}(?![a-z])`, 'g'))) {
      const around = low.slice(Math.max(0, m.index - 30), m.index + r.word.length + 30).replace(/\s+/g, ' ');
      if (!ok.some(a => around.includes(a))) flags.push(`“${r.word}” outside ${ok.map(a => `“${a}”`).join(' or ') || 'its allowed phrases'}: …${ctx(m.index, r.word.length)}…`);
    }
  }
  if (!rules.allowEmoji) for (const m of text.matchAll(EMOJI)) flags.push(`emoji ${m[0]}`);
  const words = (text.match(/[\p{L}\p{N}]+/gu) ?? []).length, dashes = (text.match(/—/g) ?? []).length;
  if (words && dashes > Math.max(3, Math.floor(words * 3 / 1000))) flags.push(`${dashes} em dashes in ${words} words`);
  return flags;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let total = 0;
  for (const arg of process.argv.slice(2)) {
    const dir = resolve(arg);
    let rules = {};
    try { rules = JSON.parse(readFileSync(findBrand(dir), 'utf8')).copy ?? {}; } catch {}
    const sources = {};
    if (existsSync(join(dir, 'carousel.html'))) sources.slides = slideFragments(readFileSync(join(dir, 'carousel.html'), 'utf8')).map(f => f.join('\n')).join('\n\n');
    if (existsSync(join(dir, 'posting.md'))) sources['posting.md'] = readFileSync(join(dir, 'posting.md'), 'utf8');
    for (const [name, text] of Object.entries(sources)) for (const f of lint(text, rules)) { console.log(`${arg}/${name}: ${f}`); total++; }
  }
  console.log(`${total} flag(s)`);
  process.exit(total ? 1 : 0);
}
