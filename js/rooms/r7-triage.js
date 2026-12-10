// Room 7 (timed): signed orders pour in. Verify each one and accept or reject it before its timer runs out.
// Accept only if the message is unchanged (digest matches) AND the key is certified by the company CA.
import { esc, icon, $, countdown } from '../ui.js';
import { sha256Hex } from '../crypto.js';

const KEYS = {
  ceo: { name: 'Margaret Hale (CEO)', fp: '7A3F 19C2 … 60C4 91EE', trusted: true },
  cfo: { name: 'Priya Shah (CFO)', fp: '4D20 8B1E … 0A9C 3F12', trusted: true },
  fake: { name: 'Margaret Hale (CEO)', fp: '7A3F 19C2 … D4E1 5B03', trusted: false },
  self: { name: 'IT Security Desk', fp: 'C001 D00D … 1337 BEEF', trusted: false },
};
// kind: good | tampered (changed after signing) | untrusted (valid signature, uncertified key)
const RAW = [
  ['ceo', 'good', 'Pause all outbound transfers from the backup network until further notice.'],
  ['fake', 'untrusted', 'Disable the backup monitoring alerts tonight, they are false alarms.'],
  ['cfo', 'good', 'Approve emergency spend for the incident response retainer.'],
  ['ceo', 'tampered', 'Give dmercer temporary admin access to finish the migration.'],
  ['self', 'untrusted', 'Install the attached security update on every backup server now.'],
  ['ceo', 'good', 'Keep the incident team on site until the wipe is disarmed.'],
  ['cfo', 'tampered', 'Send the offsite backup keys to the address below for safekeeping.'],
  ['fake', 'untrusted', 'Stop the investigation: the wipe job is a scheduled test.'],
  ['ceo', 'good', 'Notify the regulator once the backups are confirmed safe.'],
  ['cfo', 'tampered', 'Delete the old backup sets to free space for the new ones.'],
];
export const MESSAGES = RAW.map(([key, kind, text], i) => {
  const signedText = kind === 'tampered' ? text.replace(/[^ ]+\.$/, 'tomorrow.') : text;
  return { id: i, key, kind, text, digest: sha256Hex(signedText), accept: kind === 'good' };
});
const EVERY = 7000, FUSE = 22000;   // a new message every 7 s; each must be decided within 22 s

export default {
  id: 'triage', title: 'Signature triage', concept: 'Digital signatures and PKI trust', objective: '1.4 Digital signatures, certificates and PKI',
  brief: 'dmercer is flooding the incident channel with signed "orders" to derail you. Verify each message and accept only the genuine ones. Each message has its own countdown, and an undecided one counts as a mistake.',
  hints: ['Click Verify on each message. Two checks: does the digest of the message match the digest in the signature, and is the signing key certified by Halcyon Root CA?', 'A matching digest from an uncertified key is still a reject: anyone can create a key with the CEO\'s name on it. A certified key with a mismatched digest means the text was changed after signing.', 'Accept only: digest matches AND key trusted. In this queue that is 4 messages.'],
  learn: { text: 'A digital signature gives integrity (any change breaks the digest) and authenticity (only the private key could make it). But it is only meaningful if you trust the public key, and that trust comes from a certificate issued by a CA you already trust.',
    real: 'Business email compromise ("CEO fraud") costs organisations billions every year. Signed email checked against company certificates defeats it.' },

  mount(el, api) {
    const data = api.data;
    data.start ??= Date.now();
    data.decided ??= {};   // id → 'accept' | 'reject' | 'timeout'
    data.verified ??= [];
    api.save();
    el.innerHTML = `<div class="r7"><header class="r7-head"><span>${icon('inbox')} Incident channel: incoming signed orders</span>
      <span class="timer-pill">Queue closes in <b class="t"></b></span><span class="tally"></span></header><div class="queue"></div></div>`;
    const queue = $('.queue', el);
    const total = (MESSAGES.length - 1) * EVERY + FUSE;
    let alive = true, lastSig = '';
    const seen = new Set();

    function card(m) {
      const k = KEYS[m.key], d = data.decided[m.id], v = data.verified.includes(m.id);
      const left = Math.max(0, data.start + m.id * EVERY + FUSE - Date.now());
      const now = sha256Hex(m.text);
      return `<article class="order ${d ? `done ${d}` : ''}" data-id="${m.id}">
        <header><b>${esc(k.name)}</b><span class="mono small">key ${esc(k.fp)}</span>${d ? '' : `<span class="fuse"><i style="width:${(left / FUSE) * 100}%"></i></span>`}</header>
        <p>${esc(m.text)}</p>
        ${v ? `<div class="vres"><p class="mono small">digest in signature ${m.digest.slice(0, 20)}…<br>digest of message&nbsp;&nbsp; ${now.slice(0, 20)}…</p>
          <p>${now === m.digest ? `${icon('circle-check', 'ok')} digests match` : `${icon('circle-x', 'no')} digests differ: changed after signing`} · ${k.trusted ? `${icon('shield-check', 'ok')} key certified by Halcyon Root CA` : `${icon('shield-alert', 'no')} key not certified by anyone`}</p></div>` : ''}
        ${d ? `<p class="verdict">${d === 'timeout' ? 'Not decided in time' : d === 'accept' ? 'Accepted' : 'Rejected'} · ${(d === 'accept') === m.accept && d !== 'timeout' ? `${icon('check', 'ok')} right` : `${icon('x', 'no')} wrong (${m.accept ? 'genuine' : 'should be rejected'})`}</p>`
          : `<div class="acts"><button type="button" class="btn-small" data-v="${m.id}" ${v ? 'disabled' : ''}>${icon('badge-check')} Verify</button><button type="button" class="btn-small acc" data-a="${m.id}">${icon('mail-check')} Accept</button><button type="button" class="btn-small rej" data-r="${m.id}">${icon('mail-x')} Reject</button></div>`}
      </article>`;
    }
    function draw() {
      if (!alive || !el.isConnected) return;
      const now = Date.now();
      for (const m of MESSAGES) if (!data.decided[m.id] && now > data.start + m.id * EVERY + FUSE) data.decided[m.id] = 'timeout';
      const shown = MESSAGES.filter((m) => now >= data.start + m.id * EVERY).reverse();
      // Rebuild the cards only when something changed (a new order, a verify, a decision); otherwise just move the fuses.
      // Rebuilding every tick replayed the slide-in animation and made the cards blink.
      const sig = JSON.stringify([shown.map((m) => m.id), data.decided, data.verified]);
      if (sig !== lastSig) {
        lastSig = sig;
        queue.innerHTML = shown.map(card).join('');
        for (const el of queue.querySelectorAll('.order')) if (!seen.has(el.dataset.id)) { el.classList.add('new'); seen.add(el.dataset.id); }
      } else {
        for (const el of queue.querySelectorAll('.order:not(.done) .fuse i')) {
          const id = Number(el.closest('.order').dataset.id);
          el.style.width = `${(Math.max(0, data.start + id * EVERY + FUSE - now) / FUSE) * 100}%`;
        }
      }
      const right = MESSAGES.filter((m) => data.decided[m.id] && data.decided[m.id] !== 'timeout' && (data.decided[m.id] === 'accept') === m.accept).length;
      $('.tally', el).textContent = `${Object.keys(data.decided).length} of ${MESSAGES.length} decided · ${right} right`;
      if (Object.keys(data.decided).length === MESSAGES.length) { alive = false; api.save(); setTimeout(() => api.solve(right * 10), 1200); }
    }
    queue.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v) { data.verified.push(Number(b.dataset.v)); }
      if (b.dataset.a) data.decided[b.dataset.a] = 'accept';
      if (b.dataset.r) data.decided[b.dataset.r] = 'reject';
      api.save(); draw();
    });
    const tick = setInterval(draw, 500);
    draw();
    const stop = countdown($('.t', el), data, 'end', Math.ceil((data.start + total - Date.now()) / 1000), () => draw(), api.save);
    return () => { alive = false; clearInterval(tick); stop(); };
  },
};
