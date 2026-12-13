# brand.json

One file per brand, in the folder that holds its carousels (`new.mjs` copies the template there). Every carousel finds
it by looking in its own folder, then the folders above.

```json
{
  "name": "Northside Bakery",
  "website": "northsidebakery.com",
  "logo": "logo.svg",
  "colors": { "ink": "#1B1B1B", "paper": "#FFF8EE", "accent": "#E8512B", "accentInk": "#1B1B1B", "shadow": "#1B1B1B" },
  "fonts": [
    { "family": "Bricolage Grotesque", "file": "fonts/bricolage-grotesque.woff2", "weight": "400 700" },
    { "family": "Instrument Serif", "file": "fonts/instrument-serif-italic.woff2", "weight": "400", "style": "italic" }
  ],
  "display": "Bricolage Grotesque",
  "serif": "Instrument Serif",
  "copy": {
    "language": "en-GB",
    "banned": ["artisanal"],
    "competitors": ["Other Bakery"],
    "restricted": [{ "word": "free", "allowedIn": ["free tasting"] }],
    "allowEmoji": false
  },
  "alt": { "skip": ["fresh daily"] }
}
```

| Field | What it does |
|---|---|
| `name`, `website` | the top bar, the footer lockup, and words the alt check skips |
| `logo` | an SVG or PNG beside brand.json; without one, the mark is the name's first letter on a rounded square |
| `colors` | `ink` (dark text), `paper` (light ground), `accent`, `accentInk` (text on the accent), `shadow` (hard offset shadows). Add any others the brand uses; every carousel reads them as `C.name` |
| `fonts` | font files beside brand.json, embedded into the page (so both exports match). Without them the slides use system fonts. Free fonts with an open licence (Google Fonts) are fine to download; ask the person first |
| `display`, `serif` | which families the headline and the one-phrase italic use |
| `copy.banned` | words this brand never uses, on top of the built-in list (`useDefaults: false` turns the built-in list off) |
| `copy.competitors` | names that must never appear on the slides or in the captions |
| `copy.restricted` | words allowed only inside certain phrases (e.g. "free" only in "free tasting") |
| `copy.allowEmoji` | emoji in captions; off by default |
| `alt.skip` | repeated furniture text the alt check should not demand in every slide's alt text |

Ask the person for the real values: colours as hex from their site or brand guide, the logo file, their fonts. Check
the main pairs with `contrast.mjs` (ink on paper, accentInk on accent, paper on ink) before designing.
