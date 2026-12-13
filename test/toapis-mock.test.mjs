// toapis.mjs against a local stand-in for ToAPIs' documented async image flow (submit -> task id -> poll -> result
// URL). No network, no key. Needs Playwright (the fit step draws in Chrome); skipped when it isn't available.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/social-carousels/scripts/image/toapis.mjs', import.meta.url));
// A 2 x 2 red PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDK+mmyAAAAABJRU5ErkJggg==', 'base64');

function mock() {
  const seen = { submits: [], polls: 0, auth: [] };
  const server = createServer((req, res) => {
    seen.auth.push(req.headers.authorization);
    if (req.method === 'POST' && req.url === '/v1/images/generations') {
      let body = ''; req.on('data', d => body += d); req.on('end', () => {
        seen.submits.push(JSON.parse(body));
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ id: 'task_1', object: 'generation.task', status: 'queued' }));
      });
    } else if (req.url === '/v1/images/generations/task_1') {
      seen.polls++;
      const { port } = server.address();
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(seen.polls < 2 ? { id: 'task_1', status: 'in_progress' }
        : { id: 'task_1', status: 'completed', result: { data: [{ url: `http://127.0.0.1:${port}/file.png` }] } }));
    } else if (req.url === '/file.png') {
      res.writeHead(200, { 'content-type': 'image/png' }); res.end(PNG);
    } else { res.writeHead(404); res.end(); }
  });
  return { server, seen };
}

const run = (args, env) => new Promise(ok => execFile('node', [script, ...args], { env: { ...process.env, ...env }, timeout: 60000 }, (err, stdout, stderr) => ok({ code: err?.code ?? 0, out: stdout + stderr })));

test('without --yes it prints the estimate and sends nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'toapis-'));
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify([{ prompt: 'a red square', out: 'a.png' }, { prompt: 'b', out: 'b.png', resolution: '2k' }]));
  const { code, out } = await run([join(dir, 'jobs.json')], { TOAPIS_BASE: 'http://127.0.0.1:9/v1' });
  assert.equal(code, 0);
  assert.match(out, /about \$0\.035/);
  assert.match(out, /nothing sent/);
});

test('with --yes it submits, polls, downloads and fits the picture', { skip: !process.env.PLAYWRIGHT_FROM && !existsSync(new URL('../skills/social-carousels/scripts/node_modules', import.meta.url)) }, async () => {
  const { server, seen } = mock();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = mkdtempSync(join(tmpdir(), 'toapis-'));
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify([{ prompt: 'a red square', out: 'out/a.png', fit: '64x80' }]));
  const { code, out } = await run([join(dir, 'jobs.json'), '--yes'], { TOAPIS_BASE: `http://127.0.0.1:${server.address().port}/v1`, TOAPIS_API_KEY: 'test-key' });
  server.close();
  assert.equal(code, 0, out);
  assert.deepEqual(seen.submits[0], { model: 'gpt-image-2', prompt: 'a red square', size: '4:5', resolution: '1k', n: 1 });
  assert.ok(seen.auth.every(a => a === undefined || a === 'Bearer test-key'));
  const png = readFileSync(join(dir, 'out/a.png'));
  assert.equal(png.readUInt32BE(16), 64);   // width from the PNG header
  assert.equal(png.readUInt32BE(20), 80);   // height
  assert.equal(JSON.parse(readFileSync(join(dir, 'out/a.json'), 'utf8')).aiGenerated, true);
});
