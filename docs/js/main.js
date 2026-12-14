import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { StageScene } from './scenes/StageScene.js';
import { EndScene } from './scenes/EndScene.js';
import { ui } from './ui.js';
import { DEBUG } from './state.js';

window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message || e)));
window.addEventListener('unhandledrejection', (e) => window.__errors.push(String(e.reason && (e.reason.stack || e.reason))));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#05060d',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 1500 }, debug: DEBUG.physics, tileBias: 24 } },
  input: { gamepad: true, activePointers: 3 },
  render: { antialias: false },
  scene: [BootScene, TitleScene, StageScene, EndScene],
});
window.__game = game;

// Modals pause the running stage; closing one resumes it with a short input lock
// so the key that closed the modal doesn't also act in-game.
ui.on('modal', (open) => {
  const s = game.scene.getScene('stage');
  if (!s || !s.sys || !s.sys.settings) return;
  if (open && s.sys.isActive()) s.scene.pause();
  else if (!open && s.sys.isPaused()) { s.scene.resume(); s.inputLockT = 0.25; }
});
ui.on('pause', () => {
  const s = game.scene.getScene('stage');
  if (s && s.sys.isActive()) s.openPause();
});
