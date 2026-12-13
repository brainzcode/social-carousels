// What each picture route needs, and how this computer measures up. Show the person this output, in full, before
// setting anything up. It installs nothing and sends nothing.
// Run: node requirements.mjs ideogram     (local Ideogram 4.6 dev on an Apple-silicon Mac)
//      node requirements.mjs toapis       (toapis.com, a paid image API)
import os from 'node:os';
import { existsSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const route = process.argv[2];
const GB = 1024 ** 3;
const ok = (good, text) => console.log(`  ${good === true ? 'yes ' : good === false ? 'NO  ' : '??  '} ${text}`);

if (route === 'ideogram') {
  console.log(`Local Ideogram 4.6 dev: what it needs (checked 13 December 2026)

  Computer   A Mac with Apple silicon (M1 or later). Memory measured on 64 GB Macs: about 34 GB at full precision,
             about 20 GB in 8-bit mode (--8bit). Ideogram publishes no minimum for Macs; 64 GB is the tested case,
             32 GB may work in 8-bit, smaller Macs are untested.
             (Windows or Linux with a 24 GB NVIDIA or AMD GPU runs Ideogram's own PyTorch code instead; these scripts
             use the Mac route, so follow github.com/ideogram-oss/ideogram4.6 for that.)
  Disk       About 35 GB for the weights (bf16, without the optional 2.9 GB magic-prompt LoRA), plus about 2 GB for
             Python packages. An external SSD works.
  Software   Python 3.11 or newer (3.12 tested), and the community MLX port of mflux pinned to one commit
             (felix-ab/mflux@9bd12de). Official mflux support for 4.6 is still an open pull request.
  Accounts   A free Hugging Face account. Log in, open huggingface.co/ideogram-ai/Ideogram-4.6-dev and accept the
             license (access is instant; Hugging Face shares your username and email with Ideogram), then create a
             read token at huggingface.co/settings/tokens for the download.
  Cost       None per picture. It runs on your computer: about 2 to 3 minutes per picture after a one-time load.
  License    Ideogram's Non-Commercial Model Agreement. Business use, including posts that promote a business, is
             allowed only while total gross yearly revenue (yours plus any company you control) is under US$1,000,000.
             Running it for an employer or a client needs them under US$1M too (you may still supply pictures you made
             yourself to any customer). No offering the model to others as an API or hosted service; no training a
             competing model on its pictures. Over US$1M: sales@ideogram.ai. Read the full text before business use:
             github.com/ideogram-oss/ideogram4.6/blob/main/model_licenses/LICENSE-IDEOGRAM-4-6-NON-COMMERCIAL

This computer:`);
  const mac = process.platform === 'darwin', arm = process.arch === 'arm64' || (mac && (() => { try { return execFileSync('sysctl', ['-n', 'hw.optional.arm64']).toString().trim() === '1'; } catch { return false; } })());
  ok(mac && arm, `Apple-silicon Mac (${process.platform}, ${process.arch})`);
  const mem = os.totalmem() / GB;
  ok(mem >= 60 ? true : mem >= 30 ? null : false, `memory ${mem.toFixed(0)} GB${mem >= 60 ? '' : mem >= 30 ? ' (try --8bit; untested below 64 GB)' : ' (below what was measured)'}`);
  const model = process.env.IDEOGEN_MODEL ?? join(os.homedir(), 'models', 'Ideogram-4.6-dev');
  const weights = existsSync(join(model, 'transformer'));
  try {
    const target = existsSync(model) ? model : os.homedir();
    const free = statfsSync(target).bavail * statfsSync(target).bsize / GB;
    ok(weights || free >= 40, `free disk where the weights go (${target}): ${free.toFixed(0)} GB${weights ? ' (weights already there)' : ''}`);
  } catch { ok(null, 'free disk: could not read'); }
  ok(weights, `weights at ${model}${weights ? '' : ' (not downloaded yet, or set IDEOGEN_MODEL)'}`);
  let py = null;
  for (const bin of [process.env.IDEOGEN_PYTHON, 'python3'].filter(Boolean)) {
    try { py = { bin, v: execFileSync(bin, ['-c', 'import sys;print("%d.%d"%sys.version_info[:2])']).toString().trim() }; break; } catch {}
  }
  ok(py ? Number(py.v.split('.')[1]) >= 11 && py.v.startsWith('3.') : false, `Python ${py ? `${py.v} (${py.bin})` : 'not found'}`);
  if (py) {
    let mflux = false; try { execFileSync(py.bin, ['-c', 'import mflux.models.ideogram4_6']); mflux = true; } catch {}
    ok(mflux, `mflux with Ideogram 4.6 in that Python${mflux ? '' : ' (not installed; set IDEOGEN_PYTHON to the environment that has it)'}`);
  }
  // The token itself is never read: the person checks it with Hugging Face's own command.
  ok(weights ? true : null, `Hugging Face sign-in${weights ? ' (not needed: weights present)' : ': needed for the download; `hf auth whoami` shows whether you are signed in'}`);
} else if (route === 'toapis') {
  console.log(`toapis.com: what it needs (checked 13 December 2026)

  Computer   Nothing special: pictures are made on ToAPIs' servers. Needs an internet connection.
  Accounts   A ToAPIs account (email, Google or GitHub) and an API key from its dashboard. The key is shown once; keep
             it in your shell (TOAPIS_API_KEY), never in a project file. Sharing a key breaks ToAPIs' terms.
             Sign-up link (the referral link of Koladele Olaitan, whose Flyer Carousel guide this skill builds on):
             https://toapis.com/login?aff=qVwz
  Cost       Prepaid, pay per picture. Published prices on 13 December 2026, per picture at 1K: GPT Image 2 $0.015
             (2K $0.02, 4K $0.025), Nano Banana 2.1 $0.015, Seedream 5.5 $0.016, FLUX 2 Pro $0.025. Five slides at 1K
             on GPT Image 2 is about $0.08. New accounts get a small trial credit (ToAPIs' pages give different
             amounts). Card (Stripe), Alipay or WeChat Pay; crypto is listed too. Minimum top-up: shown only after
             sign-up. Failed generations are not charged. The live price in your console is what you pay.
  Models     GPT Image, Nano Banana and Gemini image, Seedream, FLUX, Qwen Image, Midjourney and others. Not Ideogram.
  Data       Prompts and pictures pass through ToAPIs (Jingshu Intelligent Limited, Hong Kong; terms under the law of
             the People's Republic of China) to an upstream model provider it does not name. Picture links expire after
             30 days; the script saves each picture as soon as it is ready.
  License    ToAPIs says the pictures you generate belong to you; the model maker's own rules also apply.

This computer:`);
  ok(!!process.env.TOAPIS_API_KEY, `TOAPIS_API_KEY ${process.env.TOAPIS_API_KEY ? 'is set' : 'is not set'}`);
  ok(typeof fetch === 'function', `Node ${process.version} with fetch`);
} else {
  console.error('usage: node requirements.mjs ideogram|toapis');
  process.exit(1);
}
