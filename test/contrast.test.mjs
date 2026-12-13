// contrast.mjs: a label may contain colons (a time like "6:30") without losing its "large" flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/social-carousels/scripts/contrast.mjs', import.meta.url));
const run = (...args) => { try { return { code: 0, out: execFileSync('node', [script, ...args]).toString() }; } catch (e) { return { code: e.status, out: e.stdout.toString() }; } };

test('a large pair passes at 3:1 even with a colon in its label', () => {
  const r = run('#777777:#FFFFFF:headline 6:30 large');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /headline 6:30 large/);
});

test('a normal pair under 4.5:1 fails', () => {
  assert.equal(run('#777777:#FFFFFF:body').code, 1);
});
