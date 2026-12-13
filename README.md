# social-carousels

An agent skill that makes social media carousels and single post images for a brand: it plans the story, designs as
many slides as the post needs in a visual system made for that post, checks them by measurement, and, once you approve
the storyboard, exports a file for every platform with the words to post.

**Any number of slides.** Ask for a single image, two slides, five or fifteen. Five is only the default when you don't
say. The posting notes say where each platform's limit applies: X takes four pictures a post, a Pinterest carousel pin
two to five.

Works in **Claude Code**, **Codex** and **OpenCode**, and any agent that reads `SKILL.md` skills.
Home page, install guide and more examples: **[bintelbot.com/skills/social-carousels](https://bintelbot.com/skills/social-carousels)**

![Two roads lead to your door: five slides](examples/13-two-roads.webp)

## What you get for each carousel

| Platform | File |
|---|---|
| Instagram, Threads, Facebook feed | `4x5-1080x1350/` |
| LinkedIn document post | `linkedin-<name>.pdf` |
| X, Facebook carousel ads | `1x1-1080x1080/` |
| TikTok photo mode, Instagram and Facebook Stories, WhatsApp Status | `9x16-1080x1920/` |
| Pinterest | `2x3-1000x1500/` |

A slide is never cropped or stretched for a new shape: it is placed whole and its own backdrop is continued. Beside the
files, `posting.md` holds a scroll-stopping description, a follow-up comment to post right after, a caption for each
platform, and alt text for every slide.

## Install

Pick one.

**Claude Code** (plugin):

```
/plugin marketplace add brainzcode/social-carousels
/plugin install social-carousels@bintelbot
```

**Claude Code, Codex, OpenCode, Cursor and many other agents** (via [skills.sh](https://skills.sh)):

```sh
npx skills add brainzcode/social-carousels                      # asks which agents
npx skills add brainzcode/social-carousels -a codex -g          # one agent, for all your projects
```

**npm:**

```sh
npx social-carousels install              # Claude Code, Codex and OpenCode, for this user
npx social-carousels install --project    # into the current project instead
```

**By hand:** copy `skills/social-carousels/` into `~/.claude/skills/` (Claude Code), `~/.agents/skills/` (Codex) or
`~/.config/opencode/skills/` (OpenCode).

Then ask your agent: *"Make a carousel for my bakery's new Saturday bread class."*

## What it needs

- **Node 18 or newer** and **Google Chrome** (or Chromium). The first time a script runs, your agent asks before
  installing Playwright into the skill's `scripts/` folder (about 10 MB; it drives your Chrome).
- **Pictures**, one of four routes. The skill shows the full requirements of a route and waits for your yes before
  setting anything up:

| Route | What it needs |
|---|---|
| Local Ideogram 4.6 dev | An Apple-silicon Mac; about 34 GB of memory at full precision or about 20 GB in 8-bit mode (tested on 64 GB); about 35 GB of disk; a free Hugging Face account to accept Ideogram's license and download the weights. No cost per picture. Business use only while yearly revenue is under US$1M (Ideogram's license). |
| toapis.com | An account and a prepaid balance. From about $0.015 a picture (GPT Image 2 at 1K, December 2026), so a five-slide carousel costs about $0.08. |
| Your own photos | Photos you have the rights to. |
| Drawn in code | Nothing. Type, shapes, icons and flat illustrations. |

## How it works

1. **Brief.** One short message asks for what the agent can't choose: the message, the audience, the brand, the
   pictures, the facts.
2. **Plan.** A visual system of its own for this carousel (header, type voice, highlight device, recurring object,
   swipe cue, close) and a table of every slide with its words and measured contrast.
3. **Storyboard.** Slides rendered and checked: contrast against the actual picture pixels, spelling, margins,
   overlaps. You approve, or ask for changes. Nothing is exported before your yes.
4. **Export.** Final slides, every platform's files, `posting.md`, an alt-text check and a copy check.

The agent never posts anything; you do.

## Examples

Sixteen carousels [bintelbot](https://bintelbot.com) made with this method in December 2026, each in its own visual
system; the skill packages the tools they were built with. Pictures are AI-generated with Ideogram 4.6 dev, apart from
the screenshot in "Same laundry", which is a real bintelbot run for a client who agreed to be shown.

![The group chat](examples/07-group-chat.webp)
![Swipe right](examples/08-swipe-right.webp)
![Missing](examples/09-missing.webp)
![Comic](examples/10-comic.webp)
![Breaking news](examples/11-breaking.webp)
![Cue cards](examples/12-cue-cards.webp)
![Scoreboard](examples/14-scoreboard.webp)
![Postcard](examples/15-postcard.webp)
![Bingo](examples/16-bingo.webp)
![Guest list](examples/02-guest-list.webp)
![Phone quiet](examples/03-phone-quiet.webp)
![Showing up](examples/04-showing-up.webp)
![Receipt](examples/05-receipt.webp)
![Ask it yourself](examples/06-ask-it-yourself.webp)
![Same laundry](examples/01-three-towns.webp)

## Credit

This skill grew out of **Koladele Olaitan's Flyer Carousel prompt**, from his free AI design kit
([publikphigor.com/gift](https://www.publikphigor.com/gift), [@publikphigor](https://x.com/publikphigor) on X), which he
shared as "free to use, share and change". From his prompt come the purple-cow first slide, a different look for every
carousel, contrast calculated rather than guessed, the storyboard you approve before anything is exported, and the
in-page PNG export. We added the export to every platform, the posting sheets (description, follow-up comment,
captions, alt text), contrast measured against the picture pixels behind the text, the alt-text and copy checks, the
local Ideogram route, and a brand file so it works for any business. He hasn't reviewed or endorsed this version; if
you like the method, go and get his kit.

## Made by bintelbot

[bintelbot](https://bintelbot.com) shows a local business whether Google's AI Overviews and AI Mode, ChatGPT and Claude
name it, and who they name instead, asked from the towns its customers search from. Agencies use it for rank tracking,
competitor analysis and white-label client reports. [Join the free check waitlist](https://bintelbot.com) or
[book a demo](https://bintelbot.com/demo).

## Development

```sh
npm install                 # playwright-core
npm test                    # node --test test/
```

Set `PLAYWRIGHT_FROM` to a folder whose `node_modules` has Playwright to run the scripts without installing it here.

## License

MIT for the code and the skill's text (`LICENSE`). Not covered: the example carousels in `examples/` (bintelbot's own
posts), the bintelbot name and mark, and Ideogram's caption rulebooks (Apache-2.0, see `NOTICE`).
