import { audio } from '../audio.js';
import { state, DEBUG } from '../state.js';

const SPEED = 240;
const ACC_GROUND = 2600;
const DEC_GROUND = 3200;
const ACC_AIR = 1700;
const JUMP_V = 610;
const DJUMP_V = 540;
const DASH_V = 660;
const DASH_T = 0.17;
const FALL_EXTRA = 600;

const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));

// Frames are 126x39; the character's feet sit at (67, 32) inside the frame.
export function createPlayerAnims(scene) {
  const a = scene.anims;
  if (a.exists('p_idle')) return;
  const mk = (key, tex, frames, rate, repeat = -1) => a.create({ key, frames: a.generateFrameNumbers(tex, { frames }), frameRate: rate, repeat });
  mk('p_idle', 'p_idle', [0, 1, 2, 3, 4], 8);
  mk('p_run', 'p_run', [0, 1, 2, 3, 4, 5, 6, 7], 14);
  mk('p_rise', 'p_run', [2], 1);
  mk('p_fall', 'p_run', [5], 1);
  mk('p_attack', 'p_attack', [0, 1, 2, 3, 4, 5, 6, 7], 24, 0);
  mk('p_attack_fast', 'p_attack', [0, 1, 2, 3, 4, 5, 6, 7], 31, 0);
  mk('p_spin', 'p_attack', [1, 2, 3], 30);
  mk('p_hit', 'p_hit', [0, 1], 12, 0);
  mk('p_death', 'p_death', [0, 1, 2, 3, 4], 8, 0);
  mk('p_charge_in', 'p_charge_in', [0, 1], 14, 0);
  mk('p_charge', 'p_charge', [0, 1, 2, 3], 14);
}

export class Player {
  constructor(scene, x, y, abilities) {
    this.scene = scene;
    this.ab = abilities;
    this.zone = scene.add.zone(x, y, 28, 40);
    scene.physics.add.existing(this.zone);
    this.body = this.zone.body;
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(900, 820);
    this.sprite = scene.add.sprite(x, y, 'p_idle', 0).setOrigin(67 / 126, 32 / 39).setScale(2).setDepth(20);
    this.sprite.play('p_idle');
    this.facing = 1;
    this.maxHp = 5;
    this.hp = this.maxHp;
    this.state = 'normal';
    this.vxBase = 0;
    this.coyote = 0; this.buffer = 0; this.airJumps = 0; this.airDash = true;
    this.invuln = 0; this.dashCd = 0; this.dropT = 0;
    this.oneWayT = 0; this.oneWayPlat = null; this.dropPlat = null;
    this.sx = 1; this.sy = 1;
    this.wasGrounded = false; this.lastVy = 0;
    this.conveyor = 0; this.onMover = false; this.onOneWay = false;
    this.attackDur = abilities.fastSwing ? 0.26 : 0.34;
    this.safe = { x, y };
    this.safeT = 0;
  }

  get x() { return this.body.center.x; }
  get y() { return this.body.center.y; }
  get alive() { return this.state !== 'dead'; }

  play(key) {
    if (this.sprite.anims.currentAnim?.key !== key || !this.sprite.anims.isPlaying) this.sprite.play(key, true);
  }

  update(dt, c) {
    const b = this.body;
    const grounded = b.blocked.down || b.touching.down;
    this.invuln = Math.max(0, this.invuln - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.dropT = Math.max(0, this.dropT - dt);
    // Physics can step 0 or 2 times per render frame, so "standing on a one-way"
    // is remembered briefly instead of being a single-frame flag.
    this.oneWayT = Math.max(0, this.oneWayT - dt);

    if (this.state === 'dead') { this.sync(dt); return; }

    if (grounded) { this.coyote = 0.1; this.airJumps = this.ab.doubleJump ? 1 : 0; this.airDash = true; }
    else this.coyote -= dt;
    if (!this.wasGrounded && grounded && this.lastVy > 240) this.onLand(this.lastVy);

    // remember the last safe footing for pit recovery
    if (grounded && b.blocked.down && !this.onMover) {
      this.safeT += dt;
      if (this.safeT > 0.2) this.safe = { x: b.center.x - this.facing * 8, y: b.bottom - 24 };
    } else this.safeT = 0;

    this.buffer = c.pressed.jump ? 0.13 : this.buffer - dt;

    if (this.state === 'hurt') {
      this.hurtT -= dt;
      if (this.hurtT <= 0) this.state = 'normal';
      this.vxBase = approach(this.vxBase, 0, 500 * dt);
    } else if (this.state === 'dash') {
      this.dashT -= dt;
      b.setVelocity(this.facing * DASH_V, 0);
      this.vxBase = this.facing * DASH_V;
      this.ghostT -= dt;
      if (this.ghostT <= 0) { this.ghostT = 0.025; this.scene.fx.ghost(this.sprite); }
      if (this.dashT <= 0) {
        this.state = 'normal';
        b.setAllowGravity(true);
        this.vxBase = this.facing * SPEED;
      }
    } else {
      this.control(dt, c, grounded);
    }

    if (this.state !== 'dash') {
      b.setGravityY(b.velocity.y > 0 ? FALL_EXTRA : 0);
      b.velocity.x = this.vxBase + (grounded ? this.conveyor : 0);
    }

    this.lastVy = b.velocity.y;
    this.wasGrounded = grounded;
    this.animate(grounded);
    this.sync(dt);
    this.conveyor = 0; this.onMover = false; this.onOneWay = false;
  }

  control(dt, c, grounded) {
    const b = this.body;
    const dir = c.dir;
    let max = SPEED;
    if (this.state === 'charge') max = 90;
    else if (this.state === 'attack' && grounded) max = 140;
    const target = dir * max;
    const rate = grounded ? (dir ? ACC_GROUND : DEC_GROUND) : ACC_AIR;
    if (b.blocked.left && this.vxBase < 0) this.vxBase = 0;
    if (b.blocked.right && this.vxBase > 0) this.vxBase = 0;
    this.vxBase = approach(this.vxBase, target, rate * dt);
    if (dir && (this.state === 'normal' || this.state === 'charge')) this.facing = dir;

    // dropping through a one-way platform: ↓ alone, or ↓ + jump
    const pb = this.oneWayPlat && this.oneWayPlat.body;
    const onOneWay = grounded && this.oneWayT > 0 && pb && Math.abs(b.bottom - pb.top) < 6 && b.right > pb.left && b.left < pb.right;
    if (onOneWay && this.state !== 'spin' && (c.pressed.down || (c.held.down && this.buffer > 0))) {
      this.dropPlat = this.oneWayPlat;
      this.dropT = 0.3; this.buffer = 0; this.coyote = 0; this.oneWayT = 0;
      b.velocity.y = 140;
      b.y += 2;
    }

    // jumping
    if (this.buffer > 0 && this.state !== 'spin' && !(c.held.down && onOneWay)) {
      if (this.coyote > 0) {
        this.jump(JUMP_V, false);
      } else if (this.airJumps > 0) {
        this.airJumps--;
        this.jump(DJUMP_V, true);
      }
    }
    if (c.released.jump && b.velocity.y < -180) b.velocity.y *= 0.45;

    // attacking
    if (this.state === 'normal' && c.pressed.attack) this.startAttack();
    if (this.state === 'attack') {
      this.attackT += dt;
      const d = this.attackDur;
      if (this.attackT > d * 0.12 && this.attackT < d * 0.8) {
        const f = this.facing;
        const x0 = b.center.x + (f > 0 ? 8 : -112);
        this.scene.attackHits({ x: x0, y: b.top - 18, w: 104, h: b.height + 30 }, 1, this.hitSet);
      }
      if (this.attackT >= d) {
        if (this.ab.charge && c.held.attack) this.startCharge();
        else this.state = 'normal';
      }
    } else if (this.state === 'charge') {
      this.chargeT += dt;
      if (!this.chargeReady && this.chargeT > 0.5) {
        this.chargeReady = true;
        this.scene.fx.flash(this.sprite, 0xffffff);
        this.scene.fx.burst(b.center.x, b.center.y, this.scene.stageColorInt, 14, 160);
      }
      if (this.chargeT > 0.1 && Math.random() < 0.5) this.scene.fx.converge(b.center.x, b.center.y, this.scene.stageColorInt);
      if (!c.held.attack) {
        if (this.chargeReady) this.startSpin();
        else this.state = 'normal';
      }
    } else if (this.state === 'spin') {
      this.spinT += dt;
      this.flipT -= dt;
      if (this.flipT <= 0) { this.flipT = 0.07; this.facing *= -1; }
      this.scene.attackHits({ cx: b.center.x, cy: b.center.y, r: 120 }, 2, this.hitSet);
      if (this.spinT >= 0.42) this.state = 'normal';
    }

    // dashing
    if (c.pressed.dash && this.ab.dash && this.dashCd <= 0 && (grounded || this.airDash) && (this.state === 'normal' || this.state === 'attack')) {
      if (dir) this.facing = dir;
      this.state = 'dash';
      this.dashT = DASH_T; this.ghostT = 0;
      this.dashCd = 0.5;
      if (!grounded) this.airDash = false;
      b.setAllowGravity(false);
      audio.sfx('dash');
      this.scene.fx.dust(b.center.x, b.bottom, 6);
    }
  }

  jump(v, isDouble) {
    const b = this.body;
    b.velocity.y = -v;
    this.coyote = 0; this.buffer = 0;
    this.sx = 0.75; this.sy = 1.3;
    if (isDouble) { audio.sfx('djump'); this.scene.fx.ring(b.center.x, b.bottom, this.scene.stageColorInt); }
    else { audio.sfx('jump'); this.scene.fx.dust(b.center.x, b.bottom, 5); }
  }

  onLand(vy) {
    this.sx = 1.3; this.sy = 0.72;
    audio.sfx('land');
    this.scene.fx.dust(this.body.center.x, this.body.bottom, Math.min(10, 3 + Math.floor(vy / 120)));
    if (vy > 760) this.scene.cameras.main.shake(80, 0.004);
  }

  startAttack() {
    this.state = 'attack';
    this.attackT = 0;
    this.hitSet = new Set();
    this.sprite.play(this.ab.fastSwing ? 'p_attack_fast' : 'p_attack');
    audio.sfx('swing');
  }
  startCharge() {
    this.state = 'charge';
    this.chargeT = 0; this.chargeReady = false;
    this.sprite.play('p_charge_in');
    this.sprite.chain('p_charge');
    audio.sfx('charge');
  }
  startSpin() {
    this.state = 'spin';
    this.spinT = 0; this.flipT = 0.07;
    this.hitSet = new Set();
    this.sprite.play('p_spin');
    audio.sfx('spin');
    this.scene.fx.shockring(this.body.center.x, this.body.center.y, this.scene.stageColorInt);
    this.scene.cameras.main.shake(120, 0.006);
  }

  hurt(fromX, dmg = 1) {
    if (this.invuln > 0 || this.state === 'dash' || this.state === 'dead' || DEBUG.god) return false;
    this.hp = Math.max(0, this.hp - dmg);
    state.hits++;
    this.scene.onPlayerHP();
    audio.sfx('hurt');
    this.scene.cameras.main.shake(160, 0.01);
    this.scene.fx.flash(this.sprite, 0xff2e63);
    this.scene.hitstop(70);
    if (this.hp <= 0) { this.die(); return true; }
    const dir = Math.sign(this.body.center.x - fromX) || -this.facing;
    this.state = 'hurt';
    this.hurtT = 0.32;
    this.invuln = 1.2;
    this.body.setAllowGravity(true);
    this.body.setVelocity(dir * 280, -330);
    this.vxBase = dir * 280;
    this.sprite.play('p_hit');
    return true;
  }

  die() {
    this.state = 'dead';
    state.deaths++;
    state.save();
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.sprite.play('p_death');
    this.scene.time.delayedCall(1200, () => this.scene.respawn());
  }

  respawnAt(x, y) {
    this.body.reset(x, y);
    this.body.setAllowGravity(true);
    this.vxBase = 0;
    this.hp = this.maxHp;
    this.state = 'normal';
    this.invuln = 1.5;
    this.sprite.play('p_idle');
  }

  animate(grounded) {
    const s = this.state;
    if (s === 'attack' || s === 'charge' || s === 'spin' || s === 'dead') return;
    if (s === 'hurt') return;
    if (s === 'dash') { this.play('p_run'); return; }
    if (!grounded) { this.play(this.body.velocity.y < 0 ? 'p_rise' : 'p_fall'); return; }
    if (Math.abs(this.vxBase) > 20) this.play('p_run');
    else this.play('p_idle');
  }

  sync(dt) {
    const b = this.body;
    this.sx += (1 - this.sx) * Math.min(1, dt * 12);
    this.sy += (1 - this.sy) * Math.min(1, dt * 12);
    this.sprite.setPosition(Math.round(b.center.x), Math.round(b.bottom));
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setScale(2 * this.sx, 2 * this.sy);
    this.sprite.setAlpha(this.invuln > 0 && this.state !== 'dead' ? (Math.floor(this.invuln * 20) % 2 ? 0.35 : 1) : 1);
  }
}
