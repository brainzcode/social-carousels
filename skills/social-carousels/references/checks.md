# Checks before each gate

Run from the skill's `scripts/` folder, or with the full path. Each exits non-zero when something fails.

## Before showing the storyboard

1. `node render.mjs <carousel> preview`, then **look at every PNG at full size**, the bottom edge included: overlaps,
   the 72 px margins, every word spelled right, hands and faces in pictures, nothing cut off.
2. `node sheet.mjs <carousel> preview` for the set side by side: does each slide differ in kind, does the set match?
3. `node contrast.mjs '#111111:#FFD23F:headline' ...` for every text colour on every flat ground.
4. `node text-contrast.mjs regions.json` for text on pictures: one region per text block, `box` in the picture's
   pixels. Lowest worst-5% ratio at least 4.5:1; otherwise deepen the backdrop (`deepen.mjs`) or move the text.
5. Every figure against its source, every claim checked; generated people never named, quoted or shown as customers;
   "Example" on anything made up.
6. `node export-test.mjs <carousel>` the first time a visual system is used: the page's own export button must produce
   the same slides as Chrome (needs internet once, for html2canvas).

## After approval, before handing over

1. `node render.mjs <carousel> slides`, then `node platforms.mjs <carousel> slides`.
2. Open each platform folder's first and last file at reading size: in 9:16 and 2:3 the slide is placed whole and its
   backdrop continued; a figure cut by the slide's edge stays cut flat, which is expected.
3. `posting.md` filled for every platform, with the description, the follow-up comment and alt text.
4. `node alt-check.mjs <carousel>`: every word on each slide is in that slide's alt text.
5. `node lint-copy.mjs <carousel>`: read each flag; fix it or say why it stands.

Nothing is posted by the agent. The person posts, or approves each post.
