// Locked Out: the night's flow. Login → opening → (floor plan + radio → room → door opens) × 8 → twist → result.
import { createState, HINT_COST, MINUTES } from './state.js';
import { esc, icon, $, fmt } from './ui.js';
import { STORY, OPENING, TWIST } from './story.js';
import wheel from './rooms/r1-wheel.js';
import intercept from './rooms/r2-intercept.js';
import keypad from './rooms/r3-keypad.js';
import breaker from './rooms/r4-breaker.js';
import overlay from './rooms/r5-overlay.js';
import mix from './rooms/r6-mix.js';
import triage from './rooms/r7-triage.js';
import split from './rooms/r8-split.js';

export const ROOMS = [wheel, intercept, keypad, breaker, overlay, mix, triage, split];
const TIMED = new Set(['intercept', 'keypad', 'triage', 'split']);
const state = createState(ROOMS.map((r) => r.id));
const app = $('#app');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduced() ? 0 : ms));
let cleanup = null, armed = false;

function toast(text) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = text;
  $('#toasts').append(t);
  while ($('#toasts').children.length > 3) $('#toasts').firstElementChild.remove();
  setTimeout(() => t.classList.add('out'), 4000); setTimeout(() => t.remove(), 4600);
}

// ---------------------------------------------------------------- HUD with inventory
function hud() {
  const cur = state.current();
  return `<header class="hud"><span class="brand">${icon('lock')} Locked Out</span><span class="team">${esc(state.data.team ?? '')}</span>
    <ol class="inv" aria-label="Collected">${ROOMS.map((r) => { const it = STORY[r.id].item, got = state.isDone(r.id);
      return `<li class="${got ? (state.room(r.id).skipped ? 'got skipped' : 'got') : r.id === cur ? 'now' : ''}" title="${got ? esc(it.name) : 'Not found yet'}">${icon(got ? it.icon : 'lock')}</li>`; }).join('')}</ol>
    <span class="master ${state.clockRunning() ? '' : 'paused'}">${icon('siren')} <span>Backups wiped in</span> <b class="js-master">${fmt(state.msLeft())}</b></span>
    <span class="hud-score">Score <b class="js-score">${state.score()}</b></span></header>`;
}
const refreshHud = () => { const s = $('.js-score'); if (s) s.textContent = state.score(); };

// ---------------------------------------------------------------- dialogue (typed out, click to skip)
const WHO = { tom: ['Tom · SOC', 'radio'], dmercer: ['dmercer', 'skull'], ciso: ['Sarah · CISO', 'shield-check'] };
async function dialogue(el, lines) {
  for (const [who, text] of lines) {
    const row = document.createElement('div');
    row.className = `line ${who}`;
    row.innerHTML = `<span class="who">${icon(WHO[who][1])} ${WHO[who][0]}</span><p></p>`;
    el.append(row);
    const p = $('p', row);
    if (who === 'dmercer' && !reduced()) { row.classList.add('glitch'); await wait(350); row.classList.remove('glitch'); }
    let skip = false;
    const onSkip = () => { skip = true; };
    el.addEventListener('click', onSkip, { once: true });
    for (let i = 1; i <= text.length && !skip && !reduced(); i++) { p.textContent = text.slice(0, i); await new Promise((r) => setTimeout(r, 16)); }
    p.textContent = text;
    el.removeEventListener('click', onSkip);
    await wait(350);
  }
}

// ---------------------------------------------------------------- floor plan
const PLAN = {   // room rectangles on an 800 × 440 plan
  wheel: [40, 300, 170, 100], intercept: [40, 170, 170, 110], keypad: [230, 170, 130, 110], breaker: [380, 170, 170, 110],
  overlay: [380, 40, 170, 110], mix: [570, 40, 190, 110], triage: [570, 170, 190, 110], split: [570, 300, 190, 100],
};
const centre = (id) => { const [x, y, w, h] = PLAN[id]; return [x + w / 2, y + h / 2]; };
// A room name on the plan, split over two lines if it would not fit the room's width.
function label(name, x, y, w) {
  if (name.length * 8.4 <= w - 20) return `<text x="${x + 12}" y="${y + 24}" class="pname">${esc(name)}</text>`;
  const cut = name.lastIndexOf(name.includes('-') ? '-' : ' ', Math.ceil(name.length / 2) + 2);
  const [a, b] = [name.slice(0, cut + (name[cut] === '-' ? 1 : 0)), name.slice(cut + 1)];
  return `<text x="${x + 12}" y="${y + 24}" class="pname">${esc(a)}<tspan x="${x + 12}" dy="18">${esc(b)}</tspan></text>`;
}
function planSvg(target) {
  const cur = ROOMS.findIndex((r) => r.id === target);
  return `<svg viewBox="0 0 800 440" class="plan" aria-label="Floor plan">
    <rect x="20" y="20" width="760" height="400" rx="14" class="bldg"/>
    <path d="M125 300 V280 M210 225 H230 M360 225 H380 M465 170 V150 M550 95 H570 M665 150 V170 M665 280 V300" class="doorway"/>
    ${ROOMS.map((r, i) => { const [x, y, w, h] = PLAN[r.id], done = state.isDone(r.id);
      return `<g class="proom ${done ? 'done' : i === cur ? 'next' : 'locked'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>
        ${label(STORY[r.id].place, x, y, w)}<text x="${x + 12}" y="${y + (STORY[r.id].place.length * 8.4 > w - 20 ? 62 : 44)}" class="pnum">Lock ${i + 1}${done ? ' · open' : ''}</text></g>`; }).join('')}
    <path class="route" d=""/><circle class="you" r="10"/></svg>`;
}
async function walk(svg, fromId, toId) {
  const route = $('.route', svg), you = $('.you', svg);
  const a = fromId ? centre(fromId) : [125, 430], b = centre(toId);
  route.setAttribute('d', `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`);
  const steps = reduced() ? 1 : 45;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    you.setAttribute('cx', a[0] + (b[0] - a[0]) * e); you.setAttribute('cy', a[1] + (b[1] - a[1]) * e);
    if (i < steps) await new Promise((r) => requestAnimationFrame(r));
  }
  you.classList.add('arrived');
}

async function travel(id) {
  cleanup?.(); cleanup = null;
  const i = ROOMS.findIndex((r) => r.id === id), from = i > 0 ? ROOMS[i - 1].id : null;
  app.innerHTML = `${hud()}<main class="travel"><section class="map-card"><p class="eyebrow">${icon('target')} Next: Lock ${i + 1} of ${ROOMS.length} · ${esc(STORY[id].place)}</p>
    ${planSvg(id)}</section><section class="radio"><div class="lines"></div><button type="button" class="btn big enter" hidden>${icon('door-open')} Enter ${esc(STORY[id].place)}</button></section></main>`;
  await Promise.all([walk($('.plan', app), from, id), dialogue($('.lines', app), STORY[id].lines)]);
  const b = $('.enter', app);
  if (!b) return;
  b.hidden = false; b.focus();
  b.addEventListener('click', () => { state.room(id).data.entered = true; state.save(); show(); });
}

// ---------------------------------------------------------------- screens
function login() {
  app.innerHTML = `<main class="center"><form class="card login"><p class="eyebrow">Halcyon Logistics · Incident response · 23:00</p><h1>Locked Out</h1>
    <p>A cryptography escape room. Eight locked rooms, one night, one master clock.</p>
    <label>Team name <input name="team" maxlength="40" autocomplete="off" autofocus></label><button class="btn big">Continue</button><p class="err" aria-live="polite"></p></form></main>`;
  $('form', app).addEventListener('submit', (e) => {
    e.preventDefault();
    const t = e.target.team.value.trim();
    if (!t) { $('.err', app).textContent = 'Enter a team name.'; return; }
    state.begin(t); opening();
  });
}

async function opening() {
  app.innerHTML = `<main class="center"><article class="card story"><p class="eyebrow">${icon('siren')} Incident call · 23:00</p>
    <h1 class="title-glitch" data-text="Our backups will be wiped in 45 minutes.">Our backups will be wiped in 45 minutes.</h1>
    <div class="lines"></div>
    <ul class="rules" hidden><li>${icon('door-open')} <span><b>8 rooms</b>, each locked by a cryptography puzzle. What you find in one room opens the next.</span></li>
      <li>${icon('hourglass')} <span>The 45-minute clock starts after the first room. Four rooms also have their own countdown: run out and you retry (−10).</span></li>
      <li>${icon('lightbulb')} <span>Every lock has 3 hints: −5, −15, −30. A wrong answer costs −5.</span></li>
      <li>${icon('flag')} <span>Each lock is worth up to 100. Stopping the wipe adds 100, plus a bonus for time left.</span></li></ul>
    <button type="button" class="btn big go" hidden>${icon('play')} Go to reception</button></article></main>`;
  await dialogue($('.lines', app), OPENING);
  $('.rules', app).hidden = false; $('.go', app).hidden = false;
  $('.go', app).addEventListener('click', () => travel('wheel'));
}

function show() {
  cleanup?.(); cleanup = null;
  const done = ROOMS.find((r) => state.isDone(r.id) && !state.room(r.id).data.celebrated);
  if (done && state.data.finished?.outcome !== 'wiped') return opened(done.id);
  if (state.data.finished) return state.data.finished.outcome === 'disarmed' && !state.data.sawTwist ? twist() : end();
  const id = state.current();
  if (!id) return end();
  if (!state.room(id).data.entered) return travel(id);
  const room = ROOMS.find((r) => r.id === id), i = ROOMS.indexOf(room), rs = state.room(id), st = STORY[id];
  app.innerHTML = `${hud()}<main class="room ${room.id}">
    <section class="room-head"><p class="eyebrow">${icon('door-open')} ${esc(st.place)} · Lock ${i + 1} of ${ROOMS.length}${TIMED.has(id) ? ` · ${icon('hourglass')} timed` : ''} · ${esc(room.concept)}</p>
      <h1>${esc(room.title)}</h1><p class="brief">${esc(st.brief)}</p>
      <div class="steps-box"><h3>${icon('target')} What to do</h3><ol>${st.steps.map((x) => `<li>${x}</li>`).join('')}</ol></div>
      <div class="hintbar"><ol class="hints">${room.hints.slice(0, rs.hints).map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
        ${rs.hints < 3 ? `<button type="button" class="btn-small hint">${icon('lightbulb')} Hint ${rs.hints + 1} of 3 (−${HINT_COST[rs.hints]})</button>` : ''}
        <span class="worth">Worth now: <b>${state.worth(id)}</b></span><button type="button" class="linkish skip">${icon('arrow-right')} Skip this lock (0 points)</button></div></section>
    <section class="room-body"></section></main>`;
  $('.hint', app)?.addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!armed) { armed = true; b.innerHTML = `${icon('lightbulb')} Sure? Click again (−${HINT_COST[state.room(id).hints]})`; setTimeout(() => { armed = false; }, 4000); return; }
    armed = false; state.hint(id);
    const n = state.room(id).hints;
    $('.hints', app).innerHTML = room.hints.slice(0, n).map((h) => `<li>${esc(h)}</li>`).join('');
    if (n >= 3) b.remove(); else b.innerHTML = `${icon('lightbulb')} Hint ${n + 1} of 3 (−${HINT_COST[n]})`;
    $('.worth b', app).textContent = state.worth(id);
  });
  let skipArmed = false;
  $('.skip', app).addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!skipArmed) { skipArmed = true; b.classList.add('armed'); b.innerHTML = `${icon('triangle-alert')} Skip for 0 points and see the answer? Click again`; setTimeout(() => { skipArmed = false; if (b.isConnected) { b.classList.remove('armed'); b.innerHTML = `${icon('arrow-right')} Skip this lock (0 points)`; } }, 5000); return; }
    state.skip(id);
    if (id === 'wheel') state.startClock();
    if (state.current() === null) state.finish('disarmed');
    show();
  });
  const api = {
    data: rs.data, save: () => state.save(), toast,
    wrong() { state.wrong(id); const w = $('.worth b', app); if (w) w.textContent = state.worth(id); refreshHud(); },
    retry(msg) { state.retry(id); state.room(id).data.entered = true; state.save(); toast(msg); show(); },
    remount: () => show(),
    solve(perf = 100) {
      if (state.isDone(id)) return;
      state.solve(id, perf);
      if (id === 'wheel') state.startClock();
      if (state.current() === null) state.finish('disarmed');
      show();
    },
  };
  cleanup = room.mount($('.room-body', app), api) ?? null;
}

// The door slides open: points, the item found, and what the lock taught.
async function opened(id) {
  const room = ROOMS.find((r) => r.id === id), rs = state.room(id), st = STORY[id], last = state.current() === null;
  if (rs.skipped) {
    app.innerHTML = `${hud()}<main class="center"><article class="card opened skipped"><p class="eyebrow">${icon('arrow-right')} Lock ${ROOMS.indexOf(room) + 1} skipped · 0 points</p>
      <h1>${esc(room.title)}</h1><p class="answer"><b>The answer:</b> ${esc(st.answer)}</p>${st.reward ? `<p class="reward">${esc(st.reward)}</p>` : ''}
      <div class="learnbox"><h2>${esc(room.concept)} <small>Security+ ${esc(room.objective)}</small></h2><p>${esc(room.learn.text)}</p>
        <p class="real">${icon('triangle-alert')} <b>In the real world:</b> ${esc(room.learn.real)}</p></div>
      ${id === 'wheel' ? `<p class="clock-start">${icon('siren')} The 45-minute clock is now running.</p>` : ''}
      <button type="button" class="btn big next">${last ? `${icon('flag')} What happened?` : `${icon('arrow-right')} Move on`}</button></article></main>`;
    $('.next', app).addEventListener('click', () => { rs.data.celebrated = true; state.save(); show(); });
    return;
  }
  app.innerHTML = `${hud()}<main class="center"><article class="card opened">
    <div class="doors"><div class="leaf l"></div><div class="leaf r"></div>
      <div class="behind"><div class="burst">${Array.from({ length: 18 }, (_, k) => `<i style="--a:${k * 20}deg;--d:${60 + (k % 3) * 25}px"></i>`).join('')}</div>
        <span class="big-ico">${icon(st.item.icon)}</span><p class="eyebrow">Lock ${ROOMS.indexOf(room) + 1} opened</p><h1>${esc(room.title)}</h1>
        <p class="pts">+<b class="count">0</b> points</p>${st.item ? `<p class="found">${icon('check')} Found: <b>${esc(st.item.name)}</b></p>` : ''}</div></div>
    ${st.reward ? `<p class="reward">${esc(st.reward)}</p>` : ''}
    <div class="learnbox"><h2>${esc(room.concept)} <small>Security+ ${esc(room.objective)}</small></h2><p>${esc(room.learn.text)}</p>
      <p class="real">${icon('triangle-alert')} <b>In the real world:</b> ${esc(room.learn.real)}</p></div>
    ${id === 'wheel' ? `<p class="clock-start">${icon('siren')} The 45-minute clock is now running.</p>` : ''}
    <button type="button" class="btn big next">${last ? `${icon('flag')} Disarm complete: what happened?` : `${icon('arrow-right')} Move on`}</button></article></main>`;
  const c = $('.count', app);
  for (let v = 0; v <= rs.points; v += Math.max(1, Math.ceil(rs.points / 25))) { c.textContent = v; await wait(25); }
  c.textContent = rs.points;
  $('.next', app).addEventListener('click', () => { rs.data.celebrated = true; state.save(); show(); });
}

async function twist() {
  app.innerHTML = `${hud()}<main class="center"><article class="card story"><p class="eyebrow">${icon('radio')} 23:${String(60 - Math.ceil(state.msLeft() / 60000)).padStart(2, '0')}, backup vault</p>
    <h1>The wipe is stopped. But that wasn't all.</h1><div class="lines"></div><button type="button" class="btn big go" hidden>${icon('flag')} See your result</button></article></main>`;
  await dialogue($('.lines', app), TWIST);
  $('.go', app).hidden = false;
  $('.go', app).addEventListener('click', () => { state.data.sawTwist = true; state.save(); end(); });
}

function end() {
  cleanup?.(); cleanup = null;
  const d = state.data, won = d.finished?.outcome === 'disarmed';
  app.innerHTML = `<main class="center"><article class="card endcard ${won ? 'won' : 'lost'}">
    <p class="eyebrow">${esc(d.team)} · incident closed</p><h1>${won ? 'Backups saved. Thief stopped.' : 'Time ran out. The backups were wiped.'}</h1>
    <div class="stats"><div><span>Score</span><b>${state.score()}</b></div><div><span>Locks opened</span><b>${ROOMS.filter((r) => state.isDone(r.id)).length} of ${ROOMS.length}</b></div>
      <div><span>${won ? 'Time left' : 'Time'}</span><b>${won ? fmt(state.msLeft()) : `${MINUTES}:00`}</b></div><div><span>Hints used</span><b>${Object.values(d.rooms).reduce((a, r) => a + r.hints, 0)}</b></div></div>
    ${won ? `<p class="muted">Includes ${d.finished.bonus} for stopping the wipe (100, plus 1 per 10 seconds left).</p>` : ''}
    <ol class="recap">${ROOMS.map((r) => `<li class="${state.isDone(r.id) ? 'done' : ''}">${icon(state.isDone(r.id) ? STORY[r.id].item.icon : 'lock')} <b>${esc(STORY[r.id].place)}</b>: ${esc(r.concept)}<span>${state.room(r.id).skipped ? 'skipped' : state.isDone(r.id) ? `${state.room(r.id).points} pts` : 'not opened'}</span></li>`).join('')}</ol>
    <button type="button" class="btn-small reset">${icon('refresh-cw')} Reset for the next team</button></article></main>`;
  $('.reset', app).addEventListener('click', () => { if (confirm('Clear this team\'s progress?')) { state.reset(); location.reload(); } });
}

// ---------------------------------------------------------------- master clock
setInterval(() => {
  const m = $('.js-master');
  if (m) { m.textContent = fmt(state.msLeft()); m.closest('.master')?.classList.toggle('urgent', state.clockRunning() && state.msLeft() < 5 * 60_000); }
  if (state.clockRunning() && state.msLeft() <= 0) { state.finish('wiped'); end(); }
}, 500);

if (!state.data.team) login();
else if (!state.data.rooms.wheel?.data?.entered && !state.isDone('wheel')) opening();
else show();
