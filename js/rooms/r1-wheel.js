// Room 1 (training): a two-ring cipher wheel. Drag the inner ring until the note reads, then type the code word.
import { esc, icon, $, lock, norm } from '../ui.js';

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const PLAIN = 'THE IT OFFICE DOOR CODE IS FALCON';
export const SHIFT = 11;
export const caesar = (t, k) => t.replace(/[A-Z]/g, (c) => A[(A.indexOf(c) + k + 26) % 26]);
const NOTE = caesar(PLAIN, SHIFT);

export default {
  id: 'wheel', title: 'The cipher wheel', concept: 'Substitution ciphers and key space', objective: '1.4 Encryption, keys and key length',
  brief: 'Training lock. Taped under dmercer\'s keyboard: a note in code, and a cipher wheel. Turn the inner ring until the note reads as English, then enter the code word. The 45-minute clock starts after this lock.',
  hints: ['Drag the inner ring around (or use the arrow buttons) and watch the "Decoded" line under the note.', 'The note starts with a very common three-letter word.', 'The key is 11: line up inner P under outer E. The door code is the last word: FALCON.'],
  learn: { text: 'A Caesar cipher has only 25 possible keys, so anyone can simply try them all: a brute-force attack. Modern ciphers like AES-256 have 2^256 keys, more than there are atoms in the universe.',
    real: 'The same idea, replacing each letter with another, protected military messages for nearly 2,000 years, until frequency analysis broke it.' },

  mount(el, api) {
    const data = api.data;
    data.shift ??= 0;
    el.innerHTML = `<div class="r1">
      <div class="r1-wheel"><svg viewBox="-160 -160 320 320" class="cwheel" aria-label="Cipher wheel">
        <circle r="152" class="w-outer"/><circle r="112" class="w-inner"/><circle r="74" class="w-hub"/>
        <g class="w-out">${[...A].map((c, i) => { const a = (i * 360) / 26; return `<text transform="rotate(${a}) translate(0 -128) rotate(0)">${c}</text>`; }).join('')}</g>
        <g class="w-in">${[...A].map((c, i) => { const a = (i * 360) / 26; return `<text transform="rotate(${a}) translate(0 -88)">${c}</text>`; }).join('')}</g>
        <text class="w-key" y="8">key ${data.shift}</text>
      </svg>
      <div class="r1-ctl"><button type="button" class="btn-small" data-d="-1">${icon('rotate-ccw')} Turn left</button><button type="button" class="btn-small" data-d="1">Turn right ${icon('rotate-cw')}</button></div>
      <p class="muted small">Outer ring = plain letter. Inner ring = the letter written in the note.</p></div>
      <div class="r1-note">
        <div class="note"><p class="note-label">Note under the keyboard</p><p class="mono note-text">${esc(NOTE)}</p></div>
        <div class="decoded"><p class="note-label">Decoded with key <b class="k">0</b></p><p class="mono dec-text"></p></div>
        <div class="coach" aria-live="polite"></div>
        <div class="lock-slot"></div>
      </div></div>`;
    const inner = $('.w-in', el), keyText = $('.w-key', el), dec = $('.dec-text', el), coach = $('.coach', el);
    let angle = -data.shift * (360 / 26);
    const draw = () => {
      inner.setAttribute('transform', `rotate(${angle})`);
      const k = ((Math.round(-angle / (360 / 26)) % 26) + 26) % 26;
      data.shift = k;
      keyText.textContent = `key ${k}`;
      $('.k', el).textContent = k;
      dec.textContent = caesar(NOTE, -k);
      const solved = k === SHIFT;
      el.querySelector('.decoded').classList.toggle('readable', solved);
      coach.innerHTML = solved
        ? `${icon('circle-check')} <b>It reads!</b> Now type the code word into the lock below.`
        : `${icon('lightbulb')} <b>Step 1:</b> drag the inner ring (or use the buttons). Try different keys until the decoded line is English.`;
    };
    const snap = () => { angle = Math.round(angle / (360 / 26)) * (360 / 26); draw(); api.save(); };

    const svg = $('svg', el);
    let drag = null;
    const ang = (e) => { const r = svg.getBoundingClientRect(); return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI; };
    svg.addEventListener('pointerdown', (e) => { drag = { start: ang(e), from: angle }; svg.setPointerCapture(e.pointerId); svg.classList.add('turning'); });
    svg.addEventListener('pointermove', (e) => { if (drag) { angle = drag.from + (ang(e) - drag.start); draw(); } });
    const end = () => { if (drag) { drag = null; svg.classList.remove('turning'); snap(); } };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => { angle -= Number(b.dataset.d) * (360 / 26); snap(); }));

    lock($('.lock-slot', el), api, { label: 'Code word', check: (v) => norm(v) === 'FALCON' });
    draw();
  },
};
