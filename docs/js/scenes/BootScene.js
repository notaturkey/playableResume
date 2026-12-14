import { buildTextures } from '../gfx/textures.js';
import { createPlayerAnims } from '../entities/Player.js';
import { createEnemyAnims } from '../entities/enemies.js';
import { ui } from '../ui.js';
import { DEBUG } from '../state.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    const fw = { frameWidth: 126, frameHeight: 39 };
    this.load.setPath('assets/player/');
    this.load.spritesheet('p_idle', 'idle.png', fw);
    this.load.spritesheet('p_run', 'run.png', fw);
    this.load.spritesheet('p_attack', 'attack.png', fw);
    this.load.spritesheet('p_hit', 'hit.png', fw);
    this.load.spritesheet('p_death', 'death.png', fw);
    this.load.spritesheet('p_charge', 'charge.png', fw);
    this.load.spritesheet('p_charge_in', 'charge_in.png', fw);
    this.load.image('bug', 'bug.png');
    this.load.image('npc1', 'npc1.png');
    this.load.image('npc2', 'npc2.png');

    const bar = this.add.rectangle(480, 270, 4, 8, 0x4dffc3);
    this.load.on('progress', (p) => { bar.width = 4 + p * 300; });
  }

  async create() {
    buildTextures(this);
    createPlayerAnims(this);
    createEnemyAnims(this);
    try {
      await Promise.race([
        Promise.all([document.fonts.load('10px "Press Start 2P"'), document.fonts.load('20px VT323')]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    } catch { /* fonts are optional */ }
    ui.mount(this.game);
    document.body.classList.add('ready');
    if (DEBUG.end) this.scene.start('end');
    else if (DEBUG.stage != null) this.scene.start('stage', { index: DEBUG.stage, col: DEBUG.col, boss: DEBUG.boss });
    else this.scene.start('title');
  }
}
