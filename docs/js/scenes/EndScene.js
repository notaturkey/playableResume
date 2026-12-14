import { createBackdrop } from '../gfx/backdrops.js';
import { FX } from '../gfx/fx.js';
import { state } from '../state.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';

export class EndScene extends Phaser.Scene {
  constructor() { super('end'); }

  create() {
    state.save();
    this.backdrop = createBackdrop(this, 'cloud');
    this.stageColorInt = 0x4dffc3;
    this.fx = new FX(this);
    this.add.tileSprite(0, 448, 960, 96, 'tile_cloud_fill').setOrigin(0).setDepth(1);
    this.add.tileSprite(0, 448, 960, 32, 'tile_cloud_top').setOrigin(0).setDepth(2);
    this.add.sprite(480, 449, 'p_idle').setOrigin(67 / 126, 32 / 39).setScale(2).setDepth(5).play('p_idle');
    this.drones = [0, 1].map((i) => this.add.sprite(440 + i * 80, 380, 'drone').setScale(2).setDepth(6).play('drone'));
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: 960 }, y: { min: 300, max: 560 }, speedY: { min: -60, max: -20 }, lifespan: 5000, frequency: 90,
      scale: { start: 0.8, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0x4dffc3, 0xff5ad1, 0x7fe3ff], blendMode: 'ADD',
    }).setDepth(-10);
    this.time.addEvent({ delay: 650, loop: true, callback: () => this.firework() });
    this.cameras.main.fadeIn(600, 5, 6, 13);
    this.t = 0;
    audio.music('end');
    ui.ending({ again: () => { this.scene.start('title'); } });
  }

  firework() {
    const x = 120 + Math.random() * 720, y = 80 + Math.random() * 200;
    const c = [0x4dffc3, 0xff5ad1, 0xffd27a, 0x7fe3ff][Math.floor(Math.random() * 4)];
    this.fx.burst(x, y, c, 26, 300);
    this.fx.ring(x, y, c, 1.6);
  }

  update(time, delta) {
    this.t += delta;
    this.backdrop.update(this.cameras.main, this.t * 0.05);
    this.drones.forEach((d, i) => { d.y = 372 + Math.sin(this.t / 300 + i * 2) * 8; });
  }
}
