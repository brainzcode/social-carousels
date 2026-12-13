"""ideogen: generate or edit images locally with Ideogram 4.6 dev on an Apple-silicon Mac (MLX, through the community
mflux port pinned at felix-ab/mflux@9bd12de). Setup and requirements: references/images.md. Point IDEOGEN_MODEL at the
folder holding the downloaded weights (default ~/models/Ideogram-4.6-dev).

Part of the social-carousels skill (MIT). use_chunked_loading() adapts the fork's own weight loader (mflux, MIT).
The model weights are under Ideogram's own license, not this one: read it before any business use.

Examples:
  ideogen "a lighthouse at dusk" -o out.png --size landscape
  ideogen --prompt-file caption.json -o hero.webp --size phone --fit 1290x2796
  ideogen "Make the door red. Keep everything else the same." --ref photo.png -o edited.png
  ideogen --batch jobs.json            # one model load for every image in the file
  ideogen --check --batch jobs.json    # validate prompts, sizes and paths without loading the model
  ideogen --info hero.webp             # print the prompt and seed stored in an image
"""

from __future__ import annotations

import argparse
import gc
import json
import os
import random
import re
import sys
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image
from PIL.PngImagePlugin import PngInfo

MODEL_DIR = Path(os.environ.get("IDEOGEN_MODEL", str(Path.home() / "models" / "Ideogram-4.6-dev"))).expanduser()
PRESETS = {
    "square": (1024, 1024),
    "portrait": (1024, 1536),
    "landscape": (1536, 1024),
    "phone": (1024, 2224),
    "wide": (1920, 1088),
    "banner": (1600, 400),
}
OUTPUT_TYPES = {".png", ".jpg", ".jpeg", ".webp"}
META_KEY = "ideogen"
SOFTWARE = "ideogen (Ideogram 4.6 dev, AI-generated)"
EXIF_DESCRIPTION = 0x010E
EXIF_SOFTWARE = 0x0131


class UsageError(Exception):
    pass


# ---------------------------------------------------------------- captions --
# Mirrors ideogram4.caption_verifier: same keys, same key order, same limits.
HEX = re.compile(r"^#[0-9A-F]{6}$")
T2I_ORDER = ("high_level_description", "style_description", "compositional_deconstruction")
STYLE_PHOTO = ("aesthetics", "lighting", "photo", "medium", "color_palette")
STYLE_ART = ("aesthetics", "lighting", "medium", "art_style", "color_palette")
ELEMENT_OBJ = ("type", "bbox", "desc", "color_palette")
ELEMENT_TEXT = ("type", "bbox", "text", "desc", "color_palette")
I2I_ORDER = (
    "high_level_instruction",
    "content_change_instructions",
    "content_that_stay_the_same",
    "style_change_instructions",
    "style_that_stay_the_same",
)


def _ordered(obj: dict, order: tuple, path: str, errors: list, required: tuple = ()) -> dict:
    unknown = [k for k in obj if k not in order]
    if unknown:
        errors.append(f"{path}: unknown keys {unknown}")
    missing = [k for k in required if k not in obj]
    if missing:
        errors.append(f"{path}: missing keys {missing}")
    return {k: obj[k] for k in order if k in obj}


def _need_text(obj: dict, key: str, path: str, errors: list) -> None:
    if key in obj and (not isinstance(obj[key], str) or not obj[key].strip()):
        errors.append(f"{path}.{key}: expected a non-empty string")


def _palette(value, path: str, limit: int, errors: list):
    if not isinstance(value, list) or not value:
        errors.append(f"{path}: expected a list of #RRGGBB colours")
        return value
    if len(value) > limit:
        errors.append(f"{path}: at most {limit} colours, got {len(value)}")
    fixed = []
    for i, colour in enumerate(value):
        upper = colour.upper() if isinstance(colour, str) else colour
        if not isinstance(upper, str) or not HEX.match(upper):
            errors.append(f"{path}[{i}]: {colour!r} is not a #RRGGBB colour")
        fixed.append(upper)
    return fixed


def _element(element, i: int, errors: list):
    path = f"elements[{i}]"
    if not isinstance(element, dict):
        errors.append(f"{path}: expected an object")
        return element
    kind = element.get("type")
    if kind not in ("obj", "text"):
        errors.append(f"{path}.type: must be 'obj' or 'text'")
        return element
    required = ("type", "text", "desc") if kind == "text" else ("type", "desc")
    element = _ordered(element, ELEMENT_TEXT if kind == "text" else ELEMENT_OBJ, path, errors, required)
    _need_text(element, "desc", path, errors)
    if kind == "text" and "text" in element and (not isinstance(element["text"], str) or not element["text"]):
        errors.append(f"{path}.text: expected the literal text to render")
    if "bbox" in element:
        box = element["bbox"]
        valid = (
            isinstance(box, list)
            and len(box) == 4
            and all(isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= 1000 for v in box)
            and box[0] <= box[2]
            and box[1] <= box[3]
        )
        if not valid:
            errors.append(f"{path}.bbox: expected [ymin, xmin, ymax, xmax] as integers 0-1000")
    if "color_palette" in element:
        element["color_palette"] = _palette(element["color_palette"], f"{path}.color_palette", 5, errors)
    return element


def normalize_caption(data) -> tuple[dict, list[str]]:
    """Put a JSON caption into the exact key order the model was trained on; report schema problems."""
    errors: list[str] = []
    if not isinstance(data, dict):
        return data, ["caption: expected a JSON object"]

    if "instruction_caption" in data:
        extra = [k for k in data if k not in ("instruction_caption", "target_canvas")]
        if extra:
            errors.append(f"root: unknown keys {extra}")
        ic = data["instruction_caption"]
        if not isinstance(ic, dict):
            return data, errors + ["instruction_caption: expected an object"]
        ic = _ordered(ic, I2I_ORDER, "instruction_caption", errors, required=I2I_ORDER)
        _need_text(ic, "high_level_instruction", "instruction_caption", errors)
        for key in I2I_ORDER[1:]:
            entries = ic.get(key)
            if entries is None:
                continue
            if not isinstance(entries, list):
                errors.append(f"instruction_caption.{key}: expected a list")
                continue
            fixed = []
            for i, entry in enumerate(entries):
                path = f"instruction_caption.{key}[{i}]"
                if not isinstance(entry, dict):
                    errors.append(f"{path}: expected an object with 'type' and 'desc'")
                    continue
                entry = _ordered(entry, ("type", "desc"), path, errors, required=("type", "desc"))
                _need_text(entry, "type", path, errors)
                _need_text(entry, "desc", path, errors)
                fixed.append(entry)
            ic[key] = fixed
        return {"instruction_caption": ic}, errors

    data = {k: v for k, v in data.items() if k != "aspect_ratio"}  # magic-prompt field; Ideogram's code drops it
    caption = _ordered(data, T2I_ORDER, "root", errors, required=("compositional_deconstruction",))
    _need_text(caption, "high_level_description", "root", errors)

    style = caption.get("style_description")
    if style is not None:
        if not isinstance(style, dict):
            errors.append("style_description: expected an object")
        else:
            has_photo, has_art = "photo" in style, "art_style" in style
            if has_photo == has_art:
                errors.append("style_description: use exactly one of 'photo' or 'art_style'")
            order = STYLE_PHOTO if has_photo else STYLE_ART
            required = tuple(k for k in order if k != "color_palette")
            style = _ordered(style, order, "style_description", errors, required)
            for key in required:
                _need_text(style, key, "style_description", errors)
            if "color_palette" in style:
                style["color_palette"] = _palette(style["color_palette"], "style_description.color_palette", 16, errors)
            caption["style_description"] = style

    layout = caption.get("compositional_deconstruction")
    if layout is not None:
        if not isinstance(layout, dict):
            errors.append("compositional_deconstruction: expected an object")
        else:
            layout = _ordered(
                layout, ("background", "elements"), "compositional_deconstruction", errors, ("background", "elements")
            )
            _need_text(layout, "background", "compositional_deconstruction", errors)
            elements = layout.get("elements")
            if elements is not None:
                if isinstance(elements, list):
                    layout["elements"] = [_element(e, i, errors) for i, e in enumerate(elements)]
                else:
                    errors.append("compositional_deconstruction.elements: expected a list")
            caption["compositional_deconstruction"] = layout
    return caption, errors


def prepare_prompt(raw, where: str) -> tuple[str, str]:
    """Return (prompt string for the model, kind) where kind is 'text', 'caption' or 'instruction'."""
    if isinstance(raw, str):
        text = raw.strip()
        if not text:
            raise UsageError(f"{where}: the prompt is empty")
        if not text.startswith("{"):
            return text, "text"
        try:
            raw = json.loads(text)
        except json.JSONDecodeError as exc:
            raise UsageError(f"{where}: the prompt starts with '{{' but is not valid JSON ({exc})") from exc
    if not isinstance(raw, dict):
        raise UsageError(f"{where}: the prompt must be a string or a JSON caption object")
    caption, errors = normalize_caption(raw)
    if errors:
        raise UsageError(f"{where}: caption problems:\n  " + "\n  ".join(errors))
    kind = "instruction" if "instruction_caption" in caption else "caption"
    return json.dumps(caption, ensure_ascii=False, separators=(",", ":")), kind


# ------------------------------------------------------------------- sizes --
def parse_size(value: str, where: str) -> tuple[int, int]:
    if value in PRESETS:
        return PRESETS[value]
    match = re.fullmatch(r"(\d+)x(\d+)", value.strip().lower())
    if not match:
        raise UsageError(f"{where}: size {value!r} is not a preset ({', '.join(PRESETS)}) or WIDTHxHEIGHT")
    width, height = int(match[1]), int(match[2])
    problems = []
    if width % 16 or height % 16:
        problems.append("both sides must be multiples of 16")
    if min(width, height) < 256 or max(width, height) > 8192:
        problems.append("each side must be 256-8192 px")
    if width * height > 4096 * 4096:
        problems.append("at most 4096x4096 pixels in total")
    if max(width / height, height / width) > 6:
        problems.append("aspect ratio at most 6:1")
    if problems:
        raise UsageError(f"{where}: size {value}: " + "; ".join(problems))
    return width, height


def parse_fit(value: str, where: str) -> tuple[int, int]:
    match = re.fullmatch(r"(\d+)x(\d+)", value.strip().lower())
    if not match or int(match[1]) < 1 or int(match[2]) < 1:
        raise UsageError(f"{where}: --fit {value!r} must be WIDTHxHEIGHT")
    return int(match[1]), int(match[2])


def cover_fit(image: Image.Image, width: int, height: int) -> tuple[Image.Image, float]:
    """Scale to cover width x height, then centre-crop. Returns the image and the scale used."""
    scale = max(width / image.width, height / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    left, top = (resized.width - width) // 2, (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height)), scale


# -------------------------------------------------------------------- jobs --
@dataclass
class Job:
    prompt: str
    kind: str
    out: Path
    seed: int
    size: tuple[int, int] | None
    refs: list[Path]
    fit: tuple[int, int] | None
    snapback: bool


def build_jobs(spec: dict, base: Path, where: str) -> list[Job]:
    known = {"prompt", "out", "size", "seed", "count", "refs", "fit", "snapback"}
    unknown = set(spec) - known
    if unknown:
        raise UsageError(f"{where}: unknown fields {sorted(unknown)} (allowed: {sorted(known)})")
    if "prompt" not in spec or "out" not in spec:
        raise UsageError(f"{where}: 'prompt' and 'out' are required")
    prompt, kind = prepare_prompt(spec["prompt"], where)

    refs = [(base / r).expanduser() for r in spec.get("refs") or []]
    for ref in refs:
        if not ref.is_file():
            raise UsageError(f"{where}: reference image not found: {ref}")
        with Image.open(ref) as im:
            w, h = im.size
        if min(w, h) < 256 or max(w / h, h / w) > 6:
            raise UsageError(f"{where}: reference {ref.name} is {w}x{h}; needs each side >= 256 and ratio <= 6:1")
    if kind == "instruction" and not refs:
        raise UsageError(f"{where}: an instruction_caption describes an edit, so it needs reference images")

    size = parse_size(spec["size"], where) if spec.get("size") else None
    if size is None and not refs:
        raise UsageError(f"{where}: text-to-image needs a size (preset or WIDTHxHEIGHT)")
    fit = parse_fit(spec["fit"], where) if spec.get("fit") else None

    out = (base / spec["out"]).expanduser()
    if out.suffix.lower() not in OUTPUT_TYPES:
        raise UsageError(f"{where}: output must end in one of {sorted(OUTPUT_TYPES)}: {out}")
    count = int(spec.get("count", 1))
    if count < 1:
        raise UsageError(f"{where}: count must be at least 1")
    seed = int(spec["seed"]) if spec.get("seed") is not None else random.randint(0, 2**31 - 1)

    jobs = []
    for i in range(count):
        path = out if count == 1 else out.with_name(f"{out.stem}-{i + 1}{out.suffix}")
        jobs.append(Job(prompt, kind, path, seed + i, size, refs, fit, bool(spec.get("snapback", True))))
    return jobs


def jobs_from_args(args) -> list[Job]:
    if args.batch:
        batch_path = Path(args.batch).expanduser()
        try:
            specs = json.loads(batch_path.read_text())
        except (OSError, json.JSONDecodeError) as exc:
            raise UsageError(f"cannot read batch file {batch_path}: {exc}") from exc
        if not isinstance(specs, list) or not specs:
            raise UsageError("the batch file must be a non-empty JSON list of jobs")
        jobs = []
        for i, spec in enumerate(specs):
            if not isinstance(spec, dict):
                raise UsageError(f"job {i + 1}: expected an object")
            jobs += build_jobs(spec, batch_path.parent, f"job {i + 1}")
        return jobs

    if bool(args.prompt) == bool(args.prompt_file):
        raise UsageError("give a prompt, or --prompt-file, or --batch")
    if not args.out:
        raise UsageError("-o/--out is required")
    prompt = args.prompt
    if args.prompt_file:
        prompt_path = Path(args.prompt_file).expanduser()
        try:
            prompt = prompt_path.read_text()
        except OSError as exc:
            raise UsageError(f"cannot read {prompt_path}: {exc}") from exc
    spec = {"prompt": prompt, "out": args.out, "count": args.count, "refs": args.ref or [], "snapback": not args.no_snapback}
    for key in ("size", "seed", "fit"):
        if getattr(args, key) is not None:
            spec[key] = getattr(args, key)
    return build_jobs(spec, Path.cwd(), "prompt")


# ---------------------------------------------------------------- metadata --
def save(image: Image.Image, path: Path, meta: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    blob = json.dumps(meta, ensure_ascii=True, separators=(",", ":"))
    ext = path.suffix.lower()
    if ext == ".png":
        info = PngInfo()
        info.add_text(META_KEY, blob)
        info.add_text("Software", SOFTWARE)
        image.save(path, pnginfo=info, optimize=True)
        return
    exif = Image.Exif()
    exif[EXIF_DESCRIPTION] = blob
    exif[EXIF_SOFTWARE] = SOFTWARE
    if ext in (".jpg", ".jpeg"):
        image.convert("RGB").save(path, quality=92, optimize=True, exif=exif)
    else:
        image.save(path, quality=90, method=6, exif=exif)


def read_meta(path: Path) -> dict | None:
    with Image.open(path) as im:
        blob = im.text.get(META_KEY) if hasattr(im, "text") else None
        if blob is None:
            blob = im.getexif().get(EXIF_DESCRIPTION)
    try:
        return json.loads(blob) if blob else None
    except json.JSONDecodeError:
        return None


# --------------------------------------------------------------- generation --
def is_gpu_memory_failure(exc: BaseException) -> bool:
    text = str(exc)
    return "Timeout" in text and ("GPU" in text or "IOGPU" in text)


def use_chunked_loading() -> None:
    """Make the mflux fork materialise weights in ~512 MB pieces instead of one 18 GB GPU job.

    The fork's Ideogram46._load ends with a single mx.eval over every parameter. That one job
    intermittently outran macOS's GPU watchdog on our test Mac (kIOGPUCommandBufferCallbackErrorTimeout). Same steps
    otherwise: load, apply and quantize exactly as the fork does.
    """
    import mlx.core as mx
    from mlx.utils import tree_flatten

    import mflux.models.ideogram4_6.ideogram4_6 as fork

    def _load(self, models):
        names = frozenset(models)

        class Subset(fork.Ideogram46WeightDefinition):
            @staticmethod
            def get_components():
                return [c for c in fork.Ideogram46WeightDefinition.get_components() if c.name in names]

        weights = fork.WeightLoader.load(weight_definition=Subset, model_path=str(self.root))
        bits = fork.WeightApplier.apply_and_quantize(
            weights=weights, quantize_arg=self.quantize, weight_definition=Subset, models=models
        )
        del weights
        chunk, size = [], 0
        for module in models.values():
            for _, array in tree_flatten(module.parameters()):
                chunk.append(array)
                size += array.nbytes
                if size >= 512 * 2**20:
                    mx.eval(chunk)
                    chunk, size = [], 0
        if chunk:
            mx.eval(chunk)
        mx.clear_cache()
        return bits

    fork.Ideogram46._load = _load


def encode_all_prompts(model, jobs: list[Job], ref_images: dict) -> float:
    """Read every distinct prompt with one load of the text model (low_memory otherwise reloads it per prompt)."""
    import mlx.core as mx
    from mflux.models.ideogram4_6.transformer import LLM_TOKEN

    pending = {}
    for job in jobs:
        refs = [ref_images[r] for r in job.refs]
        inputs = model.build_inputs(job.prompt, refs, height=256, width=256)
        num_text = inputs["cond_len"] - inputs["num_ref_tokens"]
        if (job.prompt, num_text) not in model.prompt_cache:
            pending[(job.prompt, num_text)] = inputs
    if not pending:
        return 0.0
    start = time.perf_counter()
    encoder = model._new_text_encoder()
    model._load({"text_encoder": encoder})
    for (prompt, num_text), inputs in pending.items():
        mask = (inputs["indicator"] == LLM_TOKEN).astype(mx.int32)
        embeds = encoder.get_prompt_embeds(
            input_ids=inputs["token_ids"][:, :num_text],
            attention_mask=mask[:, :num_text],
            position_ids=inputs["text_position_ids"][:, :num_text, 0],
        ).astype(mx.float32)
        mx.eval(embeds)
        model.prompt_cache[(prompt, num_text)] = embeds
    del encoder
    gc.collect()
    mx.clear_cache()
    return time.perf_counter() - start


def run(jobs: list[Job], eight_bit: bool) -> int:
    if not (MODEL_DIR / "transformer").is_dir():
        print(f"ideogen: model not found at {MODEL_DIR}. Set IDEOGEN_MODEL to the folder with the downloaded weights "
              "(it holds transformer/, text_encoder/, tokenizer/ and vae/). Setup: references/images.md.", file=sys.stderr)
        return 2
    os.environ["HF_HUB_OFFLINE"] = "1"
    from mflux.models.ideogram4_6 import Ideogram46

    precision = "8-bit" if eight_bit else "bf16"
    started = time.perf_counter()
    try:
        use_chunked_loading()
        print(f"loading Ideogram 4.6 dev ({precision}) from {MODEL_DIR} ...", flush=True)
        load_start = time.perf_counter()
        model = Ideogram46(model_path=str(MODEL_DIR), quantize=8 if eight_bit else None, low_memory=True)
        print(f"loaded Ideogram 4.6 dev ({precision}) in {time.perf_counter() - load_start:.0f} s", flush=True)

        ref_images = {}
        for job in jobs:
            for ref in job.refs:
                if ref not in ref_images:
                    with Image.open(ref) as im:
                        ref_images[ref] = im.convert("RGB")
        seconds = encode_all_prompts(model, jobs, ref_images)
        if seconds:
            print(f"read {len({j.prompt for j in jobs})} prompt(s) in {seconds:.0f} s", flush=True)

        for n, job in enumerate(jobs, 1):
            t0 = time.perf_counter()
            refs = [ref_images[r] for r in job.refs]
            width, height = job.size if job.size else (None, None)
            image = model.generate_image(
                job.prompt, seed=job.seed, reference_images=refs or None, width=width, height=height,
                snapback=job.snapback,
            )
            generated = f"{image.width}x{image.height}"
            note = ""
            if job.fit:
                image, scale = cover_fit(image, *job.fit)
                if scale > 1.15:
                    note = f"  (upscaled {scale:.2f}x to fit; generate larger for a sharper result)"
            meta = {
                "tool": "ideogen",
                "model": "Ideogram 4.6 dev",
                "precision": precision,
                "ai_generated": True,
                "prompt": job.prompt,
                "seed": job.seed,
                "generated_size": generated,
                "fit": f"{job.fit[0]}x{job.fit[1]}" if job.fit else None,
                "references": [r.name for r in job.refs],
                "snapback": job.snapback,
                "created": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            }
            save(image, job.out, meta)
            print(f"[{n}/{len(jobs)}] {time.perf_counter() - t0:5.0f} s  seed {job.seed}  {generated}  -> {job.out}{note}",
                  flush=True)
    except RuntimeError as exc:
        if is_gpu_memory_failure(exc):
            print(
                "ideogen: macOS stopped a stalled GPU job. The usual cause is memory running short: close iOS "
                "simulators, Docker or other heavy apps, or re-run with --8bit (about 19 GB peak instead of 32 GB).",
                file=sys.stderr,
            )
            return 3
        raise
    print(f"done: {len(jobs)} image(s) in {(time.perf_counter() - started) / 60:.1f} min", flush=True)
    return 0


def main() -> int:
    p = argparse.ArgumentParser(prog="ideogen", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("prompt", nargs="?", help="plain prompt, or a JSON caption string")
    p.add_argument("--prompt-file", help="read the prompt (plain text or JSON caption) from a file")
    p.add_argument("-o", "--out", help="output file (.png, .jpg, .webp)")
    p.add_argument("--size", help=f"preset ({', '.join(f'{k}={w}x{h}' for k, (w, h) in PRESETS.items())}) or WxH")
    p.add_argument("--seed", type=int, help="seed (random if omitted; stored in the image either way)")
    p.add_argument("-n", "--count", type=int, default=1, help="variants with consecutive seeds, saved as name-1, name-2, ...")
    p.add_argument("--ref", action="append", help="reference image to edit or combine (repeat; 'image 1' is the first)")
    p.add_argument("--fit", help="crop and resize the result to exactly WIDTHxHEIGHT")
    p.add_argument("--no-snapback", action="store_true", help="keep raw edit output instead of restoring unchanged pixels")
    p.add_argument("--batch", help="JSON list of jobs: prompt, out, size, seed, count, refs, fit, snapback")
    p.add_argument("--8bit", dest="eight_bit", action="store_true", help="8-bit weights: ~19 GB peak, ~15%% slower")
    p.add_argument("--check", action="store_true", help="validate everything and stop before loading the model")
    p.add_argument("--info", metavar="IMAGE", help="print the generation record stored in an image")
    args = p.parse_args()

    if args.info:
        meta = read_meta(Path(args.info).expanduser())
        if meta is None:
            print(f"no ideogen record in {args.info}", file=sys.stderr)
            return 1
        print(json.dumps(meta, indent=2, ensure_ascii=False))
        return 0
    try:
        jobs = jobs_from_args(args)
    except UsageError as exc:
        print(f"ideogen: {exc}", file=sys.stderr)
        return 2
    if args.check:
        for job in jobs:
            size = f"{job.size[0]}x{job.size[1]}" if job.size else "reference size"
            print(f"ok  {job.kind:<11} {size:<14} seed {job.seed:<10} -> {job.out}")
        print(f"{len(jobs)} job(s) valid; model not loaded")
        return 0
    return run(jobs, args.eight_bit)


if __name__ == "__main__":
    sys.exit(main())
