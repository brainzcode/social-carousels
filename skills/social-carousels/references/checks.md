# Checks before each gate

`<skill>` is this skill's folder; run the scripts from the project with the full path, e.g.
`node <skill>/scripts/render.mjs 01-spring-menu preview`. Each exits non-zero when something fails.

## Before showing the storyboard

1. `node <skill>/scripts/render.mjs <carousel> preview`, then **look at every PNG at full size**, the bottom edge
   included: overlaps, the 72 px margins, every word spelled right (no script checks spelling; you do), hands and faces
   in pictures, nothing cut off.
2. `node <skill>/scripts/sheet.mjs <carousel> preview` for the set side by side: does each slide differ in kind, does
   the set match?
3. `node <skill>/scripts/contrast.mjs '#111111:#FFD23F:headline' ...` for every text color on every flat ground,
   including pills, buttons and the mark. The floor is 4.5:1. Text 60 px and up may go to 3:1: put the word "large" in
   that pair's label (`'#0E4B50:#F2A900:headline large'`) and the script applies 3:1.
4. Text on a picture: `node <skill>/scripts/text-contrast.mjs regions.json` (keep `regions.json` in the carousel
   folder), measured on the **picture itself before any text is placed** (`images/hook.jpg`, not a rendered slide, whose
   own text would read 1:1). One region per text block, `"large": true` for text 60 px and up (3:1). For a full-bleed
   1080 x 1350 picture the box is where the text sits on the slide. For text over a `crop()` (box at bx, by of size
   w x h, `zoom` Z, `pos` "PX% PY%", picture W x H pixels), the picture is drawn bw = w x Z/100 wide and
   bh = bw x H/W tall, so a slide point (x, y) is the picture pixel
   ((x - bx + (bw - w) x PX/100) x W/bw, (y - by + (bh - h) x PY/100) x H/bh). Map the text block's two corners.
   Lowest worst-5% ratio at least 4.5:1. If it fails, first try a darker (or lighter) text color, which usually passes
   on a light photo with no retouch; deepen the backdrop (`deepen.mjs`) only when the text must keep its color, or
   move the text.
5. Every figure against its source, every claim checked; generated people never named, quoted or shown as customers;
   "Example" on anything made up.
6. `node <skill>/scripts/export-test.mjs <carousel>` the first time a visual system is used. It clicks the page's own
   export button (which loads html2canvas from cdnjs, so it needs an internet connection) and compares each slide with
   the Chrome render in `preview/`. About 1% of pixels differ from text anti-aliasing; over 3% is flagged to look at.

## After approval, before handing over

1. `node <skill>/scripts/render.mjs <carousel> slides`, then `node <skill>/scripts/platforms.mjs <carousel> slides`
   (it empties the platform folders first, so a renamed slide can't linger).
2. Open each platform folder's first and last file at reading size. In 9:16 and 2:3 the slide is placed whole and its
   backdrop continued; a figure cut by the slide's edge stays cut flat, which is expected. The extension is smooth
   color, so a photo's grain or paper texture stops at the slide's edge: faint at feed size, visible at full size.
   The 1:1 version shrinks the slide to 80% (26 px text becomes about 21 px) and 2:3 to about 93%: if X or Facebook
   ads matter, keep small text at 30 px or more.
3. `posting.md` filled for every platform, with the description, the follow-up comment and alt text.
4. `node <skill>/scripts/alt-check.mjs <carousel>`: every word on each slide is in that slide's alt text, as whole words,
   prices included.
5. `node <skill>/scripts/lint-copy.mjs <carousel>`: read each flag; fix it or say why it stands.

Nothing is posted by the agent. The person posts, or approves each post.
