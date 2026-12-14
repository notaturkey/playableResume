import { audio } from '../audio.js';
import { ui } from '../ui.js';
import { Glitch } from './enemies.js';

const fmtHours = (h) => {
  const tot = Math.round(h * 3600);
  const hh = Math.floor(tot / 3600), mm = Math.floor((tot % 3600) / 60), ss = tot % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};

class Boss {
  constructor(scene, arena) {
    this.scene = scene;
    this.arena = arena;
    this.state = 'intro';
    this.t = 0;
    this.patternT = 2.2;
    this.queue = [];
  }
  get alive() { return this.state !== 'dead' && this.state !== 'dying'; }
  get bounds() { return this.sprite.body; }
  flash() {
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(60, () => this.sprite.active && this.sprite.clearTint());
  }
  nextPattern() {
    if (!this.queue.length) this.queue = Phaser.Utils.Array.Shuffle(this.patterns());
    return this.queue.shift();
  }
  explodeSequence(n, spread, done) {
    const s = this.sprite;
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 150, () => {
        const x = s.x + (Math.random() - 0.5) * spread.w, y = s.y + (Math.random() - 0.5) * spread.h;
        this.scene.fx.explosion(x, y);
        audio.sfx('explode');
        this.scene.cameras.main.shake(140, 0.01);
      });
    }
    this.scene.time.delayedCall(n * 150 + 400, done);
  }
}

// ───────────────────────────── The 14-Hour Build ─────────────────────────────
export class BuildBoss extends Boss {
  constructor(scene, arena) {
    super(scene, arena);
    this.name = 'THE 14-HOUR BUILD';
    this.maxHp = this.hp = 30;
    const x = arena.x + arena.w - 170, y = arena.floor - 112;
    this.home = { x, y };
    this.sprite = scene.physics.add.sprite(x, y, 'boss_build', 0).setScale(2).setDepth(14);
    this.sprite.body.setAllowGravity(false).setImmovable(true).setSize(72, 100).setOffset(6, 8);
    this.clock = scene.add.text(x, y - 64, '14:00:00', { fontFamily: 'VT323', fontSize: '40px', color: '#4dff9a' }).setOrigin(0.5).setDepth(16);
    this.glow = scene.add.image(x, y - 64, 'soft').setScale(3, 1.2).setTint(0x4dff9a).setAlpha(0.25).setBlendMode('ADD').setDepth(15);
  }
  patterns() { return this.hp < this.maxHp / 2 ? ['rain', 'slam', 'burst', 'slam'] : ['rain', 'slam']; }
  hours() { return 4 + 10 * (this.hp / this.maxHp); }

  start() {
    this.state = 'fight';
    ui.bossShow(this.name, `Build time ${fmtHours(this.hours())} · on legacy hardware`);
  }

  tick(dt, player) {
    this.t += dt;
    const s = this.sprite;
    if (this.state !== 'dead') { this.clock.setPosition(s.x, s.y - 64); this.glow.setPosition(s.x, s.y - 64); }
    if (this.state !== 'fight') return;
    if (!this.busy) s.y = this.home.y + Math.sin(this.t * 2) * 3;
    this.patternT -= dt;
    if (this.patternT <= 0 && !this.busy) {
      const p = this.nextPattern();
      this[p]();
    }
  }

  done(delay) { this.busy = false; this.patternT = delay ?? (this.hp < this.maxHp / 2 ? 0.8 : 1.3); }

  rain() {
    this.busy = true;
    const a = this.arena;
    const n = this.hp < this.maxHp / 2 ? 7 : 5;
    const used = [];
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 230, () => {
        if (!this.alive) return;
        let x;
        for (let k = 0; k < 10; k++) { x = a.x + 50 + Math.random() * (a.w - 300); if (used.every((u) => Math.abs(u - x) > 60)) break; }
        used.push(x);
        this.scene.telegraph(x, a.floor, 40, 0.7, () => {
          if (!this.alive) return;
          const c = this.scene.spawnHazard(x, a.top + 10, 'crate', { gravity: true, scale: 2, breakOnLand: true, spin: true });
          c.body.velocity.y = 120;
        });
      });
    }
    this.scene.time.delayedCall(n * 230 + 900, () => this.done());
  }

  slam() {
    this.busy = true;
    const s = this.sprite, a = this.arena;
    this.scene.tweens.add({
      targets: s, y: this.home.y - 150, duration: 420, ease: 'Quad.easeOut',
      onComplete: () => this.scene.tweens.add({
        targets: s, y: this.home.y, duration: 200, delay: 160, ease: 'Quad.easeIn',
        onComplete: () => {
          if (!this.alive) return;
          audio.sfx('slam');
          this.scene.cameras.main.shake(220, 0.014);
          this.scene.fx.dust(s.x - 60, a.floor, 12); this.scene.fx.dust(s.x + 60, a.floor, 12);
          const wave = () => this.scene.spawnHazard(s.x - 90, a.floor - 18, 'shock', { vx: -330, scale: 2, until: a.x });
          wave();
          if (this.hp < this.maxHp / 2) this.scene.time.delayedCall(520, () => this.alive && wave());
          this.done();
        },
      }),
    });
  }

  burst() {
    this.busy = true;
    const s = this.sprite;
    audio.sfx('warn');
    for (let w = 0; w < 3; w++) {
      this.scene.time.delayedCall(350 + w * 380, () => {
        if (!this.alive) return;
        const p = this.scene.player;
        const base = Math.atan2(p.y - (s.y - 40), p.x - s.x);
        for (const off of [-0.22, 0, 0.22]) this.scene.spawnBullet(s.x - 40, s.y - 40, Math.cos(base + off) * 270, Math.sin(base + off) * 270, 'warnbullet');
        audio.sfx('shoot');
      });
    }
    this.scene.time.delayedCall(1600, () => this.done());
  }

  damage(n) {
    if (this.state !== 'fight') return false;
    const half = this.hp >= this.maxHp / 2;
    this.hp = Math.max(0, this.hp - n);
    this.flash();
    audio.sfx('bosshit');
    this.clock.setText(fmtHours(this.hours()));
    ui.bossSet(this.hp / this.maxHp, `Build time ${fmtHours(this.hours())} · target 04:00:00`);
    if (half && this.hp < this.maxHp / 2) {
      this.sprite.setFrame(1);
      this.clock.setColor('#ff5a3a');
      this.glow.setTint(0xff5a3a);
      this.scene.floatText(this.sprite.x, this.sprite.y - 140, 'DEPENDENCIES RESOLVED — IT’S ANGRY', '#ff5a3a');
    }
    if (this.hp <= 0) this.die();
    return true;
  }

  die() {
    this.state = 'dying';
    this.scene.clearHazards();
    ui.bossHide();
    this.explodeSequence(9, { w: 150, h: 200 }, () => {
      this.state = 'dead';
      this.sprite.setFrame(0).setTint(0x8899bb);
      const o = { h: this.hours() };
      this.clock.setColor('#4dff9a'); this.glow.setTint(0x4dff9a);
      this.scene.tweens.add({ targets: o, h: 4, duration: 900, onUpdate: () => this.clock.setText(fmtHours(o.h)), onComplete: () => {
        this.clock.setText('04:00:00');
        this.scene.floatText(this.sprite.x, this.sprite.y - 150, 'BUILD PASSED ✓  −70%', '#4dff9a', 2600);
        audio.sfx('win');
        this.scene.onBossDefeated([
          { who: 'Launch Control Engineer', sprite: 'npc1', text: 'Four hours?! It used to take FOURTEEN. What did you do?' },
          { who: '', text: 'Containerized the legacy build, fixed the Makefiles, added unit tests, and scripted the slow parts away. Build time cut by over 70%.' },
        ]);
      } });
    });
  }

  destroy() { this.sprite.destroy(); this.clock.destroy(); this.glow.destroy(); }
}

// ───────────────────────────── The External Scan ─────────────────────────────
export class ScanBoss extends Boss {
  constructor(scene, arena) {
    super(scene, arena);
    this.name = 'THE EXTERNAL SCAN';
    this.maxHp = this.hp = 44;
    const x = arena.x + arena.w / 2, y = arena.top + 200;
    this.pos = { x, y };
    this.ring = scene.add.image(x, y, 'scan_ring').setScale(1.6).setDepth(13).setAlpha(0.9);
    this.halo = scene.add.image(x, y, 'soft').setScale(4).setTint(0xff2e63).setAlpha(0.35).setBlendMode('ADD').setDepth(12);
    this.sprite = scene.physics.add.sprite(x, y, 'scan_eye').setScale(2).setDepth(14);
    this.sprite.body.setAllowGravity(false).setImmovable(true).setCircle(28, 8, 8);
    this.mode = 'float';
    this.beams = [];
  }
  patterns() { return this.hp < this.maxHp / 2 ? ['sweep', 'burst', 'dive', 'botnet', 'sweep'] : ['sweep', 'burst', 'dive']; }

  start() {
    this.state = 'fight';
    ui.bossShow(this.name, 'Probing every open port in every environment');
  }

  tick(dt, player) {
    this.t += dt;
    const s = this.sprite, a = this.arena;
    if (this.state === 'dead') return;
    this.ring.rotation += dt * (this.hp < this.maxHp / 2 ? 2.2 : 1.2);
    if (this.mode === 'float' && this.state !== 'dying') {
      const tx = a.x + a.w / 2 + Math.sin(this.t * 0.7) * 280;
      const ty = a.top + 200 + Math.sin(this.t * 1.4) * 30;
      s.x += (tx - s.x) * Math.min(1, dt * 2);
      s.y += (ty - s.y) * Math.min(1, dt * 2);
    }
    this.ring.setPosition(s.x, s.y); this.halo.setPosition(s.x, s.y);
    // eye tracks the player
    if (player.alive) s.rotation = Math.atan2(player.y - s.y, player.x - s.x) * 0.08;

    for (const bm of this.beams) {
      bm.rect.x += bm.vx * dt;
      bm.glow.x = bm.rect.x;
      const pb = player.body;
      if (Math.abs(bm.rect.x - pb.center.x) < 14 + pb.width / 2 && pb.bottom > bm.top + 4) player.hurt(bm.rect.x - bm.vx);
      if (bm.rect.x > a.x + a.w + 40 || bm.rect.x < a.x - 40) { bm.rect.destroy(); bm.glow.destroy(); bm.dead = true; }
    }
    this.beams = this.beams.filter((b) => !b.dead);

    if (this.state !== 'fight') return;
    this.patternT -= dt;
    if (this.patternT <= 0 && !this.busy) this[this.nextPattern()]();
  }

  done(delay) { this.busy = false; this.patternT = delay ?? (this.hp < this.maxHp / 2 ? 0.7 : 1.1); }

  sweep() {
    this.busy = true;
    const a = this.arena;
    const top = a.floor - 92;
    const fromLeft = Math.random() < 0.5;
    const x0 = fromLeft ? a.x + 12 : a.x + a.w - 12;
    audio.sfx('warn');
    this.scene.floatText(a.x + a.w / 2, top - 40, 'PORT SCAN — JUMP, CLIMB OR DASH THROUGH', '#ff9fb4', 1400);
    const tele = this.scene.add.rectangle(x0, (top + a.floor) / 2, 4, a.floor - top, 0xff2e63, 0.6).setDepth(18);
    this.scene.tweens.add({ targets: tele, alpha: 0.1, yoyo: true, repeat: 3, duration: 110, onComplete: () => {
      tele.destroy();
      if (!this.alive) { this.done(); return; }
      audio.sfx('laser');
      const rect = this.scene.add.rectangle(x0, (top + a.floor) / 2, 26, a.floor - top, 0xff2e63, 0.85).setDepth(18);
      const glow = this.scene.add.image(x0, (top + a.floor) / 2, 'soft').setScale(1.6, 3).setTint(0xff2e63).setBlendMode('ADD').setDepth(17);
      this.beams.push({ rect, glow, vx: fromLeft ? 340 : -340, top });
      this.scene.time.delayedCall(1200, () => this.done());
    } });
  }

  burst() {
    this.busy = true;
    const s = this.sprite;
    for (let w = 0; w < 2; w++) {
      this.scene.time.delayedCall(200 + w * 520, () => {
        if (!this.alive) return;
        audio.sfx('shoot');
        const n = 12;
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + w * (Math.PI / n);
          this.scene.spawnBullet(s.x + Math.cos(ang) * 40, s.y + Math.sin(ang) * 40, Math.cos(ang) * 190, Math.sin(ang) * 190, 'bullet');
        }
      });
    }
    this.scene.time.delayedCall(1500, () => this.done());
  }

  dive() {
    this.busy = true;
    this.mode = 'dive';
    const s = this.sprite, a = this.arena, p = this.scene.player;
    const tx = Phaser.Math.Clamp(p.x, a.x + 80, a.x + a.w - 80);
    this.scene.tweens.add({
      targets: s, x: tx, y: a.floor - 74, duration: 600, ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.alive) return;
        audio.sfx('slam');
        this.scene.cameras.main.shake(160, 0.01);
        this.scene.fx.dust(s.x, a.floor, 14);
        this.scene.time.delayedCall(1900, () => {
          if (!this.alive) return;
          this.scene.tweens.add({ targets: s, y: a.top + 200, duration: 600, ease: 'Cubic.easeOut', onComplete: () => { this.mode = 'float'; this.done(); } });
        });
      },
    });
  }

  botnet() {
    this.busy = true;
    const s = this.sprite;
    const alive = this.scene.enemies.getChildren().filter((e) => !e.dead).length;
    const n = Math.max(0, Math.min(3, 4 - alive));
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 200, () => {
        if (!this.alive) return;
        const g = new Glitch(this.scene, s.x + (i - 1) * 50, s.y + 40, ['Botnet Node', 'Port Prober', 'Credential Stuffer'][i]);
        g.home = { x: s.x + (i - 1) * 140, y: this.arena.top + 230 };
        this.scene.fx.burst(g.x, g.y, 0xff2e63, 8, 120);
      });
    }
    this.scene.floatText(s.x, s.y - 80, 'BOTNET INBOUND', '#ff9fb4', 1200);
    this.scene.time.delayedCall(900, () => this.done());
  }

  damage(n) {
    if (this.state !== 'fight') return false;
    const half = this.hp >= this.maxHp / 2;
    this.hp = Math.max(0, this.hp - n);
    this.flash();
    audio.sfx('bosshit');
    ui.bossSet(this.hp / this.maxHp);
    if (half && this.hp < this.maxHp / 2) {
      ui.bossSet(this.hp / this.maxHp, 'Escalating: botnet attached');
      this.halo.setScale(5);
      this.scene.floatText(this.sprite.x, this.sprite.y - 90, 'IMPACT SCOPED — IT’S ESCALATING', '#ff9fb4');
    }
    if (this.hp <= 0) this.die();
    return true;
  }

  die() {
    this.state = 'dying';
    this.scene.clearHazards();
    this.beams.forEach((b) => { b.rect.destroy(); b.glow.destroy(); });
    this.beams = [];
    this.scene.enemies.getChildren().slice().forEach((e) => e.kill && !e.dead && e.kill());
    this.scene.tweens.killTweensOf(this.sprite);
    ui.bossHide();
    this.explodeSequence(12, { w: 120, h: 120 }, () => {
      this.state = 'dead';
      this.scene.fx.shockring(this.sprite.x, this.sprite.y, 0xff2e63);
      this.sprite.destroy(); this.ring.destroy(); this.halo.destroy();
      audio.sfx('win');
      this.scene.onBossDefeated([
        { who: 'The Pager', sprite: 'npc2', text: 'Scan traced. Attacker activity mapped, impact scoped.' },
        { who: 'The Pager', sprite: 'npc2', text: 'Firewall and ingress rules locked down across every environment. Alerts route to on-call, and the agents have the structured signal to triage the next one on their own.' },
        { who: '', text: 'Incident resolved. Somewhere, a Grafana dashboard turns green.' },
      ]);
    });
  }

  destroy() { [this.sprite, this.ring, this.halo].forEach((o) => o.active && o.destroy()); this.beams.forEach((b) => { b.rect.destroy(); b.glow.destroy(); }); }
}
