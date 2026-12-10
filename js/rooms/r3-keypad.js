// Room 3 (timed): a server-room door whose PIN is stored only as a SHA-256 hash. Run a brute-force search over all 10,000
// PINs, key the PIN in before the alarm, then predict how long longer keys would take.
import { icon, $, countdown } from '../ui.js';
import { sha256Hex } from '../crypto.js';

export const PIN = '7316';
export const PIN_HASH = sha256Hex(PIN);
// Guesses per second for a fast hash on one modern GPU (order of magnitude).
const RATE = 1e10;
export const PREDICT = [
  { label: '8 lowercase letters', space: '26⁸ ≈ 2 × 10¹¹', secs: 26 ** 8 / RATE, answer: 'seconds' },
  { label: '8 characters: upper, lower and digits', space: '62⁸ ≈ 2 × 10¹⁴', secs: 62 ** 8 / RATE, answer: 'hours' },
  { label: '12 characters: any keyboard symbol', space: '94¹² ≈ 5 × 10²³', secs: 94 ** 12 / RATE, answer: 'millions of years' },
];
const CHOICES = ['seconds', 'hours', 'years', 'millions of years'];

export default {
  id: 'keypad', title: 'The keypad door', concept: 'Key space and brute force', objective: '1.4 Key length; 2.4 Brute-force attacks',
  brief: 'The server-room door has a 4-digit PIN, and the controller stores only its SHA-256 hash. Opening the door panel started a 60-second tamper alarm. Find the PIN and key it in before the alarm sounds.',
  hints: ['A 4-digit PIN has only 10,000 possibilities. Click Start brute force: it hashes every PIN and compares the result with the stored hash.', 'When the search finds the PIN, type it on the keypad and press Enter.', 'For the predictions, divide the number of possible keys by 10 billion guesses a second: 8 lowercase letters take seconds, 8 mixed characters take hours, and 12 characters take millions of years.'],
  learn: { text: 'Every extra character multiplies the work: the key space is (number of possible symbols) to the power of (length). A 4-digit PIN falls in a blink; a long random password or a 128-bit key cannot be searched before the Sun burns out. Lockouts and slow hashes help protect short PINs.',
    real: 'Phone PINs are short, so phones add a secure chip that enforces delays and wipes after repeated failures: brute force has to happen offline to work, and the chip prevents that.' },

  mount(el, api) {
    const data = api.data;
    el.innerHTML = `<div class="r3">
      <section class="door ${data.open ? 'is-open' : ''}">
        <header><span>${icon('door-closed')} SRV-ROOM-2</span><span class="timer-pill alarm">Alarm in <b class="t">01:30</b></span></header>
        <p class="small muted">Stored on the controller</p><p class="mono hashline">SHA-256(PIN) = ${PIN_HASH}</p>
        <div class="pad-wrap"><div class="screen mono">${data.open ? 'OPEN' : '<span class="typed"></span><i>_</i>'}</div>
          <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'E'].map((k) => `<button type="button" data-k="${k}" ${data.open ? 'disabled' : ''}>${k === 'C' ? icon('delete') : k === 'E' ? 'Enter' : k}</button>`).join('')}</div></div>
      </section>
      <section class="brute">
        <h4>${icon('zap')} Brute force</h4>
        <p class="small">Try every PIN from 0000 to 9999: hash it, compare with the stored hash.</p>
        <button type="button" class="btn go" ${data.found || data.open ? 'disabled' : ''}>${icon('play')} Start brute force</button>
        <div class="bar"><i style="width:${data.found ? 100 : 0}%"></i></div>
        <p class="mono trying">${data.found ? `Match found: PIN ${PIN}` : 'Idle'}</p>
        <div class="predict" ${data.open ? '' : 'hidden'}>
          <h4>${icon('hourglass')} Now: how long would these take?</h4>
          <p class="small">IT will replace the PIN. Assume an attacker with the hash makes 10 billion guesses a second.</p>
          ${PREDICT.map((p, i) => `<div class="prow"><span><b>${p.label}</b><br><span class="small muted">${p.space} possible keys</span></span>
            <select data-p="${i}"><option value="">choose…</option>${CHOICES.map((c) => `<option${data.pred?.[i] === c ? ' selected' : ''}>${c}</option>`).join('')}</select></div>`).join('')}
          <button type="button" class="btn check">${icon('check')} Check predictions</button><p class="pmsg" aria-live="polite"></p>
        </div>
      </section></div>`;
    let typed = '';
    const screen = $('.typed', el);
    const stops = [];
    if (!data.open) stops.push(countdown($('.t', el), data, 'deadline', 90, () => api.retry('The tamper alarm went off. Security reset the panel: try again (−10 points).'), api.save));
    else $('.t', el).textContent = 'off';

    el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      if (data.open) return;
      const k = b.dataset.k;
      if (k === 'C') typed = typed.slice(0, -1);
      else if (k === 'E') {
        if (typed === PIN) { data.open = true; api.save(); stops.forEach((s) => s()); api.toast('Door open. Alarm cancelled.'); api.remount(); return; }
        if (typed.length) { api.wrong(); $('.screen', el).classList.remove('shake'); void el.offsetWidth; $('.screen', el).classList.add('shake'); }
        typed = '';
      } else if (typed.length < 4) typed += k;
      screen.textContent = typed.replace(/./g, '•');
    }));

    $('.go', el).addEventListener('click', (e) => {
      e.currentTarget.disabled = true;
      let n = 0;
      const bar = $('.bar i', el), out = $('.trying', el);
      const step = () => {
        if (!el.isConnected) return;
        for (let i = 0; i < 90 && n <= 9999; i++, n++) {
          const g = String(n).padStart(4, '0');
          if (sha256Hex(g) === PIN_HASH) { data.found = true; api.save(); bar.style.width = '100%'; out.innerHTML = `${icon('circle-check')} Match found after ${n + 1} guesses: PIN <b>${g}</b>`; return; }
          out.textContent = `Trying ${g} → ${sha256Hex(g).slice(0, 24)}…`;
        }
        bar.style.width = `${(n / 10000) * 100}%`;
        requestAnimationFrame(step);
      };
      step();
    });

    $('.check', el)?.addEventListener('click', () => {
      const picks = [...el.querySelectorAll('[data-p]')].map((s) => s.value);
      data.pred = picks; api.save();
      if (picks.some((p) => !p)) { $('.pmsg', el).textContent = 'Choose an answer for all three.'; return; }
      const wrong = PREDICT.filter((p, i) => picks[i] !== p.answer).length;
      if (wrong) { api.wrong(); $('.pmsg', el).innerHTML = `${icon('circle-x')} ${wrong} of 3 wrong (−5). Think: key space ÷ 10,000,000,000 guesses a second.`; return; }
      api.solve();
    });
    return () => stops.forEach((s) => s());
  },
};
