import { STAGES, TILE, abilitiesFor } from '../data/stages.js';
import { PROJECTS } from '../data/resume.js';
import { state, DEBUG } from '../state.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { Controls } from '../input.js';
import { FX } from '../gfx/fx.js';
import { THEMES } from '../gfx/textures.js';
import { createBackdrop } from '../gfx/backdrops.js';
import { Player } from '../entities/Player.js';
import { Bug, Glitch, Turret, BUG_NAMES } from '../entities/enemies.js';
import { BuildBoss, ScanBoss } from '../entities/bosses.js';

const SOLID = '#<>';
const NEUTRAL = { held: {}, pressed: {}, released: {}, dir: 0 };
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'interact'];
ACTIONS.forEach((a) => { NEUTRAL.held[a] = false; NEUTRAL.pressed[a] = false; NEUTRAL.released[a] = false; });

const rectHit = (a, b) => a.x < b.x + b.width && a.x + a.w > b.x && a.y < b.y + b.height && a.y + a.h > b.y;
const circleHit = (c, b) => {
  const nx = Phaser.Math.Clamp(c.cx, b.x, b.x + b.width), ny = Phaser.Math.Clamp(c.cy, b.y, b.y + b.height);
  return (c.cx - nx) ** 2 + (c.cy - ny) ** 2 < c.r * c.r;
};

export class StageScene extends Phaser.Scene {
  constructor() { super('stage'); }

  init(data) {
    this.index = data.index ?? 0;
    this.spawnCol = data.col ?? null;
    this.debugBoss = !!data.boss;
  }

  create() {
    const st = (this.st = STAGES[this.index]);
    this.theme = st.theme;
    this.stageColorInt = Phaser.Display.Color.HexStringToColor(st.color).color;
    this.abilities = abilitiesFor(this.index);
    this.controls = new Controls(this);
    this.fx = new FX(this);
    // Phaser reuses this scene object across restarts, so every per-stage field
    // must be reset here or it leaks (destroyed objects, stuck flags) into the next stage.
    this.inputLockT = 0;
    this.cutscene = false;
    this.completing = false;
    this.stopping = false;
    this.stopToken = (this.stopToken || 0) + 1;
    this.prompt = null;
    this.oscopeLeds = null; this.oscopePos = null; this.oscopeBuf = null;
    this.rocket = null;
    this.exitPos = null; this.exitZone = null; this.exitFx = null;
    this.arenaX = null; this.arena = null; this.bossCollider = null;
    this.talking = false;
    this.kills = 0;
    this.bossStarted = false;
    this.boss = null;
    this.interactables = [];
    this.movers = [];
    this.conveyors = [];
    this.signs = [];
    this.npcs = [];
    this.pickupObjs = [];
    this.drones = [];
    this.bolts = [];

    this.enemies = this.add.group();
    this.bullets = this.add.group();
    this.hazards = this.add.group();
    this.solids = this.add.group();
    this.oneways = this.add.group();
    this.spikes = this.add.group();
    this.pickups = this.add.group();
    this.heartGroup = this.add.group();
    this.cpGroup = this.add.group();

    ui.setScreen('game');
    ui.setStage(st, this.index);
    ui.setSkills();

    this.buildLevel();
    this.backdrop = createBackdrop(this, st.theme);
    this.ambient();

    // player
    const spawn = this.spawnCol != null ? { x: this.spawnCol * TILE + 16, y: this.floorY - 60 } : this.spawnPoint;
    if (this.debugBoss && this.arenaX) { spawn.x = this.arenaX - 96; spawn.y = this.floorY - 60; }
    this.player = new Player(this, spawn.x, spawn.y, this.abilities);
    this.checkpoint = { ...spawn };
    ui.setHP(this.player.hp, this.player.maxHp);
    if (this.abilities.drones) this.spawnDrones();

    this.setupColliders();

    // camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.W, this.H);
    cam.startFollow(this.player.zone, true, 0.12, 0.12);
    cam.setRoundPixels(true);
    cam.fadeIn(400, 5, 6, 13);
    if (this.game.renderer.type === Phaser.WEBGL && cam.postFX) cam.postFX.addVignette(0.5, 0.5, 0.92, 0.28);

    this.physics.world.setBounds(0, -200, this.W, this.H + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    audio.music(st.theme);

    this.events.once('shutdown', () => { this.boss?.destroy?.(); ui.bossHide(); });

    if (!DEBUG.shot) this.intro();
  }

  async intro() {
    await ui.stageCard(this.st, this.index);
    if (this.st.intro && !state.cleared.includes(this.st.id)) await ui.dialog(this.st.intro);
  }

  // ───────────────────────────── level construction ─────────────────────────────
  buildLevel() {
    const map = this.st.map;
    this.map = map;
    this.rows = map.length;
    this.cols = Math.max(...map.map((r) => r.length));
    this.W = this.cols * TILE;
    this.H = this.rows * TILE;
    this.floorY = (this.rows - 3) * TILE;
    const at = (r, c) => (map[r] && map[r][c]) || ' ';
    const solid = (r, c) => SOLID.includes(at(r, c));
    const T = TILE;
    let si = 0, ti = 0, ni = 0, ii = 0;
    const counters = { b: 0 };
    const names = BUG_NAMES[this.theme];

    // tiles (visual)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = at(r, c);
        const x = c * T, y = r * T;
        if (ch === '#') {
          const top = !solid(r - 1, c);
          this.add.image(x, y, `tile_${this.theme}_${top ? 'top' : 'fill'}`).setOrigin(0).setDepth(1);
          if (!solid(r, c - 1) && !top) this.add.rectangle(x, y, 2, T, 0x000000, 0.35).setOrigin(0).setDepth(2);
          if (!solid(r, c + 1) && !top) this.add.rectangle(x + T - 2, y, 2, T, 0x000000, 0.35).setOrigin(0).setDepth(2);
        } else if (ch === '=') {
          this.add.image(x, y, `tile_${this.theme}_plat`).setOrigin(0).setDepth(1);
        } else if (ch === '^') {
          this.add.image(x, y, `spike_${this.theme}`).setOrigin(0).setDepth(3);
          const z = this.add.zone(x + 16, y + 24, 26, 14);
          this.physics.add.existing(z, true);
          this.spikes.add(z);
        }
      }
    }

    // solid bodies: merge horizontal runs, then identical runs vertically
    const runs = [];
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        const ch = at(r, c);
        if (SOLID.includes(ch)) {
          const kind = ch;
          let e = c;
          while (e + 1 < this.cols && at(r, e + 1) === kind) e++;
          runs.push({ r, c0: c, c1: e, kind, h: 1 });
          c = e + 1;
        } else c++;
      }
    }
    const merged = [];
    for (const run of runs) {
      const above = run.kind === '#' && merged.find((m) => m.kind === '#' && m.c0 === run.c0 && m.c1 === run.c1 && m.r + m.h === run.r);
      if (above) above.h++;
      else merged.push(run);
    }
    for (const m of merged) {
      const w = (m.c1 - m.c0 + 1) * T, h = m.h * T;
      const rect = this.add.rectangle(m.c0 * T + w / 2, m.r * T + h / 2, w, h);
      this.physics.add.existing(rect, true);
      rect.conv = m.kind === '>' ? 110 : m.kind === '<' ? -110 : 0;
      this.solids.add(rect);
      if (rect.conv) {
        const ts = this.add.tileSprite(m.c0 * T, m.r * T, w, T, 'conveyor').setOrigin(0).setDepth(1);
        this.conveyors.push({ ts, dir: Math.sign(rect.conv) });
        if (rect.conv < 0) ts.setFlipX(true);
      }
    }

    // one-way platforms
    for (let r = 0; r < this.rows; r++) {
      let c = 0;
      while (c < this.cols) {
        if (at(r, c) === '=') {
          let e = c;
          while (at(r, e + 1) === '=') e++;
          const w = (e - c + 1) * T;
          const z = this.add.zone(c * T + w / 2, r * T + 6, w, 12);
          this.physics.add.existing(z, true);
          z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false;
          this.oneways.add(z);
          c = e + 1;
        } else c++;
      }
    }

    // entities (column-major so sequenced content is assigned left-to-right)
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const ch = at(r, c);
        const x = c * T + T / 2, y = r * T + T / 2, bottom = (r + 1) * T;
        switch (ch) {
          case 'P': this.spawnPoint = { x, y: bottom - 24 }; break;
          case 'b': new Bug(this, x, bottom - 20, names[counters.b++ % names.length]); break;
          case 'f': new Glitch(this, x, y, names[counters.b++ % names.length]); break;
          case 't': new Turret(this, x, bottom - 14, 'Flaky Test'); break;
          case 's': this.makePickup(x, y, this.st.skills[si++]); break;
          case 'T': this.makeTerminal(x, bottom, this.st.terminals[ti++]); break;
          case 'N': this.makeNpc(x, bottom, this.st.npcs[ni++]); break;
          case 'i': this.makeSign(x, bottom, this.st.signs[ii++]); break;
          case 'C': this.makeCheckpoint(x, bottom); break;
          case 'h': this.makeHeart(x, y); break;
          case 'M': this.makeMover(x, y); break;
          case 'O': this.makeOscope(x, bottom); break;
          case 'R': this.makeRocket(x, bottom); break;
          case 'E': this.exitPos = { x, bottom }; break;
          case 'B': this.arenaX = c * T; break;
          default: break;
        }
      }
    }
    if (si !== this.st.skills.length) console.warn(`[stage ${this.st.id}] map has ${si} skill slots for ${this.st.skills.length} skills`);
    if (!this.st.boss && this.exitPos) this.makeExit();
  }

  solidAt(x, y) {
    const r = Math.floor(y / TILE), c = Math.floor(x / TILE);
    const ch = this.map[r] && this.map[r][c];
    return !!ch && (SOLID + '=').includes(ch) || this.movers.some((m) => {
      const b = m.body; return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom + 4;
    });
  }

  glow(x, y, color, scale = 1, alpha = 0.5, depth = 4) {
    return this.add.image(x, y, 'soft').setTint(color).setScale(scale).setAlpha(alpha).setBlendMode('ADD').setDepth(depth);
  }

  makePickup(x, y, item) {
    if (!item) return;
    const course = item.id.startsWith('course-');
    const had = state.has(item.id);
    const g = this.glow(x, y, this.stageColorInt, 0.9, had ? 0.15 : 0.55, 7);
    const s = this.physics.add.image(x, y, course ? 'book' : 'gem').setScale(2).setDepth(8).setTint(course ? 0xffffff : this.stageColorInt);
    if (course) s.setTint(this.stageColorInt, this.stageColorInt, 0xffffff, 0xffffff);
    s.body.setAllowGravity(false);
    s.setAlpha(had ? 0.45 : 1);
    if (!had && this.game.renderer.type === Phaser.WEBGL && s.preFX) s.preFX.addGlow(this.stageColorInt, 2, 0, false, 0.1, 8);
    const label = this.add.text(x, y - 34, item.name, { fontFamily: 'VT323', fontSize: '20px', color: '#ffffff', stroke: '#05060d', strokeThickness: 4, align: 'center', wordWrap: { width: 220 } })
      .setOrigin(0.5, 1).setDepth(25).setAlpha(0);
    this.tweens.add({ targets: [s, g], y: y - 6, duration: 900 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    s.item = item; s.glowImg = g; s.label = label;
    this.pickupObjs.push(s);
    this.pickups.add(s);
  }

  makeTerminal(x, bottom, entry) {
    if (!entry) return;
    const read = state.read.includes(entry.id);
    const img = this.add.image(x, bottom, 'terminal', read ? 1 : 0).setOrigin(0.5, 1).setScale(2).setDepth(5);
    const g = this.glow(x, bottom - 38, read ? 0x4da6ff : 0x4dff9a, 0.9, 0.45, 4);
    this.tweens.add({ targets: g, alpha: 0.2, duration: 800, yoyo: true, repeat: -1 });
    this.interactables.push({
      x, y: bottom - 30, verb: 'READ', obj: img,
      action: async () => {
        state.markRead(entry.id);
        img.setFrame(1); g.setTint(0x4da6ff);
        await ui.terminal(entry, this.st.color);
      },
    });
  }

  makeNpc(x, bottom, npc) {
    if (!npc) return;
    const s = this.add.image(x, bottom + 12, npc.sprite).setOrigin(0.5, 1).setScale(2).setDepth(9).setFlipX(true);
    this.tweens.add({ targets: s, scaleY: 2.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const tag = this.add.text(x, bottom - 70, npc.name, { fontFamily: 'VT323', fontSize: '18px', color: this.st.color, stroke: '#05060d', strokeThickness: 4 }).setOrigin(0.5).setDepth(25);
    const n = { x, y: bottom - 30, npc, talked: false, sprite: s, tag };
    this.npcs.push(n);
    this.interactables.push({ x, y: bottom - 30, verb: 'TALK', obj: s, action: () => this.talk(n) });
  }

  talk(n) {
    n.talked = true;
    return ui.dialog(n.npc.lines.map((text) => ({ who: n.npc.name, sprite: n.npc.sprite, text })));
  }

  makeSign(x, bottom, text) {
    if (!text) return;
    this.add.image(x, bottom, 'sign').setOrigin(0.5, 1).setScale(2).setDepth(5);
    const t = this.add.text(x, bottom - 44, text, {
      fontFamily: 'VT323', fontSize: '20px', color: '#fff6dc', align: 'center', backgroundColor: 'rgba(10,10,24,0.82)', padding: { x: 10, y: 6 },
    }).setOrigin(0.5, 1).setDepth(26).setAlpha(0);
    this.signs.push({ x, t });
  }

  makeCheckpoint(x, bottom) {
    const s = this.physics.add.staticImage(x, bottom - 32, 'checkpoint', 0).setScale(2).setDepth(5);
    s.body.setSize(40, 64, true);
    s.cp = { x, y: bottom - 30, on: false };
    this.cpGroup.add(s);
  }

  makeHeart(x, y) {
    const h = this.physics.add.image(x, y, 'heart').setScale(2).setDepth(8);
    h.body.setAllowGravity(false);
    this.glow(x, y, 0xff4d6d, 0.6, 0.35, 7);
    this.tweens.add({ targets: h, scale: 2.3, duration: 500, yoyo: true, repeat: -1 });
    this.heartGroup.add(h);
  }

  makeMover(x, y) {
    const m = this.physics.add.image(x, y - 8, 'mplat').setDepth(6);
    m.body.setAllowGravity(false).setImmovable(true);
    m.body.checkCollision.down = false; m.body.checkCollision.left = false; m.body.checkCollision.right = false;
    m.home = x; m.range = 3 * TILE; m.speed = 70;
    m.body.velocity.x = m.speed;
    this.movers.push(m);
  }

  makeOscope(x, bottom) {
    const frame = this.add.image(x, bottom, 'oscope').setOrigin(0.5, 1).setDepth(5);
    this.oscopeLeds = this.add.graphics().setDepth(6);
    this.oscopePos = { x: frame.x - 50 + 2, y: bottom - 92 + 2 };
    this.oscopeBuf = new Uint8Array(256);
    this.glow(x, bottom - 60, 0xff4dd2, 2.2, 0.25, 4);
    this.add.text(x, bottom - 100, 'OhSillyScope', { fontFamily: 'VT323', fontSize: '20px', color: '#ff9fe8', stroke: '#05060d', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(25);
    this.interactables.push({ x, y: bottom - 40, verb: 'LOOK', action: () => ui.oscope(PROJECTS[0]) });
  }

  drawOscope(t) {
    const g = this.oscopeLeds; if (!g) return;
    const live = audio.waveform(this.oscopeBuf);
    g.clear();
    const { x, y } = this.oscopePos;
    for (let c = 0; c < 16; c++) {
      const v = live ? (this.oscopeBuf[c * 12] - 128) / 128 : Math.sin(c / 2.4 + t / 260) * 0.6 + Math.sin(c / 1.1 + t / 120) * 0.25;
      const row = Phaser.Math.Clamp(Math.round(4.5 + v * 9), 0, 9);
      for (let r = 0; r < 10; r++) {
        const d = Math.abs(r - row);
        g.fillStyle(d === 0 ? 0xff4dd2 : d === 1 ? 0x9d4dff : 0x2a1f4a, d === 0 ? 1 : d === 1 ? 0.8 : 0.6);
        g.fillRect(x + c * 6, y + r * 6, 5, 5);
      }
    }
  }

  makeRocket(x, bottom) {
    this.add.image(x + 6, bottom, 'pad').setOrigin(0.5, 1).setDepth(3);
    this.add.image(x - 54, bottom - 8, 'gantry').setOrigin(0.5, 1).setScale(2).setDepth(3);
    this.rocket = this.add.image(x + 6, bottom - 8, 'rocket').setOrigin(0.5, 1).setScale(2).setDepth(4);
    this.glow(x + 6, bottom - 120, 0xffd08a, 3, 0.18, 2);
  }

  makeExit() {
    const { x, bottom } = this.exitPos;
    const isConsole = this.st.id === 'nasa';
    const img = this.add.image(x, bottom, isConsole ? 'console' : 'gate').setOrigin(0.5, 1).setScale(isConsole ? 2 : 1.5).setDepth(5);
    if (!isConsole) img.setTint(this.stageColorInt, this.stageColorInt, 0xffffff, 0xffffff);
    const g = this.glow(x, bottom - 60, this.stageColorInt, 2.2, 0.55, 4);
    this.tweens.add({ targets: g, alpha: 0.25, scale: 1.8, duration: 900, yoyo: true, repeat: -1 });
    this.add.text(x, bottom - (isConsole ? 76 : 132), this.st.exitLabel, { fontFamily: '"Press Start 2P"', fontSize: '10px', color: this.st.color, stroke: '#05060d', strokeThickness: 4 }).setOrigin(0.5).setDepth(25);
    const e = this.add.particles(x, bottom - 10, 'px', {
      x: { min: -26, max: 26 }, speedY: { min: -90, max: -30 }, lifespan: 1200, frequency: 70, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: this.stageColorInt, blendMode: 'ADD',
    }).setDepth(6);
    this.exitZone = this.add.zone(x, bottom - 50, 40, 100);
    this.physics.add.existing(this.exitZone, true);
    this.exitFx = [img, g, e];
    return img;
  }

  // ───────────────────────────── physics wiring ─────────────────────────────
  setupColliders() {
    const p = this.player;
    const pz = p.zone;
    this.physics.add.collider(pz, this.solids, (_, rect) => { if (rect.conv && p.body.blocked.down && p.body.bottom <= rect.body.top + 2) p.conveyor = rect.conv; });
    const oneWayOk = (_, plat) => !(p.dropT > 0 && plat === p.dropPlat) && p.body.velocity.y >= 0 && p.body.bottom <= plat.body.top + 14;
    const onPlat = (plat) => { p.onOneWay = true; p.oneWayT = 0.12; p.oneWayPlat = plat; };
    this.physics.add.collider(pz, this.oneways, (_, plat) => onPlat(plat), oneWayOk);
    this.physics.add.collider(pz, this.movers, (_, plat) => { onPlat(plat); p.onMover = true; }, oneWayOk);

    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.enemies, this.oneways, null, (e, plat) => e.body.velocity.y >= 0 && e.body.bottom <= plat.body.top + 14);
    this.physics.add.collider(this.enemies, this.movers, null, (e, plat) => e.body.velocity.y >= 0 && e.body.bottom <= plat.body.top + 14);
    this.physics.add.collider(this.bullets, this.solids, (b) => { this.fx.burst(b.x, b.y, 0xff2e63, 4, 120); b.destroy(); });
    this.physics.add.collider(this.hazards, this.solids, (h) => { if (h.breakOnLand) this.breakHazard(h); });

    this.physics.add.overlap(pz, this.enemies, (_, e) => { if (!e.dead && p.alive) p.hurt(e.x); });
    this.physics.add.overlap(pz, this.bullets, (_, b) => { if (p.hurt(b.x)) b.destroy(); });
    this.physics.add.overlap(pz, this.hazards, (_, h) => { p.hurt(h.x); });
    this.physics.add.overlap(pz, this.spikes, (_, s) => {
      if (p.hurt(s.x) && p.alive) { p.body.velocity.y = -460; }
    });
    this.physics.add.overlap(pz, this.pickups, (_, s) => this.collect(s));
    this.physics.add.overlap(pz, this.heartGroup, (_, h) => {
      if (p.hp >= p.maxHp) return;
      p.hp = Math.min(p.maxHp, p.hp + 2);
      this.onPlayerHP();
      audio.sfx('heart');
      this.fx.sparkle(h.x, h.y, 0xff4d6d);
      this.floatText(h.x, h.y - 20, '+UPTIME', '#ff9fb4');
      h.destroy();
    });
    this.physics.add.overlap(pz, this.cpGroup, (_, c) => {
      if (c.cp.on) return;
      c.cp.on = true;
      c.setFrame(1);
      this.checkpoint = { x: c.cp.x, y: c.cp.y };
      audio.sfx('checkpoint');
      this.fx.sparkle(c.x, c.y - 24, 0x4dffc3);
      this.floatText(c.x, c.y - 60, 'CHECKPOINT · STATE SAVED', '#4dffc3');
      p.hp = Math.max(p.hp, Math.min(p.maxHp, p.hp + 1));
      this.onPlayerHP();
    });
    this.exitOverlap = () => {
      if (this.exitZone) this.physics.add.overlap(pz, this.exitZone, () => this.completeStage());
    };
    this.exitOverlap();
  }

  // ───────────────────────────── gameplay hooks ─────────────────────────────
  collect(s) {
    if (s.taken) return;
    s.taken = true;
    const item = s.item;
    const fresh = state.collect(item.id);
    audio.sfx('pickup');
    this.fx.sparkle(s.x, s.y, this.stageColorInt);
    this.tweens.killTweensOf([s, s.glowImg]);
    this.tweens.add({ targets: [s, s.glowImg], y: s.y - 30, alpha: 0, scale: 3, duration: 300, onComplete: () => { s.destroy(); s.glowImg.destroy(); } });
    s.label.destroy();
    if (fresh) ui.toast(item, this.st.color, item.id.startsWith('course-') ? 'COURSE' : 'SKILL');
    else this.floatText(s.x, s.y - 30, item.name, this.st.color, 900);
    ui.setSkills();
  }

  attackHits(shape, dmg, hitSet) {
    const test = (b) => (shape.r ? circleHit(shape, b) : rectHit(shape, b));
    const p = this.player;
    let any = false;
    for (const e of this.enemies.getChildren().slice()) {
      if (e.dead || hitSet.has(e) || !e.body) continue;
      if (test(e.body)) {
        hitSet.add(e);
        this.fx.hit(e.x, e.y, this.stageColorInt);
        e.damage(dmg, p.x);
        any = true;
      }
    }
    if (this.boss && this.boss.alive && !hitSet.has(this.boss) && this.boss.sprite.body && test(this.boss.sprite.body)) {
      hitSet.add(this.boss);
      if (this.boss.damage(dmg)) {
        const b = this.boss.sprite.body;
        this.fx.hit(Phaser.Math.Clamp(p.x + p.facing * 60, b.left, b.right), Phaser.Math.Clamp(p.y, b.top, b.bottom), 0xffffff);
        any = true;
      }
    }
    for (const b of this.bullets.getChildren().slice()) {
      if (test(b.body)) { this.fx.burst(b.x, b.y, 0xffffff, 6, 160); b.destroy(); }
    }
    for (const h of this.hazards.getChildren().slice()) {
      if (h.breakOnLand && test(h.body)) this.breakHazard(h);
    }
    if (any) { this.hitstop(45); this.cameras.main.shake(70, 0.004); }
  }

  onEnemyKilled(e) {
    this.kills++;
    state.kills++;
    audio.sfx('kill');
    this.fx.burst(e.x, e.y, this.stageColorInt, 14, 260);
    this.fx.ring(e.x, e.y, 0xffffff, 1);
    this.floatText(e.x, e.y - 30, `✓ FIXED: ${e.label}`, '#b6ffcf', 1100);
    if (Math.random() < 0.12 && this.player.hp < this.player.maxHp) {
      this.time.delayedCall(10, () => {
        const h = this.physics.add.image(e.x, e.y, 'heart').setScale(2).setDepth(8);
        h.body.setAllowGravity(false);
        this.heartGroup.add(h);
        this.time.delayedCall(6000, () => h.active && h.destroy());
      });
    }
  }

  onPlayerHP() { ui.setHP(this.player.hp, this.player.maxHp); }

  hitstop(ms) {
    if (this.stopping) return;
    const token = this.stopToken;
    this.stopping = true;
    this.physics.world.pause();
    this.anims.pauseAll();
    setTimeout(() => {
      this.anims.resumeAll(); // the anim manager is global: always undo
      if (token !== this.stopToken) return; // scene restarted meanwhile
      this.stopping = false;
      if (!this.talking) this.physics.world.resume();
    }, ms);
  }

  floatText(x, y, text, color = '#ffffff', dur = 1000) {
    const t = this.add.text(x, y, text, { fontFamily: '"Press Start 2P"', fontSize: '10px', color, stroke: '#05060d', strokeThickness: 4, align: 'center' }).setOrigin(0.5).setDepth(40);
    this.tweens.add({ targets: t, y: y - 36, alpha: { from: 1, to: 0 }, duration: dur, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  spawnBullet(x, y, vx, vy, tex) {
    const b = this.physics.add.image(x, y, tex).setScale(2).setDepth(18);
    b.body.setAllowGravity(false);
    b.body.setCircle(4, 1, 1);
    b.setVelocity(vx, vy);
    b.life = 4;
    this.bullets.add(b);
    return b;
  }

  spawnHazard(x, y, tex, o = {}) {
    const h = this.physics.add.image(x, y, tex).setScale(o.scale || 1).setDepth(17);
    h.body.setAllowGravity(!!o.gravity);
    if (o.vx) h.body.velocity.x = o.vx;
    h.breakOnLand = !!o.breakOnLand;
    h.until = o.until;
    h.spin = o.spin;
    h.life = 6;
    this.hazards.add(h);
    return h;
  }

  breakHazard(h) {
    if (!h.active) return;
    this.fx.burst(h.x, h.y, 0xffb347, 10, 200);
    this.fx.dust(h.x, h.y + 16, 6);
    audio.sfx('hit');
    h.destroy();
  }

  clearHazards() {
    this.bullets.getChildren().slice().forEach((b) => b.destroy());
    this.hazards.getChildren().slice().forEach((h) => h.destroy());
  }

  telegraph(x, floorY, w, dur, cb) {
    const r = this.add.rectangle(x, floorY - 3, w, 6, 0xff2e63, 0.9).setDepth(16);
    const g = this.glow(x, floorY - 6, 0xff2e63, 0.8, 0.6, 16);
    const t = this.add.text(x, floorY - 26, '!', { fontFamily: '"Press Start 2P"', fontSize: '14px', color: '#ff2e63' }).setOrigin(0.5).setDepth(16);
    this.tweens.add({ targets: [r, g, t], alpha: 0.15, duration: 90, yoyo: true, repeat: Math.floor(dur * 1000 / 180) });
    this.time.delayedCall(dur * 1000, () => { r.destroy(); g.destroy(); t.destroy(); cb(); });
  }

  spawnDrones() {
    for (let i = 0; i < 2; i++) {
      const d = this.add.sprite(this.player.x, this.player.y - 40, 'drone').setScale(2).setDepth(21).play('drone');
      d.i = i; d.cd = 0.5 + i * 0.45;
      d.glowImg = this.glow(d.x, d.y, 0x4dffc3, 0.4, 0.5, 20);
      d.tag = this.add.text(d.x, d.y, `agent-0${i + 1}`, { fontFamily: 'VT323', fontSize: '14px', color: '#4dffc3', stroke: '#05060d', strokeThickness: 3 }).setOrigin(0.5).setDepth(25).setAlpha(0.7);
      this.drones.push(d);
    }
  }

  updateDrones(dt, t) {
    const p = this.player;
    for (const d of this.drones) {
      const side = d.i === 0 ? -1 : 1;
      const tx = p.x + side * 46 - p.facing * 10, ty = p.y - 52 + Math.sin(t / 300 + d.i * 2) * 8;
      d.x += (tx - d.x) * Math.min(1, dt * 6);
      d.y += (ty - d.y) * Math.min(1, dt * 6);
      d.glowImg.setPosition(d.x, d.y + 4);
      d.tag.setPosition(d.x, d.y - 18);
      d.cd -= dt;
      if (d.cd <= 0 && !this.cutscene) {
        let best = null, bd = 360;
        for (const e of this.enemies.getChildren()) {
          if (e.dead) continue;
          const dist = Math.hypot(e.x - d.x, e.y - d.y);
          if (dist < bd) { bd = dist; best = e; }
        }
        if (!best && this.boss && this.boss.alive && this.boss.state === 'fight') {
          const s = this.boss.sprite;
          if (Math.hypot(s.x - d.x, s.y - d.y) < 520) best = s;
        }
        if (best) {
          d.cd = 0.95;
          const a = Math.atan2(best.y - d.y, best.x - d.x);
          const bolt = this.add.image(d.x, d.y, 'bolt').setRotation(a).setScale(2).setDepth(21).setBlendMode('ADD');
          bolt.vx = Math.cos(a) * 560; bolt.vy = Math.sin(a) * 560; bolt.life = 0.8;
          this.bolts.push(bolt);
          audio.sfx('zap');
        } else d.cd = 0.3;
      }
    }
    for (const b of this.bolts) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of this.enemies.getChildren()) {
        if (!e.dead && e.body && b.life > 0 && Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(e.body.x - 4, e.body.y - 4, e.body.width + 8, e.body.height + 8), b.x, b.y)) {
          this.fx.hit(b.x, b.y, 0x4dffc3); e.damage(1, b.x - b.vx); b.life = 0;
        }
      }
      if (b.life > 0 && this.boss && this.boss.alive) {
        const sb = this.boss.sprite.body;
        if (sb && b.x > sb.left && b.x < sb.right && b.y > sb.top && b.y < sb.bottom) { this.fx.hit(b.x, b.y, 0x4dffc3); this.boss.damage(0.34); b.life = 0; }
      }
      if (b.life <= 0) b.destroy();
    }
    this.bolts = this.bolts.filter((b) => b.active);
  }

  ambient() {
    const cfg = {
      campus: { tex: 'soft', tint: [0xd8ff7a, 0xfff2a0], speedX: { min: -12, max: 12 }, speedY: { min: -14, max: 8 }, scale: { start: 0.1, end: 0.02 }, lifespan: 4000, frequency: 260, y: { min: 120, max: 470 } },
      factory: { tex: 'px', tint: [0xffb347, 0xff6a3a], speedX: { min: -20, max: 20 }, speedY: { min: -70, max: -30 }, scale: { start: 0.8, end: 0 }, lifespan: 3500, frequency: 120, y: { min: 380, max: 540 } },
      kennedy: { tex: 'px', tint: [0xfff1dc, 0xffd08a], speedX: { min: 10, max: 40 }, speedY: { min: -8, max: 8 }, scale: { start: 0.5, end: 0 }, lifespan: 5000, frequency: 200, y: { min: 60, max: 480 } },
      night: { tex: 'px', tint: [0x7fe0ff, 0x9fb4ff], speedX: { min: -6, max: 6 }, speedY: { min: -6, max: 6 }, scale: { start: 0.5, end: 0 }, lifespan: 5000, frequency: 160, y: { min: 40, max: 500 } },
      cloud: { tex: 'px', tint: [0x4dffc3, 0xff5ad1, 0x7fe3ff], speedX: { min: -4, max: 4 }, speedY: { min: -60, max: -20 }, scale: { start: 0.8, end: 0 }, lifespan: 5000, frequency: 110, y: { min: 300, max: 560 } },
    }[this.theme];
    this.add.particles(0, 0, cfg.tex, {
      x: { min: 0, max: 960 }, y: cfg.y, speedX: cfg.speedX, speedY: cfg.speedY, lifespan: cfg.lifespan, frequency: cfg.frequency,
      scale: cfg.scale, alpha: { start: 0.9, end: 0 }, tint: cfg.tint, blendMode: 'ADD',
    }).setScrollFactor(0).setDepth(-50);
  }

  // ───────────────────────────── boss arena ─────────────────────────────
  async startBoss() {
    this.bossStarted = true;
    const a = { x: this.arenaX, w: this.W - this.arenaX, floor: this.floorY, top: 0 };
    this.arena = a;
    this.checkpoint = { x: a.x + 64, y: this.floorY - 40 };
    const wall = this.add.rectangle(a.x - 8, this.H / 2, 16, this.H);
    this.physics.add.existing(wall, true);
    this.solids.add(wall);
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(a.x + a.w / 2, this.H / 2, 700, 'Sine.easeInOut');
    this.boss = this.st.boss === 'build' ? new BuildBoss(this, a) : new ScanBoss(this, a);
    this.bossCollider = this.physics.add.overlap(this.player.zone, this.boss.sprite, () => { if (this.boss.alive && this.boss.state === 'fight') this.player.hurt(this.boss.sprite.x); });
    audio.music('boss');
    this.cutscene = true;
    await new Promise((r) => this.time.delayedCall(750, r));
    const lines = this.st.boss === 'build'
      ? [{ who: '', text: 'The Launch Control System build: fourteen hours of legacy toolchain, tangled Makefiles and missing dependencies. And it is awake.' }, { who: 'THE 14-HOUR BUILD', text: 'COMPILING… COMPILING… STILL COMPILING…' }]
      : [{ who: 'THE EXTERNAL SCAN', text: 'SYN. SYN. SYN. Hello? Anyone listening on 0.0.0.0?' }, { who: '', text: 'Something is probing the perimeter. Trace it, scope the impact, lock down the ingress. Your agents have your back.' }];
    if (!DEBUG.shot) await ui.dialog(lines);
    this.cutscene = false;
    this.boss.start();
  }

  async onBossDefeated(lines) {
    this.bossCollider?.destroy();
    this.cutscene = true;
    await new Promise((r) => this.time.delayedCall(600, r));
    await ui.dialog(lines);
    this.cutscene = false;
    audio.music(this.theme);
    if (this.exitPos) {
      const img = this.makeExit();
      this.fx.shockring(this.exitPos.x, this.exitPos.bottom - 60, this.stageColorInt);
      img.setScale(0.1);
      this.tweens.add({ targets: img, scale: 1.5, duration: 500, ease: 'Back.easeOut' });
      this.exitOverlap();
    }
  }

  // ───────────────────────────── flow ─────────────────────────────
  respawn() {
    const cam = this.cameras.main;
    cam.fadeOut(250, 5, 6, 13);
    cam.once('camerafadeoutcomplete', () => {
      this.clearHazards();
      this.player.respawnAt(this.checkpoint.x, this.checkpoint.y);
      this.onPlayerHP();
      cam.fadeIn(300, 5, 6, 13);
    });
  }

  pitFall() {
    const p = this.player;
    if (DEBUG.god) { p.body.reset(p.safe.x, p.safe.y); return; }
    p.hp -= 1;
    state.hits++;
    this.onPlayerHP();
    audio.sfx('hurt');
    this.cameras.main.shake(140, 0.008);
    if (p.hp <= 0) { p.die(); return; }
    p.body.reset(p.safe.x, p.safe.y);
    p.vxBase = 0;
    p.invuln = 1.2;
    this.floatText(p.x, p.y - 40, 'ROLLBACK', '#ffb347');
  }

  async completeStage() {
    if (this.completing) return;
    this.completing = true;
    this.cutscene = true;
    const p = this.player;
    p.body.setVelocity(0, 0);
    p.vxBase = 0;
    audio.sfx('win');
    if (this.st.id === 'nasa') await this.launchCutscene();
    else {
      this.fx.shockring(p.x, p.y, this.stageColorInt);
      this.tweens.add({ targets: p.sprite, alpha: 0, scale: 0.5, duration: 600 });
      await new Promise((r) => this.time.delayedCall(800, r));
    }
    state.clear(this.st.id);
    state.save();
    const found = this.st.skills.filter((s) => state.has(s.id)).length;
    const read = this.st.terminals.filter((t) => state.read.includes(t.id)).length;
    await ui.stageClear({ stage: this.st, index: this.index, found, total: this.st.skills.length, read, reads: this.st.terminals.length, kills: this.kills, unlock: this.st.unlock });
    this.cameras.main.fadeOut(400, 5, 6, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.index < STAGES.length - 1) this.scene.restart({ index: this.index + 1 });
      else this.scene.start('end');
    });
  }

  async launchCutscene() {
    const cam = this.cameras.main;
    const rocket = this.rocket;
    if (!rocket) return;
    cam.stopFollow();
    cam.pan(rocket.x, this.H / 2 - 40, 900, 'Sine.easeInOut');
    audio.stopMusic();
    await new Promise((r) => this.time.delayedCall(900, r));
    for (const n of ['3', '2', '1']) {
      this.bigText(n);
      audio.sfx('countdown');
      await new Promise((r) => this.time.delayedCall(800, r));
    }
    this.bigText('LIFTOFF');
    audio.sfx('go');
    audio.sfx('rocket');
    cam.shake(3000, 0.008);
    const exhaust = this.add.particles(0, 0, 'soft', {
      follow: rocket, followOffset: { x: 0, y: 4 }, speedY: { min: 80, max: 220 }, speedX: { min: -60, max: 60 }, lifespan: 600, frequency: 12,
      scale: { start: 0.9, end: 0.1 }, alpha: { start: 1, end: 0 }, tint: [0xfff1a8, 0xffb347, 0xff5a3a], blendMode: 'ADD',
    }).setDepth(3);
    const smoke = this.add.particles(rocket.x, this.floorY - 10, 'smoke', {
      speedX: { min: -260, max: 260 }, speedY: { min: -60, max: -10 }, lifespan: 1800, frequency: 25, scale: { start: 1, end: 3 }, alpha: { start: 0.6, end: 0 }, tint: 0xd8d0e0,
    }).setDepth(7);
    this.tweens.add({ targets: rocket, y: rocket.y - 1100, duration: 3200, ease: 'Quad.easeIn' });
    cam.flash(300, 255, 220, 160);
    await new Promise((r) => this.time.delayedCall(2800, r));
    smoke.stop();
    exhaust.stop();
    this.bigText('ARTEMIS PIPELINES: GREEN ✓', 22);
    await new Promise((r) => this.time.delayedCall(1200, r));
  }

  bigText(s, size = 48) {
    const cam = this.cameras.main;
    const t = this.add.text(cam.worldView.centerX, cam.worldView.centerY - 60, s, { fontFamily: '"Press Start 2P"', fontSize: `${size}px`, color: '#ffffff', stroke: '#05060d', strokeThickness: 8, align: 'center' })
      .setOrigin(0.5).setDepth(50).setScale(1.6).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, delay: 600, duration: 250, onComplete: () => t.destroy() });
  }

  openPause() {
    if (ui.busy || this.completing) return;
    ui.pauseMenu({
      onClose: () => {},
      restart: () => this.scene.restart({ index: this.index }),
      select: (i) => this.scene.restart({ index: i }),
      title: () => { audio.music('title'); this.scene.start('title'); },
    });
  }

  // ───────────────────────────── main loop ─────────────────────────────
  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const p = this.player;
    this.controls.update();
    if (ui.busy) this.inputLockT = 0.15;
    else this.inputLockT = Math.max(0, this.inputLockT - dt);
    const locked = ui.busy || this.cutscene || this.inputLockT > 0;
    const c = locked ? NEUTRAL : this.controls;
    if (!locked) state.playMs += delta;

    // Dialog and the stage card freeze the world so nothing can hit you while you read.
    const talking = !!ui.dialogState || !!ui.cardState;
    if (talking !== !!this.talking) {
      this.talking = talking;
      if (talking) this.physics.world.pause();
      else {
        if (!this.stopping) this.physics.world.resume();
        p.invuln = Math.max(p.invuln, 0.6);
      }
    }

    if (talking || this.stopping) p.sync(dt);
    else p.update(dt, c);

    if (talking) { this.updatePresentation(time, dt, p, locked, c); return; }

    if (p.alive && p.body.top > this.H + 40) this.pitFall();

    // enemies, movers, hazards
    for (const e of this.enemies.getChildren().slice()) if (!e.dead && e.tick) e.tick(dt, p);
    for (const m of this.movers) {
      if (m.x > m.home + m.range) m.body.velocity.x = -m.speed;
      else if (m.x < m.home - m.range) m.body.velocity.x = m.speed;
    }
    for (const cv of this.conveyors) cv.ts.tilePositionX -= cv.dir * dt * 60;
    for (const b of this.bullets.getChildren().slice()) { b.life -= dt; if (b.life <= 0) b.destroy(); }
    for (const h of this.hazards.getChildren().slice()) {
      h.life -= dt;
      if (h.spin) h.angle += dt * 200;
      if (h.life <= 0 || (h.until != null && h.x < h.until) || h.y > this.H + 100) h.destroy();
    }
    if (this.boss) this.boss.tick(dt, p);
    if (this.drones.length) this.updateDrones(dt, time);

    this.updatePresentation(time, dt, p, locked, c);

    // boss trigger
    if (this.st.boss && !this.bossStarted && this.arenaX && p.body.left > this.arenaX + 40) this.startBoss();
  }

  updatePresentation(time, dt, p, locked, c) {
    // proximity UI: labels, signs, NPC auto-talk, interact prompt
    for (const s of this.pickupObjs) if (s.active && s.label.active) {
      const d = Math.abs(s.x - p.x) + Math.abs(s.y - p.y) * 0.5;
      s.label.setAlpha(Phaser.Math.Clamp((220 - d) / 80, 0, 1));
      s.label.y = s.y - 26;
    }
    for (const sg of this.signs) sg.t.setAlpha(Phaser.Math.Clamp((200 - Math.abs(sg.x - p.x)) / 60, 0, 1));
    for (const n of this.npcs) {
      if (!n.talked && !locked && p.alive && Math.abs(n.x - p.x) < 110 && Math.abs(n.y - p.y) < 80) this.talk(n);
      n.sprite.setFlipX(p.x < n.x);
    }

    let near = null, nd = 64;
    for (const it of this.interactables) {
      const d = Math.hypot(it.x - p.x, (it.y - p.y) * 0.6);
      if (d < nd) { nd = d; near = it; }
    }
    this.showPrompt(near);
    ui.setInteract(!!near);
    if (near && !locked && c.pressed.interact) near.action();

    if (this.oscopeLeds) this.drawOscope(time);

    // camera look-ahead
    const cam = this.cameras.main;
    if (cam._follow) cam.followOffset.x += (-p.facing * 60 - cam.followOffset.x) * Math.min(1, dt * 2.5);

    this.backdrop.update(cam);
  }

  showPrompt(it) {
    if (!this.prompt) {
      this.prompt = this.add.text(0, 0, '', { fontFamily: '"Press Start 2P"', fontSize: '10px', color: '#05060d', backgroundColor: '#ffffff', padding: { x: 6, y: 5 } }).setOrigin(0.5, 1).setDepth(45);
    }
    if (!it || ui.busy || this.cutscene) { this.prompt.setVisible(false); return; }
    this.prompt.setVisible(true);
    this.prompt.setText(`${ui.isTouch ? 'TAP E' : 'E'} · ${it.verb}`);
    this.prompt.setPosition(it.x, it.y - 52 + Math.sin(this.time.now / 180) * 3);
  }
}
