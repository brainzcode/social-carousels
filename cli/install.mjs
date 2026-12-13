#!/usr/bin/env node
// Copies the social-carousels skill into the skill folders of Claude Code, Codex and OpenCode.
//   npx social-carousels install                     all three, for this user (global)
//   npx social-carousels install --project           all three, in the current project
//   npx social-carousels install --agent codex       one agent (claude-code, codex, opencode)
//   add --force to replace an existing copy
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const src = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'social-carousels');
const project = args.includes('--project'), force = args.includes('--force');
const one = args.includes('--agent') ? args[args.indexOf('--agent') + 1] : null;
const home = homedir(), cwd = process.cwd();
const xdg = process.env.XDG_CONFIG_HOME ?? join(home, '.config');
const claudeHome = process.env.CLAUDE_CONFIG_DIR ?? join(home, '.claude');
// Where each agent reads skills (Claude Code docs, Codex docs, OpenCode docs; checked 2026-12-13).
const TARGETS = {
  'claude-code': project ? join(cwd, '.claude', 'skills') : join(claudeHome, 'skills'),
  codex: project ? join(cwd, '.agents', 'skills') : join(home, '.agents', 'skills'),
  opencode: project ? join(cwd, '.agents', 'skills') : join(xdg, 'opencode', 'skills'),
};

if (args[0] !== 'install' || (one && !TARGETS[one])) {
  console.log(`social-carousels: make social media carousels with your coding agent.

  npx social-carousels install [--project] [--agent claude-code|codex|opencode] [--force]

Docs and examples: https://bintelbot.com/skills/social-carousels`);
  process.exit(args[0] && args[0] !== 'help' && args[0] !== '--help' ? 1 : 0);
}

const done = new Set();
for (const [agent, dir] of Object.entries(TARGETS)) {
  if (one && agent !== one) continue;
  const dest = join(dir, 'social-carousels');
  if (done.has(dest)) { console.log(`${agent}: shares ${dest}`); continue; }
  done.add(dest);
  if (existsSync(dest) && !force) { console.log(`${agent}: ${dest} already exists, left as it is (add --force to replace it)`); continue; }
  if (existsSync(dest)) rmSync(dest, { recursive: true });
  mkdirSync(dir, { recursive: true });
  // Skip node_modules inside the skill only: run through npx, the package itself sits under a node_modules folder.
  cpSync(src, dest, { recursive: true, filter: p => !relative(src, p).split(sep).includes('node_modules') });
  if (!existsSync(join(dest, 'SKILL.md'))) { console.error(`${agent}: copying to ${dest} failed (no SKILL.md there)`); process.exit(1); }
  console.log(`${agent}: installed to ${dest}`);
}
console.log(`
The scripts need Playwright with Chrome. When your agent first runs one, it will ask before installing it
(npm install --prefix <skill folder>/scripts, about 10 MB). Then ask your agent for a carousel.`);
