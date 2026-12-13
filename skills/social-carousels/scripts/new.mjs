// Starts a carousel in the person's project: a numbered folder with a working build.mjs (the starter), plan.md and
// posting.md templates, and an images/ folder. Copies the brand.json template into the project folder if it has none.
// Run: node new.mjs <project folder> <short-name>      e.g. node new.mjs ./carousels spring-menu  -> ./carousels/01-spring-menu
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const templates = join(here, '..', 'templates');
const [proj = '.', name] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name)) { console.error('usage: node new.mjs <project folder> <short-name, a-z 0-9 and ->'); process.exit(1); }
const root = resolve(proj);
mkdirSync(root, { recursive: true });
if (!existsSync(join(root, 'brand.json'))) {
  cpSync(join(templates, 'brand.json'), join(root, 'brand.json'));
  console.log(`${join(root, 'brand.json')}: fill in the brand (references/brand.md)`);
}
const n = readdirSync(root).filter(f => /^\d\d-/.test(f)).length + 1;
const dir = join(root, `${String(n).padStart(2, '0')}-${name}`);
mkdirSync(join(dir, 'images', 'originals'), { recursive: true });
const lib = pathToFileURL(join(here, 'lib')).href;
writeFileSync(join(dir, 'build.mjs'), readFileSync(join(templates, 'carousel', 'build.mjs'), 'utf8').replaceAll('__LIB__', lib));
for (const f of ['plan.md', 'posting.md']) cpSync(join(templates, f), join(dir, f));
console.log(`${dir}: build.mjs, plan.md, posting.md, images/. Next: node "${join(dir, 'build.mjs')}"`);
