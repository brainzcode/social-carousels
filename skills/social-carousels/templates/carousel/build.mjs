// A starter carousel: five slides drawn in code, no pictures needed. Replace every word and choose this carousel's own
// visual system (references/method.md) before showing it to anyone; the starter only proves the pipeline works.
// Five is only the starter's count: keep as many slides as the post needs (a single image is fine) by deleting entries
// from `slides` or adding more. Every script works the same for one slide or twenty.
// Build: node build.mjs   then render a storyboard: node <skill>/scripts/render.mjs . preview
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandKit, baseCss, writePage, sh, swipe, tag, marker, doodle, inputBar } from '../lib/carousel.mjs';
import { extraCss, lockup } from '../lib/extra.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const kit = brandKit(dir), { C, brand } = kit;

// Grounds and text colors, one flat ground per slide. Check every pair with contrast.mjs before showing the storyboard.
const G = { hook: C.accent, count: C.paper, list: C.ink, quote: C.accent, close: C.paper };
// Footer: the mark and website bottom left, the swipe button bottom right (none on the last slide). The mark square and
// the button take colors that stand out from this slide's ground.
// The last slide drops both: its call to action already carries the website.
const foot = ({ text, square, glyph, pill, pillText, last = false }) =>
  last ? '' : `${lockup(kit.mark(40, square, glyph), brand.website, text, 'left:72px;bottom:72px')}${swipe(pill, pillText)}`;
const onAccent = { text: C.accentInk, square: C.ink, glyph: C.paper, pill: C.ink, pillText: C.paper };
const onPaper = { text: C.ink, square: C.accent, glyph: C.accentInk, pill: C.ink, pillText: C.paper };
const onInk = { text: C.paper, square: C.accent, glyph: C.accentInk, pill: C.paper, pillText: C.ink };

const slides = [
  { name: 'hook', cap: 'Hook: one strange, specific line', html: `
    <div class="slide" style="background:${G.hook};color:${C.accentInk}">
      ${doodle('star', 820, 150, 150, C.accentInk, 12)}
      <h2 class="h" style="top:250px;font-size:104px">The sentence your customer is already thinking.</h2>
      <p class="sub" style="top:830px;right:72px">One short line that makes them swipe.</p>
      ${foot(onAccent)}
    </div>` },
  { name: 'count', cap: 'A giant number', html: `
    <div class="slide" style="background:${G.count};color:${C.ink}">
      <p style="position:absolute;left:72px;top:220px;font-size:420px;font-weight:700;letter-spacing:-0.05em;line-height:1">3</p>
      <h2 class="h" style="top:700px;font-size:84px">things they check ${marker('before they book.', C.accent, C.accentInk)}</h2>
      ${foot(onPaper)}
    </div>` },
  { name: 'list', cap: 'A short list', html: `
    <div class="slide" style="background:${G.list};color:${C.paper}">
      <h2 class="h" style="top:180px;font-size:88px">What changes:</h2>
      <div class="sub" style="top:430px;right:72px;font-size:42px;line-height:1.5">
        <p>1. The first point, in plain words.</p>
        <p>2. The second point, with a real number.</p>
        <p>3. The third point, said like a person.</p>
      </div>
      ${foot(onInk)}
    </div>` },
  { name: 'quote', cap: 'A speech bubble, labeled Example', html: `
    <div class="slide" style="background:${G.quote};color:${C.accentInk}">
      <div style="position:absolute;left:72px;right:72px;top:260px">${sh('36px')}
        <div style="position:relative;background:${C.paper};color:${C.ink};border-radius:36px;padding:56px 60px;font-size:56px;font-weight:700;line-height:1.15">“The thing a customer might say, word for word.”</div>
      </div>
      <p class="sub" style="top:760px;right:72px">An example, not a real customer.</p>
      ${foot(onAccent)}
    </div>` },
  { name: 'close', cap: 'Close: the offer and one call to action', html: `
    <div class="slide" style="background:${G.close};color:${C.ink}">
      <h2 class="h" style="top:220px;font-size:100px">${tag('One offer.', C.accent, C.accentInk)} One step.</h2>
      <p class="sub" style="top:560px;right:72px">One line on what happens next, in the brief’s words.</p>
      ${inputBar(brand.website, 'Book now', 760, { fill: C.accent, text: C.accentInk, field: C.ink, fieldText: C.paper })}
      ${foot({ ...onPaper, last: true })}
    </div>` },
];

writePage(dir, { title: 'Starter carousel', note: 'Replace every word, choose this carousel\'s own visual system, then build and render.', slides, css: baseCss(kit) + extraCss });
