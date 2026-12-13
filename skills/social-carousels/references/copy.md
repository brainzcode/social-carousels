# Words: slides, the description, the follow-up comment

Patterns from looking at the best-performing slideshows and carousels on TikTok and Instagram in December 2026
(small-business, marketing and local-search niches). Copy the patterns, never another creator's words.

## What the strongest posts had in common

- **Saves come from things people reuse:** numbered lists, templates, cheat sheets, exact prompts or questions to try.
  Give every carousel one thing worth saving.
- **Comments come from confession and from questions:** a story told against yourself, or one specific question.
- **News framing works** ("X just changed how…"), but only for news that is true and checked against the official
  source.
- **The caption carries the whole value,** as short numbered points, so the post works even when nobody swipes.
- **On TikTok, native beats designed:** real photos with TikTok's own text tool outperform polished graphics in most
  niches. Post the designed slides, and add the hook with TikTok's text tool on slide 1 if it reads small in the app.

## The slides

- Like a person talking: sentence case, short sentences, a little humour where it fits.
- One idea per slide. About 25 words.
- The last slide carries one offer and one call to action, in the brief's own terms. Don't add details the brief
  doesn't give (a discount, a response time, what happens after booking); ask, or leave them out.

## The description (the lead caption)

1. **First line, the hook:** a claim or a question about the reader's own situation, under about 100 characters, so it
   lands before the "more" cut. Types that work: news, contrarian ("Most owners watch X. Customers check Y."), a
   confession or short story, a number list, a question they can't answer without checking.
2. **Second line:** a save or share line that names who to send it to ("Send this to whoever runs your bookings").
   Vary it from post to post, or drop it.
3. **Body:** the carousel's value as short numbered points, true and specific.
4. **One question** that invites a real reply.
5. **The call to action,** the same offer as the last slide.
6. **Three to five hashtags,** specific to the niche.

## The follow-up comment

Posted from the brand's account within a minute of publishing, and pinned on Instagram and TikTok. It adds something
the post doesn't have: the exact question to try, a source the person named, or a tip that follows from the brief's
facts. With only a few facts, a self-check the reader can do today works ("Squeeze your brakes: do they reach the
bar?"). Never invent a statistic or a source to fill it. It ends with a question. Links are clickable in
comments on Facebook, LinkedIn, X and Threads, not on Instagram or TikTok.

A comment-keyword offer ("comment WORD and we'll send you…") multiplies comments, but only use it if someone, or an
automation, will answer every one.

## Per platform

Write each in `posting.md` (`templates/posting.md` has the sections):

| Platform | Files | Caption |
|---|---|---|
| Instagram | `4x5-1080x1350/`, all slides (one slide posts as a single image) | the description as written |
| Facebook | feed `4x5-1080x1350/`; carousel ads `1x1-1080x1080/` | two or three sentences and the link |
| LinkedIn | `linkedin-<name>.pdf` as a document post; a single slide posts as an image from `4x5-1080x1350/` | a document title (not for a single image), then a plainer, professional version with the link |
| X | `1x1-1080x1080/`: up to four slides in the post; any more in replies, four per reply | a post line, and a reply line with the link when there are replies |
| Threads | `4x5-1080x1350/` | one or two lines |
| TikTok photo mode | `9x16-1080x1920/` | one lowercase line and 3 to 5 tags |
| Stories, WhatsApp Status | `9x16-1080x1920/` | which slides to post (usually 1, a middle one, and the last) and where the link sticker goes |
| Pinterest | `2x3-1000x1500/`: 2 to 5 slides as one carousel pin, or slide 1 alone as a standard pin | a title, a searchable description and the link |

## Alt text

One numbered line per slide in `posting.md` under `## Alt text`: what the slide shows, then "Text:" and every word on
the slide. `alt-check.mjs` fails if a slide's words are missing from its line.

## Words that make copy read as machine-written

`lint-copy.mjs` flags them, along with emoji (unless the brand allows them) and too many em dashes. The usual
offenders: delve, vibrant, tapestry, testament, pivotal, crucial, seamless, elevate, unlock, journey, "in today's…",
"when it comes to", "not just X but Y", three adjectives where one would do. Say "is" when you mean is. Name real
numbers, places and dates instead of "many" and "recently".
