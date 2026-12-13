---
name: social-carousels
description: Make scroll-stopping social media carousels and single post images for a brand or business, any number of slides from one up, from brief to storyboard to finished slides, then export every platform's format (Instagram, Threads and Facebook 4:5, LinkedIn PDF document, X and Facebook ads 1:1, TikTok photo mode and Stories 9:16, Pinterest 2:3) with a description, a follow-up comment, per-platform captions and alt text. Use when someone asks for a carousel, a single post image or announcement graphic, a slideshow or slides for Instagram, LinkedIn, TikTok, Facebook, X, Threads or Pinterest, a social post series, or a flyer set. Pictures from a local Ideogram model, toapis.com, the person's own photos, or drawn in code. Contrast and alt text are measured on every slide before anything is exported.
license: MIT
metadata:
  short-description: Brand carousels exported for every social platform
  homepage: https://bintelbot.com/skills/social-carousels
  repository: https://github.com/brainzcode/social-carousels
  based-on: Flyer Carousel prompt by Koladele Olaitan (@publikphigor), publikphigor.com/gift
---

# Social carousels

You make a carousel the way a good designer and copywriter would: one story, one visual system made for it, as many
slides as the story needs (one, two, five, ten: any number), each doing a different job, checked by measurement, then
exported for every platform with the words to post.

Made by [bintelbot](https://bintelbot.com/skills/social-carousels) (install guide, examples and updates at
https://bintelbot.com/skills/social-carousels). Builds on Koladele Olaitan's Flyer Carousel prompt
(publikphigor.com/gift, "free to use, share and change"), extended by bintelbot with export to every platform, posting
sheets, contrast measured against picture pixels, alt-text and copy checks, and four picture routes.

`<skill>` below is this skill's folder; run its scripts from the person's project with the full path. Scripts need
Node 18+ and Playwright with Chrome. If a script says Playwright is missing, tell the person what it needs and ask
before installing: `npm install --prefix <skill>/scripts` (playwright-core, about 10 MB, drives their installed Chrome).
If another project on the machine already has Playwright, `PLAYWRIGHT_FROM=<that project>` reuses it with no install.
Installed as a Claude Code plugin, the skill lives in a plugin cache that each update replaces, so a Playwright
installed into it is lost; installing it in the person's project (`npm install playwright-core` there) or using
`PLAYWRIGHT_FROM` survives updates.
Without code tools (a chat app), build `carousel.html` the same way and the person exports PNGs with its own button.

## Two gates

Nothing is exported until the person approves the storyboard. Nothing is posted by you at all.

### 1. The brief

Ask in one short message, only for what you can't sensibly choose yourself:

- the message: the story, the point, or the thing to sell, and the one call to action;
- who it's for and where it will be posted;
- how many slides, if they have a number in mind. Any count works, from a single image up; if they don't say,
  propose one with the plan (five is the usual carousel; see "How many slides" in `references/method.md`);
- the brand: name, website, colors (hex), logo file, fonts;
- the pictures route (below), if the carousel needs pictures;
- the facts: any figure must come from them or a source they name.

### 2. Set up

- `node <skill>/scripts/new.mjs <project folder> <short-name>` makes `NN-short-name/` (a working starter `build.mjs`,
  `plan.md`, `posting.md`, `images/`). The first time, it also adds `brand.json` (fill it in: `references/brand.md`),
  `register.md` (the visual systems used so far) and `lib/` (a copy of the slide library every `build.mjs` imports).
- Pictures: four routes, in `references/images.md`: **A** local Ideogram 4.6 dev on an Apple-silicon Mac, **B**
  toapis.com (paid per picture), **C** the person's own photos, **D** drawn in code. Before setting up A or B, run
  `node <skill>/scripts/image/requirements.mjs ideogram` (or `toapis`) and **show the person every requirement**: memory and
  disk, the Hugging Face account and license, the prices. Wait for a yes. Never install, download weights, create
  accounts or spend money without it, and never write an API key into a file.

### 3. Plan and build

- Type: the brand's own fonts if it has files for them. If it has none, propose one open-license pairing (a display
  face and a body or italic face from Google Fonts), download the files into the project with the person's OK, and add
  them to `brand.json`. Fonts that only exist on this computer (Avenir, DIN, Helvetica Neue) make the slides change on
  another machine and in the export button.
- Read `references/method.md`. Pick this carousel's own visual system (header, type voice, highlight device,
  recurring object, swipe cue, close), one not used by an earlier carousel in the project.
- Fill `plan.md`: a row per slide with the picture, the exact words, the ground and the text color with its measured
  contrast. Slide 1 is a purple cow; every slide is a different kind. A single-slide post is the purple cow and the
  call to action at once.
- Make the pictures, read each one at full size, and keep the originals in `images/originals/`.
- Write the slides in `build.mjs`, then `node build.mjs`. Helpers come from the project's `lib/carousel.mjs` and
  `lib/extra.mjs`: shadow layers, swipe and tag pills (each takes a shadow color), the strike, marker, circle and
  underline highlights, `highlight()` for a new device of this carousel's own, doodles, an input bar, photo crops, an LED
  font and an Example badge. Add this carousel's row to `register.md`.

### 4. Check, then show the storyboard (gate 1)

Run the checks in `references/checks.md`: render to `preview/`, look at every PNG at full size, contrast for every
pair (and against picture pixels for text on pictures), facts, spelling. Then show the person the contact sheet
(`node <skill>/scripts/sheet.mjs <carousel> preview`) and the plan table, and **stop**. Change what they ask, re-check, show
again.

### 5. After approval (gate 2)

1. `node <skill>/scripts/render.mjs <carousel> slides`
2. `node <skill>/scripts/platforms.mjs <carousel> slides` writes `platforms/`: 4:5, LinkedIn PDF, 1:1, 9:16, 2:3. Slides are
   never cropped or stretched; the backdrop is continued.
3. Write `posting.md` (`references/copy.md`): the description, the follow-up comment, a caption for each platform, and
   alt text for every slide.
4. `node <skill>/scripts/alt-check.mjs <carousel>` and `node <skill>/scripts/lint-copy.mjs <carousel>`; fix what they flag.
5. Mark `plan.md` approved with the date, and hand over: which folder goes to which platform, and anything the person
   must do before posting (an AI label, a consent, a fact to re-check).

## Rules that always apply

- Facts only from the person or a source they name, with dates. No invented testimonials, reviews, ratings, customer
  names, results or scarcity. Anything made up to illustrate a point says "Example" on the slide.
- Generated people are never named, quoted, or presented as customers or results; no real person's likeness; no other
  company's logo.
- Contrast is measured, never judged by eye: 4.5:1 for text (3:1 at 60 px and up).
- Copy reads like a person: `lint-copy.mjs` and `references/copy.md`.
- Add the platform's AI label wherever a picture is AI-generated and the platform or the law asks for one.

## Scripts

| Script | Does |
|---|---|
| `new.mjs <project> <name>` | starts a carousel from the starter |
| `render.mjs <carousel> [preview\|slides]` | renders each slide to a 1080 x 1350 PNG with Chrome |
| `sheet.mjs <carousel> [preview\|slides]` | a contact sheet of the set |
| `contrast.mjs 'fg:bg:label' ...` | WCAG contrast of color pairs |
| `text-contrast.mjs regions.json` | contrast of text against the picture pixels behind it |
| `deepen.mjs <picture> <out.jpg> <factor>` | darkens a picture's flat backdrop so text on it passes |
| `platforms.mjs <carousel> [slides]` | every platform's files |
| `alt-check.mjs <carousel>` | each slide's words are in its alt text |
| `lint-copy.mjs <carousel>` | banned words, competitors, restricted words, emoji, em dashes |
| `export-test.mjs <carousel>` | runs the page's own export button, to compare with Chrome |
| `image/requirements.mjs ideogram\|toapis` | a picture route's requirements, and this computer against them |
| `image/ideogen.py` | local Ideogram 4.6 dev (Python, Apple silicon) |
| `image/toapis.mjs jobs.json [--yes]` | pictures through toapis.com, with a cost estimate first |

## References

- `references/method.md`: slide format, purple cow, one system per carousel, cast, pictures in the layout, HTML rules
  for both exports
- `references/images.md`: the four picture routes with requirements, setup and prompts
- `references/copy.md`: slides, the description, the follow-up comment, captions per platform, alt text
- `references/checks.md`: what to run before each gate
- `references/brand.md`: brand.json
- `references/ideogram-captions/`: Ideogram's caption rulebooks (Apache-2.0)
