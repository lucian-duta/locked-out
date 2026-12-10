// Real cryptography helpers, used both to build the puzzles and by the on-screen toolbox. Pure: no DOM.
export { sha256Hex } from './sha256.js';

const enc = new TextEncoder();
const dec = new TextDecoder('utf-8', { fatal: false });

export const textToBytes = (t) => enc.encode(t);
export const bytesToText = (b) => dec.decode(b);

// ---------- encodings ----------
export function bytesToHex(b) { return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); }
export function hexToBytes(h) {
  const s = String(h).replace(/0x/gi, '').replace(/[\s:,-]/g, '');
  if (!/^([0-9a-fA-F]{2})*$/.test(s)) throw new Error('That is not valid hex (it needs pairs of 0-9 and a-f).');
  return Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16));
}
export function bytesToBase64(b) { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }
export function base64ToBytes(t) {
  let s = String(t).trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 === 1) throw new Error('That is not valid Base64.');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export const toBase64url = (b) => bytesToBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const rot13 = (t) => t.replace(/[a-z]/gi, (c) => { const a = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - a + 13) % 26) + a); });

// ---------- XOR ----------
// XOR every byte of data with the key, repeating the key if it is shorter.
export function xorBytes(data, key) {
  if (!key.length) throw new Error('The key is empty.');
  return data.map((b, i) => b ^ key[i % key.length]);
}

// ---------- MD5 (RFC 1321) ----------
export function md5Hex(str) {
  const msg = typeof str === 'string' ? enc.encode(str) : str;
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const len = msg.length, padded = new Uint8Array(((len + 8) >> 6) * 64 + 64);
  padded.set(msg); padded[len] = 0x80;
  const bits = len * 8;
  for (let i = 0; i < 8; i++) padded[padded.length - 8 + i] = i < 4 ? (bits >>> (8 * i)) & 255 : Math.floor(bits / 2 ** (8 * i)) & 255;
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const dv = new DataView(padded.buffer);
  for (let off = 0; off < padded.length; off += 64) {
    const M = Array.from({ length: 16 }, (_, i) => dv.getUint32(off + i * 4, true));
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const s = S[(i >> 4) * 4 + (i % 4)];
      const t = (A + F + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((t << s) | (t >>> (32 - s)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  return [a0, b0, c0, d0].map((w) => [0, 8, 16, 24].map((s) => ((w >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
}

// ---------- JWT ----------
export function decodeJwt(token) {
  const parts = String(token).trim().split('.');
  if (parts.length !== 3) throw new Error('A JWT has three parts separated by dots: header.payload.signature');
  const json = (p, what) => { try { return JSON.parse(bytesToText(base64ToBytes(p))); } catch { throw new Error(`The ${what} is not valid Base64url-encoded JSON.`); } };
  return { header: json(parts[0], 'header'), payload: json(parts[1], 'payload'), signature: parts[2], parts };
}
export const encodeJwtPart = (obj) => toBase64url(enc.encode(JSON.stringify(obj)));

// ---------- RSA (textbook, with BigInt) ----------
export function modPow(base, exp, mod) {
  let b = BigInt(base) % BigInt(mod), e = BigInt(exp), m = BigInt(mod), r = 1n;
  if (m === 1n) return 0n;
  while (e > 0n) { if (e & 1n) r = (r * b) % m; e >>= 1n; b = (b * b) % m; }
  return r;
}
export function modInverse(a, m) {
  let [old_r, r] = [BigInt(a), BigInt(m)], [old_s, s] = [1n, 0n];
  while (r !== 0n) { const q = old_r / r; [old_r, r] = [r, old_r - q * r]; [old_s, s] = [s, old_s - q * s]; }
  if (old_r !== 1n) throw new Error(`${a} has no inverse modulo ${m} (they share a factor).`);
  return ((old_s % BigInt(m)) + BigInt(m)) % BigInt(m);
}
// Trial division: instant for a tiny key, hopeless for a real one. That is the lesson.
export function factor(n) {
  const N = BigInt(n);
  if (N < 4n) throw new Error('Pick a number bigger than 3.');
  for (let p = 2n; p * p <= N; p += p === 2n ? 1n : 2n) if (N % p === 0n) return [p, N / p];
  throw new Error(`${n} is prime: it has no factors.`);
}
