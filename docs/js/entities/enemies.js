import { audio } from '../audio.js';

export const BUG_NAMES = {
  campus: ['Missing Semicolon', 'Off-by-one', 'Segfault', 'Infinite Loop', 'Stack Overflow', 'Null Pointer', 'Type Error', 'Undefined Behavior'],
  factory: ['Dropped Packet', 'Data Gremlin', 'Unhandled Promise', 'Encoding Error', 'Race Condition', 'Memory Leak', 'Stale Cache'],
  kennedy: ['Flaky Test', 'Broken Build', 'Merge Conflict', 'Version Skew', 'Missing Dependency', 'Heisenbug'],
  night: ['Legacy Makefile', 'Circular Dependency', 'Linker Error', 'Disk Full', 'Zombie Process', 'Clock Skew'],
  cloud: ['CrashLoopBackOff', 'OOMKilled', 'Expired Cert', 'Config Drift', 'Open Port', 'It Was DNS', 'Noisy Alert', 'ImagePullBackOff'],
};

class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, tex, hp, name) {
    super(scene, x, y, tex, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    scene.enemies.add(this);
    this.hp = hp;
    this.label = name;
    this.dead = false;
    this.contact = 1;
    this.setDepth(15);
    this.t = Math.random() * 10;
  }

  damage(n, fromX) {
    if (this.dead) return false;
    this.hp -= n;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => this.active && this.clearTint());
    this.knock(Math.sign(this.x - fromX) || 1);
    if (this.hp <= 0) this.kill();
    else audio.sfx('hit');
    return true;
  }
  knock(dir) { if (this.body && !this.body.immovable) this.body.velocity.x = dir * 220; this.knockT = 0.18; }

  kill() {
    this.dead = true;
    this.scene.onEnemyKilled(this);
    this.destroy();
  }
}

export class Bug extends Enemy {
  constructor(scene, x, y, name) {
    super(scene, x, y, 'bug', 2, name);
    this.setScale(2);
    this.body.setSize(20, 16).setOffset(12, 10);
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.speed = 55 + Math.random() * 25;
    this.hopT = 1 + Math.random() * 3;
  }
  tick(dt, player) {
    const b = this.body;
    this.t += dt;
    this.knockT = Math.max(0, (this.knockT || 0) - dt);
    const grounded = b.blocked.down;
    if (b.blocked.left) this.dir = 1;
    if (b.blocked.right) this.dir = -1;
    if (grounded && this.knockT <= 0) {
      const aheadX = this.dir > 0 ? b.right + 4 : b.left - 4;
      if (!this.scene.solidAt(aheadX, b.bottom + 6)) this.dir *= -1;
      b.velocity.x = this.dir * this.speed;
      this.hopT -= dt;
      if (this.hopT <= 0) { this.hopT = 2 + Math.random() * 3; b.velocity.y = -260; }
    }
    this.setFlipX(this.dir < 0);
    this.angle = Math.sin(this.t * 10) * 6;
  }
}

export class Glitch extends Enemy {
  constructor(scene, x, y, name) {
    super(scene, x, y, 'glitch', 2, name);
    this.setScale(2);
    this.play('glitch');
    this.body.setAllowGravity(false);
    this.body.setSize(12, 10).setOffset(1, 1);
    this.home = { x, y };
  }
  tick(dt, player) {
    const b = this.body;
    this.t += dt;
    this.knockT = Math.max(0, (this.knockT || 0) - dt);
    if (this.knockT > 0) return;
    const dx = player.x - this.x, dy = player.y - this.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const homeD = Math.hypot(this.x - this.home.x, this.y - this.home.y);
    let vx = 0, vy = Math.sin(this.t * 3) * 40;
    if (d < 320 && player.alive && homeD < 420) { vx = (dx / d) * 80; vy += (dy / d) * 80; }
    else if (homeD > 6) { vx = ((this.home.x - this.x) / homeD) * 60; vy += ((this.home.y - this.y) / homeD) * 60; }
    b.setVelocity(vx, vy);
    this.setFlipX(dx < 0);
  }
}

export class Turret extends Enemy {
  constructor(scene, x, y, name) {
    super(scene, x, y, 'turret', 3, name || 'Flaky Test');
    this.setScale(2);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(14, 12).setOffset(1, 2);
    this.fireT = 1.5 + Math.random();
  }
  knock() {}
  tick(dt, player) {
    this.t += dt;
    const dx = player.x - this.x, dy = player.y - this.y;
    this.setFlipX(dx < 0);
    if (Math.abs(dx) < 460 && Math.abs(dy) < 220 && player.alive) {
      this.fireT -= dt;
      this.setFrame(this.fireT < 0.45 ? 1 : 0);
      if (this.fireT <= 0) {
        this.fireT = 2.4;
        const a = Math.atan2(dy, dx);
        this.scene.spawnBullet(this.x + Math.cos(a) * 18, this.y - 6, Math.cos(a) * 230, Math.sin(a) * 230, 'bullet');
        audio.sfx('shoot');
      }
    } else this.setFrame(0);
  }
}

export function createEnemyAnims(scene) {
  if (!scene.anims.exists('glitch')) scene.anims.create({ key: 'glitch', frames: [{ key: 'glitch', frame: 0 }, { key: 'glitch', frame: 1 }, { key: 'glitch', frame: 0 }], frameRate: 7, repeat: -1 });
  if (!scene.anims.exists('drone')) scene.anims.create({ key: 'drone', frames: [{ key: 'drone', frame: 0 }, { key: 'drone', frame: 1 }], frameRate: 16, repeat: -1 });
}
