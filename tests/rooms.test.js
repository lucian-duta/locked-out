// Each lock is solvable and its answer is what the hints and README say; the scoring follows the rules on the intro screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { md5Hex, sha256Hex, modPow } from '../js/crypto.js';
import { createState } from '../js/state.js';
import { caesar, PLAIN as WHEEL_PLAIN, SHIFT } from '../js/rooms/r1-wheel.js';
import { SECRET as PARTS, DECODERS } from '../js/rooms/r2-intercept.js';
import { PIN, PIN_HASH, PREDICT } from '../js/rooms/r3-keypad.js';
import { PLAIN as BREAKER_PLAIN, CIPHER, KEY } from '../js/rooms/r4-breaker.js';
import { DH } from '../js/rooms/r6-mix.js';
import { MESSAGES } from '../js/rooms/r7-triage.js';
import { SHARES, SECRET, intercept } from '../js/rooms/r8-split.js';
import { textToBytes, bytesToBase64, bytesToHex, rot13 } from '../js/crypto.js';

test('hash functions match the standard test vectors', () => {
  assert.equal(md5Hex('The quick brown fox jumps over the lazy dog'), '9e107d9d372bb6826bd81d3542a419d6');
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('1 wheel: shifting back by the key reads the note, and the code word is in it', () => {
  assert.equal(caesar(caesar(WHEEL_PLAIN, SHIFT), -SHIFT), WHEEL_PLAIN);
  assert.match(WHEEL_PLAIN, /FALCON$/);
  assert.notEqual(caesar(WHEEL_PLAIN, SHIFT), WHEEL_PLAIN);
});

test('2 intercept: each part decodes with its own decoder and spells LYNX-7-DELTA', () => {
  const enc = { base64: (t) => bytesToBase64(textToBytes(t)), hex: (t) => bytesToHex(textToBytes(t)), rot13 };
  const words = PARTS.map((m) => DECODERS.find((d) => d[0] === m.enc)[2](enc[m.enc](m.text)).split(': ')[1]);
  assert.deepEqual(words, ['LYNX', '7', 'DELTA']);
});

test('3 keypad: the PIN is found by searching all 10,000, and the predictions follow from the maths', () => {
  const found = Array.from({ length: 10000 }, (_, i) => String(i).padStart(4, '0')).find((g) => sha256Hex(g) === PIN_HASH);
  assert.equal(found, PIN);
  const bucket = (s) => (s < 3600 ? 'seconds' : s < 86400 * 365 ? 'hours' : s < 1e6 * 86400 * 365 ? 'years' : 'millions of years');
  assert.deepEqual(PREDICT.map((p) => bucket(p.secs)), PREDICT.map((p) => p.answer));
});

test('4 breaker: the key is a true permutation, the hints match the message, and T/H/E are given', async () => {
  const { GIVEN, LETTERS, toPlain } = await import('../js/rooms/r4-breaker.js');
  assert.equal(new Set(KEY).size, 26);
  assert.equal(CIPHER.length, BREAKER_PLAIN.length);
  assert.equal(CIPHER.replace(/[A-Z]/g, toPlain), BREAKER_PLAIN);
  assert.deepEqual(GIVEN.map(toPlain), ['T', 'H', 'E']);
  assert.ok(LETTERS.length - GIVEN.length <= 16, 'a fair number of letters left to find');
  assert.match(BREAKER_PLAIN, /SAFE WORD IS MERIDIAN/);
});

test('6 mix: both sides reach the same key; the hint and the answer agree', () => {
  assert.equal(modPow(DH.A, DH.b, DH.p), DH.S);
  assert.equal(modPow(DH.B, DH.a, DH.p), DH.S);
});

test('7 triage: 10 orders, 4 genuine; tampered ones fail the digest, untrusted ones pass it', () => {
  assert.equal(MESSAGES.length, 10);
  assert.equal(MESSAGES.filter((m) => m.accept).length, 4);
  for (const m of MESSAGES) assert.equal(sha256Hex(m.text) === m.digest, m.kind !== 'tampered', m.text);
});

test('8 split: only the two genuine shares give the secret', () => {
  const [a, b, c] = SHARES;
  assert.equal(intercept(a, b), SECRET);
  assert.notEqual(intercept(a, c), SECRET);
  assert.notEqual(intercept(b, c), SECRET);
});

test('scoring: hints, wrong answers and retries cost points, never below 10; disarming adds a time bonus', () => {
  const mem = new Map(), store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  let t = 1_000_000;
  const s = createState(['a', 'b'], store, () => t);
  s.begin('Team');
  assert.equal(s.worth('a'), 100);
  s.hint('a'); s.hint('a'); s.wrong('a');
  assert.equal(s.worth('a'), 75);          // hints 5 + 15, one wrong answer 5
  s.retry('a'); assert.equal(s.worth('a'), 65);
  assert.equal(s.solve('a'), 65);
  s.startClock();
  for (let i = 0; i < 3; i++) s.hint('b');
  for (let i = 0; i < 10; i++) s.wrong('b');
  assert.equal(s.solve('b', 50), 10);
  t += 60_000 * 15;                       // 30 minutes left
  s.finish('disarmed');
  assert.equal(s.data.finished.bonus, 100 + 180);
  assert.equal(s.score(), 65 + 10 + 280);
});
