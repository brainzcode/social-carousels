// deepen: the release test's real photo had a shadow that stayed bright while the floor darkened ("glowed"). Shadows
// share the backdrop's hue, so they must darken with it; a white subject must not change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deepen } from '../skills/social-carousels/scripts/lib/deepen.mjs';

const W = 200, H = 250;
function photo() {
  const d = new Uint8ClampedArray(W * H * 4);
  const put = (x, y, [r, g, b]) => { const i = (y * W + x) * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, [252, 207, 89]);                     // sunny floor
  for (let y = 170; y < 200; y++) for (let x = 90; x < 160; x++) put(x, y, [150, 118, 40]);              // its shadow
  for (let y = 120; y < 175; y++) for (let x = 70; x < 130; x++) put(x, y, [246, 246, 244]);             // a white cup
  return d;
}
const px = (d, x, y) => [d[(y * W + x) * 4], d[(y * W + x) * 4 + 1], d[(y * W + x) * 4 + 2]];
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

test('the floor and the shadow on it darken together', () => {
  const src = photo(), { out } = deepen(src, W, H, 0.8, 24);
  const floor = [lum(px(src, 20, 20)), lum(px(out, 20, 20))], shadow = [lum(px(src, 150, 190)), lum(px(out, 150, 190))];
  assert.ok(floor[1] < floor[0] * 0.85, `floor ${floor}`);
  assert.ok(shadow[1] < shadow[0] * 0.85, `shadow ${shadow}`);
  assert.ok(shadow[1] < floor[1], 'the shadow stays darker than the floor');
});

test('a white subject keeps its color', () => {
  const src = photo(), { out } = deepen(src, W, H, 0.8, 24);
  assert.deepEqual(px(out, 100, 140), px(src, 100, 140));
});

test('a factor of 1 changes nothing and still reports the ground', () => {
  const src = photo(), r = deepen(src, W, H, 1, 24);
  assert.deepEqual(px(r.out, 20, 20), px(src, 20, 20));
  assert.equal(r.after, '#FCCF59');
});

test('a face on a coral ground keeps its color, and nothing warns', () => {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) d.set([246, 137, 130, 255], i * 4);                                  // coral
  for (let y = 100; y < 180; y++) for (let x = 70; x < 130; x++) d.set([222, 175, 148, 255], (y * W + x) * 4); // skin
  const r = deepen(d, W, H, 0.8, 16);
  assert.deepEqual(px(r.out, 100, 140), [222, 175, 148]);
  assert.ok(r.skinShare < 0.1, `skinShare ${r.skinShare}`);
  assert.ok(lum(px(r.out, 10, 10)) < lum([246, 137, 130]) * 0.85, 'the coral darkens');
});
