// Room 2 (timed): a live message feed scrolls past. Catch dmercer's three messages, pick the right decoder for each,
// and assemble the access code before the feed drops.
import { esc, icon, $, lock, compact, countdown } from '../ui.js';
import { textToBytes, bytesToBase64, bytesToHex, rot13, base64ToBytes, hexToBytes, bytesToText } from '../crypto.js';

const toBinary = (t) => [...textToBytes(t)].map((b) => b.toString(2).padStart(8, '0')).join(' ');
const fromBinary = (t) => {
  const bits = t.trim().split(/\s+/);
  if (!bits.every((b) => /^[01]{8}$/.test(b))) throw new Error('not binary');
  return bytesToText(Uint8Array.from(bits, (b) => parseInt(b, 2)));
};
export const SECRET = [
  { id: 'm1', text: 'PART 1 OF 3: LYNX', enc: 'base64' },
  { id: 'm2', text: 'PART 2 OF 3: 7', enc: 'hex' },
  { id: 'm3', text: 'PART 3 OF 3: DELTA', enc: 'rot13' },
];
const ENCODE = { base64: (t) => bytesToBase64(textToBytes(t)), hex: (t) => bytesToHex(textToBytes(t)), rot13, binary: toBinary };
export const DECODERS = [
  ['base64', 'Base64', (t) => bytesToText(base64ToBytes(t))],
  ['hex', 'Hex', (t) => bytesToText(hexToBytes(t))],
  ['binary', 'Binary', fromBinary],
  ['rot13', 'ROT13', rot13],
];
const NOISE = [
  ['backup-agent', 'nightly set 2026-12-10 queued (412 GB)'], ['svc_deploy', 'pipeline main #8812 passed'], ['jlee', 'anyone know if the canteen is open late?'],
  ['monitor', 'db01 cpu 34% mem 61%'], ['amorgan', 'printer on floor 2 is jammed again'], ['svc_backup', 'offsite sync 78% complete'],
  ['firewall', 'deny tcp 203.0.113.9:445 -> 10.0.4.2'], ['kpatel', 'pushing the hotfix after standup'], ['monitor', 'disk /var 71% used'],
  ['dmercer-bot', 'reminder: change your password every 90 days'], ['rnovak', 'meeting moved to 3pm'], ['vpn', 'user amorgan connected from 10.8.0.14'],
];

export default {
  id: 'intercept', title: 'Intercept!', concept: 'Encoding is not encryption', objective: '1.4 Obfuscation; encoding vs encryption',
  brief: 'The office message feed is live and dmercer is still sending from a hidden session. Catch his three messages as they scroll past (click them), decode each one, and put the access code together. The feed drops in 2 minutes.',
  hints: ['Only messages from the user dmercer matter (not dmercer-bot). Click one to catch it. They come round again if you miss one.', 'Recognise the encoding by its look: = padding and mixed case is Base64; only 0-9 and a-f is hex; normal letters that read like nonsense are ROT13.', 'The three parts are LYNX, 7 and DELTA. Enter them in order, separated by hyphens: LYNX-7-DELTA.'],
  learn: { text: 'Base64, hex, binary and ROT13 are encodings: they change how data looks, but there is no key, so anyone can reverse them in seconds. They are for moving data around, never for protecting it.',
    real: 'Basic HTTP authentication only Base64-encodes the password, which is why it is only safe inside an encrypted (HTTPS) connection.' },

  mount(el, api) {
    const data = api.data;
    data.caught ??= [];
    data.decoded ??= {};
    el.innerHTML = `<div class="r2">
      <section class="feed-box"><header><span>${icon('radio')} Live feed: chat.halcyon.local</span><span class="timer-pill">Session closes in <b class="t">02:30</b></span></header>
        <div class="feed" aria-live="off"></div></section>
      <section class="catch"><h4>${icon('inbox')} Caught messages <span class="muted">(${SECRET.length} to find)</span></h4><div class="caught"></div><div class="lock-slot"></div></section></div>`;
    const feed = $('.feed', el), caught = $('.caught', el);

    // The stream: noise with dmercer's three messages mixed in, looping.
    const stream = [];
    NOISE.forEach((n, i) => { stream.push({ user: n[0], text: n[1] }); if (i % 4 === 3) { const m = SECRET[(i - 3) / 4]; stream.push({ user: 'dmercer', text: ENCODE[m.enc](m.text), id: m.id }); } });
    let pos = 0, alive = true;
    const push = () => {
      if (!alive) return;
      const m = stream[pos % stream.length]; pos++;
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `msg${m.id ? ' target' : ''}`;
      row.innerHTML = `<span class="time mono">23:${String(10 + (pos % 50)).padStart(2, '0')}</span><b>${esc(m.user)}</b><span class="mono txt">${esc(m.text)}</span>`;
      row.addEventListener('click', () => {
        if (!m.id) { row.classList.add('miss'); api.toast(`That one is from ${m.user}, not dmercer.`); return; }
        if (!data.caught.includes(m.id)) { data.caught.push(m.id); api.save(); drawCaught(); }
        row.classList.add('got');
      });
      feed.prepend(row);
      while (feed.children.length > 14) feed.lastElementChild.remove();
      setTimeout(push, 1300);
    };
    for (let i = 0; i < 6; i++) push();

    function drawCaught() {
      caught.innerHTML = SECRET.map((m, i) => {
        if (!data.caught.includes(m.id)) return `<div class="cmsg empty">${icon('scan-search')} Message ${i + 1}: not caught yet</div>`;
        const done = data.decoded[m.id];
        return `<div class="cmsg"><p class="mono raw">${esc(ENCODE[m.enc](m.text))}</p>
          ${done ? `<p class="dec">${icon('circle-check')} ${esc(m.text)}</p>` : `<div class="decoders">Decode as: ${DECODERS.map(([k, n]) => `<button type="button" class="btn-small" data-m="${m.id}" data-k="${k}">${n}</button>`).join('')}</div><p class="garble mono" data-out="${m.id}"></p>`}</div>`;
      }).join('');
      caught.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
        const m = SECRET.find((x) => x.id === b.dataset.m), out = $(`[data-out="${m.id}"]`, caught);
        let r;
        try { r = DECODERS.find((x) => x[0] === b.dataset.k)[2](ENCODE[m.enc](m.text)); } catch { r = null; }
        if (b.dataset.k === m.enc) { data.decoded[m.id] = true; api.save(); drawCaught(); return; }
        out.textContent = r === null ? `${b.textContent}: that is not valid ${b.textContent}.` : `${b.textContent} gives: ${r.slice(0, 40)}${r.length > 40 ? '…' : ''} (not readable)`;
      }));
    }
    drawCaught();

    lock($('.lock-slot', el), api, { label: 'Keypad panel code (part1-part2-part3)', check: (v) => compact(v) === 'LYNX7DELTA', placeholder: 'e.g. WORD-0-WORD' });
    const stop = countdown($('.t', el), data, 'deadline', 150, () => { alive = false; api.retry('His session closed before you finished. It reconnects: try again (−10 points).'); }, api.save);
    return () => { alive = false; stop(); };
  },
};
