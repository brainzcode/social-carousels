# The design method

This builds on Koladele Olaitan's Flyer Carousel prompt (from his free AI design kit, publikphigor.com/gift, "free to
use, share and change"). From it: the purple-cow first slide, a different look for every carousel, calculated
contrast, the storyboard gate and the in-page export. Added here: a register of visual systems, pictures from several
routes, contrast against picture pixels, and a file for every platform.

## The slides

- **Size:** 1080 x 1350 (4:5). Everything is laid out in pixels on that grid. No `vw`, `vh` or `%` font sizes.
- **Margins:** text at least 72 px from every edge. Nothing overlaps unless it is meant to (a sticker over a photo).
- **Words:** about 25 a slide. Headlines 84 to 112 px, body 34 to 42 px, nothing under 26 px (30 px if the square
  1:1 version matters: it shows the slide at 80%).
- **Ground:** one flat color per slide (or a picture whose backdrop is one flat color). Change the ground from slide to
  slide when the brand allows; bright, saturated grounds stop the scroll better than white.
- **Contrast:** every text color at least 4.5:1 on its ground (3:1 for text 60 px and up), calculated with
  `contrast.mjs`, never judged by eye. Text on a picture is measured against the picture's own pixels with
  `text-contrast.mjs`, because vignettes and floors are not the color the prompt asked for.
- **Footer:** small mark and website bottom left; a swipe cue bottom right on every slide but the last. The last
  slide may drop the footer when its call to action already shows the website.
- **Small furniture:** the library's swipe pill, footer lockup, top-bar address and Example badge are 26 to 28 px,
  about 21 px in the 1:1 version. Raise them (CSS in `build.mjs`) if X or Facebook ads matter.
- **Count:** any number, from a single image up. See "How many slides" below.

## How many slides

Any number. Choose it from the story and say why in `plan.md`; the scripts work the same for one slide or twenty.

- **One:** a single post image. It has to stop the scroll and carry the offer at once: the purple-cow line, the call
  to action and the website on one slide, with no swipe cue. It posts as a plain image, not a carousel: on LinkedIn
  post the 4:5 PNG rather than the one-page PDF, and on Pinterest it is a standard pin.
- **Two:** the hook, then the close.
- **Three to five:** the usual carousel. Five is the default when the person names no number.
- **More:** when each extra slide earns its place; a list, steps or a story with more beats.

What each platform takes in one post (checked December 2026): X 4 pictures (more go in replies, four per reply);
Pinterest's carousel pin 2 to 5 (otherwise post slide 1 as a standard pin); Instagram and Threads up to 20, though
scheduling tools that post through Instagram's API stop at 10; TikTok photo mode up to 35. LinkedIn's document post takes
the whole set. Note in `posting.md` where a longer set is split or trimmed.

## Slide 1 is a purple cow

A plain title card is a failure. Slide 1 is strange in a way that belongs to the topic: one big picture and one big
line that a person in the audience recognizes from their own week. Test: would someone stop on it with the sound off,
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

Only the brand's fonts, colors and mark carry across carousels. `register.md` in the project (made by `new.mjs`) keeps
one row per carousel; give each new carousel a system that isn't in it yet.

A highlight is an inline block, so it can't break across lines: highlight one to three words, or wrap each word on its
own. Check where a highlighted phrase lands in the render; a phrase that jumps to its own line changes the headline.
The art covers only the word's own box: a curved or rounded shape leaves the letters' corners bare, which matters when
the text is the ground's color. Give the word a little padding or margin, and draw art that reaches past the corners.

## The cast and the recurring object

- One recurring object on every slide, down to the swipe button, ties the set together.
- Objects with faces acting out the point work well (price tags on a podium, a pin waiting outside a club).
- People: one person per carousel, made consistent by generating their portrait first and making their other pictures
  as edits of it. Generated people are never named, quoted, or presented as customers or results. They act out a
  scene; the words are the brand's.
- No mascot robot for anything AI-related; it is the cliché every reader has seen.
- A picture's subject needs contrast with its ground, like text does: a white figure on a pale ground disappears.

## Pictures in the layout

- Full-bleed pictures on a flat backdrop in the slide's own color, with the top third left empty for the headline.
  Generated pictures have no transparency, so the backdrop *is* the slide's ground.
- After generating, set the slide's ground to the color the picture actually came out in (sample it; `deepen.mjs`
  records it in `images/grounds.json`). When text on it measures under 4.5:1, deepen the backdrop with `deepen.mjs`
  (only backdrop-colored pixels change; the subject keeps its colors).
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

Slide `html`, `css` and the `style` and `extra` arguments are markup and go in as written. Text that comes from
anywhere else (a pasted review, a spreadsheet, a web page) goes through `esc()` from `lib/carousel.mjs` first. Slide
names are file names: letters, numbers and hyphens.
- `<ol>` markers (write "1." in the text).
- Images or fonts by URL (embed them as data URLs; `brandKit` does this).
- Class names that clash with the page's own (`.board`, `.cell`, `.cap`, `.page-note`, `#out`, `#all`).

Run `export-test.mjs` once per new visual system to compare the two paths.
