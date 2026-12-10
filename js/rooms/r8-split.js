// Room 8 (finale, timed): the master key was split into three shares (Shamir, 2 of 3). Verify the shares, draw the line
// through two genuine ones, read the secret where it crosses x = 0, and disarm the wipe.
import { esc, icon, $, countdown, compact } from '../ui.js';

export const SECRET = 4271, SLOPE = 356;
export const SHARES = [
  { id: 'A', who: 'Operations director', x: 1, y: SECRET + SLOPE * 1, genuine: true },
  { id: 'B', who: 'Head of IT', x: 2, y: SECRET + SLOPE * 2, genuine: true },
  { id: 'C', who: 'Finance director', x: 3, y: 5200, genuine: false },   // dmercer swapped this one
];
// The y-value where the line through two shares crosses x = 0.
export const intercept = (p, q) => p.y - ((q.y - p.y) / (q.x - p.x)) * p.x;

const X0 = 60, Y0 = 330, SX = 120, YMIN = 3800, YMAX = 5600, SY = 300 / (YMAX - YMIN);
const px = (x) => X0 + x * SX, py = (y) => Y0 - (y - YMIN) * SY;

export default {
  id: 'split', title: 'The split key', concept: 'Secret sharing and key escrow (M of N)', objective: '1.4 Key escrow and key management; integrity',
  brief: 'Final lock. The master recovery key was split between three managers: any two shares rebuild it, one alone reveals nothing. dmercer swapped one share for a fake. Verify the shares, draw the line through two genuine ones, and read the key where the line crosses the y-axis. Then disarm the wipe. You have 4 minutes.',
  hints: ['Click Verify on each share card. One share fails its signature check: do not use it.', 'Click two genuine points on the graph. A straight line is drawn through them; the master key is where it crosses x = 0 (the vertical axis).', `Use shares A and B. The line crosses x = 0 at ${SECRET}: enter ${SECRET} and disarm.`],
  learn: { text: 'Shamir secret sharing splits a secret so that any M of N shares rebuild it, but fewer reveal nothing: two points fix a line, one point fits infinitely many. It gives key escrow with no single person able to act alone. Shares must be integrity-protected, or one bad share gives the wrong key.',
    real: 'The DNSSEC root key ceremonies, and many cryptocurrency custody systems, split control between several keyholders in exactly this way.' },

  mount(el, api) {
    const data = api.data;
    data.verified ??= [];
    data.picked ??= [];
    el.innerHTML = `<div class="r8">
      <section class="shares"><header class="r7-head"><span>${icon('key-round')} Key shares</span><span class="timer-pill">Wipe in <b class="t"></b></span></header>
        <div class="share-list"></div></section>
      <section class="graph-box"><svg viewBox="0 0 560 370" class="graph" aria-label="Graph of the key shares"></svg>
        <p class="small muted pickmsg"></p>
        <form class="disarm-final"><label>${icon('power')} Master recovery key <input class="mono" autocomplete="off" inputmode="numeric"></label><button class="btn red">Disarm the wipe</button><span class="lock-msg" aria-live="polite"></span></form>
      </section></div>`;
    const svg = $('.graph', el);

    function draw() {
      $('.share-list', el).innerHTML = SHARES.map((s) => {
        const v = data.verified.includes(s.id);
        return `<div class="share ${v ? (s.genuine ? 'ok' : 'bad') : ''}"><b>Share ${s.id}</b> · ${esc(s.who)}<p class="mono">(x = ${s.x}, y = ${s.y})</p>
          ${v ? `<p>${s.genuine ? `${icon('circle-check', 'ok')} Signature valid: unchanged since the key ceremony` : `${icon('circle-x', 'no')} Signature check FAILED: this share was altered`}</p>` : `<button type="button" class="btn-small" data-v="${s.id}">${icon('badge-check')} Verify</button>`}</div>`;
      }).join('');
      const grid = [];
      for (let y = 3800; y <= 5600; y += 200) grid.push(`<line x1="${X0}" x2="520" y1="${py(y)}" y2="${py(y)}" class="gl"/><text x="${X0 - 8}" y="${py(y) + 4}" class="gt" text-anchor="end">${y}</text>`);
      for (let x = 0; x <= 3; x++) grid.push(`<line x1="${px(x)}" x2="${px(x)}" y1="${py(YMIN)}" y2="${py(YMAX)}" class="gl"/><text x="${px(x)}" y="${Y0 + 22}" class="gt" text-anchor="middle">x = ${x}</text>`);
      let line = '';
      if (data.picked.length === 2) {
        const [p, q] = data.picked.map((id) => SHARES.find((s) => s.id === id));
        const b = intercept(p, q), m = (q.y - p.y) / (q.x - p.x);
        line = `<line x1="${px(0)}" y1="${py(b)}" x2="${px(3.6)}" y2="${py(b + m * 3.6)}" class="kline"/><circle cx="${px(0)}" cy="${py(b)}" r="7" class="kint"/>
          <text x="${px(0) + 12}" y="${py(b) - 10}" class="kval">x = 0 → ${Number.isInteger(b) ? b : b.toFixed(1)}</text>`;
      }
      svg.innerHTML = `${grid.join('')}<line x1="${px(0)}" x2="${px(0)}" y1="${py(YMIN)}" y2="${py(YMAX)}" class="axis"/>${line}
        ${SHARES.map((s) => `<g class="pt ${data.picked.includes(s.id) ? 'on' : ''}" data-p="${s.id}" tabindex="0" role="button" aria-label="Share ${s.id}"><circle cx="${px(s.x)}" cy="${py(s.y)}" r="11"/><text x="${px(s.x)}" y="${py(s.y) - 16}" text-anchor="middle">${s.id}</text></g>`).join('')}`;
      $('.pickmsg', el).textContent = data.picked.length === 2 ? 'Line drawn through two shares. Click a point to change your choice.' : `Click ${2 - data.picked.length} point${data.picked.length ? '' : 's'} on the graph.`;
    }
    el.addEventListener('click', (e) => {
      const v = e.target.closest('[data-v]');
      if (v) { data.verified.push(v.dataset.v); api.save(); draw(); return; }
      const p = e.target.closest('[data-p]');
      if (p) {
        const id = p.dataset.p;
        data.picked = data.picked.includes(id) ? data.picked.filter((x) => x !== id) : [...data.picked, id].slice(-2);
        api.save(); draw();
      }
    });
    $('.disarm-final', el).addEventListener('submit', (e) => {
      e.preventDefault();
      const v = compact($('input', el).value);
      if (!v) return;
      if (v === String(SECRET)) { api.solve(); return; }
      api.wrong();
      $('.lock-msg', el).innerHTML = `${icon('circle-x')} Key rejected (−5). Did you use two genuine shares?`;
    });
    draw();
    const stop = countdown($('.t', el), data, 'deadline', 300, () => api.retry('The final countdown ran out, but the security team bought you more time. Try again (−10 points).'), api.save);
    return () => stop();
  },
};
