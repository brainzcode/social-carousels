// Backdrop extension tests, on synthetic slides built to match two seams seen on real carousels: a floor lit in the
// middle with a figure near a corner, and art running off the bottom edge. Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extendVertical } from '../skills/social-carousels/scripts/lib/extend.mjs';

const W = 1080, H = 1350;
const flat = rgb => { const d = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) d.set(rgb, i * 3); return { w: W, h: H, d }; };
const paint = (img, x0, x1, y0, y1, rgb) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) img.d.set(rgb, (y * W + x) * 3); };
const px = (img, x, y) => Array.from(img.d.subarray((y * img.w + x) * 3, (y * img.w + x) * 3 + 3));
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
const firstBelow = img => { const o = extendVertical(img, 20, 40); return x => px(o, x, 20 + H); };
const firstAbove = img => { const o = extendVertical(img, 20, 40); return x => px(o, x, 19); };

test('a floor lit in the middle, with a figure near a corner, carries on lit', () => {
  const img = { w: W, h: H, d: new Float32Array(W * H * 3) };
  const floor = x => { const u = (2 * x) / (W - 1) - 1; return [0, 130 + 65 * (1 - u * u), 85 + 55 * (1 - u * u)]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img.d.set(floor(x), (y * W + x) * 3);
  paint(img, 90, 200, H - 200, H, [10, 12, 10]);     // a dark figure cut by the bottom edge
  paint(img, 560, 660, H - 60, H, [235, 240, 238]);  // white shoes in the middle
  const row = firstBelow(img);
  for (const x of [40, 300, 540, 800, 1040]) assert.ok(diff(row(x), floor(x)) < 25, `x=${x}: ${row(x)} vs ${floor(x)}`);
});

test('a figure in the middle of a flat ground is bridged over', () => {
  const img = flat([230, 40, 60]);
  paint(img, 300, 780, H - 300, H, [20, 20, 20]);
  const row = firstBelow(img);
  for (let x = 0; x < W; x += 60) assert.ok(diff(row(x), [230, 40, 60]) < 6, `x=${x}: ${row(x)}`);
});

test('art running off the edge takes the opposite edge\'s ground', () => {
  const img = flat([14, 184, 235]);
  paint(img, 0, W, H - 400, H, [160, 235, 250]);
  paint(img, 60, 1020, H - 400, H, [10, 10, 8]);
  const row = firstBelow(img);
  for (let x = 0; x < W; x += 60) assert.ok(diff(row(x), [14, 184, 235]) < 6, `x=${x}: ${row(x)}`);
});

test('clean edges are continued exactly', () => {
  const img = flat([255, 204, 40]);
  const above = firstAbove(img), below = firstBelow(img);
  for (const x of [0, 540, 1079]) {
    assert.ok(diff(above(x), [255, 204, 40]) < 2, `above ${above(x)}`);
    assert.ok(diff(below(x), [255, 204, 40]) < 2, `below ${below(x)}`);
  }
});
