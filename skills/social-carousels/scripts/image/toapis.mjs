// Pictures through toapis.com (a paid, prepaid image API; prices and terms in references/images.md). Text to image
// only. Reads the key from TOAPIS_API_KEY (never write the key into a file in the project).
//
// Run: node toapis.mjs jobs.json            prints the plan and the estimated cost, sends nothing
//      node toapis.mjs jobs.json --yes      sends the jobs, waits for each, saves the picture fitted to its size
// jobs.json: [{ "prompt": "...", "out": "images/originals/hook-1.png", "model": "gpt-image-2", "aspect": "4:5",
//               "resolution": "1k", "fit": "1080x1350" }, ...]   (paths relative to jobs.json)
// TOAPIS_BASE overrides the API address (default https://api.toapis.com/v1).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { launch, pixelPage, bytesOf } from '../lib/browser.mjs';

// Published prices per image at 1K, read from toapis.com/pricing on 2026-12-13. Prices change: the live price is the
// one in the person's ToAPIs console. Used only for the estimate printed before anything is sent.
const PRICE_1K = { 'gpt-image-2': 0.015, 'gemini-nano-banana-2.1': 0.015, 'doubao-seedream-5-5': 0.016, 'flux-2-pro': 0.025,
  'flux-kontext-pro': 0.02, 'gemini-3-pro-image-preview': 0.04, 'qwen-image-3.0-pro': 0.028 };
const PRICE_UP = { '1k': 1, '2k': 0.02 / 0.015, '4k': 0.025 / 0.015 };   // gpt-image-2's published steps; others may differ

const file = resolve(process.argv[2] ?? '');
const go = process.argv.includes('--yes');
const base = (process.env.TOAPIS_BASE ?? 'https://api.toapis.com/v1').replace(/\/$/, '');
const jobs = JSON.parse(readFileSync(file, 'utf8')).map(j => ({ model: 'gpt-image-2', aspect: '4:5', resolution: '1k', fit: '1080x1350', ...j }));

let est = 0, unknown = [];
for (const j of jobs) {
  const p = PRICE_1K[j.model];
  if (p == null) unknown.push(j.model); else est += p * (PRICE_UP[j.resolution] ?? 1);
}
console.log(`${jobs.length} picture(s) on ToAPIs (${[...new Set(jobs.map(j => j.model))].join(', ')})`);
console.log(`estimated cost: about $${est.toFixed(3)}${unknown.length ? ` plus ${unknown.length} at prices not in this list (${[...new Set(unknown)].join(', ')})` : ''}`);
console.log('prices from toapis.com/pricing on 2026-12-13; the live price in the ToAPIs console is what is charged');
if (!go) { console.log('nothing sent. Show the person this estimate; run again with --yes once they agree.'); process.exit(0); }

const key = process.env.TOAPIS_API_KEY;
if (!key) { console.error('TOAPIS_API_KEY is not set. The person creates a key at toapis.com (Dashboard, API keys) and sets it in their shell.'); process.exit(2); }
const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function generate(j) {
  const res = await fetch(`${base}/images/generations`, { method: 'POST', headers,
    body: JSON.stringify({ model: j.model, prompt: typeof j.prompt === 'string' ? j.prompt : JSON.stringify(j.prompt), size: j.aspect, resolution: j.resolution, n: 1 }) });
  const task = await res.json();
  if (!res.ok) throw new Error(`submit failed (${res.status}): ${JSON.stringify(task).slice(0, 300)}`);
  const id = task.id ?? task.task_id;
  for (let waited = 0; waited < 600; waited += 6) {
    await sleep(6000);
    const r = await fetch(`${base}/images/generations/${id}`, { headers });
    if (r.status === 429) { await sleep(Number(r.headers.get('retry-after') ?? 10) * 1000); continue; }
    const t = await r.json();
    if (t.status === 'completed') return t.result?.data?.[0]?.url ?? t.data?.[0]?.url;
    if (t.status === 'failed') throw new Error(`generation failed: ${JSON.stringify(t.error ?? t).slice(0, 300)}`);
  }
  throw new Error(`task ${id} not finished after 10 minutes`);
}

const browser = await launch();
const page = await pixelPage(browser);
let n = 0;
for (const j of jobs) {
  const url = await generate(j);
  const img = Buffer.from(await (await fetch(url)).arrayBuffer());
  const [w, h] = j.fit.split('x').map(Number);
  // Fit: cover-crop to the exact size, centered (generated sizes rarely match a slide's pixels exactly).
  const fitted = await page.evaluate(async ({ src, w, h }) => {
    const px = window.__px, im = await px.load(src), c = px.canvas(w, h), g = c.getContext('2d');
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    return px.url(c);
  }, { src: `data:image/png;base64,${img.toString('base64')}`, w, h });
  const out = join(dirname(file), j.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, bytesOf(fitted));
  writeFileSync(out.replace(/\.[^.]+$/, '.json'), JSON.stringify({ source: 'toapis.com', model: j.model, prompt: j.prompt, aspect: j.aspect, resolution: j.resolution, made: new Date().toISOString(), aiGenerated: true }, null, 2));
  console.log(`${++n}/${jobs.length} ${j.out}`);
}
await browser.close();
