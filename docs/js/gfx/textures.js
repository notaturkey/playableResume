import { canvasTex, stripTex, pix, disc, ring, mix, alpha, rng } from './draw.js';

// Tile palettes per stage theme.
export const THEMES = {
  campus: { top: '#5fd08a', topHi: '#a6f0b4', topLo: '#2f8a5a', fill: '#2a2347', fill2: '#342b58', line: '#1b1633', accent: '#ffd27a', plat: '#8a6a4a', platHi: '#c49a6c' },
  factory: { top: '#8a93a6', topHi: '#d0d6e2', topLo: '#5a6172', fill: '#3a2f3f', fill2: '#46394b', line: '#221a26', accent: '#ffb347', plat: '#5a6172', platHi: '#a7b0c2', hazard: true },
  kennedy: { top: '#d8c7b0', topHi: '#fff1dc', topLo: '#a8927a', fill: '#6f5d5a', fill2: '#7d6a66', line: '#4a3c3d', accent: '#ffcf4a', plat: '#c9b49a', platHi: '#fff1dc' },
  night: { top: '#4a5a8a', topHi: '#7fe0ff', topLo: '#2c3760', fill: '#161c33', fill2: '#1c2440', line: '#0c1022', accent: '#5ad1ff', plat: '#3a4670', platHi: '#7fe0ff', grate: true },
  cloud: { top: '#7af7ff', topHi: '#e8feff', topLo: '#3ab7d8', fill: '#18234a', fill2: '#1e2c5a', line: '#0f1634', accent: '#ff5ad1', plat: '#3ab7d8', platHi: '#e8feff', circuit: true },
};

function tiles(scene, theme) {
  const p = THEMES[theme];
  const r = rng(theme.length * 977);
  const P = 2;

  const fillBase = (ctx) => {
    ctx.fillStyle = p.fill;
    ctx.fillRect(0, 0, 32, 32);
    // brick / plate pattern
    ctx.fillStyle = p.fill2;
    for (let y = 0; y < 32; y += 8) {
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = -8; x < 32; x += 16) ctx.fillRect(x + off + 1, y + 1, 14, 6);
    }
    ctx.fillStyle = p.line;
    for (let i = 0; i < 5; i++) ctx.fillRect(Math.floor(r() * 16) * P, Math.floor(r() * 16) * P, P, P);
    if (p.circuit) {
      ctx.fillStyle = alpha(p.top, 0.35);
      ctx.fillRect(4, 14, 16, 2); ctx.fillRect(18, 14, 2, 12); ctx.fillRect(18, 24, 10, 2);
      ctx.fillStyle = p.accent; ctx.fillRect(26, 22, 4, 4);
    }
    if (p.grate) {
      ctx.fillStyle = p.line;
      for (let x = 2; x < 32; x += 6) ctx.fillRect(x, 0, 2, 32);
    }
  };

  canvasTex(scene, `tile_${theme}_fill`, 32, 32, (ctx) => fillBase(ctx));
  canvasTex(scene, `tile_${theme}_top`, 32, 32, (ctx) => {
    fillBase(ctx);
    ctx.fillStyle = p.topLo; ctx.fillRect(0, 0, 32, 10);
    ctx.fillStyle = p.top; ctx.fillRect(0, 0, 32, 8);
    ctx.fillStyle = p.topHi; ctx.fillRect(0, 0, 32, 2);
    if (theme === 'campus') {
      // grass tufts hanging over the edge
      ctx.fillStyle = p.top;
      for (let x = 0; x < 32; x += 4) ctx.fillRect(x, 8, 2, 2 + ((x * 7) % 3) * 2);
      ctx.fillStyle = p.topHi; ctx.fillRect(6, 2, 2, 2); ctx.fillRect(22, 4, 2, 2);
    }
    if (p.hazard) {
      for (let x = 0; x < 32; x += 8) { ctx.fillStyle = '#ffcf4a'; ctx.fillRect(x, 6, 4, 4); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x + 4, 6, 4, 4); }
    }
    if (theme === 'kennedy') { ctx.fillStyle = p.accent; ctx.fillRect(0, 4, 32, 2); }
    if (theme === 'night' || theme === 'cloud') { ctx.fillStyle = alpha(p.topHi, 0.8); ctx.fillRect(0, 8, 32, 2); }
  });
  canvasTex(scene, `tile_${theme}_plat`, 32, 14, (ctx) => {
    ctx.fillStyle = p.plat; ctx.fillRect(0, 0, 32, 10);
    ctx.fillStyle = p.platHi; ctx.fillRect(0, 0, 32, 2);
    ctx.fillStyle = mix(p.plat, '#000000', 0.4); ctx.fillRect(0, 8, 32, 2);
    ctx.fillRect(2, 10, 4, 4); ctx.fillRect(26, 10, 4, 4);
    ctx.fillStyle = mix(p.plat, '#000000', 0.25);
    ctx.fillRect(10, 4, 2, 2); ctx.fillRect(20, 4, 2, 2);
  });
  canvasTex(scene, `spike_${theme}`, 32, 32, (ctx) => {
    for (let i = 0; i < 4; i++) {
      const x0 = i * 8;
      for (let y = 0; y < 8; y++) {
        ctx.fillStyle = y < 2 ? '#ffd1dc' : y < 5 ? '#ff4d6d' : '#a0153e';
        const w = Math.max(1, y);
        ctx.fillRect(x0 + 4 - w / 2, 16 + y * 2, w, 2);
      }
    }
    ctx.fillStyle = '#5a0a24'; ctx.fillRect(0, 30, 32, 2);
  });
}

function conveyor(scene) {
  canvasTex(scene, 'conveyor', 32, 32, (ctx) => {
    ctx.fillStyle = '#2a2a33'; ctx.fillRect(0, 0, 32, 12);
    ctx.fillStyle = '#ffb347';
    // chevrons pointing right
    for (let y = 0; y < 3; y++) { ctx.fillRect(8 + y * 2, 3 + y * 2, 4, 2); ctx.fillRect(8 + y * 2, 7 - y * 2 + 0, 4, 2); }
    ctx.fillRect(24, 3, 2, 6);
    ctx.fillStyle = '#5a5a66'; ctx.fillRect(0, 0, 32, 2); ctx.fillRect(0, 10, 32, 2);
    ctx.fillStyle = '#3a2f3f'; ctx.fillRect(0, 12, 32, 20);
    ctx.fillStyle = '#8a93a6';
    for (let x = 4; x < 32; x += 12) disc(ctx, x, 20, 4, '#5a6172');
  });
}

function particles(scene) {
  canvasTex(scene, 'px', 4, 4, (ctx) => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 4, 4); });
  canvasTex(scene, 'soft', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  canvasTex(scene, 'ringfx', 64, 64, (ctx) => ring(ctx, 32, 32, 30, 3, '#ffffff'));
  canvasTex(scene, 'spark', 8, 8, (ctx) => { ctx.fillStyle = '#fff'; ctx.fillRect(3, 0, 2, 8); ctx.fillRect(0, 3, 8, 2); });
  canvasTex(scene, 'smoke', 32, 32, (ctx) => { disc(ctx, 16, 16, 14, 'rgba(255,255,255,0.55)'); disc(ctx, 13, 13, 8, 'rgba(255,255,255,0.35)'); });
}

function pickups(scene) {
  // Gem: white so it can be tinted per stage colour.
  canvasTex(scene, 'gem', 14, 14, (ctx) => pix(ctx, [
    '....aaaaaa....',
    '...abbbbbba...',
    '..abwwbbbbba..',
    '.abwwbbbbbbba.',
    'abbbbbbbbbbbba',
    'accccccccccca.',
    '.accccccccca..',
    '..acccccccca..',
    '...acccccca...',
    '....acccca....',
    '.....acca.....',
    '......aa......',
  ], { a: '#9aa3b5', b: '#ffffff', c: '#d9dee8', w: '#ffffff' }));
  canvasTex(scene, 'book', 14, 12, (ctx) => pix(ctx, [
    '.aaaaaaaaaaa..',
    'abbbbbbbbbbba.',
    'abwbbbbbbbbba.',
    'abbbbbbbbbbba.',
    'abbbyyyyybbba.',
    'abbbbbbbbbbba.',
    'abbbbbbbbbbba.',
    'abbbbbbbbbbba.',
    'appppppppppppa',
    'aoooooooooooa.',
    '.aaaaaaaaaaa..',
  ], { a: '#1a1430', b: '#ffffff', w: '#ffffff', y: '#ffd27a', p: '#f4ecd8', o: '#c9bca0' }));
  canvasTex(scene, 'heart', 9, 8, (ctx) => pix(ctx, [
    '.aa...aa.',
    'aRRa.aRRa',
    'aRwRaRRRa',
    'aRRRRRRRa',
    '.aRRRRRa.',
    '..aRRRa..',
    '...aRa...',
    '....a....',
  ], { a: '#5a0a24', R: '#ff4d6d', w: '#ffd1dc' }));
}

function props(scene) {
  // Terminal: frame 0 unread (green), frame 1 read (blue)
  stripTex(scene, 'terminal', 18, 26, 2, (ctx, i) => {
    const scr = i ? '#4da6ff' : '#4dff9a';
    ctx.fillStyle = '#1a1d29'; ctx.fillRect(0, 0, 18, 14);
    ctx.fillStyle = '#3a4058'; ctx.fillRect(0, 0, 18, 1); ctx.fillRect(0, 0, 1, 14);
    ctx.fillStyle = mix(scr, '#000000', 0.7); ctx.fillRect(2, 2, 14, 10);
    ctx.fillStyle = scr;
    ctx.fillRect(3, 3, 6, 1); ctx.fillRect(3, 5, 10, 1); ctx.fillRect(3, 7, 8, 1); ctx.fillRect(3, 9, 3, 1);
    ctx.fillStyle = '#2a2f40'; ctx.fillRect(7, 14, 4, 6); ctx.fillRect(3, 20, 12, 3);
    ctx.fillStyle = '#4a5270'; ctx.fillRect(3, 20, 12, 1);
    ctx.fillStyle = '#12141d'; ctx.fillRect(1, 23, 16, 3);
  });
  stripTex(scene, 'checkpoint', 12, 32, 2, (ctx, i) => {
    ctx.fillStyle = '#3a4058'; ctx.fillRect(5, 6, 2, 26);
    ctx.fillStyle = '#5a6278'; ctx.fillRect(2, 28, 8, 4);
    const c = i ? '#4dffc3' : '#59607a';
    disc(ctx, 6, 5, 4, mix(c, '#000000', 0.3));
    disc(ctx, 6, 4, 3, c);
    if (i) { ctx.fillStyle = '#ffffff'; ctx.fillRect(5, 2, 2, 2); }
  });
  canvasTex(scene, 'sign', 22, 18, (ctx) => {
    ctx.fillStyle = '#3b2a1f'; ctx.fillRect(10, 10, 2, 8);
    ctx.fillStyle = '#6b4a32'; ctx.fillRect(0, 0, 22, 11);
    ctx.fillStyle = '#8f6646'; ctx.fillRect(1, 1, 20, 2);
    ctx.fillStyle = '#4a3324'; ctx.fillRect(3, 5, 16, 1); ctx.fillRect(3, 7, 12, 1);
  });
  canvasTex(scene, 'mplat', 96, 16, (ctx) => {
    ctx.fillStyle = '#2a3048'; ctx.fillRect(0, 2, 96, 12);
    ctx.fillStyle = '#7f8bb0'; ctx.fillRect(0, 0, 96, 3);
    ctx.fillStyle = '#e8eeff'; ctx.fillRect(0, 0, 96, 1);
    for (let x = 6; x < 96; x += 14) { ctx.fillStyle = '#4dffc3'; ctx.fillRect(x, 8, 4, 2); }
    ctx.fillStyle = '#151a2b'; ctx.fillRect(0, 13, 96, 3);
  });
  // Exit gate (white, tinted per stage)
  canvasTex(scene, 'gate', 48, 80, (ctx) => {
    ctx.fillStyle = '#2a2f45'; ctx.fillRect(0, 8, 8, 72); ctx.fillRect(40, 8, 8, 72);
    ctx.fillRect(0, 0, 48, 10);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 2, 44, 2); ctx.fillRect(2, 10, 2, 68); ctx.fillRect(44, 10, 2, 68);
    ctx.fillStyle = '#8d96b8'; ctx.fillRect(4, 74, 4, 6); ctx.fillRect(40, 74, 4, 6);
  });
  canvasTex(scene, 'crate', 18, 18, (ctx) => {
    ctx.fillStyle = '#7a4a24'; ctx.fillRect(0, 0, 18, 18);
    ctx.fillStyle = '#a8703a'; ctx.fillRect(1, 1, 16, 16);
    ctx.fillStyle = '#7a4a24'; ctx.fillRect(1, 8, 16, 2); ctx.fillRect(8, 1, 2, 16);
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(2, 2, 4, 2);
  });
  canvasTex(scene, 'shock', 28, 18, (ctx) => {
    for (let y = 0; y < 18; y++) {
      const w = Math.floor(14 * Math.sin((y / 18) * Math.PI) + 4);
      ctx.fillStyle = y < 4 ? '#fff6c8' : y < 10 ? '#ffb347' : '#ff5a3a';
      ctx.fillRect(14 - w / 2, 18 - y - 1, w, 1);
    }
  });
  canvasTex(scene, 'bullet', 10, 10, (ctx) => { disc(ctx, 5, 5, 4, '#ff2e63'); disc(ctx, 5, 5, 2, '#ffd1dc'); });
  canvasTex(scene, 'warnbullet', 12, 12, (ctx) => { disc(ctx, 6, 6, 5, '#ffcf4a'); ctx.fillStyle = '#2a1a00'; ctx.fillRect(5, 2, 2, 5); ctx.fillRect(5, 8, 2, 2); });
  canvasTex(scene, 'bolt', 12, 4, (ctx) => { ctx.fillStyle = '#4dffc3'; ctx.fillRect(0, 1, 12, 2); ctx.fillStyle = '#e8fffa'; ctx.fillRect(6, 1, 6, 2); });

  // OhSillyScope LED panel frame (the LEDs are drawn live)
  canvasTex(scene, 'oscope', 100, 92, (ctx) => {
    ctx.fillStyle = '#2a2f45'; ctx.fillRect(46, 60, 8, 32);
    ctx.fillStyle = '#1a1d29'; ctx.fillRect(30, 86, 40, 6);
    ctx.fillStyle = '#0a0c14'; ctx.fillRect(0, 0, 100, 64);
    ctx.fillStyle = '#3a4058'; ctx.fillRect(0, 0, 100, 3); ctx.fillRect(0, 61, 100, 3); ctx.fillRect(0, 0, 3, 64); ctx.fillRect(97, 0, 3, 64);
  });

  // Rocket + gantry (generic, stylised)
  canvasTex(scene, 'rocket', 28, 120, (ctx) => {
    ctx.fillStyle = '#e9e5dc';
    for (let y = 0; y < 22; y++) { const w = Math.min(12, 2 + y * 0.6); ctx.fillRect(14 - w, y, w * 2, 1); }
    ctx.fillRect(2, 22, 24, 78);
    ctx.fillStyle = '#ff8a3a'; ctx.fillRect(6, 40, 16, 46);
    ctx.fillStyle = '#d06a24'; ctx.fillRect(6, 40, 3, 46);
    ctx.fillStyle = '#c9c4ba'; ctx.fillRect(2, 22, 3, 78);
    ctx.fillStyle = '#2a2f45'; ctx.fillRect(10, 28, 8, 4);
    disc(ctx, 14, 14, 3, '#7fd8ff');
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(0, 92, 4, 20); ctx.fillRect(24, 92, 4, 20); ctx.fillRect(12, 96, 4, 16);
    ctx.fillStyle = '#3a3f55'; ctx.fillRect(6, 100, 16, 8);
    ctx.fillStyle = '#20232f'; ctx.fillRect(8, 108, 12, 12);
  });
  canvasTex(scene, 'gantry', 30, 150, (ctx) => {
    ctx.fillStyle = '#5a2f2a';
    ctx.fillRect(2, 0, 3, 150); ctx.fillRect(25, 0, 3, 150);
    for (let y = 4; y < 150; y += 12) { ctx.fillRect(2, y, 26, 2); for (let i = 0; i < 12; i++) ctx.fillRect(4 + i * 2, y + i, 2, 1); }
    ctx.fillStyle = '#ff3b3b'; ctx.fillRect(13, 0, 4, 3);
  });
  canvasTex(scene, 'pad', 140, 20, (ctx) => {
    ctx.fillStyle = '#4a4555'; ctx.fillRect(0, 4, 140, 16);
    ctx.fillStyle = '#6d6878'; ctx.fillRect(0, 4, 140, 3);
    ctx.fillStyle = '#ffcf4a'; for (let x = 0; x < 140; x += 16) ctx.fillRect(x, 0, 8, 4);
  });
  canvasTex(scene, 'console', 28, 30, (ctx) => {
    ctx.fillStyle = '#2a2f45'; ctx.fillRect(2, 8, 24, 22);
    ctx.fillStyle = '#4a5270'; ctx.fillRect(0, 6, 28, 4);
    ctx.fillStyle = '#ff3b3b'; disc(ctx, 14, 4, 4, '#ff3b3b');
    ctx.fillStyle = '#ffd1d1'; ctx.fillRect(12, 1, 3, 2);
    ctx.fillStyle = '#4dff9a'; ctx.fillRect(6, 14, 4, 2); ctx.fillRect(12, 14, 4, 2); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(18, 14, 4, 2);
  });
}

function enemies(scene) {
  const glitchRows = [
    '....mmmm....',
    '..mmMMMMmm..',
    '.mMMwwMMwwm.',
    '.mMMwkMMwkm.',
    'mMMMMMMMMMMm',
    'mMcMMMMMMcMm',
    'mMMMMccMMMMm',
    '.mMMMMMMMMm.',
    '..m.mMMm.m..',
    '..m..mm..m..',
    '.m........m.',
  ];
  const gpal = { m: '#4b1f78', M: '#9d4dff', w: '#ffffff', k: '#120a1f', c: '#ff4dd2' };
  stripTex(scene, 'glitch', 14, 12, 2, (ctx, i) => {
    pix(ctx, glitchRows, gpal, 1, 0);
    if (i) {
      // chromatic glitch slice
      ctx.fillStyle = 'rgba(77,255,240,0.85)'; ctx.fillRect(0, 4, 4, 2); ctx.fillRect(10, 6, 4, 1);
      ctx.fillStyle = 'rgba(255,77,210,0.85)'; ctx.fillRect(9, 3, 5, 1);
    }
  });
  stripTex(scene, 'turret', 16, 14, 2, (ctx, i) => {
    ctx.fillStyle = '#2a2f45'; ctx.fillRect(1, 4, 14, 10);
    ctx.fillStyle = '#4a5270'; ctx.fillRect(1, 4, 14, 2);
    ctx.fillStyle = '#12141d'; ctx.fillRect(0, 12, 16, 2);
    ctx.fillStyle = '#1a1d29'; ctx.fillRect(4, 0, 8, 6);
    const c = i ? '#ff2e63' : '#4dff9a';
    ctx.fillStyle = c; ctx.fillRect(6, 2, 4, 2);
    ctx.fillStyle = i ? '#ff2e63' : '#ffcf4a';
    // ✗ / ✓ glyph on the box
    if (i) { for (let k = 0; k < 4; k++) { ctx.fillRect(5 + k, 7 + k, 1, 1); ctx.fillRect(10 - k, 7 + k, 1, 1); } }
    else { ctx.fillRect(5, 9, 1, 1); ctx.fillRect(6, 10, 1, 1); ctx.fillRect(7, 9, 1, 1); ctx.fillRect(8, 8, 1, 1); ctx.fillRect(9, 7, 1, 1); }
  });
  stripTex(scene, 'drone', 14, 10, 2, (ctx, i) => {
    ctx.fillStyle = '#c8d0e8';
    if (i) { ctx.fillRect(0, 0, 5, 1); ctx.fillRect(9, 0, 5, 1); } else { ctx.fillRect(1, 0, 3, 1); ctx.fillRect(10, 0, 3, 1); }
    ctx.fillStyle = '#5a6278'; ctx.fillRect(2, 1, 1, 2); ctx.fillRect(11, 1, 1, 2);
    ctx.fillStyle = '#2a3048'; ctx.fillRect(2, 3, 10, 5);
    ctx.fillStyle = '#8a96c0'; ctx.fillRect(2, 3, 10, 1);
    ctx.fillStyle = '#4dffc3'; ctx.fillRect(5, 5, 4, 2);
    ctx.fillStyle = '#e8fffa'; ctx.fillRect(7, 5, 1, 1);
    ctx.fillStyle = '#151a2b'; ctx.fillRect(4, 8, 6, 2);
  });
}

function bosses(scene) {
  // "The 14-Hour Build": a hulking legacy build server.
  stripTex(scene, 'boss_build', 84, 112, 2, (ctx, i) => {
    const angry = i === 1;
    ctx.fillStyle = '#0e1120'; ctx.fillRect(4, 4, 76, 104);
    ctx.fillStyle = '#232a44'; ctx.fillRect(6, 6, 72, 100);
    ctx.fillStyle = '#39436b'; ctx.fillRect(6, 6, 72, 3); ctx.fillRect(6, 6, 3, 100);
    // clock screen
    ctx.fillStyle = '#05070d'; ctx.fillRect(12, 12, 60, 24);
    ctx.fillStyle = angry ? '#3a0a14' : '#0a2a1a'; ctx.fillRect(14, 14, 56, 20);
    // eyes
    const eye = angry ? '#ff2e63' : '#ffb347';
    ctx.fillStyle = eye;
    if (angry) { ctx.fillRect(18, 44, 16, 4); ctx.fillRect(50, 44, 16, 4); ctx.fillRect(20, 42, 6, 2); ctx.fillRect(58, 42, 6, 2); }
    else { ctx.fillRect(18, 42, 16, 6); ctx.fillRect(50, 42, 16, 6); }
    ctx.fillStyle = '#fff3e0'; ctx.fillRect(22, 44, 4, 2); ctx.fillRect(54, 44, 4, 2);
    // drive bays
    for (let r = 0; r < 5; r++) {
      const y = 56 + r * 9;
      ctx.fillStyle = '#151a2e'; ctx.fillRect(12, y, 60, 7);
      ctx.fillStyle = '#2f3858'; ctx.fillRect(12, y, 60, 1);
      for (let k = 0; k < 6; k++) {
        const on = (r * 7 + k * 3 + i) % 4 !== 0;
        ctx.fillStyle = on ? (angry ? '#ff5a3a' : '#4dff9a') : '#2a2f45';
        ctx.fillRect(16 + k * 9, y + 3, 3, 2);
      }
    }
    // cracks when angry
    if (angry) {
      ctx.fillStyle = '#ff2e63';
      const cr = [[60, 8], [58, 12], [61, 16], [57, 20], [60, 24]];
      cr.forEach(([x, y]) => ctx.fillRect(x, y + 40, 2, 4));
    }
    // feet + cables
    ctx.fillStyle = '#0e1120'; ctx.fillRect(8, 104, 16, 8); ctx.fillRect(60, 104, 16, 8);
    ctx.fillStyle = '#5a2f8a'; ctx.fillRect(0, 70, 6, 3); ctx.fillRect(0, 70, 3, 30); ctx.fillRect(78, 80, 6, 3); ctx.fillRect(81, 80, 3, 24);
  });

  // "The External Scan": a probing eye with a rotating radar ring.
  canvasTex(scene, 'scan_eye', 72, 72, (ctx) => {
    disc(ctx, 36, 36, 34, '#2a0a14');
    disc(ctx, 36, 36, 31, '#f2e8ec');
    disc(ctx, 36, 36, 20, '#c0153e');
    disc(ctx, 36, 36, 15, '#ff2e63');
    disc(ctx, 36, 36, 9, '#12040a');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(28, 26, 6, 4); ctx.fillRect(26, 30, 2, 2);
    ring(ctx, 36, 36, 31, 2, '#7a1030');
  });
  canvasTex(scene, 'scan_ring', 128, 128, (ctx) => {
    for (let a = 0; a < 360; a += 3) {
      if ((a / 3) % 5 > 2) continue;
      const rad = (a * Math.PI) / 180;
      ctx.fillStyle = a % 45 < 6 ? '#ffd1dc' : '#ff2e63';
      ctx.fillRect(64 + Math.cos(rad) * 58 - 2, 64 + Math.sin(rad) * 58 - 2, 4, 4);
    }
    for (let a = 0; a < 360; a += 90) {
      const rad = (a * Math.PI) / 180;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(64 + Math.cos(rad) * 48 - 3, 64 + Math.sin(rad) * 48 - 3, 6, 6);
    }
  });
}

export function buildTextures(scene) {
  particles(scene);
  pickups(scene);
  props(scene);
  enemies(scene);
  bosses(scene);
  conveyor(scene);
  for (const t of Object.keys(THEMES)) tiles(scene, t);
}
