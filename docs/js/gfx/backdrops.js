import { canvasTex, bands, disc, ridgeFn, fillRidge, wrap, rng, alpha, mix } from './draw.js';

// Layers are painted at half resolution and displayed at 2x for chunky pixels.
const W = 512;
const H = 272;

function stars(ctx, r, n, maxY) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * maxY);
    const b = r();
    ctx.fillStyle = b > 0.92 ? '#ffffff' : b > 0.6 ? 'rgba(255,255,255,0.7)' : 'rgba(200,210,255,0.4)';
    ctx.fillRect(x, y, 1, 1);
    if (b > 0.97) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
  }
}

function glowDisc(ctx, x, y, r, color, layers = 5) {
  for (let i = layers; i > 0; i--) disc(ctx, x, y, r + i * 4, alpha(color, 0.05));
}

function pine(ctx, x, base, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1, base - 4, 2, 4);
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const w = Math.max(1, Math.floor((t * h) / 3.2 + ((y % 4) === 0 ? 1 : 0)));
    ctx.fillRect(x - w, base - h + y - 2, w * 2, 1);
  }
}

const THEMES = {
  campus: [
    { f: 0.0, draw(ctx, r) {
      bands(ctx, 0, 0, W, H, ['#070a24', '#141648', '#2c2466', '#5a3a7e', '#9a5a8a'], 28);
      stars(ctx, r, 220, 170);
      glowDisc(ctx, 380, 58, 22, '#f4ecd8', 6);
      disc(ctx, 380, 58, 22, '#f4ecd8');
      disc(ctx, 372, 52, 5, '#e0d6c0'); disc(ctx, 388, 66, 4, '#e0d6c0'); disc(ctx, 386, 48, 2, '#e0d6c0');
    } },
    { f: 0.06, draw(ctx) {
      const base = ridgeFn(W, 11, 162, 22, 5);
      const f = (x) => {
        let dx = Math.abs(x - 170); dx = Math.min(dx, W - dx);
        return base(x) - 62 * Math.exp(-((dx / 46) ** 2)); // Pikes Peak
      };
      fillRidge(ctx, W, H, f, '#1d1748');
      // moonlit rim + snow cap on the summit only
      for (let x = 0; x < W; x++) {
        const y = Math.round(f(x));
        const slope = f(x + 1) - f(x);
        if (slope > 0) { ctx.fillStyle = '#3a3274'; ctx.fillRect(x, y, 1, 2); }
        if (y < 126) {
          const depth = Math.min(16, 126 - y + 4);
          ctx.fillStyle = slope > 0 ? '#e6e0ff' : '#a49ad8';
          ctx.fillRect(x, y, 1, depth);
          if (x % 3 === 0) { ctx.fillStyle = '#1d1748'; ctx.fillRect(x, y + depth - 2, 1, 2); }
        }
      }
    } },
    { f: 0.14, draw(ctx) { fillRidge(ctx, W, H, ridgeFn(W, 23, 188, 14, 6), '#17123a'); } },
    { f: 0.28, draw(ctx, r) {
      const g = ridgeFn(W, 37, 206, 6, 4);
      fillRidge(ctx, W, H, g, '#110d2e');
      for (let x = 0; x < W; x += 5 + Math.floor(r() * 9)) {
        const h = 16 + Math.floor(r() * 26);
        wrap(W, x - 12, 24, (xx) => pine(ctx, xx + 12, Math.round(g(x)) + 2, h, '#110d2e'));
      }
    } },
    { f: 0.5, draw(ctx, r) {
      let x = 0;
      while (x < W) {
        const w = 40 + Math.floor(r() * 60), h = 36 + Math.floor(r() * 60);
        const top = 236 - h;
        const tower = r() > 0.8;
        wrap(W, x, w, (xx) => {
          ctx.fillStyle = '#0d0b26'; ctx.fillRect(xx, top, w, H - top);
          if (tower) { ctx.fillRect(xx + w / 2 - 6, top - 28, 12, 28); ctx.fillRect(xx + w / 2 - 2, top - 36, 4, 8); ctx.fillStyle = '#ffd27a'; ctx.fillRect(xx + w / 2 - 3, top - 22, 6, 6); }
          else if (r() > 0.5) { for (let i = 0; i < 8; i++) { ctx.fillStyle = '#0d0b26'; ctx.fillRect(xx + i * 2, top - 8 + i, w - i * 4, 1); } }
          for (let wy = top + 6; wy < 230; wy += 7) for (let wx = xx + 4; wx < xx + w - 4; wx += 6) {
            ctx.fillStyle = r() > 0.62 ? '#ffd27a' : '#1d1a44';
            ctx.fillRect(wx, wy, 3, 4);
          }
        });
        x += w + 4 + Math.floor(r() * 30);
      }
      // street lamps
      for (let lx = 20; lx < W; lx += 64) {
        ctx.fillStyle = '#0d0b26'; ctx.fillRect(lx, 196, 2, 50);
        ctx.fillStyle = '#ffe7a8'; ctx.fillRect(lx - 2, 194, 6, 3);
        for (let i = 1; i < 5; i++) disc(ctx, lx + 1, 196, i * 4, 'rgba(255,220,140,0.05)');
      }
    } },
  ],

  factory: [
    { f: 0.0, draw(ctx) {
      bands(ctx, 0, 0, W, 236, ['#1a0f2e', '#4a1d4a', '#a8385a', '#ff7b3a', '#ffc46b'], 30);
      ctx.fillStyle = '#ffc46b'; ctx.fillRect(0, 236, W, H - 236);
      glowDisc(ctx, 256, 168, 46, '#ffd27a', 7);
      for (let y = -46; y <= 46; y++) {
        const w = Math.floor(Math.sqrt(46 * 46 - y * y));
        ctx.fillStyle = mix('#fff1a8', '#ff6a3a', (y + 46) / 92);
        ctx.fillRect(256 - w, 168 + y, w * 2, 1);
      }
      ctx.fillStyle = '#ff8a4a';
      for (let i = 0, y = 176; i < 6; i++, y += 4 + i) ctx.fillRect(200, y, 112, 1 + Math.floor(i / 2));
    } },
    { f: 0.08, draw(ctx, r) {
      let x = 0;
      while (x < W) {
        const w = 30 + Math.floor(r() * 50), h = 20 + Math.floor(r() * 40), top = 206 - h;
        wrap(W, x, w, (xx) => {
          ctx.fillStyle = '#5a2140'; ctx.fillRect(xx, top, w, H - top);
          if (r() > 0.4) {
            const sx = xx + 6 + Math.floor(r() * (w - 12)), sh = 40 + Math.floor(r() * 50);
            ctx.fillRect(sx, top - sh, 6, sh);
            ctx.fillStyle = '#ff9a5a'; ctx.fillRect(sx, top - sh + 6, 6, 2);
            for (let i = 0; i < 6; i++) disc(ctx, sx + 3 + i * 6, top - sh - 6 - i * 7, 5 + i * 2, 'rgba(120,70,90,0.22)');
          }
        });
        x += w + Math.floor(r() * 20);
      }
    } },
    { f: 0.2, draw(ctx, r) {
      let x = 0;
      while (x < W) {
        const w = 60 + Math.floor(r() * 50), top = 196 + Math.floor(r() * 20);
        wrap(W, x, w, (xx) => {
          ctx.fillStyle = '#3a1533'; ctx.fillRect(xx, top, w, H - top);
          for (let s = 0; s < w; s += 14) for (let i = 0; i < 10; i++) ctx.fillRect(xx + s + i, top - 10 + i, 14 - i, 1);
          for (let wy = top + 8; wy < 240; wy += 10) for (let wx = xx + 4; wx < xx + w - 6; wx += 8) {
            ctx.fillStyle = r() > 0.55 ? '#ff9a3a' : '#4a1d3d'; ctx.fillRect(wx, wy, 4, 5);
          }
        });
        x += w + 6;
      }
    } },
    { f: 0.45, draw(ctx) {
      ctx.fillStyle = '#1d0b1e';
      ctx.fillRect(0, 18, W, 3); ctx.fillRect(0, 36, W, 3);
      for (let x = 0; x < W; x += 16) { for (let i = 0; i < 15; i++) ctx.fillRect(x + i, 21 + i, 2, 1); }
      for (let x = 40; x < W; x += 256) { ctx.fillRect(x, 18, 5, H - 18); ctx.fillRect(x - 4, 228, 13, 4); }
      for (let x = 120; x < W; x += 128) {
        ctx.fillRect(x, 39, 1, 30);
        ctx.fillStyle = '#ffb347'; ctx.fillRect(x - 3, 69, 7, 2);
        ctx.fillStyle = 'rgba(255,180,90,0.06)';
        for (let k = 0; k < 40; k++) ctx.fillRect(x - 3 - k * 0.6, 71 + k, 7 + k * 1.2, 1);
        ctx.fillStyle = '#1d0b1e';
      }
    } },
  ],

  kennedy: [
    { f: 0.0, draw(ctx, r) {
      bands(ctx, 0, 0, W, 190, ['#22184a', '#5a2a6e', '#b8466e', '#ff8a5c', '#ffd08a'], 30);
      glowDisc(ctx, 300, 186, 34, '#fff1c1', 7);
      disc(ctx, 300, 186, 34, '#fff1c1');
      bands(ctx, 0, 190, W, H, ['#5a3a7a', '#2e2a62', '#1a1a44'], 10);
      for (let y = 192; y < H; y += 3) {
        const spread = 30 + (y - 190) * 1.2;
        for (let i = 0; i < 4; i++) {
          const x = 300 + (r() - 0.5) * spread * 2;
          ctx.fillStyle = 'rgba(255,214,160,0.55)'; ctx.fillRect(x, y, 4 + r() * 12, 1);
        }
      }
      ctx.fillStyle = 'rgba(255,170,190,0.45)';
      for (let i = 0; i < 14; i++) ctx.fillRect(r() * W, 40 + r() * 110, 30 + r() * 80, 2);
    } },
    { f: 0.07, draw(ctx) {
      const c = '#3a2a5a';
      ctx.fillStyle = c;
      // big assembly building
      ctx.fillRect(60, 120, 80, 72); ctx.fillRect(140, 150, 30, 42);
      ctx.fillStyle = '#4a3870'; for (let x = 64; x < 136; x += 8) ctx.fillRect(x, 126, 2, 62);
      ctx.fillStyle = c;
      // launch towers
      for (const tx of [300, 420]) {
        ctx.fillRect(tx, 110, 10, 82); for (let y = 112; y < 190; y += 8) ctx.fillRect(tx - 4, y, 18, 1);
        ctx.fillStyle = '#ff4a4a'; ctx.fillRect(tx + 3, 106, 4, 3); ctx.fillStyle = c;
      }
      ctx.fillRect(0, 190, W, 4);
    } },
    { f: 0.22, draw(ctx, r) {
      const g = ridgeFn(W, 77, 212, 5, 3);
      fillRidge(ctx, W, H, g, '#2a1a3d');
      for (let x = 10; x < W; x += 40 + Math.floor(r() * 50)) {
        const base = Math.round(g(x)), h = 30 + Math.floor(r() * 26), lean = (r() - 0.5) * 0.5;
        wrap(W, x - 30, 60, (xx) => {
          const px = xx + 30;
          ctx.fillStyle = '#2a1a3d';
          for (let y = 0; y < h; y++) ctx.fillRect(px + Math.round(lean * y), base - y, 3, 1);
          const tx = px + Math.round(lean * h), ty = base - h;
          for (let a = 0; a < 6; a++) {
            const ang = (a / 6) * Math.PI * 2;
            for (let k = 0; k < 14; k++) ctx.fillRect(tx + Math.cos(ang) * k, ty + Math.sin(ang) * k * 0.5 + (k * k) / 30, 2, 2);
          }
        });
      }
    } },
    { f: 0.45, draw(ctx, r) {
      ctx.fillStyle = '#150c22';
      for (let x = 0; x < W; x++) { const h = 6 + Math.floor(Math.abs(Math.sin(x * 0.7)) * 10 * r()); ctx.fillRect(x, 236 - h, 1, h + 40); }
      for (let x = 0; x < W; x += 24) ctx.fillRect(x, 214, 2, 30);
      ctx.fillRect(0, 216, W, 1); ctx.fillRect(0, 222, W, 1);
    } },
  ],

  night: [
    { f: 0.0, draw(ctx, r) {
      bands(ctx, 0, 0, W, H, ['#02040b', '#081024', '#101c40', '#1c2a5a'], 26);
      stars(ctx, r, 260, 200);
      ctx.fillStyle = '#d8e4ff'; disc(ctx, 90, 50, 12, '#d8e4ff'); disc(ctx, 95, 46, 11, '#081024');
    } },
    { f: 0.06, draw(ctx) {
      const c = '#18224a';
      // floodlight beams
      for (const [x, ang] of [[120, -0.5], [140, 0.35], [380, -0.25], [400, 0.5]]) {
        for (let y = 0; y < 170; y++) {
          const w = 2 + y * 0.22;
          ctx.fillStyle = 'rgba(160,210,255,0.05)';
          ctx.fillRect(x + ang * (170 - y) * 0.6 - w / 2, y, w, 1);
        }
      }
      ctx.fillStyle = c;
      ctx.fillRect(0, 196, W, H);
      for (const tx of [120, 380]) {
        ctx.fillRect(tx, 96, 14, 100); for (let y = 98; y < 196; y += 8) ctx.fillRect(tx - 5, y, 24, 1);
        ctx.fillRect(tx + 22, 120, 12, 76); ctx.fillRect(tx + 24, 106, 8, 14); ctx.fillRect(tx + 26, 98, 4, 8);
        ctx.fillStyle = '#ff3b3b'; ctx.fillRect(tx + 5, 92, 4, 3); ctx.fillRect(tx + 5, 140, 3, 2); ctx.fillStyle = c;
      }
    } },
    { f: 0.2, draw(ctx, r) {
      for (let x = 0; x < W; x += 46) {
        const h = 90 + Math.floor(r() * 50), top = 240 - h;
        ctx.fillStyle = '#0d1430'; ctx.fillRect(x, top, 38, H - top);
        ctx.fillStyle = '#1a2450'; ctx.fillRect(x, top, 38, 2);
        for (let y = top + 6; y < 236; y += 6) {
          ctx.fillStyle = '#121a3a'; ctx.fillRect(x + 3, y, 32, 4);
          for (let k = 0; k < 4; k++) {
            const v = r();
            ctx.fillStyle = v > 0.8 ? '#4dff9a' : v > 0.65 ? '#ffb347' : v > 0.55 ? '#5ad1ff' : '#1a2246';
            ctx.fillRect(x + 6 + k * 3, y + 1, 1, 1);
          }
        }
      }
    } },
    { f: 0.45, draw(ctx) {
      ctx.fillStyle = '#060a18';
      ctx.fillRect(0, 30, W, 8); ctx.fillRect(0, 38, W, 2);
      for (let x = 0; x < W; x += 32) ctx.fillRect(x, 26, 2, 16);
      for (let x = 10; x < W; x += 96) {
        for (let k = 0; k < 60; k++) ctx.fillRect(x + k, 40 + Math.sin((k / 60) * Math.PI) * 26, 2, 2);
        for (let k = 0; k < 40; k++) ctx.fillRect(x + 50 + k, 40 + Math.sin((k / 40) * Math.PI) * 16, 1, 1);
      }
    } },
  ],

  cloud: [
    { f: 0.0, draw(ctx, r) {
      bands(ctx, 0, 0, W, H, ['#070b26', '#141f58', '#24439a', '#3a86d0', '#8fe8ff'], 30);
      stars(ctx, r, 120, 90);
      for (let k = 0; k < 3; k++) {
        const col = k === 1 ? '#ff5ad1' : '#4dffc3';
        for (let x = 0; x < W; x++) {
          const y = 40 + k * 18 + Math.sin((x / W) * Math.PI * 2 * (k + 1) + k) * 14;
          ctx.fillStyle = alpha(col, 0.12); ctx.fillRect(x, y, 1, 10 + k * 4);
          ctx.fillStyle = alpha(col, 0.08); ctx.fillRect(x, y - 6, 1, 6);
        }
      }
    } },
    { f: 0.06, draw(ctx, r) {
      for (let i = 0; i < 6; i++) {
        const x = Math.floor((i / 6) * W + r() * 40), y = 110 + Math.floor(r() * 50), w = 40 + Math.floor(r() * 30);
        wrap(W, x - 4, w + 8, (xx) => {
          for (let k = 0; k < 18; k++) { ctx.fillStyle = mix('#2a3a7a', '#141f58', k / 18); ctx.fillRect(xx + k * (w / 36), y + k, w - k * (w / 18), 1); }
          ctx.fillStyle = '#3ab7d8'; ctx.fillRect(xx, y - 2, w, 3);
          for (let t = 0; t < 3; t++) {
            const tx = xx + 6 + t * (w / 3), th = 10 + Math.floor(r() * 16);
            ctx.fillStyle = '#1b2b66'; ctx.fillRect(tx, y - 2 - th, 7, th);
            ctx.fillStyle = r() > 0.5 ? '#4dffc3' : '#ff5ad1'; ctx.fillRect(tx + 2, y - th + 2, 3, 1); ctx.fillRect(tx + 2, y - th + 6, 3, 1);
          }
        });
      }
    } },
    { f: 0.15, draw(ctx, r) {
      for (let i = 0; i < 40; i++) {
        const x = Math.floor(r() * W), y = 190 + Math.floor(r() * 40), rad = 10 + Math.floor(r() * 18);
        wrap(W, x - rad, rad * 2, (xx) => disc(ctx, xx + rad, y, rad, 'rgba(190,230,255,0.35)'));
      }
      ctx.fillStyle = 'rgba(190,230,255,0.35)'; ctx.fillRect(0, 214, W, H);
    } },
    { f: 0.35, draw(ctx, r) {
      for (let x = 6; x < W; x += 18 + Math.floor(r() * 30)) {
        const col = r() > 0.6 ? '#ff5ad1' : '#4dffc3';
        const y0 = Math.floor(r() * 120);
        for (let y = y0; y < y0 + 90; y += 5) { ctx.fillStyle = alpha(col, 0.25 + ((y - y0) / 90) * 0.4); ctx.fillRect(x, y, 1, 3); }
      }
      for (let i = 0; i < 30; i++) {
        const x = Math.floor(r() * W), y = 236 + Math.floor(r() * 20), rad = 14 + Math.floor(r() * 16);
        wrap(W, x - rad, rad * 2, (xx) => disc(ctx, xx + rad, y, rad, 'rgba(232,248,255,0.55)'));
      }
    } },
  ],
};

export function createBackdrop(scene, theme) {
  const defs = THEMES[theme];
  const layers = defs.map((d, i) => {
    const key = `bg_${theme}_${i}`;
    if (!scene.textures.exists(key)) canvasTex(scene, key, W, H, (ctx) => d.draw(ctx, rng(1000 + i * 31 + theme.length)));
    const ts = scene.add.tileSprite(0, 0, 480, H, key).setOrigin(0).setScrollFactor(0).setScale(2).setDepth(-100 + i);
    return { ts, f: d.f };
  });
  return {
    layers,
    update(cam, extra = 0) {
      for (const l of layers) l.ts.tilePositionX = ((cam.scrollX + extra) * l.f) / 2;
    },
  };
}
