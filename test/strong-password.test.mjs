// Unit tests for the "Suggest strong password" generator. Run: npm test
// (Node's own runner; Node 24 loads the TypeScript source directly.)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  generateStrongPassword,
  STRONG_PASSWORD_LENGTH,
  STRONG_PASSWORD_MAX_LENGTH,
  STRONG_PASSWORD_MIN_LENGTH,
} from '../lib/strong-password.ts';

/** The backend rule, as written in devya-backend src/auth/password.policy.ts (assertPasswordPolicy). */
function backendAccepts(password) {
  return (
    password.length >= 12 &&
    password.length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

test('is at least 16 characters, 20 by default', () => {
  assert.equal(STRONG_PASSWORD_MIN_LENGTH, 16);
  assert.ok(STRONG_PASSWORD_LENGTH >= 16);
  assert.equal(generateStrongPassword().length, STRONG_PASSWORD_LENGTH);
  assert.equal(generateStrongPassword(16).length, 16);
  assert.equal(generateStrongPassword(STRONG_PASSWORD_MAX_LENGTH).length, 128);
});

test('refuses lengths outside 16-128', () => {
  for (const bad of [0, 8, 15, 129, 20.5, Number.NaN]) {
    assert.throws(() => generateStrongPassword(bad), RangeError);
  }
});

test('has lower, upper, digit and symbol, no look-alikes, and passes the backend policy', () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const pw = generateStrongPassword(i % 2 ? 16 : STRONG_PASSWORD_LENGTH);
    assert.match(pw, /[a-z]/);
    assert.match(pw, /[A-Z]/);
    assert.match(pw, /[2-9]/);
    assert.match(pw, /[!#%*+\-=?@_]/);
    assert.match(pw, /^[a-zA-Z2-9!#%*+\-=?@_]+$/);
    assert.doesNotMatch(pw, /[0O1lI\s]/);
    assert.equal(backendAccepts(pw), true);
    seen.add(pw);
  }
  assert.equal(seen.size, 500);
});

test('draws from crypto.getRandomValues and never from Math.random', (t) => {
  const webCrypto = t.mock.method(globalThis.crypto, 'getRandomValues');
  const mathRandom = t.mock.method(Math, 'random');
  generateStrongPassword();
  assert.ok(webCrypto.mock.callCount() > 0);
  assert.equal(mathRandom.mock.callCount(), 0);
});
