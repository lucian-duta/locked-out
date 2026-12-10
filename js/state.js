// Progress through the eight locks, saved after every change so a refresh carries on.
// Each room is worth up to 100: its performance (100 for answer rooms), minus hints (5/15/30), wrong answers (5 each, at
// most 30) and timed-out retries (10 each), never below 10. Disarming adds 100 plus 1 point per 10 seconds left.
export const MINUTES = 45;
export const HINT_COST = [5, 15, 30];
const KEY = 'locked-out-v3';

const blank = () => ({ team: null, clockStart: null, rooms: {}, finished: null });

export function createState(order, storage = globalThis.localStorage, now = () => Date.now()) {
  let d;
  try { d = { ...blank(), ...JSON.parse(storage.getItem(KEY)) }; } catch { d = blank(); }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode */ } };
  const room = (id) => (d.rooms[id] ??= { hints: 0, wrong: 0, retries: 0, data: {}, points: null });

  const s = {
    get data() { return d; },
    save,
    begin(team) { d = { ...blank(), team: String(team).trim().slice(0, 40) || 'Incident team' }; save(); },
    // The 45 minutes start after the training lock (room 1).
    startClock() { if (d.clockStart === null) { d.clockStart = now(); save(); } },
    clockRunning: () => d.clockStart !== null && !d.finished,
    msLeft: () => (d.clockStart === null ? MINUTES * 60_000 : Math.max(0, d.clockStart + MINUTES * 60_000 - (d.finished?.at ?? now()))),

    room,
    isDone: (id) => d.rooms[id]?.points != null,
    current: () => order.find((id) => !s.isDone(id)) ?? null,
    worth(id, perf = 100) {
      const r = room(id);
      const lost = HINT_COST.slice(0, r.hints).reduce((a, b) => a + b, 0) + Math.min(30, r.wrong * 5) + r.retries * 10;
      return Math.max(10, Math.round(perf) - lost);
    },
    hint(id) { const r = room(id); if (r.hints < 3 && r.points == null) { r.hints++; save(); } return r.hints; },
    wrong(id) { room(id).wrong++; save(); },
    retry(id) { const r = room(id); r.retries++; r.data = {}; save(); },
    // Skipping a lock scores 0 for it, but the story carries on.
    skip(id) { const r = room(id); if (r.points == null) { r.points = 0; r.skipped = true; save(); } },
    solve(id, perf = 100) { const r = room(id); if (r.points == null) { r.points = s.worth(id, perf); r.perf = Math.round(perf); save(); } return r.points; },

    score: () => Object.values(d.rooms).reduce((a, r) => a + (r.points ?? 0), 0) + (d.finished?.bonus ?? 0),
    finish(outcome) {
      if (d.finished) return;
      const at = now(), left = d.clockStart === null ? 0 : Math.max(0, d.clockStart + MINUTES * 60_000 - at);
      d.finished = { outcome, at, bonus: outcome === 'disarmed' ? 100 + Math.floor(left / 10_000) : 0 };
      save();
    },
    reset() { d = blank(); try { storage.removeItem(KEY); } catch { /* ignore */ } },
  };
  return s;
}
