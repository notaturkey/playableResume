import { createBackdrop } from '../gfx/backdrops.js';
import { STAGES } from '../data/stages.js';
import { state, DEBUG } from '../state.js';
import { audio } from '../audio.js';
import { ui } from '../ui.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }

  create() {
    ui.setScreen('title');
    this.backdrop = createBackdrop(this, 'campus');
    this.ground = this.add.tileSprite(0, 448, 960, 96, 'tile_campus_fill').setOrigin(0).setDepth(1);
    this.groundTop = this.add.tileSprite(0, 448, 960, 32, 'tile_campus_top').setOrigin(0).setDepth(2);
    this.player = this.add.sprite(300, 449, 'p_run').setOrigin(67 / 126, 32 / 39).setScale(2).setDepth(5).play('p_run');
    this.bug = this.add.image(120, 420, 'bug').setScale(2).setDepth(5);
    this.add.particles(0, 0, 'soft', {
      x: { min: 0, max: 960 }, y: { min: 120, max: 440 }, speedX: { min: -12, max: 12 }, speedY: { min: -12, max: 8 },
      lifespan: 4000, frequency: 200, scale: { start: 0.1, end: 0.02 }, alpha: { start: 0.9, end: 0 }, tint: [0xd8ff7a, 0xfff2a0], blendMode: 'ADD',
    }).setDepth(-10);
    if (this.game.renderer.type === Phaser.WEBGL && this.cameras.main.postFX) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.9, 0.35);
    this.cameras.main.fadeIn(500, 5, 6, 13);
    this.t = 0;
    audio.music('title');

    const go = (index) => {
      audio.init();
      this.cameras.main.fadeOut(400, 5, 6, 13);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('stage', { index }));
    };
    if (DEBUG.shot) return;
    ui.title({
      start: (cont) => {
        if (!cont) { state.cleared = []; state.save(); }
        const next = STAGES.findIndex((s) => !state.cleared.includes(s.id));
        go(cont && next >= 0 ? next : 0);
      },
      select: (i) => go(i),
    });
    if (DEBUG.resume) ui.openResume();
  }

  update(time, delta) {
    this.t += delta;
    this.backdrop.update(this.cameras.main, this.t * 0.12);
    this.ground.tilePositionX = this.t * 0.12;
    this.groundTop.tilePositionX = this.t * 0.12;
    this.bug.y = 420 + Math.abs(Math.sin(this.t / 220)) * -18;
    this.bug.x = 140 + Math.sin(this.t / 1400) * 30;
    this.bug.angle = Math.sin(this.t / 90) * 8;
  }
}
