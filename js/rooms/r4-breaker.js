// Room 4: a short substitution cipher. T, H and E come filled in; click a scrambled letter and type a guess. Right guesses
// turn green and stay; wrong ones flash red and do not stick. The lock opens when the whole message reads.
import { esc, icon, $ } from '../ui.js';

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const PLAIN = 'THE SHREDDER BIN NEXT TO THE PRINTER HAS WHAT YOU NEED. THE SAFE WORD IS MERIDIAN.';
export const KEY = 'QWERTYUIOPASDFGHJKLZXCVBNM';   // plain A → Q, B → W, …
export const CIPHER = PLAIN.replace(/[A-Z]/g, (c) => KEY[A.indexOf(c)]);
export const toPlain = (c) => A[KEY.indexOf(c)];
export const GIVEN = ['T', 'H', 'E'].map((p) => KEY[A.indexOf(p)]);
export const LETTERS = [...new Set(CIPHER.replace(/[^A-Z]/g, ''))];

export default {
  id: 'breaker', title: 'Code breaker', concept: 'Cryptanalysis: frequency analysis', objective: '1.4 Cryptographic concepts; 2.4 Cryptographic attacks',
  hints: ['Look at the short words. A one-letter word in English is almost always A or I. Two-letter words: IS, TO, OF, IN.', 'The first sentence starts "THE S…" and mentions a printer. The second is "THE SAFE WORD IS …".', 'The message: THE SHREDDER BIN NEXT TO THE PRINTER HAS WHAT YOU NEED. THE SAFE WORD IS MERIDIAN.'],
  learn: { text: 'Swapping letters hides them but not their patterns: E is still the most common letter and THE the most common word. Strong modern ciphers produce output with no patterns at all, which is why frequency analysis does not work on AES.',
    real: 'In 1587 Mary, Queen of Scots, was executed after her substitution-ciphered letters were broken by Elizabeth I\'s codebreaker, Thomas Phelippes.' },

  mount(el, api) {
    const data = api.data;
    data.found ??= [...GIVEN];
    let sel = null;
    const counts = {};
    for (const c of CIPHER) if (A.includes(c)) counts[c] = (counts[c] ?? 0) + 1;
    const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const max = counts[order[0]];
    el.innerHTML = `<div class="r4">
      <section class="r4-text"><p class="paper-label">${icon('file-text')} Printout taped to rack 3</p><div class="cipher-text"></div>
        <div class="progress4"><div class="track"><i></i></div><span></span></div></section>
      <section class="r4-side"><h4>${icon('bar-chart-3')} How often each letter appears</h4>
        <div class="freq">${order.map((c) => `<button type="button" class="fbar" data-c="${c}"><i style="height:${(counts[c] / max) * 100}%"></i><b>${c}</b><span class="g"></span></button>`).join('')}</div>
        <p class="small muted">In English: E, T, A, O, I, N, S, H, R are the most common letters.</p>
        <div class="howto"></div>
        <div class="abc">${[...A].map((c) => `<button type="button" class="btn-small" data-p="${c}">${c}</button>`).join('')}</div></section></div>`;
    const text = $('.cipher-text', el);

    function draw() {
      text.innerHTML = CIPHER.split(' ').map((w) => `<span class="word">${[...w].map((c) => (A.includes(c)
        ? `<button type="button" class="cell ${data.found.includes(c) ? 'ok' : ''} ${sel === c ? 'sel' : ''}" data-c="${c}"><b>${data.found.includes(c) ? toPlain(c) : ''}</b><small>${c}</small></button>`
        : `<span class="punct">${esc(c)}</span>`)).join('')}</span>`).join(' ');
      el.querySelectorAll('.fbar').forEach((b) => { b.classList.toggle('sel', b.dataset.c === sel); b.classList.toggle('ok', data.found.includes(b.dataset.c)); $('.g', b).textContent = data.found.includes(b.dataset.c) ? toPlain(b.dataset.c) : ''; });
      const done = new Set(data.found.map(toPlain));
      el.querySelectorAll('[data-p]').forEach((b) => { b.disabled = done.has(b.dataset.p); });
      const n = data.found.length;
      $('.progress4 i', el).style.width = `${(n / LETTERS.length) * 100}%`;
      $('.progress4 span', el).textContent = `${n} of ${LETTERS.length} letters cracked`;
      $('.howto', el).innerHTML = sel
        ? `<p><b class="mono">${sel}</b> is really… <span class="muted">type a letter, or click one below</span></p>`
        : `<p>${icon('lightbulb')} Click a scrambled letter (one without a green letter above it).</p>`;
    }
    const guess = (p) => {
      if (!sel) return;
      if (toPlain(sel) === p) {
        data.found.push(sel); sel = null; api.save(); draw();
        if (data.found.length === LETTERS.length) setTimeout(() => api.solve(), 900);
        return;
      }
      for (const c of text.querySelectorAll(`[data-c="${sel}"]`)) { c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); }
    };
    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-c]');
      if (c && !data.found.includes(c.dataset.c)) { sel = sel === c.dataset.c ? null : c.dataset.c; draw(); return; }
      const p = e.target.closest('[data-p]');
      if (p) guess(p.dataset.p);
    });
    const onKey = (e) => {
      if (!el.isConnected) return removeEventListener('keydown', onKey);
      if (sel && /^[a-z]$/i.test(e.key)) { e.preventDefault(); guess(e.key.toUpperCase()); }
      if (e.key === 'Escape') { sel = null; draw(); }
    };
    addEventListener('keydown', onKey);
    draw();
    return () => removeEventListener('keydown', onKey);
  },
};
