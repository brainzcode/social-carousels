# The design method

This builds on Koladele Olaitan's Flyer Carousel prompt (from his free AI design kit, publikphigor.com/gift, "free to
use, share and change"). From it: the purple-cow first slide, a different look for every carousel, calculated
contrast, the storyboard gate and the in-page export. Added here: a register of visual systems, pictures from several
routes, contrast against picture pixels, and a file for every platform.

## The slides

- **Size:** 1080 x 1350 (4:5). Everything is laid out in pixels on that grid. No `vw`, `vh` or `%` font sizes.
- **Margins:** text at least 72 px from every edge. Nothing overlaps unless it is meant to (a sticker over a photo).
- **Words:** about 25 a slide. Headlines 84 to 112 px, body 34 to 42 px, nothing under 26 px.
- **Ground:** one flat colour per slide (or a picture whose backdrop is one flat colour). Change the ground from slide to
  slide when the brand allows; bright, saturated grounds stop the scroll better than white.
- **Contrast:** every text colour at least 4.5:1 on its ground (3:1 for text 60 px and up), calculated with
  `contrast.mjs`, never judged by eye. Text on a picture is measured against the picture's own pixels with
  `text-contrast.mjs`, because vignettes and floors are not the colour the prompt asked for.
- **Footer:** small mark and website bottom left; a swipe cue bottom right on every slide but the last.
- **Count:** five slides is the default. More only when each extra slide earns its place.

## Slide 1 is a purple cow

A plain title card is a failure. Slide 1 is strange in a way that belongs to the topic: one big picture and one big
line that a person in the audience recognises from their own week. Test: would someone stop on it with the sound off,
having never heard of the brand?

## Every slide a different kind

A chat thread, a giant number, a short list, a speech bubble, a before and after, a worked sum, a real screenshot, a
joke, the close. Two slides of the same kind in a row read as a slideshow, not a story.

## One system per carousel

Each carousel gets its own visual system, not a recoloured template. A system is six choices:

| Choice | Examples from the 16 example carousels |
|---|---|
| Header | a chat title bar, a news strap, a comic masthead, a scoreboard period counter |
| Type voice | giant wide headlines, lowercase serif, handwriting on cue cards, LED dot matrix |
| Highlight device | a tilted name tag, a pen strike-through, a highlighter marker, a hand-drawn circle, a rubber stamp, a starburst, a postmark |
| Recurring object | a map pin with eyes, a toy car on a road, bingo balls, a TV set |
| Swipe cue | a pill button, a typing-dots bubble, a dog-eared page corner, a "next exit" sign tab, a rolling ball |
| Close | a ticket, a receipt total, an input bar with a button, a mail-order coupon, an overhead road sign |

Only the brand's fonts, colours and mark carry across carousels. Keep a register (a table like the one above, one row
per carousel) in the project, and give each new carousel a system that isn't in it yet.

## The cast and the recurring object

- One recurring object on every slide, down to the swipe button, ties the set together.
- Objects with faces acting out the point work well (price tags on a podium, a pin waiting outside a club).
- People: one person per carousel, made consistent by generating their portrait first and making their other pictures
  as edits of it. Generated people are never named, quoted, or presented as customers or results. They act out a
  scene; the words are the brand's.
- No mascot robot for anything AI-related; it is the cliché every reader has seen.
- A picture's subject needs contrast with its ground, like text does: a white figure on a pale ground disappears.

## Pictures in the layout

- Full-bleed pictures on a flat backdrop in the slide's own colour, with the top third left empty for the headline.
  Generated pictures have no transparency, so the backdrop *is* the slide's ground.
- After generating, set the slide's ground to the colour the picture actually came out in (sample it; `deepen.mjs`
  records it in `images/grounds.json`). When text on it measures under 4.5:1, deepen the backdrop with `deepen.mjs`
  (only backdrop-coloured pixels change; the subject keeps its colours).
- If a model paints a flat band where you asked for empty space at the bottom, scale the picture up in CSS so the band
  falls off the slide.
- Keep the untouched originals (`images/originals/`) and list any retouch in `plan.md`. Never retouch a screenshot or a
  number in one.

## Facts

Every figure comes from the person, a source they name, or a real run with its date. Nothing invented: no testimonials,
no review quotes, no ratings, no customer names, no scarcity ("almost nobody has…"). A made-up answer, name or figure
that illustrates a point carries an "Example" label on the slide.

## HTML rules that keep both exports identical

The page renders through Chrome (`render.mjs`) and through its own export button (html2canvas, for people without code
tools). These break the second path, so don't use them:

- `box-shadow` on rounded shapes (use a shadow layer, `sh()`), `mix-blend-mode`, `backdrop-filter`, `filter: blur`,
  `clip-path` on text, `writing-mode` (rotate a span instead), `object-fit` (use a background image with
  `background-size`, `crop()` in `extra.mjs`).
- An `<svg>` positioned directly (wrap it in a positioned `div`).
- `<ol>` markers (write "1." in the text).
- Images or fonts by URL (embed them as data URLs; `brandKit` does this).
- Class names that clash with the page's own (`.board`, `.cell`, `.cap`, `.page-note`, `#out`, `#all`).

Run `export-test.mjs` once per new visual system to compare the two paths.
