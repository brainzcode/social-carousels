// cli/install.mjs: run through npx, the package sits under node_modules (npx's cache). The release of 0.1.0 copied
// nothing in that case, because the filter rejected every path containing "node_modules".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));

test('installs from inside a node_modules folder, as npx runs it', () => {
  const root = mkdtempSync(join(tmpdir(), 'sc-install-'));
  const pkg = join(root, 'cache', 'node_modules', 'social-carousels');
  mkdirSync(pkg, { recursive: true });
  for (const part of ['cli', 'skills', 'package.json']) cpSync(join(repo, part), join(pkg, part), { recursive: true });
  mkdirSync(join(pkg, 'skills', 'social-carousels', 'scripts', 'node_modules', 'x'), { recursive: true });   // must be skipped
  const project = join(root, 'project');
  mkdirSync(project);
  execFileSync('node', [join(pkg, 'cli', 'install.mjs'), 'install', '--project'], { cwd: project });
  for (const dir of ['.claude/skills', '.agents/skills']) {
    assert.ok(existsSync(join(project, dir, 'social-carousels', 'SKILL.md')), `${dir} has the skill`);
    assert.ok(existsSync(join(project, dir, 'social-carousels', 'scripts', 'render.mjs')));
    assert.ok(!existsSync(join(project, dir, 'social-carousels', 'scripts', 'node_modules')), 'nested node_modules skipped');
  }
});
