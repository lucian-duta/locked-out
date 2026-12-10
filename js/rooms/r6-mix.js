// Room 6: Diffie-Hellman. First with paint (mix secret colours while an eavesdropper sees everything sent), then for real
// with small numbers: compute the shared key from what you were sent and your own secret.
import { icon, $, lock, compact } from '../ui.js';
import { modPow } from '../crypto.js';

export const DH = { p: 227n, g: 2n, a: 37n, b: 91n };
DH.A = modPow(DH.g, DH.a, DH.p);
DH.B = modPow(DH.g, DH.b, DH.p);
DH.S = modPow(DH.B, DH.a, DH.p);

const COLOURS = { public: [250, 214, 70], mine: [200, 40, 60], ally: [40, 110, 220] };
const SECRETS = { red: [200, 40, 60], green: [40, 160, 90], purple: [130, 60, 190] };
// A mixture is a list of equal parts; its colour is their average.
const colour = (parts) => `rgb(${[0, 1, 2].map((k) => Math.round(parts.reduce((a, p) => a + p[k], 0) / parts.length)).join(',')})`;
const blob = (parts, label, cls = '') => `<div class="blob ${cls}"><i style="background:${colour(parts)}"></i><span>${label}</span></div>`;

export default {
  id: 'mix', title: 'Mix the secret', concept: 'Key exchange (Diffie-Hellman)', objective: '1.4 Key exchange; asymmetric cryptography',
  brief: 'You need a secret key with the SOC, but the only line is one dmercer can watch. Agree a key where he sees every message and still cannot work it out: first with paint, then for real.',
  hints: ['Paint: mix your secret into the public colour and send the result. When the SOC\'s mixture arrives, add your secret to it.', 'Numbers: the shared key is B to the power of your secret a, mod p. Use the calculator: base B, exponent a, modulus p.', `Base ${DH.B}, exponent ${DH.a}, modulus ${DH.p}. The answer is ${DH.S}.`],
  learn: { text: 'Diffie-Hellman lets two sides agree a secret over a line anyone can watch: each keeps a private number and sends only g^secret mod p. Undoing that (the discrete logarithm) is infeasible for large numbers. TLS does this (as ECDHE) every time you open an HTTPS page.',
    real: 'Because a fresh Diffie-Hellman key is made for each session, stealing a server\'s long-term key later cannot decrypt recorded traffic: this is forward secrecy.' },

  mount(el, api) {
    const data = api.data;
    data.step ??= 0;
    el.innerHTML = `<div class="r6"><section class="paint"></section><section class="nums" ${data.step >= 4 ? '' : 'hidden'}></section></div>`;
    const paint = $('.paint', el), nums = $('.nums', el);

    function drawPaint() {
      const mine = SECRETS[data.secret] ?? null, P = COLOURS.public, ally = COLOURS.ally;
      const sentA = mine ? [P, mine] : null, sentB = [P, ally];
      paint.innerHTML = `<h4>${icon('palette')} Part 1: the paint exchange</h4>
        <div class="lanes">
          <div class="lane lane-you"><h5>You</h5>${blob([P], 'public colour')}${mine ? blob([mine], 'your secret', 'secret') : ''}${data.step >= 3 ? blob([P, ally, mine], 'shared colour', 'shared') : ''}</div>
          <div class="lane lane-wire"><h5>${icon('eye-off')} The line (dmercer sees all this)</h5>${blob([P], 'public colour')}${data.step >= 1 ? blob(sentA, 'you sent') : ''}${data.step >= 2 ? blob(sentB, 'SOC sent') : ''}
            ${data.step >= 3 ? `<p class="small">dmercer's best try, mixing what he saw:</p>${blob([P, mine, P, ally], 'his guess', 'eve')}` : ''}</div>
          <div class="lane lane-soc"><h5>SOC</h5>${blob([P], 'public colour')}${blob([ally], 'their secret', 'secret')}${data.step >= 3 ? blob([P, mine, ally], 'shared colour', 'shared') : ''}</div>
        </div>
        <div class="paint-ctl">${data.step === 0 ? `<p>Pick your secret colour (never sent): ${Object.keys(SECRETS).map((k) => `<button type="button" class="swatch" data-s="${k}" style="background:${colour([SECRETS[k]])}" aria-label="${k}"></button>`).join('')}</p>
          <button type="button" class="btn" data-go="1" ${mine ? '' : 'disabled'}>Mix it into the public colour and send</button>`
          : data.step === 1 ? '<button type="button" class="btn" data-go="2">Wait for the SOC\'s mixture</button>'
          : data.step === 2 ? '<button type="button" class="btn" data-go="3">Add your secret to the SOC\'s mixture</button>'
          : data.step === 3 ? `<p>${icon('circle-check')} You and the SOC have the <b>same colour</b>, but dmercer\'s mixture is different: he never had either secret.</p><button type="button" class="btn" data-go="4">Now do it for real</button>`
          : `<p class="small muted">${icon('circle-check')} Paint exchange done.</p>`}</div>`;
      paint.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => { data.secret = b.dataset.s; api.save(); drawPaint(); }));
      paint.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { data.step = Number(b.dataset.go); api.save(); drawPaint(); if (data.step >= 4) { nums.hidden = false; drawNums(); } }));
    }

    function drawNums() {
      nums.innerHTML = `<h4>${icon('calculator')} Part 2: the real thing</h4>
        <table class="kv"><tr><th>Public (everyone sees)</th><td class="mono">p = ${DH.p}, g = ${DH.g}</td></tr>
          <tr><th>Your secret (never sent)</th><td class="mono">a = ${DH.a}</td></tr>
          <tr><th>You sent</th><td class="mono">A = g^a mod p = ${DH.A}</td></tr>
          <tr><th>The SOC sent</th><td class="mono">B = ${DH.B}</td></tr></table>
        <p>The shared key is <b class="mono">B^a mod p</b>. dmercer saw p, g, A and B, but not a.</p>
        <div class="powcalc"><b>Power-mod calculator</b> <label>base <input data-v="b" class="mono" size="5"></label><label>exponent <input data-v="e" class="mono" size="5"></label><label>mod <input data-v="m" class="mono" size="5"></label>
          <button type="button" class="btn-small go-calc">=</button><output class="mono"></output></div>
        <div class="lock-slot"></div>`;
      $('.go-calc', nums).addEventListener('click', () => {
        const v = (k) => $(`[data-v="${k}"]`, nums).value.trim();
        try { $('output', nums).textContent = String(modPow(BigInt(v('b')), BigInt(v('e')), BigInt(v('m')))); }
        catch { $('output', nums).textContent = 'Enter whole numbers.'; }
      });
      lock($('.lock-slot', nums), api, { label: 'Shared key', check: (v) => compact(v) === String(DH.S) });
    }
    drawPaint();
    if (data.step >= 4) drawNums();
  },
};
