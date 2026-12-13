// alt-check: the two false passes found in the release test (a slide word inside a longer alt word; a price too short to
// be checked), plus the furniture it must keep skipping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missingPhrases } from '../skills/social-carousels/scripts/alt-check.mjs';

const page = slides => `<div class="board">${slides.map((s, i) => `<figure><div class="cell"><div class="slide" data-name="s${i}">${s}</div></div><figcaption class="cap">x</figcaption></figure>`).join('')}</div><div id="out"></div>`;
const posting = alts => `# Posting\n\n## Alt text\n\n${alts.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n`;

test('a slide word must appear as a whole word, not inside a longer one', () => {
  const html = page(['<h2>Snap.</h2>']);
  assert.deepEqual(missingPhrases(html, posting(['A chain that snapped. Text: It broke.'])).map(m => m.phrase), ['Snap.']);
  assert.equal(missingPhrases(html, posting(['A chain. Text: Snap.'])).length, 0);
});

test('a short price is checked, with its currency sign', () => {
  const html = page(['<p>£45</p>']);
  assert.deepEqual(missingPhrases(html, posting(['A price tag. Text: forty-five pounds.'])).map(m => m.phrase), ['£45']);
  assert.equal(missingPhrases(html, posting(['A price tag. Text: £45.'])).length, 0);
});

test('swipe cues, counters and bare slide numbers are skipped', () => {
  const html = page(['<p>Swipe →</p><p>2 / 5</p><p>3</p><h2>Brakes first.</h2>']);
  assert.equal(missingPhrases(html, posting(['Text: Brakes first.'])).length, 0);
});

test('brand furniture from brand.json is skipped', () => {
  const html = page(['<p>marigoldbikes.example</p><h2>Ride on.</h2>']);
  assert.equal(missingPhrases(html, posting(['Text: Ride on.']), ['marigoldbikes.example']).length, 0);
});

test('a two-digit figure is checked; a single digit counter is not', () => {
  const html = page(['<p>30</p><p>minutes</p><p>3</p>']);
  assert.deepEqual(missingPhrases(html, posting(['Text: minutes.'])).map(m => m.phrase), ['30']);
});

test('a carousel can skip its own furniture in an "Alt skip" section', () => {
  const html = page(['<p>6:30 / 7:00</p><h2>Cup still empty.</h2>']);
  const md = `${posting(['Text: Cup still empty.'])}\n## Alt skip\n\n- 6:30 / 7:00\n`;
  assert.equal(missingPhrases(html, md).length, 0);
});
