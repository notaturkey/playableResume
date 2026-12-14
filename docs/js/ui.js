import { PROFILE, EDUCATION, PROJECTS, SKILL_GROUPS, JOBS } from './data/resume.js';
import { STAGES, TOTAL_SKILLS } from './data/stages.js';
import { state } from './state.js';
import { audio } from './audio.js';
import { touch } from './input.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const ADVANCE_KEYS = new Set(['Enter', ' ', 'e', 'E', 'x', 'X', 'z', 'Z', 'j', 'J']);

const ICONS = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.06c.53-1 1.83-2.06 3.77-2.06C20.6 8.64 21 11.2 21 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21H9z"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5A11.5 11.5 0 0 0 8.36 22.9c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>',
  email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 5h20v14H2zm2 2v.4l8 5.1 8-5.1V7zm16 2.8-8 5.1-8-5.1V17h16z"/></svg>',
};
const linksHtml = (cls = '') => PROFILE.links.map((l) => `<a class="link ${cls}" href="${l.url}" ${l.id !== 'email' ? 'target="_blank" rel="noopener"' : ''}>${ICONS[l.id] || ''}<span>${esc(l.label)}</span></a>`).join('');

class UI {
  constructor() {
    this.listeners = {};
    this.dialogState = null;
    this.modalStack = [];
  }

  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { (this.listeners[ev] || []).forEach((f) => f(...a)); }

  mount(game) {
    this.game = game;
    this.root = $('#ui');
    this.overlay = $('#overlay');
    this.root.innerHTML = `
      <div class="hud hidden">
        <div class="hud-left">
          <div class="chip stage-chip"><span class="stage-no"></span><span class="stage-name"></span><span class="stage-years"></span></div>
          <div class="hud-row"><span class="label">UPTIME</span><span class="hp"></span></div>
          <div class="hud-row"><span class="label">SKILLS</span><span class="skills-count"></span></div>
        </div>
        <div class="hud-right">
          <button class="hbtn" data-act="skills" title="Skill tree (K)">SKILLS</button>
          <button class="hbtn resume-btn" data-act="resume" title="Read the plain resume (R)">RESUME</button>
          <button class="hbtn icon mute" data-act="mute" title="Mute (M)"></button>
          <button class="hbtn icon" data-act="pause" title="Pause (Esc)">II</button>
        </div>
      </div>
      <div class="boss hidden"><div class="boss-name"></div><div class="boss-bar"><i></i></div><div class="boss-sub"></div></div>
      <div class="toasts"></div>
      <div class="dialog hidden" role="dialog" aria-live="polite">
        <div class="portrait"></div>
        <div class="dbody"><div class="who"></div><div class="dtext"></div></div>
        <div class="dnext">▼</div>
      </div>
      <div class="card hidden"></div>
      <div class="touchpad hidden">
        <div class="tp-left"><button data-k="left">◀</button><button data-k="down">▼</button><button data-k="right">▶</button></div>
        <div class="tp-right"><button data-k="interact" class="tp-e">E</button><button data-k="dash" class="tp-d">DASH</button><button data-k="attack" class="tp-b">SWING</button><button data-k="jump" class="tp-a">JUMP</button></div>
      </div>`;

    this.hud = $('.hud', this.root);
    this.hud.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      audio.init();
      const act = b.dataset.act;
      if (act === 'skills') this.openSkills();
      if (act === 'resume') this.openResume();
      if (act === 'mute') { audio.toggleMute(); this.syncMute(); }
      if (act === 'pause') this.emit('pause');
      b.blur();
    });
    this.syncMute();

    $('.dialog', this.root).addEventListener('pointerdown', (e) => { e.preventDefault(); this.advanceDialog(); });

    // Touch controls
    const tp = $('.touchpad', this.root);
    tp.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.k;
      const on = (e) => { e.preventDefault(); audio.init(); touch[k] = true; b.classList.add('on'); if (k === 'interact' && this.dialogState) this.advanceDialog(); };
      const off = (e) => { e.preventDefault(); touch[k] = false; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    this.isTouch = matchMedia('(pointer: coarse)').matches;
    window.addEventListener('touchstart', () => { if (!this.isTouch) { this.isTouch = true; this.syncTouch(); } }, { passive: true });

    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('resize', () => this.fit());
    game.scale.on('resize', () => this.fit());
    setTimeout(() => this.fit(), 0);
    this.fit();
  }

  fit() {
    const c = this.game.canvas; if (!c) return;
    const r = c.getBoundingClientRect();
    Object.assign(this.root.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, fontSize: `${(r.width / 960) * 16}px` });
  }

  // ───────────── keyboard ─────────────
  onKey(e) {
    if (e.repeat) return;
    if (this.dialogState && ADVANCE_KEYS.has(e.key)) { e.preventDefault(); this.advanceDialog(); return; }
    const top = this.modalStack[this.modalStack.length - 1];
    if (top) {
      if (e.key === 'Escape') { e.preventDefault(); top.close(); }
      else if (top.onKey) top.onKey(e);
      return;
    }
    if (this.cardState && ADVANCE_KEYS.has(e.key)) { this.cardState.done(); return; }
    if (this.screen !== 'game') return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') this.emit('pause');
    if (e.key === 'm' || e.key === 'M') { audio.toggleMute(); this.syncMute(); }
    if (e.key === 'k' || e.key === 'K') this.openSkills();
    if (e.key === 'r' || e.key === 'R') this.openResume();
  }

  get busy() { return !!this.dialogState || this.modalStack.length > 0 || !!this.cardState; }

  setScreen(s) {
    this.screen = s;
    this.hud.classList.toggle('hidden', s !== 'game');
    this.syncTouch();
  }
  syncTouch() { $('.touchpad', this.root).classList.toggle('hidden', !(this.isTouch && this.screen === 'game')); }
  syncMute() { $('.mute', this.root).textContent = audio.muted ? '♪̸' : '♪'; $('.mute', this.root).classList.toggle('off', audio.muted); }
  setInteract(on) { $('.tp-e', this.root).classList.toggle('ready', !!on); }

  // ───────────── HUD ─────────────
  setStage(stage, i) {
    $('.stage-no', this.root).textContent = `${i + 1}/${STAGES.length}`;
    $('.stage-name', this.root).textContent = stage.name;
    $('.stage-years', this.root).textContent = stage.years;
    this.root.style.setProperty('--accent', stage.color);
    this.overlay.style.setProperty('--accent', stage.color);
  }
  setHP(hp, max) {
    $('.hp', this.root).innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < hp ? 'on' : ''}"></i>`).join('');
  }
  setSkills() { $('.skills-count', this.root).textContent = `${state.collected.length}/${TOTAL_SKILLS}`; }

  toast(item, color, kind = 'SKILL') {
    const t = el(`<div class="toast" style="--c:${color}"><div class="tk">${esc(kind)} ACQUIRED</div><div class="tn">${esc(item.name)}</div>${item.desc ? `<div class="td">${esc(item.desc)}</div>` : ''}</div>`);
    const box = $('.toasts', this.root);
    box.appendChild(t);
    while (box.children.length > 3) box.firstElementChild.remove();
    setTimeout(() => t.classList.add('out'), 3600);
    setTimeout(() => t.remove(), 4100);
  }

  // ───────────── dialog ─────────────
  dialog(lines) {
    return new Promise((resolve) => {
      const d = $('.dialog', this.root);
      d.classList.remove('hidden');
      this.dialogState = { lines, i: -1, resolve, typing: false, timer: null };
      this.advanceDialog();
    });
  }
  advanceDialog() {
    const s = this.dialogState; if (!s) return;
    const d = $('.dialog', this.root);
    const textEl = $('.dtext', d);
    if (s.typing) { clearInterval(s.timer); s.typing = false; textEl.textContent = s.full; d.classList.add('ready'); return; }
    s.i++;
    if (s.i >= s.lines.length) {
      d.classList.add('hidden');
      this.dialogState = null;
      audio.sfx('close');
      s.resolve();
      return;
    }
    const line = s.lines[s.i];
    $('.who', d).textContent = line.who || '';
    $('.who', d).classList.toggle('hidden', !line.who);
    const p = $('.portrait', d);
    p.className = 'portrait' + (line.sprite ? ` ${line.sprite}` : ' none');
    d.classList.remove('ready');
    s.full = line.text; s.typing = true;
    let n = 0;
    textEl.textContent = '';
    s.timer = setInterval(() => {
      n += 1;
      textEl.textContent = s.full.slice(0, n);
      if (n % 3 === 0) audio.sfx('blip');
      if (n >= s.full.length) { clearInterval(s.timer); s.typing = false; d.classList.add('ready'); }
    }, 22);
  }

  // ───────────── stage card ─────────────
  stageCard(stage, i) {
    return new Promise((resolve) => {
      const c = $('.card', this.root);
      c.innerHTML = `<div class="ck">STAGE ${i + 1}</div><div class="cn">${esc(stage.name)}</div><div class="cp">${esc(stage.place)}</div><div class="cr">${esc(stage.role)} · ${esc(stage.years)}</div><div class="co">${esc(stage.objective)}</div>`;
      c.classList.remove('hidden', 'out');
      const done = () => { if (!this.cardState) return; this.cardState = null; clearTimeout(tm); c.classList.add('out'); setTimeout(() => c.classList.add('hidden'), 400); resolve(); };
      const tm = setTimeout(done, 3200);
      this.cardState = { done };
      c.onclick = done;
    });
  }

  // ───────────── boss bar ─────────────
  bossShow(name, sub) { const b = $('.boss', this.root); $('.boss-name', b).textContent = name; $('.boss-sub', b).textContent = sub || ''; b.classList.remove('hidden'); this.bossSet(1); }
  bossSet(ratio, sub) { $('.boss-bar i', this.root).style.width = `${Math.max(0, ratio) * 100}%`; if (sub != null) $('.boss-sub', this.root).textContent = sub; }
  bossHide() { $('.boss', this.root).classList.add('hidden'); }

  // ───────────── modals ─────────────
  modal(html, { cls = '', onClose, onKey, closable = true } = {}) {
    const m = el(`<div class="modal ${cls}"><div class="panel" role="dialog" aria-modal="true">${closable ? '<button class="x" aria-label="Close">✕</button>' : ''}${html}</div></div>`);
    this.overlay.appendChild(m);
    requestAnimationFrame(() => m.classList.add('in'));
    const entry = {
      el: m,
      onKey,
      close: () => {
        if (!closable) return;
        entry.forceClose();
      },
      forceClose: () => {
        const i = this.modalStack.indexOf(entry); if (i < 0) return;
        this.modalStack.splice(i, 1);
        m.classList.remove('in'); setTimeout(() => m.remove(), 200);
        audio.sfx('close');
        if (onClose) onClose();
        this.emit('modal', this.modalStack.length > 0);
      },
    };
    if (closable) {
      $('.x', m).addEventListener('click', () => entry.close());
      m.addEventListener('pointerdown', (e) => { if (e.target === m) entry.close(); });
    }
    this.modalStack.push(entry);
    audio.sfx('open');
    this.emit('modal', true);
    const first = m.querySelector('[autofocus], .btn');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    return entry;
  }

  terminal(entry, color) {
    return new Promise((resolve) => {
      const m = this.modal(`
        <div class="term" style="--c:${color}">
          <div class="term-bar"><i></i><i></i><i></i><span>${esc(entry.title)}</span></div>
          <div class="term-body"><div class="term-lead"></div><div class="term-text"></div><div class="term-cursor">█</div></div>
        </div>
        <div class="hint">E / Esc to close</div>`, { cls: 'm-term', onClose: resolve, onKey: (e) => { if (e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.close(); } } });
      const lead = $('.term-lead', m.el), text = $('.term-text', m.el);
      let n = 0; const full = entry.lead + ' ' + entry.text;
      const tick = () => {
        if (!m.el.isConnected) return;
        n = Math.min(full.length, n + 4);
        lead.textContent = full.slice(0, Math.min(n, entry.lead.length));
        text.textContent = n > entry.lead.length ? full.slice(entry.lead.length + 1, n) : '';
        if (n < full.length) requestAnimationFrame(tick);
      };
      tick();
    });
  }

  oscope(project) {
    return new Promise((resolve) => {
      const m = this.modal(`
        <div class="osc-wrap"><canvas class="osc" width="64" height="24"></canvas></div>
        <h2>${esc(project.name)}</h2>
        <p>${esc(project.text)}</p>
        <p><a class="btn" href="${project.link.url}" target="_blank" rel="noopener">${esc(project.link.label)} ↗</a></p>
        <div class="hint">The panel above is listening to this page’s soundtrack.</div>`, { cls: 'm-osc', onClose: resolve });
      const cv = $('.osc', m.el), ctx = cv.getContext('2d');
      const buf = new Uint8Array(256);
      const draw = (t) => {
        if (!m.el.isConnected) return;
        ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, 64, 24);
        const live = audio.waveform(buf);
        for (let x = 0; x < 64; x++) {
          const v = live ? (buf[x * 4] - 128) / 128 : Math.sin(x / 5 + t / 200) * 0.5 + Math.sin(x / 2.3 + t / 90) * 0.2;
          const y = Math.round(12 + v * 18);
          for (let yy = 0; yy < 24; yy++) {
            const d = Math.abs(yy - y);
            ctx.fillStyle = d === 0 ? '#ff4dd2' : d === 1 ? 'rgba(157,77,255,0.7)' : 'rgba(40,30,70,0.5)';
            ctx.fillRect(x, yy, 1, 1);
          }
        }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });
  }

  stageClear({ stage, index, found, total, read, reads, kills, unlock }) {
    return new Promise((resolve) => {
      const chips = stage.skills.map((s) => `<span class="sk ${state.has(s.id) ? 'got' : ''}" title="${esc(s.desc || '')}">${esc(s.name)}</span>`).join('');
      const m = this.modal(`
        <div class="clear">
          <div class="ck">STAGE ${index + 1} CLEAR</div>
          <h2>${esc(stage.name)} <small>${esc(stage.years)}</small></h2>
          <div class="stats">
            <div><b>${found}/${total}</b><span>${esc(stage.skillLabel)}</span></div>
            <div><b>${read}/${reads}</b><span>Logs read</span></div>
            <div><b>${kills}</b><span>Bugs fixed</span></div>
          </div>
          <div class="chips">${chips}</div>
          ${unlock ? `<div class="unlock"><div class="uk">ABILITY UNLOCKED</div><div class="un">${esc(unlock.name)}</div><div class="ut">${esc(unlock.text)}</div></div>` : ''}
          <button class="btn primary" autofocus>CONTINUE ▶</button>
        </div>`, { cls: 'm-clear', closable: false, onKey: (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); go(); } } });
      const go = () => { m.forceClose(); resolve(); };
      $('.btn', m.el).addEventListener('click', go);
    });
  }

  openSkills() {
    if (this.modalStack.some((m) => m.el.classList.contains('m-skills'))) return;
    const sections = STAGES.map((st, i) => {
      const got = st.skills.filter((s) => state.has(s.id)).length;
      const chips = st.skills.map((s) => `<span class="sk ${state.has(s.id) ? 'got' : ''}" tabindex="0"><b>${esc(s.name)}</b>${s.desc ? `<em>${esc(s.desc)}</em>` : ''}</span>`).join('');
      return `<section style="--c:${st.color}"><h3><span>${i + 1}</span>${esc(st.name)} <small>${esc(st.role)} · ${esc(st.years)}</small><em class="count">${got}/${st.skills.length}</em></h3><div class="chips">${chips}</div></section>`;
    }).join('');
    this.modal(`<h2>SKILL TREE <small>${state.collected.length}/${TOTAL_SKILLS} collected</small></h2><p class="muted">Collect skills in-game to light them up. Hover or tap a skill for details.</p>${sections}`, { cls: 'm-skills wide' });
  }

  resumeHtml() {
    const jobs = JOBS.map((j) => `
      <article><header><h4>${esc(j.company)}</h4><div class="role">${esc(j.role)} <span>${esc(j.dates)}</span></div></header>
      <ul>${j.bullets.map((b) => `<li><b>${esc(b.lead)}</b> ${esc(b.text)}</li>`).join('')}</ul></article>`).join('');
    const skills = SKILL_GROUPS.map((g) => `<div class="sg"><h5>${esc(g.name)}</h5><ul>${g.items.map((s) => `<li><b>${esc(s.name)}</b> — ${esc(s.desc)}</li>`).join('')}</ul></div>`).join('');
    const proj = PROJECTS.map((p) => `<article><h4>${esc(p.name)}</h4><p>${esc(p.text)} <a href="${p.link.url}" target="_blank" rel="noopener">${esc(p.link.label)}</a></p></article>`).join('');
    return `
      <div class="resume" id="resume-doc">
        <header class="rh"><div><h1>${esc(PROFILE.name)}</h1><div class="rt">${esc(PROFILE.title)}</div></div><div class="rl">${linksHtml('dark')}</div></header>
        <section><h3>Work Experience</h3>${jobs}</section>
        <section><h3>Skill Set</h3><div class="sgrid">${skills}</div></section>
        <section><h3>Education</h3><article><header><h4>${esc(EDUCATION.school)}</h4><div class="role">${esc(EDUCATION.degree)} — ${esc(EDUCATION.minor)} <span>${esc(EDUCATION.date)} · GPA ${esc(EDUCATION.gpa)}</span></div></header>
          <p class="courses">${EDUCATION.courses.map(esc).join(' · ')}</p></article></section>
        <section><h3>Personal Projects</h3>${proj}</section>
      </div>`;
  }

  openResume() {
    if (this.modalStack.some((m) => m.el.classList.contains('m-resume'))) return;
    const m = this.modal(`<div class="rbar"><button class="btn small print">Print / Save PDF</button></div>${this.resumeHtml()}`, { cls: 'm-resume wide' });
    $('.print', m.el).addEventListener('click', () => window.print());
  }

  pauseMenu(h) {
    const m = this.modal(`
      <h2>PAUSED</h2>
      <div class="menu">
        <button class="btn primary" data-a="resume">▶ Resume game</button>
        <button class="btn" data-a="skills">Skill tree</button>
        <button class="btn" data-a="cv">Read the resume</button>
        <button class="btn" data-a="restart">Restart stage</button>
        <button class="btn" data-a="select">Stage select</button>
        <button class="btn" data-a="mute">${audio.muted ? 'Sound: OFF' : 'Sound: ON'}</button>
        <button class="btn" data-a="title">Quit to title</button>
      </div>
      <div class="controls">${this.controlsHtml()}</div>`, { cls: 'm-pause', onClose: h.onClose });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'resume') m.close();
      if (a === 'skills') this.openSkills();
      if (a === 'cv') this.openResume();
      if (a === 'mute') { audio.toggleMute(); this.syncMute(); b.textContent = audio.muted ? 'Sound: OFF' : 'Sound: ON'; }
      if (a === 'restart') { m.forceClose(); h.restart(); }
      if (a === 'select') this.stageSelect((i) => { this.closeAll(); h.select(i); });
      if (a === 'title') { this.closeAll(); h.title(); }
    });
    return m;
  }

  stageSelect(onPick) {
    const items = STAGES.map((s, i) => `<button class="btn stage-btn" data-i="${i}" style="--c:${s.color}"><span class="n">${i + 1}</span><span class="t"><b>${esc(s.name)}</b><small>${esc(s.role)} · ${esc(s.years)}</small></span>${state.cleared.includes(s.id) ? '<span class="ok">✓</span>' : ''}</button>`).join('');
    const m = this.modal(`<h2>STAGE SELECT</h2><p class="muted">Every stage is open. Your career, your order.</p><div class="menu stages">${items}</div>`, { cls: 'm-select' });
    m.el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { m.forceClose(); onPick(+b.dataset.i); } });
  }

  closeAll() { [...this.modalStack].reverse().forEach((m) => m.forceClose()); }

  controlsHtml() {
    return `<div class="kb"><span><kbd>←</kbd><kbd>→</kbd> move</span><span><kbd>Space</kbd> jump</span><span><kbd>X</kbd> swing</span><span><kbd>Shift</kbd> dash</span><span><kbd>E</kbd> read / talk</span><span><kbd>Esc</kbd> pause</span></div>`;
  }

  title(h) {
    this.setScreen('title');
    const cont = state.cleared.length > 0 && state.cleared.length < STAGES.length;
    const m = this.modal(`
      <div class="title">
        <div class="kicker">A PLAYABLE RESUME</div>
        <h1>THOMAS<br>McDONALD</h1>
        <div class="sub">${esc(PROFILE.title)}</div>
        <div class="menu">
          <button class="btn primary" data-a="start" autofocus>▶ ${cont ? 'CONTINUE' : 'PRESS START'}</button>
          ${cont ? '<button class="btn" data-a="new">NEW RUN</button>' : ''}
          <button class="btn" data-a="select">STAGE SELECT</button>
          <button class="btn ghost" data-a="cv">📄 Just show me the resume</button>
        </div>
        <div class="controls">${this.controlsHtml()}</div>
        <div class="links">${linksHtml()}</div>
      </div>`, { cls: 'm-title', closable: false });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      audio.init();
      const a = b.dataset.a;
      if (a === 'start') { m.forceClose(); h.start(cont); }
      if (a === 'new') { m.forceClose(); h.start(false); }
      if (a === 'select') this.stageSelect((i) => { m.forceClose(); h.select(i); });
      if (a === 'cv') this.openResume();
    });
    return m;
  }

  ending(h) {
    this.setScreen('end');
    const mins = Math.floor(state.playMs / 60000), secs = Math.floor((state.playMs % 60000) / 1000);
    const m = this.modal(`
      <div class="ending">
        <div class="kicker">INCIDENT RESOLVED · CAREER: IN PROGRESS</div>
        <h1>THANKS FOR PLAYING</h1>
        <p class="lead">${esc(PROFILE.name)} — ${esc(PROFILE.title)}. From a CS degree in Colorado Springs, to Artemis pipelines at Kennedy Space Center, to leading DevOps at Gluwa.</p>
        <div class="stats">
          <div><b>${state.uptime()}%</b><span>Uptime</span></div>
          <div><b>${state.collected.length}/${TOTAL_SKILLS}</b><span>Skills</span></div>
          <div><b>${state.kills}</b><span>Bugs fixed</span></div>
          <div><b>${mins}:${String(secs).padStart(2, '0')}</b><span>Play time</span></div>
        </div>
        <p class="cta">Hiring for DevOps, SRE or platform engineering? Let’s talk.</p>
        <div class="links big">${linksHtml()}</div>
        <div class="menu row">
          <button class="btn primary" data-a="cv">📄 Full resume</button>
          <button class="btn" data-a="skills">Skill tree</button>
          <button class="btn" data-a="again">Play again</button>
        </div>
      </div>`, { cls: 'm-end', closable: false });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'cv') this.openResume();
      if (b.dataset.a === 'skills') this.openSkills();
      if (b.dataset.a === 'again') { m.forceClose(); h.again(); }
    });
  }
}

export const ui = new UI();
