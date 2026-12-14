// Persistent run state (progress survives reloads).
const KEY = 'tm-resume-v2';

function fresh() {
  return { collected: [], read: [], deaths: 0, hits: 0, kills: 0, cleared: [], playMs: 0 };
}

export const state = {
  ...fresh(),
  load() {
    try { Object.assign(this, fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { Object.assign(this, fresh()); }
  },
  save() {
    const { collected, read, deaths, hits, kills, cleared, playMs } = this;
    try { localStorage.setItem(KEY, JSON.stringify({ collected, read, deaths, hits, kills, cleared, playMs })); } catch { /* private mode */ }
  },
  reset() { Object.assign(this, fresh()); this.save(); },
  has(id) { return this.collected.includes(id); },
  collect(id) { if (!this.has(id)) { this.collected.push(id); this.save(); return true; } return false; },
  markRead(id) { if (!this.read.includes(id)) { this.read.push(id); this.save(); } },
  clear(stageId) { if (!this.cleared.includes(stageId)) { this.cleared.push(stageId); this.save(); } },
  get started() { return this.collected.length > 0 || this.cleared.length > 0; },
  uptime() {
    const u = 100 - this.hits * 0.01 - this.deaths * 0.1;
    return Math.max(95, u).toFixed(2);
  },
};
state.load();

// Debug flags from the URL, e.g. ?stage=4&boss=1&debug=1
const q = new URLSearchParams(location.search);
export const DEBUG = {
  stage: q.has('stage') ? Math.max(1, parseInt(q.get('stage'), 10)) - 1 : null,
  col: q.has('x') ? parseInt(q.get('x'), 10) : null,
  boss: q.has('boss'),
  physics: q.get('debug') === '1',
  god: q.has('god'),
  end: q.has('end'),
  shot: q.has('shot'),
  resume: q.has('resume'),
};
