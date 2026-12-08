/**
 * Strong password suggestion for the "new password" screens (reset, invite,
 * change). Random bytes come from the Web Crypto API only. The value goes to
 * the caller and nowhere else: nothing here logs, stores or sends it.
 *
 * Every result satisfies the backend rule (backend/src/auth/password.policy.ts:
 * 12-128 characters with a lowercase letter, an uppercase letter and a digit)
 * and adds a symbol. No look-alikes: 0/O, 1/l/I.
 *
 * Same file in every portal; admin-app holds the canonical copy
 * (devya-docs shared-code-policy.md).
 */
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!#%*+-=?@_';
const CLASSES = [LOWER, UPPER, DIGITS, SYMBOLS];
const ALPHABET = CLASSES.join('');
/** Bytes at or above this are drawn again, so every character is equally likely. */
const LIMIT = 256 - (256 % ALPHABET.length);

export const STRONG_PASSWORD_MIN_LENGTH = 16;
export const STRONG_PASSWORD_MAX_LENGTH = 128;
export const STRONG_PASSWORD_LENGTH = 20;

/** A random password (20 characters by default, about 121 bits) with every character class in it. */
export function generateStrongPassword(length: number = STRONG_PASSWORD_LENGTH): string {
  if (!Number.isInteger(length) || length < STRONG_PASSWORD_MIN_LENGTH || length > STRONG_PASSWORD_MAX_LENGTH) {
    throw new RangeError(`Password length must be ${STRONG_PASSWORD_MIN_LENGTH}-${STRONG_PASSWORD_MAX_LENGTH}`);
  }
  for (;;) {
    let out = '';
    while (out.length < length) {
      const bytes = crypto.getRandomValues(new Uint8Array(64));
      for (let i = 0; i < bytes.length && out.length < length; i++) {
        if (bytes[i] < LIMIT) out += ALPHABET[bytes[i] % ALPHABET.length];
      }
    }
    let complete = true;
    for (const set of CLASSES) {
      let found = false;
      for (let i = 0; i < out.length && !found; i++) found = set.includes(out[i]);
      if (!found) complete = false;
    }
    if (complete) return out;
  }
}
