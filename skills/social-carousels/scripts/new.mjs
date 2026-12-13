// Starts a carousel in the person's project: a numbered folder with a working build.mjs (the starter), plan.md and
// posting.md templates, and an images/ folder. The first time, it also puts in the project folder:
//   brand.json    the brand template (references/brand.md), to fill in
//   register.md   the visual systems used so far, one row per carousel
//   lib/          a copy of the slide library (carousel.mjs, extra.mjs) that every build.mjs imports, so the project
//                 keeps working if the skill moves or updates. Delete lib/ and run new.mjs again to take a newer copy.
// Run: node new.mjs <project folder> <short-name>      e.g. node new.mjs ./carousels spring-menu  -> ./carousels/01-spring-menu
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const templates = join(here, '..', 'templates');
const [proj = '.', name] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name)) { console.error('usage: node new.mjs <project folder> <short-name, a-z 0-9 and ->'); process.exit(1); }
const root = resolve(proj);
mkdirSync(root, { recursive: true });
const once = (from, to, note) => { if (!existsSync(to)) { cpSync(from, to, { recursive: true }); console.log(`${to}: ${note}`); } };
once(join(templates, 'brand.json'), join(root, 'brand.json'), 'fill in the brand (references/brand.md)');
once(join(templates, 'register.md'), join(root, 'register.md'), 'add a row for each carousel\'s visual system');
mkdirSync(join(root, 'lib'), { recursive: true });
for (const f of ['carousel.mjs', 'extra.mjs']) once(join(here, 'lib', f), join(root, 'lib', f), 'the slide library, copied from the skill');
const n = readdirSync(root).filter(f => /^\d\d-/.test(f)).length + 1;
const dir = join(root, `${String(n).padStart(2, '0')}-${name}`);
mkdirSync(join(dir, 'images', 'originals'), { recursive: true });
cpSync(join(templates, 'carousel', 'build.mjs'), join(dir, 'build.mjs'));
for (const f of ['plan.md', 'posting.md']) cpSync(join(templates, f), join(dir, f));
console.log(`${dir}: build.mjs, plan.md, posting.md, images/. Next: node "${join(dir, 'build.mjs')}"`);
