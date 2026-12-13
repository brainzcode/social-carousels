import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lint } from '../skills/social-carousels/scripts/lint-copy.mjs';

test('default banned words are flagged, plain words are not', () => {
  assert.equal(lint('We delve into a vibrant tapestry.').length, 3);
  assert.equal(lint('We bake bread every morning at six.').length, 0);
});

test('competitor names match whole words only', () => {
  const rules = { competitors: ['Crumb Co'] };
  assert.equal(lint('Better than Crumb Co.', rules).length, 1);
  assert.equal(lint('Crumb Collective', rules).length, 0);
});

test('a restricted word is allowed inside its phrase, even across a line break', () => {
  const rules = { restricted: [{ word: 'free', allowedIn: ['free tasting'] }] };
  assert.equal(lint('Book a free\ntasting on Saturday.', rules).length, 0);
  assert.equal(lint('Everything is free!', rules).length, 1);
});

test('emoji are flagged unless the brand allows them', () => {
  assert.equal(lint('Fresh bread 🍞').length, 1);
  assert.equal(lint('Fresh bread 🍞', { allowEmoji: true }).length, 0);
});

test('em dashes are flagged only when dense', () => {
  assert.equal(lint('One — two — three — four — five.').length, 1);
  assert.equal(lint('One idea — and that is all.').length, 0);
});
