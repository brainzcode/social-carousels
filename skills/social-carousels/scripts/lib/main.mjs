// True when the script that imported this is the one Node was asked to run. Compares real paths, because installers
// link skill folders (the skills.sh installer links ~/.claude/skills/<skill> to ~/.agents/skills/<skill>): Node runs
// the real file, but process.argv[1] keeps the linked path, so a plain comparison silently skipped every check.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(url) {
  try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(url)); }
  catch { return false; }
}
