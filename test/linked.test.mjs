// Run through a linked skill folder (the skills.sh installer links ~/.claude/skills/<skill> to ~/.agents/skills/<skill>),
// the checking scripts used to print nothing and exit 0: a silent pass. They must run and report as usual.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, symlinkSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const skill = resolve(new URL('../skills/social-carousels', import.meta.url).pathname);
const root = mkdtempSync(join(tmpdir(), 'sc-linked-')), linked = join(root, 'linked-skill');
symlinkSync(skill, linked);
const run = (script, ...args) => spawnSync(process.execPath, [join(linked, 'scripts', script), ...args], { encoding: 'utf8' });

test('contrast.mjs reports through a linked folder', () => {
  const ok = run('contrast.mjs', '#000000:#FFFFFF:black on white');
  assert.match(ok.stdout, /21\.00:1/);
  const bad = run('contrast.mjs', '#777777:#888888:grey on grey');
  assert.equal(bad.status, 1, 'a failing pair must fail the run');
});

test('alt-check.mjs and lint-copy.mjs report through a linked folder', () => {
  const dir = join(root, 'project', '01-x');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(root, 'project', 'brand.json'), JSON.stringify({ name: 'B', website: 'b.com' }));
  writeFileSync(join(dir, 'carousel.html'), '<div class="board"><figure><div class="cell"><div class="slide" data-name="a"><h2>Hello there.</h2></div></div></figure></div><div id="out"></div>');
  writeFileSync(join(dir, 'posting.md'), '# P\n\n## Description\n\nSeamless.\n\n## Alt text\n\n1. A card. Text: nothing.\n');
  const alt = run('alt-check.mjs', dir);
  assert.match(alt.stdout, /missing phrase/);
  assert.equal(alt.status, 1);
  const lint = run('lint-copy.mjs', dir);
  assert.match(lint.stdout, /seamless/i);
});
