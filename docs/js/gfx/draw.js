// Small pixel-art drawing toolkit shared by textures.js and backdrops.js.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb(r, g, b, a = 1) {
  return a >= 1 ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}
export function mix(c1, c2, t) {
  const a = hex(c1), b = hex(c2);
  return rgb(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}
export function alpha(c, a) {
  const [r, g, b] = hex(c);
  return rgb(r, g, b, a);
}

// Discrete banded gradient across several colour stops (retro look).
export function bands(ctx, x, y0, w, y1, stops, steps = 24) {
  const h = y1 - y0;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const seg = Math.min(stops.length - 2, Math.floor(t * (stops.length - 1)));
    const lt = t * (stops.length - 1) - seg;
    ctx.fillStyle = mix(stops[seg], stops[seg + 1], lt);
    const ya = Math.floor(y0 + (h * i) / steps);
    const yb = Math.floor(y0 + (h * (i + 1)) / steps);
    ctx.fillRect(x, ya, w, yb - ya);
  }
}

export function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
  }
}

export function ring(ctx, cx, cy, r, thick, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const wo = Math.floor(Math.sqrt(r * r - y * y));
    const ri = r - thick;
    const wi = Math.abs(y) < ri ? Math.floor(Math.sqrt(ri * ri - y * y)) : -1;
    if (wi < 0) ctx.fillRect(Math.round(cx - wo), Math.round(cy + y), wo * 2 + 1, 1);
    else {
      ctx.fillRect(Math.round(cx - wo), Math.round(cy + y), wo - wi, 1);
      ctx.fillRect(Math.round(cx + wi + 1), Math.round(cy + y), wo - wi, 1);
    }
  }
}

// Periodic ridge: integer harmonics so the layer tiles seamlessly over width W.
export function ridgeFn(W, seed, base, amp, harmonics = 6) {
  const r = rng(seed);
  const terms = Array.from({ length: harmonics }, (_, i) => ({ k: i + 1, a: (r() * amp) / (i + 1), p: r() * Math.PI * 2 }));
  return (x) => base + terms.reduce((s, t) => s + t.a * Math.sin((2 * Math.PI * t.k * x) / W + t.p), 0);
}
export function fillRidge(ctx, W, H, f, color) {
  ctx.fillStyle = color;
  for (let x = 0; x < W; x++) {
    const y = Math.round(f(x));
    ctx.fillRect(x, y, 1, H - y);
  }
}

// Draw something at x and its wrapped copies so layers tile horizontally.
export function wrap(W, x, w, fn) {
  fn(x);
  if (x + w > W) fn(x - W);
  if (x < 0) fn(x + W);
}

// Draw a sprite from string rows + palette.
export function pix(ctx, rows, pal, ox = 0, oy = 0, s = 1) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = pal[row[x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(ox + x * s, oy + y * s, s, s);
    }
  });
}

export function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h);
  t.refresh();
  return t;
}

// Canvas texture laid out as a horizontal strip of n frames.
export function stripTex(scene, key, fw, fh, n, drawFrame) {
  const t = canvasTex(scene, key, fw * n, fh, (ctx) => {
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(i * fw, 0);
      drawFrame(ctx, i, fw, fh);
      ctx.restore();
    }
  });
  for (let i = 0; i < n; i++) t.add(i, 0, i * fw, 0, fw, fh);
  return t;
}
