// Unified input: keyboard + on-screen touch buttons + gamepad, with edge detection.

export const touch = { left: false, right: false, down: false, jump: false, attack: false, dash: false, interact: false };
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'interact'];

export class Controls {
  constructor(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.scene = scene;
    this.k = scene.input.keyboard.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN,
      a: K.A, d: K.D, w: K.W, s: K.S,
      space: K.SPACE, z: K.Z, x: K.X, j: K.J, k: K.K,
      shift: K.SHIFT, c: K.C, l: K.L, e: K.E, enter: K.ENTER,
    });
    this.held = Object.fromEntries(ACTIONS.map((a) => [a, false]));
    this.prev = { ...this.held };
    this.pressed = { ...this.held };
    this.released = { ...this.held };
  }

  pad() {
    const gp = this.scene.input.gamepad;
    return gp && gp.total ? gp.getPad(0) : null;
  }

  update() {
    const k = this.k, p = this.pad();
    const ax = p ? p.leftStick.x : 0;
    const ay = p ? p.leftStick.y : 0;
    const btn = (i) => !!(p && p.buttons[i] && p.buttons[i].pressed);
    const h = this.held;
    h.left = k.left.isDown || k.a.isDown || touch.left || ax < -0.4 || btn(14);
    h.right = k.right.isDown || k.d.isDown || touch.right || ax > 0.4 || btn(15);
    h.up = k.up.isDown || k.w.isDown || ay < -0.5 || btn(12);
    h.down = k.down.isDown || k.s.isDown || touch.down || ay > 0.5 || btn(13);
    h.jump = k.space.isDown || k.z.isDown || k.up.isDown || k.w.isDown || touch.jump || btn(0);
    h.attack = k.x.isDown || k.j.isDown || touch.attack || btn(2);
    h.dash = k.shift.isDown || k.c.isDown || k.k.isDown || k.l.isDown || touch.dash || btn(1) || btn(5) || btn(7);
    h.interact = k.e.isDown || k.enter.isDown || touch.interact || btn(3);
    for (const a of ACTIONS) {
      this.pressed[a] = h[a] && !this.prev[a];
      this.released[a] = !h[a] && this.prev[a];
      this.prev[a] = h[a];
    }
  }

  get dir() { return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0); }
}
