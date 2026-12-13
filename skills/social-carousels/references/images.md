# Pictures: four routes

Ask the person which route they want. **Before setting any route up, show them its requirements in full** (run
`node scripts/image/requirements.mjs ideogram` or `... toapis`, which prints them and checks their computer), and wait
for a clear yes. Never install software, download model weights, create an account or spend money without that yes;
give the person the commands, or run them only once they have agreed to each one.

| Route | Good for | Needs |
|---|---|---|
| A. Local Ideogram 4.6 dev | photoreal people, still lifes, illustrations, exact text in pictures; no per-picture cost | an Apple-silicon Mac (64 GB tested), about 35 GB of disk, a free Hugging Face account; business use only under US$1M revenue |
| B. toapis.com | the same kinds of picture without a big computer | a ToAPIs account, a prepaid balance (about $0.015 a picture at 1K) |
| C. The person's own photos | real products, real places, real people who agreed | the rights to each photo, consent from anyone shown |
| D. Drawn in code | flat illustrations, icons, diagrams, type-led slides | nothing |

If the AI tool in use can make pictures itself (some chat apps can), that works too: treat it like route B without the
script, and still follow the picture rules below.

## A. Local Ideogram 4.6 dev (Apple-silicon Mac)

The route the example carousels used. `scripts/image/ideogen.py` runs Ideogram's open weights through the MLX port of
mflux.

**Requirements** (as of 13 December 2026; `requirements.mjs ideogram` prints these and checks the computer):

- **Computer:** a Mac with Apple silicon. Measured on 64 GB Macs: about 34 GB of memory at full precision, about 20 GB
  with `--8bit`. Ideogram publishes no minimum for Macs; 64 GB is the tested case, 32 GB may work with `--8bit`.
  Windows and Linux need a 24 GB NVIDIA or AMD GPU and Ideogram's own code (github.com/ideogram-oss/ideogram4.6),
  which these scripts don't wrap.
- **Disk:** about 35 GB for the weights, plus about 2 GB of Python packages. An external SSD is fine.
- **Software:** Python 3.11 or newer (3.12 tested) and mflux from the community port pinned to one commit,
  `felix-ab/mflux@9bd12ded5edc438676453c09a48f152ed20a82b1`. Official mflux support is an open pull request.
- **Accounts:** a free Hugging Face account. The person logs in, opens
  https://huggingface.co/ideogram-ai/Ideogram-4.6-dev, and accepts the license (instant; Hugging Face shares their
  username and email with Ideogram). Then a read token from https://huggingface.co/settings/tokens for the download.
- **Cost:** nothing per picture. About 20 s to load, about 35 s to read a batch's prompts, then 75 to 80 s per
  1024 x 1024 picture (about 2 minutes at 1024 x 1280) on an M4 Max.
- **License:** Ideogram's Non-Commercial Model Agreement. Business use, including posts that promote a business, only
  while total gross yearly revenue (theirs plus any company they control) is under US$1,000,000. Making pictures for an
  employer or client needs them under US$1M too, though pictures the person made themselves may be supplied to
  customers of any size. No offering the model as an API or hosted service; no training a competing model on its
  pictures. Over US$1M: sales@ideogram.ai. Full text:
  https://github.com/ideogram-oss/ideogram4.6/blob/main/model_licenses/LICENSE-IDEOGRAM-4-6-NON-COMMERCIAL

**Setup, once the person has agreed.** These steps match the working install the examples were made on (Python 3.12,
the same pinned mflux commit, the same weights), but they have not yet been run end to end on a fresh Mac; if a step
fails, read its error with the person rather than improvising. Give them to the person or run each with their
go-ahead:

```sh
python3.12 -m venv ~/.venvs/ideogram                     # or: conda create -n ideogram python=3.12
~/.venvs/ideogram/bin/pip install "mflux @ git+https://github.com/felix-ab/mflux@9bd12ded5edc438676453c09a48f152ed20a82b1"
# accept the license on the model page in the browser first, then:
~/.venvs/ideogram/bin/hf auth login                      # paste the read token
~/.venvs/ideogram/bin/hf download ideogram-ai/Ideogram-4.6-dev --local-dir ~/models/Ideogram-4.6-dev --exclude "magic_prompt_lora/*"
export IDEOGEN_MODEL=~/models/Ideogram-4.6-dev           # wherever the weights went
export IDEOGEN_PYTHON=~/.venvs/ideogram/bin/python
node scripts/image/requirements.mjs ideogram             # every line should say yes
```

**Use:**

```sh
"$IDEOGEN_PYTHON" scripts/image/ideogen.py --check --batch images/originals/jobs.json   # instant: checks captions and sizes
"$IDEOGEN_PYTHON" scripts/image/ideogen.py --batch images/originals/jobs.json           # run in the background; minutes
```

- Put every picture of a carousel in one batch (the model loads once). Run one `ideogen` at a time.
- `jobs.json` is a list of `{ "prompt": <caption>, "out": "hook.png", "size": "1024x1280", "fit": "1080x1350",
  "seed": 101, "count": 2 }`. Edits add `"refs": ["portrait.png"]` and describe only the change.
- Add `--8bit` on a 32 GB Mac or when memory is short.
- `ideogen --info file.png` prints the prompt and seed stored in a picture; it marks every file as AI-generated.
- Edits keep unchanged pixels exact ("snapback"). If a small requested change didn't happen, re-run with
  `"snapback": false`.

**Captions** are JSON. The model follows them closely. The full rulebooks (Ideogram's own, Apache-2.0) are in
`references/ideogram-captions/`; the short version:

```json
{
  "high_level_description": "One sentence, under 50 words: what the picture is.",
  "style_description": {
    "aesthetics": "clean studio still life", "lighting": "soft even studio light from the upper left",
    "photo": "eye-level, 50mm, everything in focus", "medium": "photograph",
    "color_palette": ["#FFD23F", "#111111", "#FFFFFF"]
  },
  "compositional_deconstruction": {
    "background": "A seamless flat #FFD23F ground and backdrop with no horizon line and no texture. The whole top third of the image is empty flat yellow.",
    "elements": [
      { "type": "obj", "desc": "One subject, identity first, 30 to 60 words of physical detail: material, color, shape, position." },
      { "type": "text", "text": "Exact words", "desc": "Where it sits; one typeface category and weight." }
    ]
  }
}
```

- `photo` (with `"medium": "photograph"`) or `art_style` (with `illustration`, `3d_render`, `painting`…), never both.
- Reuse one `style_description` word for word across a carousel so the set matches.
- Ground, sky and light go in `background`; people and objects are elements. Physical facts, not impressions
  ("stunning", "vibrant").
- Every piece of text in the picture is its own `text` element with the exact characters.
- People: "in her early twenties, clearly an adult" rather than an exact young age. One person per carousel: generate
  the portrait, then make the other pictures as edits of it with a `character_reference:character_modify` instruction.

## B. toapis.com

A paid image API with many models (GPT Image, Nano Banana and Gemini image, Seedream, FLUX, Qwen Image, Midjourney;
not Ideogram). `scripts/image/toapis.mjs` sends text-to-image jobs and saves each picture fitted to the slide.

**Requirements** (as of 13 December 2026; `requirements.mjs toapis` prints these):

- **Computer:** nothing special; the pictures are made on ToAPIs' servers.
- **Account:** a ToAPIs account and an API key from its dashboard. Sign-up link, the referral link of Koladele Olaitan,
  whose Flyer Carousel guide this skill builds on: https://toapis.com/login?aff=qVwz (say so when giving it). The key is
  shown once; the person keeps it in their shell as `TOAPIS_API_KEY`, never in a project file. Each person needs their
  own key; sharing one breaks ToAPIs' terms.
- **Cost:** prepaid, per picture. Published 1K prices on 13 December 2026: GPT Image 2 $0.015 (2K $0.02, 4K $0.025),
  Nano Banana 2.1 $0.015, Seedream 5.5 $0.016, FLUX 2 Pro $0.025. Five slides at 1K on GPT Image 2: about $0.08. New
  accounts get a small trial credit; ToAPIs' pages give different amounts. Card (Stripe), Alipay or WeChat Pay; crypto
  is listed too. The minimum top-up shows only after sign-up. Failed generations aren't charged. The live price in the
  person's console is what they pay.
- **Data:** prompts and pictures pass through ToAPIs (Jingshu Intelligent Limited, Hong Kong; its terms are governed
  by the law of the People's Republic of China) to an upstream provider it does not name. Picture links expire after
  30 days; the script saves each picture as soon as it's ready.
- **Rights:** ToAPIs says generated pictures belong to the person; the model maker's own rules also apply.

**Use:**

```sh
node scripts/image/toapis.mjs images/originals/jobs.json         # prints the plan and the estimated cost; sends nothing
node scripts/image/toapis.mjs images/originals/jobs.json --yes   # after the person agrees to that cost
```

Tested against a stand-in that follows ToAPIs' documented API (submit, poll, download), not yet against the live
service: on the first real run, make one picture and check it before sending a batch.

`jobs.json`: `[{ "prompt": "...", "out": "hook-1.png", "model": "gpt-image-2", "aspect": "4:5", "resolution": "1k",
"fit": "1080x1350" }]`. The prompt can be plain text or the same JSON caption as route A (sent as text). Each picture
gets a `.json` record beside it (model, prompt, date, AI-generated). Edits with reference pictures need ToAPIs' upload
endpoint and aren't wrapped by the script; keep a character consistent by describing them identically in every prompt.

## C. The person's own photos

Ask for the files, keep the untouched copies in `images/originals/`, put the ones you use in `images/`, and crop with
`crop()` from `extra.mjs`. Note in `plan.md` where each came from ("the owner's photo, sent 13 December") and that the
owner confirmed the rights. Only photos they have the rights to; anyone recognizable in them has agreed to appear.
Screenshots are shown as they are: cropped, never edited, with the place and date beside them. A crop zoomed past
about 120% of a 1080 px photo turns soft; ask for a larger original if a slide needs a tight crop.

## D. Drawn in code

Flat illustrations, icons, charts and type-led slides built in the page itself (SVG and CSS). Nothing to install. The
starter carousel (`templates/carousel/build.mjs`) uses this route, and so does any slide made of type, shapes and
doodles.

## Picture rules for every route

- Leave the top third empty for the headline, on a flat backdrop in the slide's color; then sample the color it came
  out in and deepen it if text fails contrast (`method.md`, "Pictures in the layout").
- Read every picture at full size before using it: spelling in any text, hands and faces, extra objects, the backdrop.
  Make another if anything is wrong.
- No real person's likeness, no other company's logo or branding, nothing that looks like a real customer or a real
  result.
- Keep the untouched originals and their records in `images/originals/`.
- Add the platform's AI label where it asks for one (Instagram's "AI info", TikTok's AI-generated label, LinkedIn's
  content credentials), and wherever the law requires a disclosure.
