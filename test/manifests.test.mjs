// The package's manifests agree with each other and with SKILL.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));

test('npm, Claude and Codex plugin versions match', () => {
  assert.equal(json('.codex-plugin/plugin.json').version, json('package.json').version);
  assert.equal(json('.claude-plugin/plugin.json').version, json('package.json').version);
});

test('the Claude plugin manifest has only fields Claude Code reads', () => {
  assert.equal(json('.claude-plugin/plugin.json').network, undefined);
});

test('every manifest names the same skill and the same home page', () => {
  const skill = readFileSync(new URL('../skills/social-carousels/SKILL.md', import.meta.url), 'utf8');
  assert.match(skill, /^---\nname: social-carousels\n/);
  for (const m of [json('package.json'), json('.claude-plugin/plugin.json'), json('.codex-plugin/plugin.json')]) {
    assert.equal(m.name, 'social-carousels');
    assert.equal(m.homepage, 'https://bintelbot.com/skills/social-carousels');
  }
  assert.equal(json('.claude-plugin/marketplace.json').plugins[0].name, 'social-carousels');
});
