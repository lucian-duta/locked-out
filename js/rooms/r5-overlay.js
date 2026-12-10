// Room 5: two images of pure noise, made with the same one-time pad. Drag one over the other: where they line up, the pad
// cancels out (XOR) and both hidden messages appear.
import { icon, $, lock, compact } from '../ui.js';

export const W = 120, H = 60, SCALE = 4;

// Black-and-white pixel grids. The messages are drawn with canvas text; the pad is seeded noise.
function textMask(lines) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.textBaseline = 'top'; g.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  for (const [t, x, y] of lines) g.fillText(t, x, y);
  const px = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4] > 110 ? 1 : 0;
  return out;
}
export function pad(seed = 99) {
  const out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; out[i] = seed > 1073741824 ? 1 : 0; }
  return out;
}

export default {
  id: 'overlay', title: 'The two transparencies', concept: 'XOR and the one-time pad', objective: '1.4 Symmetric encryption; key reuse',
  brief: 'dmercer encrypted two images with a one-time pad (each pixel flipped by a random key), which is unbreakable if the pad is used once. He used the same pad twice. You have both images, but not the pad. Slide one over the other.',
  hints: ['Drag the top image (or use the arrow buttons) so it sits exactly on top of the bottom one.', 'Where the images line up, image1 XOR image2 = message1 XOR message2: the pad cancels out and text appears. It snaps when you are close.', 'Line them up exactly. The two halves read 4X9 and TALON: enter 4X9-TALON.'],
  learn: { text: 'A one-time pad is perfectly secure only if the key is truly random, as long as the message, and never reused. Encrypt two messages with the same pad and XOR the results: the key drops out, leaving the two messages layered over each other.',
    real: 'In the 1940s Soviet spies reused one-time pad pages. The US VENONA project exploited that to read thousands of their messages.' },

  mount(el, api) {
    const data = api.data;
    data.dx ??= 38; data.dy ??= 22;
    const P = pad(), M1 = textMask([['CODE', 4, 6], ['4X9', 8, 24]]), M2 = textMask([['TALON', 64, 30]]);
    const C1 = P.map((p, i) => p ^ M1[i]), C2 = P.map((p, i) => p ^ M2[i]);
    el.innerHTML = `<div class="r5">
      <section class="stage5"><div class="table5">
        <canvas class="base" width="${W * SCALE}" height="${H * SCALE}" aria-label="Image 1"></canvas>
        <canvas class="top" width="${W * SCALE}" height="${H * SCALE}" aria-label="Image 2, draggable"></canvas></div>
        <div class="nudge">${[['←', -1, 0], ['↑', 0, -1], ['↓', 0, 1], ['→', 1, 0]].map(([t, x, y]) => `<button type="button" class="btn-small" data-x="${x}" data-y="${y}">${t}</button>`).join('')}
          <span class="small muted off"></span></div></section>
      <section class="side5"><p>${icon('layers')} <b>Image 1</b> and <b>Image 2</b> each look like random noise. Neither reveals anything on its own.</p>
        <p class="small muted">Drag Image 2 (the top one). The overlap shows Image 1 XOR Image 2.</p><div class="lock-slot"></div></section></div>`;
    const base = $('.base', el), top = $('.top', el);
    const paint = (cv, bits, alpha) => {
      const g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        g.fillStyle = bits[y * W + x] ? `rgba(15,23,32,${alpha})` : `rgba(240,244,248,${alpha})`;
        g.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
      }
    };
    paint(base, C1, 1);
    const g = top.getContext('2d');
    function draw() {
      top.style.transform = `translate(${data.dx * SCALE}px, ${data.dy * SCALE}px)`;
      // Image 2 drawn semi-transparent, and where it overlaps Image 1 the XOR of both.
      g.clearRect(0, 0, top.width, top.height);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const bx = x + data.dx, by = y + data.dy;
        const over = bx >= 0 && by >= 0 && bx < W && by < H;
        const v = over ? C2[y * W + x] ^ C1[by * W + bx] : C2[y * W + x];
        g.fillStyle = over ? (v ? '#0f1720' : '#f0f4f8') : (v ? 'rgba(59,130,246,.75)' : 'rgba(220,232,250,.75)');
        g.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
      }
      $('.off', el).textContent = data.dx || data.dy ? `offset ${data.dx}, ${data.dy}` : 'aligned';
      top.classList.toggle('aligned', !data.dx && !data.dy);
    }
    const move = (x, y) => { data.dx = Math.max(-W + 10, Math.min(W - 10, x)); data.dy = Math.max(-H + 10, Math.min(H - 10, y)); if (Math.abs(data.dx) <= 2 && Math.abs(data.dy) <= 2) data.dx = data.dy = 0; draw(); };
    let drag = null;
    top.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, dx: data.dx, dy: data.dy }; top.setPointerCapture(e.pointerId); });
    top.addEventListener('pointermove', (e) => { if (drag) { const k = top.getBoundingClientRect().width / W; move(drag.dx + Math.round((e.clientX - drag.x) / k), drag.dy + Math.round((e.clientY - drag.y) / k)); } });
    const end = () => { if (drag) { drag = null; api.save(); } };
    top.addEventListener('pointerup', end); top.addEventListener('pointercancel', end);
    el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { move(data.dx + Number(b.dataset.x), data.dy + Number(b.dataset.y)); api.save(); }));
    lock($('.lock-slot', el), api, { label: 'Code (both parts)', check: (v) => compact(v) === '4X9TALON', placeholder: 'e.g. ABC-WORD' });
    draw();
  },
};
