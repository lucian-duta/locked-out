// Small shared pieces for the rooms: escaping, a countdown, and the answer lock.
import { icon } from './icons.js';
export { icon };

export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (s, el = document) => el.querySelector(s);
export const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const norm = (t) => String(t ?? '').trim().toUpperCase().replace(/[\s_]+/g, ' ');
export const compact = (t) => String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// A room's own countdown, drawn into `el`. It keeps running across a refresh (the deadline is saved in the room's data).
export function countdown(el, data, key, seconds, onEnd, save) {
  data[key] ??= Date.now() + seconds * 1000;
  save();
  let stopped = false;
  const draw = () => {
    if (stopped) return;
    const left = data[key] - Date.now();
    el.textContent = fmt(left);
    el.classList.toggle('urgent', left < 15_000);
    if (left <= 0) { stopped = true; onEnd(); return; }
    setTimeout(draw, 250);
  };
  draw();
  return () => { stopped = true; };
}

// The answer field at the bottom of a room. check(value) → true opens the lock; anything else costs 5 points.
export function lock(el, api, { label, check, placeholder = '', button = 'Unlock' }) {
  el.innerHTML = `<form class="lockbar"><label>${icon('lock')} <span>${esc(label)}</span></label>
    <input class="mono" autocomplete="off" spellcheck="false" placeholder="${esc(placeholder)}"><button class="btn">${icon('lock-open')} ${esc(button)}</button>
    <span class="lock-msg" aria-live="polite"></span></form>`;
  const form = $('form', el), input = $('input', el), msg = $('.lock-msg', el);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    if (check(input.value)) { form.classList.add('open'); api.solve(); return; }
    api.wrong();
    msg.innerHTML = `${icon('circle-x')} Wrong: −5 points`;
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    input.select();
  });
  return input;
}
