// Per-scene juice: particles, rings, afterimages, explosions.
export class FX {
  constructor(scene) {
    this.scene = scene;
    this.tint = 0xffffff;
    const tint = { onEmit: () => this.tint };
    this.dustE = scene.add.particles(0, 0, 'px', {
      emitting: false, speed: { min: 20, max: 110 }, angle: { min: 195, max: 345 }, lifespan: { min: 220, max: 520 },
      scale: { start: 1.3, end: 0 }, alpha: { start: 0.8, end: 0 }, gravityY: 260, tint: 0xd8dcf0,
    }).setDepth(19);
    this.sparkE = scene.add.particles(0, 0, 'spark', {
      emitting: false, speed: { min: 90, max: 300 }, lifespan: { min: 220, max: 600 }, rotate: { min: 0, max: 360 },
      scale: { start: 1.4, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD', tint,
    }).setDepth(21);
    this.pxE = scene.add.particles(0, 0, 'px', {
      emitting: false, speed: { min: 60, max: 240 }, lifespan: { min: 300, max: 700 }, gravityY: 400,
      scale: { start: 1.2, end: 0.2 }, alpha: { start: 1, end: 0 }, tint,
    }).setDepth(21);
    this.smokeE = scene.add.particles(0, 0, 'smoke', {
      emitting: false, speed: { min: 20, max: 90 }, lifespan: { min: 500, max: 1100 }, gravityY: -40,
      scale: { start: 0.6, end: 1.8 }, alpha: { start: 0.55, end: 0 }, tint: 0x3a3550,
    }).setDepth(20);
    this.fireE = scene.add.particles(0, 0, 'soft', {
      emitting: false, speed: { min: 40, max: 200 }, lifespan: { min: 200, max: 500 },
      scale: { start: 0.9, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', tint: [0xffd27a, 0xff8a3a, 0xff4d2e],
    }).setDepth(22);
  }

  setTint(c) { this.tint = c; }
  dust(x, y, n = 6) { this.dustE.explode(n, x, y); }
  burst(x, y, color, n = 10, speed = 200) {
    this.tint = color;
    this.sparkE.explode(n, x, y);
    if (speed > 150) this.pxE.explode(Math.ceil(n / 2), x, y);
  }
  hit(x, y, color = 0xffffff) {
    this.burst(x, y, color, 8, 220);
    this.ring(x, y, color, 0.6);
  }
  ring(x, y, color, s = 1) {
    const r = this.scene.add.image(x, y, 'ringfx').setTint(color).setScale(0.2 * s).setDepth(21).setBlendMode('ADD');
    this.scene.tweens.add({ targets: r, scale: 1.1 * s, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => r.destroy() });
  }
  shockring(x, y, color) {
    this.ring(x, y, color, 4);
    this.scene.time.delayedCall(80, () => this.ring(x, y, 0xffffff, 3));
  }
  converge(x, y, color) {
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 30;
    const p = this.scene.add.image(x + Math.cos(a) * d, y + Math.sin(a) * d, 'spark').setTint(color).setBlendMode('ADD').setDepth(21);
    this.scene.tweens.add({ targets: p, x, y, scale: 0.2, duration: 240, ease: 'Quad.easeIn', onComplete: () => p.destroy() });
  }
  flash(sprite, color) {
    sprite.setTintFill(color);
    this.scene.time.delayedCall(80, () => sprite.active && sprite.clearTint());
  }
  ghost(sprite) {
    const g = this.scene.add.image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name)
      .setOrigin(sprite.originX, sprite.originY).setScale(sprite.scaleX, sprite.scaleY).setFlipX(sprite.flipX)
      .setTint(this.scene.stageColorInt).setAlpha(0.55).setBlendMode('ADD').setDepth(19);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }
  explosion(x, y) {
    this.fireE.explode(14, x, y);
    this.smokeE.explode(6, x, y);
    this.burst(x, y, 0xffd27a, 10, 260);
    this.ring(x, y, 0xffb347, 1.4);
  }
  sparkle(x, y, color) {
    this.tint = color;
    this.sparkE.explode(12, x, y);
    this.ring(x, y, color, 0.8);
  }
}
