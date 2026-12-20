// NO ROAD BACK - summons figures, part five: the legendary and ancient callings. The thunder tiger, glacier wyvern, void
// jelly, temple lion, moon hare and frost mammoth; then Garuda, the quetzal, the dream eater, the atlas golem, the white
// hart and Fenrir. Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, clamp01 = lib.clamp01, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }      // a see-through fill
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: wool, manes, snow
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  function bolt(ctx, x0, y0, x1, y1, seed, col, w, halo) {           // a jagged spark
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.7 + i * 1.31) - 0.5) * len * 0.45; ctx.lineTo(x0 + dx * i / 4 + nx * j, y0 + dy * i / 4 + ny * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3, 0.45);
    ink(ctx, col, w);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a feather or a petal from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function crescent(ctx, x, y, r, rot) {                              // a crescent's path, its horns toward rot
    ctx.beginPath(); ctx.arc(x, y, r, rot + 1, rot - 1 + TAU);
    ctx.arc(x + cos(rot) * r * 0.42, y + sin(rot) * r * 0.42, r * 0.8485, rot - 1.429, rot + 1.429, true); ctx.closePath();
  }
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
  function rings(ctx, x, y, r0, span, k, col, w, half) {              // three rings of a roar or a howl, spreading as it fades
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  // a tapering body along a spine (point 0 at the front): one closed path with rounded ends
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const AX = new Float64Array(32), AY = new Float64Array(32), BX = new Float64Array(32), BY = new Float64Array(32);
  function ribbon(ctx, q, fill, noStroke, wk) {
    const n = q.n, X = q.x, Y = q.y, W = q.w, m = wk || 1, e = n - 1;
    for (let i = 0; i < n; i++) {
      const a = i > 0 ? i - 1 : 0, b = i < e ? i + 1 : e;
      let dx = X[a] - X[b], dy = Y[a] - Y[b]; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d;
      const w = W[i] * m;
      AX[i] = X[i] - dy * w; AY[i] = Y[i] + dx * w; BX[i] = X[i] + dy * w; BY[i] = Y[i] - dx * w;
    }
    ctx.beginPath(); ctx.moveTo(AX[0], AY[0]);
    for (let i = 1; i < e; i++) ctx.quadraticCurveTo(AX[i], AY[i], (AX[i] + AX[i + 1]) / 2, (AY[i] + AY[i + 1]) / 2);
    ctx.lineTo(AX[e], AY[e]);
    let ex = X[e] - X[e - 1], ey = Y[e] - Y[e - 1], d = Math.sqrt(ex * ex + ey * ey) || 1;
    ctx.quadraticCurveTo(X[e] + ex / d * W[e] * m * 2, Y[e] + ey / d * W[e] * m * 2, BX[e], BY[e]);
    for (let i = e - 1; i > 0; i--) ctx.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[i - 1]) / 2, (BY[i] + BY[i - 1]) / 2);
    ctx.lineTo(BX[0], BY[0]);
    ex = X[0] - X[1]; ey = Y[0] - Y[1]; d = Math.sqrt(ex * ex + ey * ey) || 1;
    ctx.quadraticCurveTo(X[0] + ex / d * W[0] * m * 2, Y[0] + ey / d * W[0] * m * 2, AX[0], AY[0]);
    ctx.closePath(); if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  let FX = 1, FY = 0;                                                 // the way a spine points at one of its points; its right is (-FY, FX)
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  // a broad feathered wing in three bands, its flight feathers parted at the tips. o: span, chord, how far the tip lies back
  function plumeWing(ctx, s, o, f, sw, c0, c1, c2, rib, tip) {
    const sp = o.span * f, wx = o.x0 + 3.2 - sw * 0.35, wy = s * sp * 0.44, tx = o.x0 - o.back - sw, ty = s * sp, rx = o.x0 - o.ch, ry = s * 1.8, n = o.n;
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.6);
    ctx.quadraticCurveTo(o.x0 + 2.8 - sw * 0.1, s * sp * 0.2, wx, wy);
    ctx.quadraticCurveTo(o.x0 + 3 - sw * 0.6, s * sp * 0.82, tx, ty);
    let px = tx, py = ty;
    for (let i = 1; i <= n; i++) {
      const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q);
      ctx.lineTo((px + ex) / 2 + 1.5, (py + ey) / 2 + s * 0.3); ctx.lineTo(ex, ey); px = ex; py = ey;
    }
    ctx.closePath(); FS(ctx, c0);
    // the quills of the flight feathers, and their bright tips
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.6, ey - s * 0.2); ctx.lineTo(lerp(ex, wx, 0.5), lerp(ey, wy, 0.5)); }
    ink(ctx, rib, 0.45);
    if (tip) { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.5, ey - s * 0.15); ctx.lineTo(lerp(ex, wx, 0.16), lerp(ey, wy, 0.16)); } ink(ctx, tip, 1); }
    // the coverts: a scalloped band, then the bright leading edge
    const mx = o.x0 - o.ch * 0.56;
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.8); ctx.quadraticCurveTo(o.x0 + 2.6 - sw * 0.1, s * sp * 0.2, wx - 0.3, wy);
    ctx.quadraticCurveTo(o.x0 + 2 - sw * 0.6, s * sp * 0.62, o.x0 - o.back * 0.5 - sw * 0.8, s * sp * 0.76);
    for (let i = 1; i <= 4; i++) { const q = i / 4, ex = lerp(o.x0 - o.back * 0.5 - sw * 0.8, mx, q) - sin(q * PI) * o.bow * 0.5, ey = lerp(s * sp * 0.76, s * 1.9, q); ctx.quadraticCurveTo(ex + 1.6, ey + s * sp * 0.1, ex, ey); }
    ctx.closePath(); ctx.fillStyle = c1; ctx.fill(); ink(ctx, rib, 0.4);
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.9); ctx.quadraticCurveTo(o.x0 + 2.4 - sw * 0.1, s * sp * 0.2, wx - 0.6, wy - s * 0.3);
    ctx.quadraticCurveTo(o.x0 - sw * 0.4, s * sp * 0.4, o.x0 - o.ch * 0.25, s * 2); ctx.closePath(); ctx.fillStyle = c2; ctx.fill();
  }

  // ================= the thunder tiger =================
  const TSTRIPE = [-6.8, -4.5, -2.2, 0.1, 2.4, 4.7];
  CUSTOM.thundertiger = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const dash = jab(S.atk, 0.3), crouch = S.wind, cast = down ? 0 : S.cast;
    const fur = P.cloth, dark = P.clothD, white = T(k.white), spark = T(k.glow), mark = T(k.stripe), hot = T('#ffffff');
    const Lb = 9.4 + dash * 2.4 - crouch * 0.9, W = 4.4 - dash * 0.7 + crouch * 0.4, by = walk * 0.4, sx = Lb / 9.4;
    const q = Math.floor(t * 12 + id * 0.7), live = dash > 0.15 || cast > 0.1 || crouch > 0.5;
    const fk = down ? 0 : 0.5 + 0.5 * sin(t * 15 + id) * sin(t * 6.3 + id * 2);
    ctx.translate(dash * 5.2 - crouch * 2, 0);
    if (!down) glow(ctx, 0, 0, 13 + cast * 4, spark, 0.07 + cast * 0.14 + dash * 0.1);
    // ---- the streak a dash leaves
    if (dash > 0.1) for (const s of [-1, 1]) bolt(ctx, -Lb - 1, s * 2.6, -Lb - 11 - dash * 6, s * (3 + rnd(q + s) * 2.6), q * 3 + s, hot, 0.6, spark);
    // ---- the tail, ringed, a spark at its tip
    const w1 = (sin(t * 2.8 + id) * 2.8 + walk * 1.4) * (1 - dash * 0.7), w2 = sin(t * 2.8 + id - 1.3) * 3.8 * (1 - dash * 0.7);
    const tx = -Lb - 11 - dash * 1.5, cx = -Lb - 5.5;
    tube(ctx, -Lb + 1, 0, cx, w1, tx, w2, 1.8, fur);
    ctx.beginPath(); for (const m of [0.34, 0.52, 0.7, 0.86]) { const x = qx(-Lb + 1, cx, tx, m), y = qx(0, w1, w2, m); ctx.moveTo(x + 0.3, y - 0.9); ctx.lineTo(x - 0.3, y); ctx.lineTo(x + 0.3, y + 0.9); } ink(ctx, mark, 0.7);
    ell(ctx, tx, w2, 1.3, 1.1, mark);
    if (!down) glow(ctx, tx, w2, 1.8 + fk * 1.2, spark, 0.3 + fk * 0.4);
    // ---- legs: stretched far out on a dash
    const PAW = [0, 0, 0, 0, 0, 0, 0, 0];
    for (const s of [-1, 1]) {
      const fx = Lb * 0.64 + walk * s * 3.2 + dash * 4.4 - crouch * 0.6, fy = s * (W + 1 - dash * 1.3 + (down ? 1 : 0));
      const hx = -Lb * 0.62 - walk * s * 3.2 - dash * 3.2 + crouch * 0.8, hy = s * (W + 0.9 - dash * 0.7 + (down ? 1 : 0));
      limb(ctx, Lb * 0.42, s * W * 0.5, fx - 1.2, fy, 2.3, dark); limb(ctx, -Lb * 0.42, s * W * 0.5, hx + 1.2, hy, 2.5, dark);
      ell(ctx, fx, fy, 2.6, 1.9, fur); ell(ctx, hx, hy, 2.6, 1.9, fur);
      if (dash > 0.3) { ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.2, fy + i * 0.8); ctx.lineTo(fx + 3.7, fy + i * 1.1); } ink(ctx, hot, 0.5); }
      const j = s < 0 ? 0 : 4; PAW[j] = fx; PAW[j + 1] = fy; PAW[j + 2] = hx; PAW[j + 3] = hy;
    }
    // ---- the body: gold flanks, a white back, stripes like forked lightning
    ell(ctx, 0, by, Lb, W, fur);
    ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(-0.4, by, Lb * 0.72, W * 0.52, 0, 0, TAU); ctx.fill();
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = pass; i < TSTRIPE.length; i += 2) {
        const x = TSTRIPE[i] * sx, wx = W * Math.sqrt(Math.max(0, 1 - x * x / (Lb * Lb))) * 0.94;
        for (const s of [-1, 1]) {                                    // from the flank in toward the spine, staggered side to side, a fork on the long ones
          const xs = x + s * 0.55, r0 = (i % 3 === 1) ? 0.18 : 0.36;
          ctx.moveTo(xs - 1.1, by + s * wx); ctx.lineTo(xs + 0.4, by + s * wx * 0.7); ctx.lineTo(xs - 0.5, by + s * wx * 0.55); ctx.lineTo(xs + 0.7, by + s * wx * r0);
          if (r0 < 0.3) { ctx.moveTo(xs + 0.4, by + s * wx * 0.7); ctx.lineTo(xs + 1.5, by + s * wx * 0.62); }
        }
      }
      ink(ctx, mark, 0.85);
      if (!down) { const a = pass ? fk : 1 - fk; faint(ctx, spark, 1.9, a * 0.35); faint(ctx, hot, 0.4, 0.25 + a * 0.75); }
    }
    // ---- the head
    SV(ctx); ctx.translate(Lb + 2.2 + dash * 0.9, by); RT(ctx, down ? 0.4 : S.look * 0.7);
    for (const s of [-1, 1]) { ell(ctx, -1.9, s * 3, 1.5, 1.4, fur); ctx.fillStyle = mark; ctx.beginPath(); ctx.arc(-1.8, s * 3, 0.6, 0, TAU); ctx.fill(); }
    for (const s of [-1, 1]) poly(ctx, [0.8, s * 2.5, -0.2, s * 5, -1.3, s * 3.9, -2.7, s * 4.5, -2.2, s * 2.1], white);       // the cheek ruffs
    ell(ctx, 0, 0, 3.9, 3.5, fur);
    ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(0.9, 0, 2.5, 2.9, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-1.8, -0.6); ctx.lineTo(-1.3, 0.5); ctx.lineTo(0, 0);
    for (const s of [-1, 1]) { ctx.moveTo(-2.4, s * 1.5); ctx.lineTo(-1, s * 2.1); ctx.lineTo(-0.8, s * 1.3); ctx.moveTo(0.4, s * 3.2); ctx.lineTo(1.2, s * 2.5); }
    ink(ctx, mark, 0.6); if (!down) faint(ctx, hot, 0.3, 0.2 + fk * 0.7);
    ell(ctx, 3, 0, 2.1, 1.9 + dash * 0.6, white);
    poly(ctx, [4.2, -0.75, 5.1, 0, 4.2, 0.75], T('#d07a84'));
    if (dash > 0.3) { ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(4.4, -1.5, 0.5, 0, TAU); ctx.arc(4.4, 1.5, 0.5, 0, TAU); ctx.fill(); }
    if (!down) eyes(ctx, 1.2, 1.7, 0.55, T(k.eye), 0.8 + fk * 0.6); else shut(ctx, 1.2, 1.7, 0.6);
    RS(ctx);
    if (down) return;
    // ---- sparks at the paws, and a crown of them on cast
    for (let i = 0; i < 4; i++) {
      const x = PAW[i * 2], y = PAW[i * 2 + 1];
      if (rnd(q * 1.3 + i * 5.1 + id) < (live ? 0.25 : 0.6)) continue;
      const a = rnd(q * 2.1 + i * 3.3) * TAU, r = live ? 4.2 : 3;
      glow(ctx, x, y, 2.2, spark, 0.3);
      bolt(ctx, x, y, x + cos(a) * r, y + sin(a) * r, q * 5 + i, hot, 0.5, spark);
    }
    if (cast > 0.05) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + q * 0.9, r0 = 7, r1 = 11 + (1 - cast) * 6; bolt(ctx, cos(a) * r0, sin(a) * r0, cos(a + 0.3) * r1, sin(a + 0.3) * r1, q * 7 + i, hot, 0.6, spark); }
  };

  // ================= the glacier wyvern =================
  const WY = spine(10);
  function iceWing(ctx, s, f, sw, bone, memb, vein, a) {
    const wx = 5.8 - sw * 0.5, wy = s * 8 * f, x1 = 3.4 - sw * 1.5, y1 = s * 18.5 * f, x2 = -3.4 - sw * 1.2, y2 = s * 15.4 * f, x3 = -7.6 - sw * 0.8, y3 = s * 10.4 * f, x4 = -8, y4 = s * 4.8 * f;
    ctx.beginPath(); ctx.moveTo(2.4, s * 1.8); ctx.lineTo(wx, wy); ctx.lineTo(x1, y1);
    ctx.quadraticCurveTo(lerp((x1 + x2) / 2, wx, 0.3), lerp((y1 + y2) / 2, wy, 0.3), x2, y2);
    ctx.quadraticCurveTo(lerp((x2 + x3) / 2, wx, 0.28), lerp((y2 + y3) / 2, wy, 0.28), x3, y3);
    ctx.quadraticCurveTo(lerp((x3 + x4) / 2, wx, 0.26), lerp((y3 + y4) / 2, wy, 0.26), x4, y4);
    ctx.quadraticCurveTo(-5.4, s * 2.6, -3.8, s * 1.4); ctx.closePath();
    wash(ctx, memb, a); ctx.strokeStyle = lib.inkOf(memb); ctx.lineWidth = 0.6 * lib.pk(); ctx.stroke(); pen(ctx);
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(x2, y2); ctx.moveTo(wx, wy); ctx.lineTo(x3, y3); ctx.moveTo(wx, wy); ctx.lineTo(x4, y4);
    ctx.moveTo(lerp(wx, x2, 0.55), lerp(wy, y2, 0.55)); ctx.lineTo(lerp(wx, x3, 0.6), lerp(wy, y3, 0.6)); ctx.lineTo(lerp(wx, x4, 0.6), lerp(wy, y4, 0.6));
    ink(ctx, vein, 0.5);
    limb(ctx, 2.4, s * 1.8, wx, wy, 1.6, bone); limb(ctx, wx, wy, x1, y1, 1.1, bone);
    poly(ctx, [wx + 0.4, wy - s * 0.4, wx + 2.6, wy + s * 1.4, wx + 0.6, wy + s * 0.9], vein);                                 // the claw at the wrist
  }
  CUSTOM.glacierwyvern = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const snapF = jab(S.atk, 0.25), cast = down ? 0 : S.cast, pull = Math.max(S.wind, cast * 0.9) * (1 - snapF);
    const ice = P.cloth, dark = P.clothD, lite = P.clothL, white = T(k.facet), frost = T(k.glow), deep = T(k.deep);
    const fl = down ? -0.4 : sin(t * 4.4 + id * 1.3);
    const f = down ? 0.9 : 0.84 + 0.16 * fl - pull * 0.08 + snapF * 0.05, sw = down ? 2.6 : (1 - fl) * 1.2 + pull * 1.6 - snapF * 1.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2.3 + id) * 0.25;
    ctx.translate(snapF * 1.2 - pull * 0.8, 0);
    if (!down) {                                                      // cold mist drifting off it
      glow(ctx, -1, 0, 13, frost, 0.07 + cast * 0.08);
      for (let i = 0; i < 4; i++) { const ph = (t * 0.55 + i * 0.25 + id * 0.13) % 1; glow(ctx, -6 - ph * 13, sin(i * 2.3 + id) * (3 + ph * 7), 2 + ph * 2.4, white, (1 - ph) * 0.22); }
    }
    // ---- the tail, a blade of ice at its end
    const n = 8, ph = t * 2.6 + id;
    for (let i = 0; i < n; i++) { const s = i / (n - 1); WY.x[i] = -4.4 - s * 15; WY.y[i] = down ? sin(s * 3 + id) * s * 3.4 : sin(ph - s * 3) * s * 2.6; WY.w[i] = 2.5 * Math.pow(1 - s, 0.8) + 0.35; }
    WY.n = n;
    ribbon(ctx, WY, ice); ribbon(ctx, WY, lite, true, 0.4);
    dirAt(WY, n - 1);
    { const x = WY.x[n - 1], y = WY.y[n - 1]; poly(ctx, [x + FX * 0.6, y + FY * 0.6, x - FX * 1.6 - FY * 1.7, y - FY * 1.6 + FX * 1.7, x - FX * 5, y - FY * 5, x - FX * 1.6 + FY * 1.7, y - FY * 1.6 - FX * 1.7], white); }
    // ---- two legs, tucked
    for (const s of [-1, 1]) {
      limb(ctx, -2.4, s * 2.4, -4.8, s * 4.6, 1.7, dark);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-4.8, s * 4.6); ctx.lineTo(-6.7, s * (4.9 + i * 0.9)); } inked(ctx, white, 0.5);
    }
    // ---- wings: clear membranes on pale bones
    for (const s of [-1, 1]) iceWing(ctx, s, f, sw, ice, T(k.memb), white, down ? 0.75 : 0.56);
    // ---- the body: plates like cut ice
    poly(ctx, [5.6, 0, 3.4, -3, -1.6, -3.6, -5.6, -2, -6.6, 0, -5.6, 2, -1.6, 3.6, 3.4, 3], ice);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(4.2, 0); ctx.lineTo(2.2, -1.6); ctx.lineTo(-2, -1.9); ctx.lineTo(-5, 0); ctx.lineTo(-2, 1.9); ctx.lineTo(2.2, 1.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2.2, -1.6); ctx.lineTo(3.4, -3); ctx.moveTo(-2, -1.9); ctx.lineTo(-1.6, -3.6); ctx.moveTo(2.2, 1.6); ctx.lineTo(3.4, 3); ctx.moveTo(-2, 1.9); ctx.lineTo(-1.6, 3.6); ctx.moveTo(-5, 0); ctx.lineTo(-6.6, 0); ctx.moveTo(2.2, -1.6); ctx.lineTo(-2, 1.9);
    faint(ctx, white, 0.45, 0.8);
    if (pulse) glow(ctx, 0, 0, 3 + pulse, frost, 0.2 * pulse);
    // icicle spines down the back and the tail
    ctx.beginPath();
    for (const x of [2.6, 0, -2.6]) { ctx.moveTo(x + 1.2, 0); ctx.lineTo(x - 0.2, -0.7); ctx.lineTo(x - 1.9, 0); ctx.lineTo(x - 0.2, 0.7); ctx.closePath(); }
    for (let i = 1; i < 6; i++) { dirAt(WY, i); const x = WY.x[i], y = WY.y[i], h = 1.5 - i * 0.14; ctx.moveTo(x + FX * 0.8, y + FY * 0.8); ctx.lineTo(x - FY * 0.5, y + FX * 0.5); ctx.lineTo(x - FX * h, y - FY * h); ctx.lineTo(x + FY * 0.5, y - FX * 0.5); ctx.closePath(); }
    FS(ctx, white);
    // ---- the neck: drawn back in a bend, then thrown out straight
    const hx = 11.6 - pull * 4.6 + snapF * 3.6, hy = -pull * 1.2, ncx = 8 - pull * 0.6, ncy = pull * 3.6;
    tube(ctx, 4.6, 0, ncx, ncy, hx - 0.6, hy, 2.7, ice);
    ctx.beginPath(); for (const m of [0.36, 0.66]) { const x = qx(4.6, ncx, hx - 0.6, m), y = qx(0, ncy, hy, m); ctx.moveTo(x + 0.9, y); ctx.lineTo(x - 0.2, y - 0.6); ctx.lineTo(x - 1.4, y); ctx.lineTo(x - 0.2, y + 0.6); ctx.closePath(); } FS(ctx, white);
    // ---- the head: horns of ice swept back, frost at the jaws
    SV(ctx); ctx.translate(hx, hy); RT(ctx, (down ? 0.5 : S.look * 0.5) - pull * 0.32);
    for (const s of [-1, 1]) poly(ctx, [-0.4, s * 1.1, -5.2, s * 3, -1.4, s * 2.3], white);
    poly(ctx, [-1.5, -1.9, 1.4, -2.2, 4.9, -1, 5.8, 0, 4.9, 1, 1.4, 2.2, -1.5, 1.9], ice);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(-0.8, -0.9); ctx.lineTo(2.2, -1); ctx.lineTo(4.6, 0); ctx.lineTo(2.2, 1); ctx.lineTo(-0.8, 0.9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = deep; ctx.beginPath(); ctx.arc(4.7, -0.55, 0.28, 0, TAU); ctx.arc(4.7, 0.55, 0.28, 0, TAU); ctx.fill();
    if (!down) {
      eyes(ctx, 1.5, 1.55, 0.5, T(k.eye), pulse + pull);
      const fr = pull * 2.6 + snapF * 1.6;
      if (fr > 0.1) {
        glow(ctx, 6.6, 0, 1.4 + fr, frost, 0.55); glow(ctx, 6.6, 0, 0.7 + fr * 0.4, T('#ffffff'), 0.9);
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 1.4, r1 = 1.6 + fr * 1.1; ctx.moveTo(6.6 + cos(a) * 0.8, sin(a) * 0.8); ctx.lineTo(6.6 + cos(a) * r1, sin(a) * r1); } faint(ctx, T('#ffffff'), 0.4, 0.9);
      }
      if (S.atk >= 0 && S.atk < 0.7) {                                // the shot: a shard of ice and its cold wake
        const x = 7.5 + S.atk * 16, a = 1 - S.atk / 0.7;
        ctx.beginPath(); ctx.moveTo(6.5, -0.9); ctx.lineTo(x, 0); ctx.lineTo(6.5, 0.9); ctx.closePath(); wash(ctx, frost, 0.4 * a);
        glow(ctx, x, 0, 2.4, frost, 0.6 * a);
        ctx.beginPath(); ctx.moveTo(x + 2.4, 0); ctx.lineTo(x, -0.9); ctx.lineTo(x - 1.6, 0); ctx.lineTo(x, 0.9); ctx.closePath(); wash(ctx, T('#ffffff'), a);
      }
    } else shut(ctx, 1.5, 1.55, 0.5);
    RS(ctx);
  };

  // ================= the void jelly =================
  const VSTAR = [-3.4, -2.2, 0.5, 2.6, -3.6, 0.38, 3.9, 1.8, 0.45, -1.4, 3.9, 0.36, -4.7, 1.3, 0.3, 1, -1.5, 0.28, 1.5, 4.3, 0.3, -2.4, -4.4, 0.32, 4.8, -1.2, 0.3, -0.6, -3.2, 0.24, 3, 3.6, 0.24];
  CUSTOM.voidjelly = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = atk >= 0 ? sin(Math.min(1, atk * 1.6) * PI) : 0, wind = S.wind, cast = down ? 0 : S.cast, flat = smooth(cast);
    const R = 7.4, pu = down ? 0 : sin(t * 1.7 + id);
    const rx = R * (1 - pu * 0.05 - flat * 0.26 - hit * 0.1 + wind * 0.05) * (down ? 1.08 : 1), ry = R * (1 + pu * 0.04 + flat * 0.24 + hit * 0.06) * (down ? 1.08 : 1);
    const rim = T(k.rim), haze = T(k.glow), black = T(k.core), hot = T('#ffffff');
    if (!down) { glow(ctx, 0, 0, R * 1.7 + cast * 5, haze, 0.14 + cast * 0.14); glow(ctx, 0, 0, R * 1.25, black, 0.5); }
    // ---- the tentacles: dark cords edged with light, a bead at the end of each; on cast they spread and curl in
    const n = 7, len = 18;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1) - 0.5, a = PI + q * 1.9, bx = cos(a) * rx * 0.82, by = sin(a) * ry * 0.82;
      const Ln = len * (0.7 + 0.15 * ((i * 5) % 3)) * (down ? 0.6 : 1 - flat * 0.25), sp = 0.4 + flat * 1.5;
      ctx.beginPath(); ctx.moveTo(bx, by);
      let px = bx, py = by;
      for (let j = 1; j <= 5; j++) {
        const s = j / 5, curl = flat * s * s * 9;
        const x = bx - Ln * s + curl, y = by + q * Ln * s * sp * (1 - flat * s * 0.5) + (down ? sin(i * 2 + s * 4) * 2.2 * s : sin(t * 1.9 + i * 1.7 + id - s * 3.4) * s * 2.4 * (1 - flat * 0.6));
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y;
      }
      ctx.lineTo(px, py);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.1; ctx.stroke(); ctx.strokeStyle = P.cloth; ctx.lineWidth = 1.3; ctx.stroke();
      faint(ctx, i % 2 ? rim : haze, 0.4, down ? 0.3 : 0.85);
      if (!down) { glow(ctx, px, py, 1.5 + cast, rim, 0.5); glow(ctx, px, py, 0.6, hot, 0.9); }
    }
    pen(ctx);
    // ---- the bell: night inside, a bright rim
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); wash(ctx, P.cloth, 0.93); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, TAU);
    if (!down) faint(ctx, rim, 2.4, 0.22 + cast * 0.2);
    faint(ctx, rim, 0.7, down ? 0.4 : 0.95);
    if (!down) {
      glow(ctx, -rx * 0.34, -ry * 0.3, R * 0.42, haze, 0.3); glow(ctx, rx * 0.3, ry * 0.36, R * 0.3, T(k.neb), 0.24);
      // the stars in it
      ctx.beginPath();
      for (let i = 0; i < VSTAR.length; i += 3) { const x = VSTAR[i] * rx / R, y = VSTAR[i + 1] * ry / R, r = VSTAR[i + 2] * (0.75 + 0.25 * sin(t * 3 + i)); if (i < 9) star4(ctx, x, y, r * 2.2); else { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } }
      ctx.fillStyle = hot; ctx.fill();
      glow(ctx, VSTAR[0] * rx / R, VSTAR[1] * ry / R, 1.3, hot, 0.3 + 0.2 * sin(t * 3)); glow(ctx, VSTAR[3] * rx / R, VSTAR[4] * ry / R, 1.1, rim, 0.4);
    }
    // ---- the core: a small dark thing the light bends round
    const flare = wind * 0.8 + hit + cast, cr = 1.7 + flare * 0.5;
    if (!down) {
      glow(ctx, 0, 0, cr * 2.2, rim, 0.3 + flare * 0.15);
      ctx.beginPath(); ctx.ellipse(0, 0, cr * 1.9, cr * 0.7, 0.5 + t * 0.4, 0, TAU); faint(ctx, hot, 0.45, 0.8);
      ctx.beginPath(); ctx.arc(0, 0, cr * 1.3, t * 2, t * 2 + 2.4); ctx.moveTo(cos(t * 2 + PI) * cr * 1.3, sin(t * 2 + PI) * cr * 1.3); ctx.arc(0, 0, cr * 1.3, t * 2 + PI, t * 2 + PI + 1.6); faint(ctx, rim, 0.5, 0.9);
    }
    ctx.fillStyle = down ? P.clothD : black; ctx.beginPath(); ctx.arc(0, 0, cr, 0, TAU); ctx.fill();
    if (down) return;
    ctx.beginPath(); ctx.arc(0, 0, cr, 0, TAU); faint(ctx, hot, 0.3, 0.7);
    // ---- a dark mote thrown on attack
    if (atk >= 0 && atk < 0.8) { const x = rx + 1.2 + atk * 7; glow(ctx, x, 0, 2.6 + hit, rim, 0.5 * (1 - atk)); ctx.fillStyle = black; ctx.beginPath(); ctx.arc(x, 0, 1, 0, TAU); ctx.fill(); }
    // ---- cast: everything is drawn in along spiral streaks
    if (cast > 0) {
      for (let j = 0; j < 6; j++) {
        const a0 = j * TAU / 6 + t * 2.6, r0 = 18 - (1 - cast) * 4;
        ctx.beginPath();
        for (let m = 0; m <= 5; m++) { const s = m / 5, r = lerp(r0, R + 2.5, s), a = a0 + s * 1.5; if (m) ctx.lineTo(cos(a) * r, sin(a) * r * 1.05); else ctx.moveTo(cos(a) * r, sin(a) * r * 1.05); }
        faint(ctx, j % 2 ? rim : hot, 0.7, cast * 0.8);
        glow(ctx, cos(a0) * r0, sin(a0) * r0 * 1.05, 1, hot, cast * 0.8);
      }
    }
  };

  // ================= the temple lion =================
  CUSTOM.templelion = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const bite = jab(S.atk, 0.32), crouch = S.wind, roar = down ? 0 : S.cast, open = Math.max(roar, bite * 0.8);
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, gold = P.trim, groove = T(k.groove), mane = T(k.mane), shine = T(k.glow);
    const Lb = 8.4, W = 5.7, by = walk * 0.3, hx = Lb + 1.8 + bite * 1.2 - roar * 1.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + roar * 0.4;
    ctx.translate(bite * 2 - crouch * 1.2, 0);
    if (roar > 0) glow(ctx, 2, 0, 13 + (1 - roar) * 5, shine, 0.22 * roar);
    // ---- the tail: a carved curl of flame
    const tw = down ? 0 : sin(t * 1.6 + id) * 0.5;
    puff(ctx, -Lb - 2, tw, 3.2, 2.9, 7, 0.3, mane);
    ctx.beginPath(); ctx.arc(-Lb - 2, tw, 1.6, 0.4, 5); ctx.moveTo(-Lb - 1.4, tw + 0.1); ctx.arc(-Lb - 2, tw + 0.1, 0.6, 0, 4); ink(ctx, groove, 0.55);
    // ---- the carved ball under the left forepaw
    const bx = Lb + 4.2 + walk * 1.6, byy = -4;
    ell(ctx, bx, byy, 2.9, 2.9, T(k.ball));
    SV(ctx); ctx.translate(bx, byy); RT(ctx, walk * 0.9 + 0.4);
    ctx.beginPath(); ctx.ellipse(0, 0, 2.7, 1.1, 0, 0, TAU); ctx.moveTo(1.1, 0); ctx.ellipse(0, 0, 1.1, 2.7, 0, 0, TAU); ink(ctx, groove, 0.5);
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, 0, 0.75, 0, TAU); ctx.fill();
    RS(ctx);
    // ---- paws: broad, with gilt claws
    for (const s of [-1, 1]) {
      const hxp = -Lb * 0.56 - walk * s * 2.2, hy = s * (W + 0.5);
      ell(ctx, hxp, hy, 3, 2.2, stone);
      let fx = Lb * 0.66 + walk * s * 2.4, fy = s * (W + 0.4);
      if (s < 0) { fx = bx - 1.9; fy = byy + 0.3; } else fx += bite * 3.4;
      ell(ctx, fx, fy, 3, 2.2, stone);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.3, fy + i * 1); ctx.lineTo(fx + 3.2, fy + i * 1.1); ctx.moveTo(hxp + 2.3, hy + i * 1); ctx.lineTo(hxp + 3.2, hy + i * 1.1); } inked(ctx, gold, 0.55);
    }
    // ---- the body: grooved stone, spirals cut into haunch and shoulder
    ell(ctx, 0, by, Lb, W, stone);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(-1, by - 0.4, Lb * 0.62, W * 0.42, 0, 0, TAU); ctx.fill();
    ctx.beginPath();
    for (const s of [-1, 1]) {
      const hy = by + s * W * 0.46;
      ctx.moveTo(-Lb * 0.5 + 2.3, hy); ctx.arc(-Lb * 0.5, hy, 2.3, 0, s * 4.4, s < 0); ctx.moveTo(-Lb * 0.5 + 1, hy); ctx.arc(-Lb * 0.5, hy, 1, 0, s * 3.6, s < 0);
      ctx.moveTo(-1.2, by + s * W * 0.88); ctx.quadraticCurveTo(0.2, by + s * W * 0.5, -0.4, by + s * 1.2);
    }
    ink(ctx, groove, 0.6);
    ctx.fillStyle = groove; ctx.beginPath(); for (const x of [-6.6, -4.8, -3, -1.2]) { ctx.moveTo(x + 0.5, by); ctx.arc(x, by, 0.5, 0, TAU); } ctx.fill();        // studs down the spine
    // ---- the gilt collar and its bell
    tube(ctx, 2.4, by - W * 0.86, 0.4, by, 2.4, by + W * 0.86, 1.5, gold);
    const sw = walk * 0.9 + (down ? 0 : sin(t * 2.2 + id) * 0.15);
    if (roar > 0) glow(ctx, -0.7, by + sw, 2.6 + roar * 2, shine, 0.4 * roar);
    ell(ctx, -0.7, by + sw, 1.9, 1.9, gold);
    ctx.beginPath(); ctx.moveTo(-2.1, by + sw); ctx.lineTo(0.1, by + sw); ink(ctx, groove, 0.5);
    ctx.fillStyle = groove; ctx.beginPath(); ctx.arc(-2, by + sw, 0.5, 0, TAU); ctx.fill();
    // ---- the mane: a ring of scrolls
    puff(ctx, hx - 1.5, by, 6, 6.4, 11, 0.2, mane);
    ctx.beginPath();
    for (let i = 0; i < 11; i++) { const a = (i + 0.5) * TAU / 11, r = i % 2 ? 4.7 : 4.2, cx = hx - 1.5 + cos(a) * r, cy = by + sin(a) * r * 1.06; ctx.moveTo(cx + cos(a) * 1.15, cy + sin(a) * 1.15); ctx.arc(cx, cy, 1.15, a, a + 4.7); }
    ink(ctx, groove, 0.55);
    // ---- the head: thrown back to roar
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.3 : S.look * 0.6);
    for (const s of [-1, 1]) ell(ctx, -1.7, s * 3.2, 1.4, 1.2, stone);
    ell(ctx, 0, 0, 3.9, 3.7, stone);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.6, s * 0.5); ctx.quadraticCurveTo(0.8, s * 1.6, 0.2, s * 3); ctx.moveTo(-2.6, s * 0.7); ctx.arc(-2.6, s * 1.3, 0.6, -s * PI / 2, s * PI, s < 0); } ink(ctx, groove, 0.55);       // the brow, cut deep
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(-1.2, 0, 0.6, 0, TAU); ctx.fill();
    ell(ctx, 3.1, 0, 2.3, 2.2 + open * 0.7, lite);
    if (open > 0.1) {
      ctx.beginPath(); ctx.ellipse(4 + open * 0.5, 0, 0.7 + open * 0.9, 1 + open * 0.9, 0, 0, TAU); ctx.fillStyle = T('#5a1e1e'); ctx.fill(); ctx.stroke();
      ctx.fillStyle = T('#ffffff'); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(4.2 + open, s * (0.9 + open * 0.9)); ctx.lineTo(4.9 + open, s * (0.5 + open * 0.6)); ctx.lineTo(3.6 + open, s * (0.4 + open * 0.5)); } ctx.fill();
    } else poly(ctx, [4.3, -1, 5.3, 0, 4.3, 1], dark);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.6, s * 1.7); ctx.arc(2.2, s * 2.2, 0.6, -s * 0.9, s * 3.6, s < 0); } ink(ctx, groove, 0.45);
    if (!down) eyes(ctx, 1.1, 1.75, 0.55, T(k.eye), pulse); else shut(ctx, 1.1, 1.75, 0.6);
    RS(ctx);
    if (roar > 0) rings(ctx, hx + 3, by, 4, 13, roar, shine, 1.3, 1.05);
    if (bite > 0.4) { ctx.beginPath(); ctx.arc(hx + 1, by, 7.5, -0.6, 0.6); faint(ctx, T('#ffffff'), 1, (bite - 0.4) * 1.3); }
  };

  // ================= the moon hare =================
  CUSTOM.moonhare = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const kick = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, sit = smooth(cast);
    const going = S.walk !== 0 || S.bounce !== 0, st = going ? S.walk : 0, reach = going ? st * 0.5 + 0.5 : 0;      // a bound: gathered, then stretched
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, moon = T(k.glow), mark = T(k.moon), white = T('#ffffff');
    const Lb = 6.2 + reach * 1.5 + kick * 1.2 - sit * 1.7 - wind * 0.6, W = 3.3 + sit * 0.9 - reach * 0.3;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + cast * 0.4;
    ctx.translate(kick * 3.2 - wind * 1.2, 0);
    if (!down) glow(ctx, 0, 0, 12 + sit * 4, moon, 0.16 + sit * 0.16);
    // ---- feet: the long hind pair thrown back together, the fore pair reaching
    for (const s of [-1, 1]) {
      const hx = -Lb * 0.62 - reach * 3.4 + sit * 2.4 - kick * 2, hy = s * (W + 1.1 + (down ? 0.8 : 0));
      ell(ctx, hx, hy, 3.1, 1.15, coat, s * (0.1 + sit * 0.2));
      const fx = Lb * 0.84 + reach * 2.6 + kick * 1.6 - sit * 1, fy = s * (1.7 + (down ? 1.6 : 0));
      limb(ctx, Lb * 0.5, s * 1.6, fx, fy, 1.5, dark); ell(ctx, fx + 0.6, fy, 1.5, 0.95, coat);
    }
    // ---- a tail like a small moon
    if (!down) glow(ctx, -Lb - 0.7, 0, 3, moon, 0.35);
    puff(ctx, -Lb - 0.6, 0, 1.8, 1.8, 7, 0.26, white);
    // ---- haunches and body
    for (const s of [-1, 1]) ell(ctx, -Lb * 0.44 + sit * 0.6, s * W * 0.62, 3.4, 2.5 + sit * 0.4, coat, s * 0.25);
    ell(ctx, 0.5, 0, Lb, W, coat);
    ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(-0.2, -0.3, Lb * 0.66, W * 0.46, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(Lb * 0.4, 0); ctx.lineTo(-Lb * 0.7, 0); faint(ctx, dark, 0.5, 0.5);
    // ---- the head, and ears as long as the body: laid back on the run, raised when it sits up
    SV(ctx); ctx.translate(Lb + 1.5 - sit * 1.4, 0); RT(ctx, down ? 0.5 : S.look * 0.8);
    const up = Math.max(sit, wind * 0.5), tw = down ? 0 : sin(t * 1.3 + id) * Math.max(0, sin(t * 0.37 + id * 2)) * 0.14;
    for (const s of [-1, 1]) {
      const len = lerp(10.4, 7.4, up), a = PI - s * (0.17 + up * 0.72 + (down ? 0.6 : 0)) + (s > 0 ? tw : -tw * 0.4);
      SV(ctx); ctx.translate(-1.1, s * 0.95); RT(ctx, a);
      ctx.beginPath(); leaf(ctx, 0, 0, len, 0, 1.75, s * 0.3); FS(ctx, coat);
      ctx.beginPath(); leaf(ctx, 1.4, 0, len - 1.3, 0, 0.8, s * 0.3); ctx.fillStyle = T(k.ear); ctx.fill();
      if (!down) glow(ctx, len - 0.6, 0, 1.2 + sit, moon, 0.3 + sit * 0.4);
      RS(ctx);
    }
    ell(ctx, 0, 0, 2.8, 2.35, coat);
    ell(ctx, 1.9, 0, 1.35, 1.25, white);
    ctx.fillStyle = T('#e8a8b8'); ctx.beginPath(); ctx.arc(3, 0, 0.36, 0, TAU); ctx.fill();
    if (!down) glow(ctx, -0.5, 0, 1.8 + pulse * 0.6 + sit * 1.2, mark, 0.4 + sit * 0.3);
    crescent(ctx, -0.5, 0, 1.05, 0); ctx.fillStyle = mark; ctx.fill();                                         // the crescent on its brow
    if (!down) eyes(ctx, 0.9, 1.6, 0.45, T(k.eye), pulse); else shut(ctx, 0.9, 1.6, 0.5);
    RS(ctx);
    if (down) return;
    // ---- motes of moonlight; on cast a crescent stands over it and its light goes out to the squad
    for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3 + id * 0.17) % 1; glow(ctx, -3 - ph * 9, sin(i * 2.4 + id) * (2 + ph * 5), 0.8 * (1 - ph) + 0.25, i & 1 ? white : moon, (1 - ph) * 0.7); }
    if (kick > 0.3) { ctx.beginPath(); ctx.arc(Lb - 1, 0, 7, -0.6, 0.6); faint(ctx, white, 1, (kick - 0.3) * 1.3); }
    if (cast > 0) {
      const cx = 0.4, r = 5.2 + (1 - cast) * 1.6;
      glow(ctx, cx, 0, r * 1.5, white, 0.28 * cast);
      crescent(ctx, cx - 1, 0, r, 0); wash(ctx, white, 0.9 * Math.min(1, cast * 1.6)); faint(ctx, mark, 0.5, cast);
      ctx.beginPath(); ctx.arc(0.5, 0, 9 + (1 - cast) * 9, 0, TAU); faint(ctx, white, 0.9, cast * 0.8);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 1.2, rr = 8 + (1 - cast) * 9; glow(ctx, 0.5 + cos(a) * rr, sin(a) * rr, 1, i & 1 ? mark : white, cast * 0.9); }
    }
  };

  // ================= the frost mammoth =================
  const SNOWDRIFT = [[-3.6, -0.6, 3.2, 2.1, 0.15], [0.6, 0.5, 2.7, 1.8, -0.2], [3.9, -0.3, 1.8, 1.4, 0.1], [-6.6, 0.7, 1.7, 1.3, 0]];
  const ICICLE = [-6.6, 1.5, -4.2, 2.1, -1.6, 1.6, 1, 2.2, 3.6, 1.5, 5.8, 1.8];
  CUSTOM.frostmammoth = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const charge = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : S.cast, low = Math.max(charge, wind * 0.7);
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, frost = T(k.frost), ice = T(k.ice), snow = T(k.snow), tusk = T(k.tusk), white = T('#ffffff');
    const Lb = 9.2, W = 6.4, by = walk * 0.35, hx = Lb + 1.4 + low * 1.8;
    const pulse = down ? 0 : 0.6 + sin(t * 1.8 + id) * 0.2;
    ctx.translate(charge * 3.6 - wind * 1.6, 0);
    if (cast > 0) { glow(ctx, 2, 0, 14 + (1 - cast) * 5, ice, 0.22 * cast); ctx.beginPath(); ctx.arc(2, 0, 10 + (1 - cast) * 9, 0, TAU); faint(ctx, frost, 1, cast * 0.8); }
    // ---- feet like tree stumps, pale nails
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const fx = e * Lb * 0.56 + walk * s * e * 2.4 + (e > 0 ? charge * 1.4 : -charge * 0.8), fy = s * (W + 0.1 + (down ? 0.9 : 0));
      ell(ctx, fx, fy, 3, 2.6, dark);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.3, fy + i * 1.2 - 0.4); ctx.lineTo(fx + 2.9, fy + i * 1.2); ctx.lineTo(fx + 2.3, fy + i * 1.2 + 0.4); } ink(ctx, frost, 0.6);
    }
    // ---- the tail
    const tw = down ? 1.6 : sin(t * 2.4 + id) * 1.6;
    limb(ctx, -Lb + 0.6, 0, -Lb - 2.8, tw, 1.2, dark); ell(ctx, -Lb - 3.2, tw * 1.15, 1.2, 0.9, coat);
    // ---- the coat: shaggy, hung with icicles along the flanks
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < ICICLE.length; i += 2) { const x = ICICLE[i], h = ICICLE[i + 1], y = by + s * W * Math.sqrt(1 - x * x / (Lb * Lb)) * 0.98; ctx.moveTo(x - 0.7, y); ctx.lineTo(x - 0.4, y + s * (h + 0.6)); ctx.lineTo(x + 0.7, y); }
    FS(ctx, frost);
    puff(ctx, 0, by, Lb, W, 17, 0.11, coat);
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = -7 + i * 2.2, y = by + s * W * (0.56 + (i % 2) * 0.14); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 0.9, y + s * 0.9, x - 0.7, y + s * 1.9); }
    ink(ctx, dark, 0.55);
    // ---- snow on the back
    ctx.beginPath();                                                                                           // drifts lying along the spine
    for (const d of SNOWDRIFT) { ctx.moveTo(d[0] + d[2], by + d[1]); ctx.ellipse(d[0], by + d[1], d[2], d[3], d[4], 0, TAU); }
    ctx.fillStyle = snow; ctx.fill(); ctx.strokeStyle = T(k.shade); ctx.lineWidth = 0.5 * lib.pk(); ctx.stroke(); pen(ctx);
    ctx.beginPath(); for (const d of SNOWDRIFT) { ctx.moveTo(d[0] - d[2] * 0.6, by + d[1] - d[3] * 0.35); ctx.quadraticCurveTo(d[0], by + d[1] - d[3] * 0.75, d[0] + d[2] * 0.5, by + d[1] - d[3] * 0.4); } faint(ctx, white, 0.6, 0.9);
    ctx.fillStyle = frost; ctx.beginPath(); for (let i = 0; i < 9; i++) { const x = -7 + rnd(i * 3.1) * 14, y = by + (rnd(i * 7.7) - 0.5) * W * 1.5; ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); } ctx.fill();   // rime flecks
    // ---- the head, lowered to charge
    for (const s of [-1, 1]) { ell(ctx, hx - 2.6, s * 4.3, 2, 2.6, dark, s * 0.3); ctx.beginPath(); ctx.ellipse(hx - 2.6, s * 4.3, 1.5, 2.1, s * 0.3, s > 0 ? 0.2 : PI + 0.2, s > 0 ? PI - 0.2 : TAU - 0.2); faint(ctx, frost, 0.6, 0.8); }
    // the tusks: great curves sheathed in ice from the bend to the point
    for (const s of [-1, 1]) {                                        // out from the jaw, a long sweep forward, the tips hooking in
      const x0 = hx + 2, y0 = s * 2.3, cx = hx + 5.6 + low * 1.4, cy = s * (5.9 - low * 0.5), mx = hx + 8.8 + low * 2.2, my = s * (5.7 - low * 0.5);
      const dx = hx + 10.8 + low * 2.6, dy = s * (5.5 - low * 0.5), ex = hx + 11.6 + low * 3, ey = s * (3.6 - low * 0.6);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, mx, my); ctx.quadraticCurveTo(dx, dy, ex, ey); inked(ctx, tusk, 2.1);
      ctx.beginPath(); ctx.moveTo(qx(x0, cx, mx, 0.3), qx(y0, cy, my, 0.3) - s * 0.5); ctx.quadraticCurveTo(cx + 0.6, cy - s * 0.9, qx(x0, cx, mx, 0.85), qx(y0, cy, my, 0.85) - s * 0.5); faint(ctx, T('#fffaf0'), 0.6, 0.85);   // a shine on the ivory
      ctx.beginPath(); ctx.moveTo(qx(x0, cx, mx, 0.7), qx(y0, cy, my, 0.7)); ctx.quadraticCurveTo(qx(x0, cx, mx, 0.86), qx(y0, cy, my, 0.86), mx, my); ctx.quadraticCurveTo(dx, dy, ex, ey);
      faint(ctx, ice, 3, 0.55); faint(ctx, white, 0.5, 0.9);                                                  // the ice on the outer half
      if (!down) glow(ctx, ex, ey, 1.4 + pulse + charge * 2.6, ice, 0.3 + charge * 0.4);
    }
    // the trunk, curled at its end
    const sway = down ? 1.5 : sin(t * 1.5 + id) * 1 + walk * 0.8, tx = hx + 8.2 + low * 1.2 - wind * 1.4, ty = sway * 1.4;
    tube(ctx, hx + 2.4, 0, hx + 5.6, -sway * 0.8, tx, ty, 2.9, coat);
    ctx.beginPath(); for (const m of [0.3, 0.5, 0.7, 0.88]) { const x = qx(hx + 2.4, hx + 5.6, tx, m), y = qx(0, -sway * 0.8, ty, m); ctx.moveTo(x, y - 1.2); ctx.lineTo(x, y + 1.2); } ink(ctx, dark, 0.5);
    ell(ctx, tx + 0.5, ty + 0.5, 1.5, 1.3, dark);
    puff(ctx, hx - 0.4, 0, 4.4, 4.4, 11, 0.12, coat);                                                         // the shaggy dome of the head
    ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(hx + 2.4, 0, 1.5, 2.1, 0, 0, TAU); ctx.fill();
    ctx.beginPath();                                                                                           // a forelock swept forward, frosted at the tips
    for (let i = -2; i <= 2; i++) { const y = i * 1.3; ctx.moveTo(hx - 3.2, y * 1.1); ctx.quadraticCurveTo(hx - 0.8, y * 1.25 + 0.5, hx + 1.3 - Math.abs(i) * 0.5, y); }
    ink(ctx, dark, 0.65);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const x = hx + 1.3 - Math.abs(i) * 0.5, y = i * 1.3; ctx.moveTo(x - 0.9, y + 0.1); ctx.lineTo(x, y); } faint(ctx, frost, 0.6, 0.9);
    if (!down) eyes(ctx, hx + 1.4, 3.1, 0.45, T(k.eye), pulse + charge); else shut(ctx, hx + 1.4, 3.1, 0.55);
    if (down) return;
    // ---- cold breath, and the chill of the charge
    for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i / 3 + id * 0.11) % 1; glow(ctx, tx + 1.5 + ph * 5, ty + sin(i * 2.1 + t) * ph * 2.4, 1.3 + ph * 2, white, (1 - ph) * 0.34); }
    if (charge > 0.3) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + 15.4, s * 0.8); ctx.lineTo(hx + 18.6, s * 2.4); ctx.moveTo(hx + 15, s * 3.4); ctx.lineTo(hx + 17.4, s * 5.4); faint(ctx, white, 0.7, (charge - 0.3) * 1.4); } ctx.beginPath(); ctx.arc(hx + 6, 0, 11, -0.5, 0.5); faint(ctx, ice, 1.4, (charge - 0.3) * 1.2); }
  };

  // ================= Garuda =================
  const GWING = { span: 20, x0: 0.6, back: 3.6, ch: 8.4, bow: 3.4, n: 8 };
  function talons(ctx, x, y, s, a, gold, claw) {                      // a foot of three hooked claws, opened toward a
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0.4, i * 0.5); ctx.quadraticCurveTo(2.2, i * 1.7 - s * 0.2, 3.8, i * 1.5 + s * 0.6); inked(ctx, claw, 0.85); }
    ell(ctx, 0, 0, 1.5, 1.4, gold);
    RS(ctx);
  }
  CUSTOM.garuda = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, rake = jab(atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, high = smooth(cast);
    const red = P.cloth, redD = P.clothD, gold = P.trim, orange = T(k.mid), claw = T(k.claw), shine = T(k.glow), hot = T('#ffffff');
    const fl = down ? -0.2 : sin(t * 3.4 + id * 1.3) * (1 - high * 0.8);
    const f = down ? 0.92 : 0.86 + 0.14 * fl - wind * 0.1 + rake * 0.05 + high * 0.1, sw = down ? 2 : (1 - fl) * 1.3 + wind * 2.4 - rake * 1.6 - high * 6.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.22 + cast * 0.4;
    const sway = down ? 0 : sin(t * 1.3 + id) * 0.06;
    ctx.translate(rake * 1.8 - wind * 1, 0);
    if (!down) glow(ctx, 0, 0, 15 + cast * 5, shine, 0.1 + cast * 0.14);
    // ---- the tail: a short fan of gold over three long plumes that end in tongues of flame colour
    for (let i = 0; i < 3; i++) {
      const sd = i - 1, wv = down ? 0 : 1, len = (i === 1 ? 23 : 19) + cast * 1.5, a = PI + sd * (0.3 + cast * 0.08) + sway + sin(t * 1.6 + i * 1.1 + id) * 0.06 * wv;
      const ex = -3 + cos(a) * len, ey = sin(a) * len + sin(t * 2.1 + i * 1.4) * 1.5 * wv, cx = -3 + cos(a) * len * 0.5, cy = sin(a) * len * 0.5 - sin(t * 2.1 + i * 1.4 + 1.2) * 1.3 * wv;
      tube(ctx, -3, 0, cx, cy, ex, ey, 1.3, red);
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(cx, cy, ex, ey); ink(ctx, gold, 0.4);
      const ra = Math.atan2(ey - cy, ex - cx), c = cos(ra), sn = sin(ra);
      ctx.beginPath(); leaf(ctx, ex - c * 3.4, ey - sn * 3.4, ex + c * 3.2, ey + sn * 3.2, 2.5, 0); FS(ctx, red);
      ctx.beginPath(); leaf(ctx, ex - c * 2.4, ey - sn * 2.4, ex + c * 2, ey + sn * 2, 1.5, 0); ctx.fillStyle = orange; ctx.fill();
      ctx.beginPath(); leaf(ctx, ex - c * 1.5, ey - sn * 1.5, ex + c * 0.8, ey + sn * 0.8, 0.7, 0); ctx.fillStyle = gold; ctx.fill();
      if (!down) glow(ctx, ex, ey, 2.6 + cast * 1.4, shine, 0.22 + cast * 0.3);
    }
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.26 + sway; leaf(ctx, -3.2, i * 0.5, -3.2 + cos(a) * (8.6 - Math.abs(i) * 0.9), sin(a) * (8.6 - Math.abs(i) * 0.9), 1.25, 0); } FS(ctx, gold);
    // ---- talons: tucked behind at rest, swung forward under the body on a strike
    const reach = rake - wind * 0.4;
    for (const s of [-1, 1]) {
      const fx = lerp(-4.4, 12, Math.max(0, reach)) - Math.max(0, -reach) * 2, fy = s * lerp(2.7, 3.4, Math.max(0, reach)), a = lerp(PI - s * 0.5, s * 0.15, clamp01(reach * 1.6));
      if (reach > 0.05) limb(ctx, 0.6, s * 2, fx - 1, fy, 1.8, gold);
      talons(ctx, fx, fy, s, a, gold, claw);
    }
    // ---- wings: red flight feathers tipped with gold, an orange band, a gold leading edge
    for (const s of [-1, 1]) plumeWing(ctx, s, GWING, f, sw, red, orange, gold, redD, gold);
    // ---- the body: red, the breast scaled in gold, a gold torque at the neck
    ell(ctx, -0.6, 0, 6.2, 4, red);
    ctx.beginPath(); for (const x of [-3.6, -1.6, 0.4]) for (const y of [-1.5, 0, 1.5]) { const xx = x + (y === 0 ? 1 : 0); ctx.moveTo(xx - 0.9, y - 0.75); ctx.quadraticCurveTo(xx + 0.5, y, xx - 0.9, y + 0.75); } ink(ctx, gold, 0.55);
    ctx.beginPath(); ctx.arc(1.6, 0, 3.7, -0.95, 0.95); inked(ctx, gold, 1.3);
    if (!down) glow(ctx, 5.2, 0, 1.6 + pulse * 0.8, shine, 0.4);
    ell(ctx, 5.2, 0, 0.8, 0.8, T(k.gem));
    // ---- the head: a golden crest, a hooked beak
    SV(ctx); ctx.translate(5.6, 0); RT(ctx, down ? 0.4 : S.look * 0.6);
    const lift = 1 + cast * 0.25 + wind * 0.15;
    ctx.beginPath(); for (let i = -2; i <= 2; i++) leaf(ctx, -0.6, i * 0.6, -6.6 * lift + Math.abs(i) * 1.1, i * 2.3 * lift, 0.8, 0); FS(ctx, gold);
    ctx.fillStyle = red; ctx.beginPath(); for (let i = -2; i <= 2; i++) { const x = -6.2 * lift + Math.abs(i) * 1.1, y = i * 2.2 * lift; ctx.moveTo(x + 0.6, y); ctx.arc(x, y, 0.6, 0, TAU); } ctx.fill();
    ell(ctx, 0, 0, 3, 2.7, gold);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(1, s * 1.5, 1.5, 0.95, s * 0.3, 0, TAU); ctx.fillStyle = red; ctx.fill(); }
    poly(ctx, [1.9, -1.25, 4.6, -0.8, 6.4, 0, 4.6, 0.8, 1.9, 1.25], T(k.beak));
    poly(ctx, [4.8, -0.6, 6.6, 0, 4.8, 0.6], claw);
    if (!down) eyes(ctx, 1.1, 1.5, 0.5, T(k.eye), pulse); else shut(ctx, 1.1, 1.5, 0.5);
    RS(ctx);
    if (down) return;
    // ---- the storm of talons: claw marks in front
    if (rake > 0.25) {
      const a = (rake - 0.25) * 1.3;
      for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(9 + i * 1.3, s * (3.4 + i * 0.4) - s * 9, 9.6, s > 0 ? 0.9 : -1.75, s > 0 ? 1.75 : -0.9); faint(ctx, i ? shine : hot, 0.8, a); }
    }
    // ---- cast: wings high, a crown of fire-feathers about it
    if (cast > 0) {
      ctx.beginPath(); ctx.arc(0, 0, 11 + (1 - cast) * 8, 0, TAU); faint(ctx, shine, 1, cast * 0.8);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.8, r0 = 9 + (1 - cast) * 6, r1 = r0 + 3.4; leaf(ctx, cos(a) * r0, sin(a) * r0, cos(a) * r1, sin(a) * r1, 0.8, 0); } wash(ctx, shine, cast * 0.9);
    }
  };

  // ================= the quetzal =================
  const QZ = spine(18), QS = spine(6);
  const QWING = { span: 13.5, x0: 0, back: 4.4, ch: 5.6, bow: 2, n: 6 };
  CUSTOM.quetzal = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, bite = jab(atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, c = smooth(cast);
    const green = P.cloth, greenD = P.clothD, lite = P.clothL, teal = T(k.teal), red = T(k.red), gold = P.trim, sun = T(k.glow), hot = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.2 + cast * 0.4;
    ctx.translate(bite * 2.6 - wind * 1.2, 0);
    if (!down) glow(ctx, 0, 0, 14 + cast * 4, sun, 0.07 + cast * 0.1);
    // ---- the spine: a long wave; on cast it winds into a coil with the head raised at its heart
    const n = 16, ph = t * 2.6 + id;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const xs = 9 - s * 27 + (i === 0 ? -wind * 1 : 0), ys = down ? sin(s * 5 + id) * (0.6 + s * 3) : sin(ph - s * 5.4) * (0.4 + s * 2.6);
      const a = -PI / 2 - s * 8.6, r = 2.8 + s * 5.2, xc = -1.4 + cos(a) * r + (i === 0 ? 0.8 : 0), yc = 2.8 + sin(a) * r;
      QZ.x[i] = lerp(xs, xc, c); QZ.y[i] = lerp(ys, yc, c);
      QZ.w[i] = s < 0.12 ? lerp(1.9, 2.7, s / 0.12) : s < 0.5 ? 2.7 : 2.7 * Math.pow(1 - (s - 0.5) / 0.5, 0.8) + 0.4;
    }
    QZ.n = n;
    // ---- tail feathers: three long streamers
    dirAt(QZ, n - 1);
    { const bx = QZ.x[n - 1], by = QZ.y[n - 1], ba = Math.atan2(-FY, -FX);
      for (let i = 0; i < 3; i++) {
        const sd = i - 1, len = (i === 1 ? 15 : 11.5) * (1 - c * 0.3), a = ba + sd * 0.24;
        for (let j = 0; j < 5; j++) { const s = j / 4, wv = down ? 0 : sin(ph - 5.4 - s * 2.6 + i) * s * 2.4; QS.x[j] = bx + cos(a) * len * s - sin(a) * wv; QS.y[j] = by + sin(a) * len * s + cos(a) * wv; QS.w[j] = 0.5 + sin(s * PI) * 0.9; }
        QS.n = 5; ribbon(ctx, QS, i === 1 ? teal : green); ribbon(ctx, QS, i === 1 ? gold : lite, true, 0.25);
        ell(ctx, QS.x[4], QS.y[4], 1.5, 1.1, red, a);
      }
    }
    // ---- wings, a fifth of the way down the body
    dirAt(QZ, 3);
    const fl = down ? -0.3 : sin(t * 5 + id * 1.3) * (1 - c * 0.6), f = down ? 0.86 : 0.84 + 0.16 * fl + c * 0.08, sw = down ? 1.8 : (1 - fl) * 0.9 + wind * 1.4 - bite * 1 - c * 1.4;
    SV(ctx); ctx.translate(QZ.x[3], QZ.y[3]); RT(ctx, Math.atan2(FY, FX));
    for (const s of [-1, 1]) plumeWing(ctx, s, QWING, f, sw, teal, green, T(k.wing), greenD, red);
    RS(ctx);
    // ---- the body: emerald, a pale belly line, feathers lapped in rows
    ribbon(ctx, QZ, green); ribbon(ctx, QZ, lite, true, 0.3);
    ctx.beginPath();
    for (let i = 2; i < n - 2; i++) { dirAt(QZ, i); const w = QZ.w[i] * 0.8, x = QZ.x[i], y = QZ.y[i]; ctx.moveTo(x - FX * 0.9 - FY * w, y - FY * 0.9 + FX * w); ctx.quadraticCurveTo(x + FX * 0.9, y + FY * 0.9, x - FX * 0.9 + FY * w, y - FY * 0.9 - FX * w); }
    ink(ctx, greenD, 0.5);
    ctx.fillStyle = gold; ctx.beginPath(); for (let i = 3; i < n - 3; i += 2) { ctx.moveTo(QZ.x[i] + 0.45, QZ.y[i]); ctx.arc(QZ.x[i], QZ.y[i], 0.45, 0, TAU); } ctx.fill();
    // ---- the head, in its ruff of blue-green and red plumes
    dirAt(QZ, 0);
    SV(ctx); ctx.translate(QZ.x[0], QZ.y[0]); RT(ctx, Math.atan2(FY, FX) * (1 - c) + (down ? 0 : S.look * 0.4));
    const flare = 1 + Math.max(wind * 0.2, cast * 0.3, bite * 0.15);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = pass; i < 9; i += 2) { const a = PI + (i - 4) * 0.36, r = (pass ? 5.4 : 6.6) * flare; leaf(ctx, -0.4 + cos(a) * 1.2, sin(a) * 1.2, -0.4 + cos(a) * r, sin(a) * r, 1.15, 0); }
      FS(ctx, pass ? red : teal);
    }
    const open = Math.max(cast, bite * 0.8) * 0.5;
    for (const s of [-1, 1]) poly(ctx, [0.6, s * 0.3, 2.4, s * (1.9 + open), 6.6, s * (0.5 + open * 2.6), 6.2, s * open * 1.6, 1.4, s * 0.1], green);        // the jaws
    if (open > 0.1) { ctx.fillStyle = hot; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(5.4, s * open * 1.9); ctx.lineTo(6, s * open * 0.7); ctx.lineTo(4.7, s * open * 1.6); } ctx.fill(); }
    ell(ctx, 0.6, 0, 2.7, 2.4, green);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(1.6, 0, 1.5, 1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = gold; ctx.beginPath(); star4(ctx, -0.4, 0, 0.9); ctx.fill();
    if (!down) eyes(ctx, 1.5, 1.6, 0.55, T(k.eye), pulse); else shut(ctx, 1.5, 1.6, 0.5);
    if (!down && cast > 0) {                                           // the sun before its jaws, and the start of the beam
      const dx = 9.4, r = 1.6 + cast * 1.8;
      ctx.beginPath(); ctx.moveTo(dx, -r * 0.7); ctx.lineTo(dx + 11 + (1 - cast) * 8, -r * 0.4); ctx.lineTo(dx + 11 + (1 - cast) * 8, r * 0.4); ctx.lineTo(dx, r * 0.7); ctx.closePath(); wash(ctx, sun, 0.35 * cast);
      glow(ctx, dx, 0, r * 2.6, sun, 0.45 * cast + 0.1);
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 1.2, r1 = r * (i % 2 ? 1.5 : 1.95); ctx.moveTo(dx + cos(a) * r * 1.15, sin(a) * r * 1.15); ctx.lineTo(dx + cos(a) * r1, sin(a) * r1); } faint(ctx, gold, 0.6, cast);
      ctx.beginPath(); ctx.arc(dx, 0, r, 0, TAU); ctx.fillStyle = gold; ctx.fill(); faint(ctx, hot, 0.5, 0.9);
      glow(ctx, dx, 0, r * 0.8, hot, 0.8);
    }
    if (!down && bite > 0.3) { ctx.beginPath(); ctx.arc(3, 0, 6, -0.6, 0.6); faint(ctx, hot, 0.9, (bite - 0.3) * 1.3); }
    RS(ctx);
  };

  // ================= the dream eater =================
  const DSTAR = [5.2, -2.6, 0.62, 3.4, 2.4, 0.5, 6.4, 1, 0.34, 2.2, -4, 0.3, 4.6, 3.9, 0.3, 1.6, 0.4, 0.26, -6.8, -1.6, 0.5, -7.4, 1.8, 0.3, 6.6, -1, 0.24, 3.2, -1.2, 0.24];
  CUSTOM.dreameater = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : S.cast;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, band = T(k.band), smoke = T(k.glow), star = T(k.star), hot = T('#ffffff');
    const Lb = 8.6, W = 5.9, by = walk * 0.35, hx = Lb + 2 + butt * 1.2 - cast * 0.6;
    const pulse = down ? 0 : 0.6 + sin(t * 1.9 + id) * 0.22 + cast * 0.4;
    ctx.translate(butt * 2.6 - wind * 1.3, 0);
    // ---- the haze of dream-smoke it walks in
    if (!down) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 0.35 + id, r = 1 - cast * 0.2; { glow(ctx, cos(a) * 11 * r, sin(a) * 9 * r, 4.4 + sin(t * 1.3 + i * 2) * 1, smoke, 0.26 + cast * 0.08); if (i & 1) { const b = a + 0.5; ctx.beginPath(); ctx.arc(cos(b) * 10 * r, sin(b) * 8.4 * r, 2.2, b + 1.2, b + 3.6); faint(ctx, smoke, 0.7, 0.45); } } }
    // ---- short legs, three pale toes to a foot
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const fx = e * Lb * 0.54 + walk * s * e * 2.2 + (e > 0 ? butt * 1.2 : 0), fy = s * (W + 0.2 + (down ? 0.8 : 0));
      ell(ctx, fx, fy, 2.4, 1.9, dark);
      ctx.fillStyle = band; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.3, fy + i * 0.95); ctx.arc(fx + 1.9, fy + i * 0.95, 0.42, 0, TAU); } ctx.fill();
    }
    ell(ctx, -Lb - 0.3, 0, 1.3, 1, hide);
    // ---- the body: indigo, a pale band saddled over the back
    ell(ctx, 0, by, Lb, W, hide);
    { const a1 = Math.acos(1.2 / Lb), a2 = Math.acos(-5.2 / Lb);
      ctx.beginPath(); ctx.ellipse(0, by, Lb * 0.97, W * 0.97, 0, a1, a2); ctx.quadraticCurveTo(-4.2, by, cos(a2) * Lb * 0.97, by - sin(a2) * W * 0.97); ctx.ellipse(0, by, Lb * 0.97, W * 0.97, 0, TAU - a2, TAU - a1); ctx.quadraticCurveTo(2.4, by, cos(a1) * Lb * 0.97, by + sin(a1) * W * 0.97);
      ctx.fillStyle = band; ctx.fill();
      ctx.fillStyle = T(k.bandL); ctx.beginPath(); ctx.ellipse(-1.9, by - 1, 2.6, W * 0.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cos(a2) * Lb * 0.97, by + sin(a2) * W * 0.97); ctx.quadraticCurveTo(-4.2, by, cos(a2) * Lb * 0.97, by - sin(a2) * W * 0.97); ctx.moveTo(cos(a1) * Lb * 0.97, by - sin(a1) * W * 0.97); ctx.quadraticCurveTo(2.4, by, cos(a1) * Lb * 0.97, by + sin(a1) * W * 0.97); faint(ctx, dark, 0.5, 0.8); }
    // ---- the head: round ears edged pale, a short trunk of a snout, small tusks
    ell(ctx, Lb * 0.78, by, 3.6, 4.1, hide);
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.4 : S.look * 0.5);
    for (const s of [-1, 1]) { ell(ctx, -2.2, s * 2.9, 1.6, 1.3, hide, s * 0.5); ctx.beginPath(); ctx.ellipse(-2.2, s * 2.9, 1.3, 1, s * 0.5, s > 0 ? -0.4 : PI - 0.4, s > 0 ? PI - 0.4 : TAU - 0.4); ink(ctx, band, 0.55); }
    const sway = down ? 1.4 : sin(t * 1.7 + id) * 0.9 * (1 - cast), tx = 6.6 + cast * 2.2 + butt * 0.6 - wind * 0.8, ty = sway * 1.3, flare = cast * 0.7;
    for (const s of [-1, 1]) poly(ctx, [1.6, s * 1.5, 4.6, s * 2.7, 2.6, s * 2.2], T(k.tusk));
    tube(ctx, 1.8, 0, 4.2, -sway * 0.6, tx, ty, 2.5, hide);
    ctx.beginPath(); for (const m of [0.4, 0.62, 0.82]) { const x = qx(1.8, 4.2, tx, m), y = qx(0, -sway * 0.6, ty, m); ctx.moveTo(x, y - 1.1); ctx.lineTo(x, y + 1.1); } ink(ctx, dark, 0.45);
    ell(ctx, tx + 0.3, ty, 1.25 + flare * 0.6, 1.4 + flare * 0.9, dark);
    if (cast > 0) glow(ctx, tx + 0.6, ty, 1.6 + cast * 1.6, smoke, 0.6 * cast);
    ell(ctx, 0, 0, 3.5, 3.1, hide);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.ellipse(0.2, -0.5, 2.2, 1.6, 0, 0, TAU); ctx.fill();
    if (!down) eyes(ctx, 1.3, 2, 0.5, T(k.eye), pulse); else shut(ctx, 1.3, 2, 0.5);
    // on cast it breathes the smoke in: streaks bend into the snout
    if (cast > 0) {
      for (let i = 0; i < 6; i++) {
        const ph = (t * 1.5 + i / 6) % 1, a = (i - 2.5) * 0.42, r0 = lerp(15, 4, ph), r1 = r0 + 3.4, b = a + 0.35 * (i % 2 ? 1 : -1);
        ctx.beginPath(); ctx.moveTo(tx + cos(a) * r1, ty + sin(a) * r1); ctx.quadraticCurveTo(tx + cos(b) * (r0 + 1.6), ty + sin(b) * (r0 + 1.6), tx + cos(a) * r0 * 0.9, ty + sin(a) * r0 * 0.75);
        faint(ctx, i % 2 ? smoke : star, 0.8, cast * sin(ph * PI));
        glow(ctx, tx + cos(a) * r1, ty + sin(a) * r1, 1.2, smoke, cast * sin(ph * PI) * 0.6);
      }
    }
    RS(ctx);
    if (down) return;
    // ---- stars drifting over the hide
    ctx.beginPath();
    for (let i = 0; i < DSTAR.length; i += 3) {
      const x = DSTAR[i] + sin(t * 0.5 + i) * 0.5, y = by + DSTAR[i + 1] + cos(t * 0.4 + i * 1.3) * 0.4, r = DSTAR[i + 2] * (0.75 + 0.25 * sin(t * 2.6 + i * 1.7));
      if (DSTAR[i + 2] > 0.4) star4(ctx, x, y, r * 2); else { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    }
    ctx.fillStyle = star; ctx.fill();
    glow(ctx, DSTAR[0], by + DSTAR[1], 1.6 + pulse * 0.5, star, 0.35); glow(ctx, DSTAR[18], by + DSTAR[19], 1.4, star, 0.3);
    if (butt > 0.3) { ctx.beginPath(); ctx.arc(hx + 2, by, 8, -0.6, 0.6); faint(ctx, smoke, 1.2, (butt - 0.3) * 1.3); }
    if (cast > 0) { ctx.beginPath(); ctx.arc(2, 0, 12 + cast * 6, 0, TAU); faint(ctx, smoke, 0.8, cast * 0.6); }
  };

  // ================= the atlas golem =================
  CUSTOM.atlasgolem = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const heave = jab(S.atk, 0.36), wind = S.wind, cast = down ? 0 : S.cast, lift = cast > 0 ? Math.pow(sin(Math.min(1, cast * 1.15) * PI), 0.6) : 0;
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, bronze = P.trim, bronzeD = T(k.bronzeD), rock = T(k.globe), cut = T(k.cut), shine = T(k.glow);
    const pulse = down ? 0 : 0.6 + sin(t * 2.4 + id) * 0.22 + cast * 0.3;
    const gr = 6.7, gs = 1 + lift * 0.3 + wind * 0.05, gx = -1.8 + heave * 5.4 - wind * 1.4 + (down ? -3.4 : 0), gy = down ? 4.6 : 0;
    ctx.translate(heave * 1.4 - wind * 0.6, 0);
    if (cast > 0) glow(ctx, 0, 0, 15 + (1 - cast) * 4, shine, 0.16 * cast);
    // ---- feet, capped in bronze
    for (const s of [-1, 1]) {
      const fx = 2 + walk * s * 3.2, fy = s * 4.8;
      ell(ctx, fx, fy, 3.6, 2.8, dark);
      ctx.beginPath(); ctx.ellipse(fx, fy, 3.2, 2.4, 0, -0.9, 0.9); inked(ctx, bronze, 0.9);
    }
    // ---- the yoke of its shoulders, strapped with bronze
    ell(ctx, 0, 0, 5.6, 9.6, stone);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(5, s * 3.4); ctx.lineTo(-4.6, s * 5.6); ctx.moveTo(4.2, s * 6.2); ctx.lineTo(-3, s * 8.2); } inked(ctx, bronze, 0.9);
    // ---- the head, bowed under the load
    SV(ctx); ctx.translate(6.2 - lift * 0.6, 0); RT(ctx, down ? 0.3 : S.look * 0.45);
    poly(ctx, [-2.6, -2.9, 1.6, -2.6, 3, -1.2, 3, 1.2, 1.6, 2.6, -2.6, 2.9], lite);
    ctx.beginPath(); ctx.moveTo(-0.6, -2.8); ctx.lineTo(-0.6, 2.8); inked(ctx, bronze, 1);
    ctx.beginPath(); ctx.moveTo(1.2, -2.5); ctx.lineTo(0.4, -1); ctx.lineTo(1.5, 0.4); faint(ctx, dark, 0.45, 0.9);
    if (pulse) { glow(ctx, 2, 0, 2.6 + cast * 1.5, shine, 0.35 * pulse); for (const s of [-1, 1]) line(ctx, 1.9, s * 0.5, 1.9, s * 1.7, shine, 0.9); }
    else for (const s of [-1, 1]) line(ctx, 1.9, s * 0.5, 1.9, s * 1.7, dark, 0.9);
    RS(ctx);
    // ---- the shadow the globe throws when it is raised
    if (lift > 0.05) { ctx.beginPath(); ctx.ellipse(gx + 1.2, 1.4, gr * (1 - lift * 0.1), gr * (1 - lift * 0.1), 0, 0, TAU); wash(ctx, 'rgba(14,10,24,1)', 0.3 * lift); }
    // ---- the arms, banded, reaching up to the globe's sides
    const R = gr * gs, hxp = gx + 2.4 + heave * 0.6;
    for (const s of [-1, 1]) {
      const sx = 0.2, sy = s * 8.8, hy = gy + s * (down ? R + 2.6 : R * 0.93);
      limb(ctx, sx, sy, down ? sx + 4 : hxp, hy, 3.8, stone);
      if (!down) { const mx = lerp(sx, hxp, 0.5), my = lerp(sy, hy, 0.5), a = Math.atan2(hy - sy, hxp - sx); SV(ctx); ctx.translate(mx, my); RT(ctx, a); ctx.beginPath(); ctx.rect(-0.7, -2.4, 1.4, 4.8); FS(ctx, bronze); RS(ctx); }
      ell(ctx, 0, sy, 3.7, 3.3, lite);                                                                          // the shoulder, ringed
      ctx.beginPath(); ctx.arc(0, sy, 2.1, 0, TAU); inked(ctx, bronze, 0.8);
      if (pulse) glow(ctx, 0, sy, 1.5 + pulse * 0.6, shine, 0.45 * pulse);
      ctx.fillStyle = pulse ? shine : dark; ctx.beginPath(); ctx.arc(0, sy, 0.7, 0, TAU); ctx.fill();
    }
    // ---- the globe: stone, cut with the lines of a map, an equator of bronze
    ell(ctx, gx, gy, R, R, rock);
    SV(ctx); ctx.translate(gx, gy); RT(ctx, 0.35 + walk * 0.1 + heave * 0.5 + (down ? 0.9 : 0)); ctx.scale(gs, gs);
    ctx.beginPath();
    ctx.ellipse(0, 0, gr * 0.5, gr * 0.97, 0, 0, TAU); ctx.moveTo(0, -gr * 0.97); ctx.lineTo(0, gr * 0.97);
    for (const s of [-1, 1]) { ctx.moveTo(-gr * 0.82, s * gr * 0.52); ctx.quadraticCurveTo(0, s * gr * 0.72, gr * 0.82, s * gr * 0.52); }
    faint(ctx, cut, 0.5, 0.75);
    ctx.beginPath();                                                   // two lands
    ctx.moveTo(-4.4, -2.2); ctx.lineTo(-2.8, -3.6); ctx.lineTo(-1, -2.8); ctx.lineTo(-1.6, -1.2); ctx.lineTo(-3.2, -0.9); ctx.closePath();
    ctx.moveTo(1.2, 1.2); ctx.lineTo(3.4, 0.8); ctx.lineTo(4.4, 2.4); ctx.lineTo(2.8, 4.2); ctx.lineTo(1.4, 3.2); ctx.lineTo(2, 2.2); ctx.closePath();
    ctx.moveTo(2, -3.6); ctx.lineTo(3.4, -3.2); ctx.lineTo(2.8, -2); ctx.closePath();
    ctx.fillStyle = T(k.land); ctx.fill(); ink(ctx, cut, 0.4);
    ctx.beginPath(); ctx.moveTo(-gr * 0.99, 0); ctx.quadraticCurveTo(0, gr * 0.22, gr * 0.99, 0); inked(ctx, bronze, 1.2);
    ctx.fillStyle = bronzeD; ctx.beginPath(); for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) { const y = gr * 0.11 * (1 - x * x / (gr * gr)) * 2 - 0.02; ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); } ctx.fill();
    RS(ctx);
    // ---- hands on the globe
    if (!down) for (const s of [-1, 1]) {
      const hy = gy + s * R * 0.93;
      ell(ctx, hxp, hy, 2.5, 2.2, lite);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(hxp + i * 1, hy - s * 0.4); ctx.lineTo(hxp + i * 1.1, hy - s * 2.2); } ink(ctx, dark, 0.5);
    }
    if (down) return;
    if (lift > 0.05) { ctx.beginPath(); ctx.arc(gx, 0, R + 1.2, 0, TAU); faint(ctx, shine, 0.8, lift * 0.6); }
    // ---- the blow: the globe heaved forward, or brought down
    if (heave > 0.5) { ctx.beginPath(); ctx.arc(gx, 0, R + 2 + (1 - heave) * 8, -0.9, 0.9); faint(ctx, T('#ffffff'), 1.1, (heave - 0.5) * 1.6); }
    if (cast > 0 && cast < 0.4) { const q = 1 - cast / 0.4; for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(gx, 0, R + 1 + q * (9 + j * 5), 0, TAU); faint(ctx, j ? shine : T('#ffffff'), 1.4 - j * 0.5, (1 - q) * 0.9); } }
  };

  // ================= the white hart =================
  const HTIP = [3, 3.1, 1.2, 5, 2.2, 7.9, -3.4, 12, 3.6, 13.2, 6, 10.2];
  function crown(ctx, s, gold, lite, lightA, blossom, glowC) {       // one side of the antlers, in the head's frame
    ctx.beginPath();
    ctx.moveTo(-0.8, s * 0.9); ctx.quadraticCurveTo(-4, s * 4.4, -2.2, s * 8.2); ctx.quadraticCurveTo(-0.4, s * 11.6, 6, s * 10.2);
    ctx.moveTo(-1.3, s * 1.8); ctx.quadraticCurveTo(0.6, s * 2, 3, s * 3.1);
    ctx.moveTo(-2.9, s * 4.4); ctx.quadraticCurveTo(-0.6, s * 4.2, 1.2, s * 5);
    ctx.moveTo(-2.6, s * 7.2); ctx.quadraticCurveTo(0, s * 7, 2.2, s * 7.9);
    ctx.moveTo(-1.7, s * 9.4); ctx.quadraticCurveTo(-3.2, s * 10.6, -3.4, s * 12);
    ctx.moveTo(1.4, s * 11); ctx.quadraticCurveTo(2.4, s * 12.4, 3.6, s * 13.2);
    if (lightA > 0) faint(ctx, glowC, 2.8, 0.22 + lightA * 0.25);
    inked(ctx, gold, 1.05); faint(ctx, lite, 0.35, 0.9);
    if (lightA > 0) for (let i = 0; i < HTIP.length; i += 2) glow(ctx, HTIP[i], s * HTIP[i + 1], 1.3 + lightA * 0.9, glowC, 0.45 + lightA * 0.4);
    ctx.beginPath(); for (let i = 0; i < HTIP.length; i += 4) { const x = HTIP[i], y = s * HTIP[i + 1]; for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + i; ctx.moveTo(x + cos(a) * 0.6 + 0.48, y + sin(a) * 0.6); ctx.arc(x + cos(a) * 0.6, y + sin(a) * 0.6, 0.48, 0, TAU); } }
    ctx.fillStyle = blossom; ctx.fill();
    ctx.fillStyle = gold; ctx.beginPath(); for (let i = 0; i < HTIP.length; i += 4) { ctx.moveTo(HTIP[i] + 0.3, s * HTIP[i + 1]); ctx.arc(HTIP[i], s * HTIP[i + 1], 0.3, 0, TAU); } ctx.fill();
  }
  CUSTOM.whitehart = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : S.cast, up = smooth(cast);
    const coat = P.cloth, shade = P.clothD, gold = P.trim, white = T('#ffffff'), shine = T(k.glow), blossom = T(k.blossom), hoof = T(k.hoof);
    const Lb = 9.4, W = 3.9, by = walk * 0.3;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + cast * 0.4;
    ctx.translate(butt * 3.2 - wind * 1.5, 0);
    if (!down) glow(ctx, 2, 0, 15 + cast * 5, shine, 0.11 + cast * 0.16);
    // ---- long legs, hooves of gold
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? Lb * 0.52 : -Lb * 0.56, sw = down ? -e * 1.8 : walk * s * e * 4.4 + e * butt * 1.8;
      const fx = bx + e * 1.6 + sw, fy = s * (W + (down ? 0.6 : 2.3));
      limb(ctx, bx, s * W * 0.4, fx, fy, 1.2, shade); ell(ctx, fx + e * 0.3, fy, 1.2, 0.9, hoof);
    }
    // ---- the tail, the body, the ruff on its breast
    ctx.beginPath(); leaf(ctx, -Lb + 0.8, 0, -Lb - 2.8, down ? 0.8 : sin(t * 3 + id) * 0.7, 1.2, 0); FS(ctx, white);
    ell(ctx, 0, by, Lb, W, coat);
    ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(-0.6, by - 0.3, Lb * 0.7, W * 0.5, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); for (const x of [-5.6, -3, -0.4]) for (const s of [-1, 1]) { ctx.moveTo(x + 0.5, by + s * 1.9); ctx.arc(x, by + s * 1.9, 0.5, 0, TAU); ctx.moveTo(x + 1.7, by + s * 0.9); ctx.arc(x + 1.3, by + s * 0.9, 0.4, 0, TAU); } wash(ctx, gold, 0.3);      // a dapple of pale gold
    puff(ctx, Lb * 0.66, by, 3.3, 3.5, 9, 0.24, white);
    // ---- neck and head: lifted high on cast
    SV(ctx); ctx.translate(Lb * 0.62, by); RT(ctx, down ? 0.6 : S.look * 0.5);
    const hx = 7 + butt * 1.4 - wind * 0.8 - up * 1.6, hs = 1 + up * 0.14;
    limb(ctx, -1.2, 0, hx - 1.4, 0, 3.3, coat);
    ctx.translate(hx, 0); ctx.scale(hs, hs);
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, -1.2, s * 1.3, -3, s * 4.2, 0.95, s * 0.3); FS(ctx, coat); ctx.beginPath(); leaf(ctx, -1.5, s * 1.9, -2.8, s * 3.8, 0.4, s * 0.3); ctx.fillStyle = T(k.ear); ctx.fill(); }
    for (const s of [-1, 1]) { SV(ctx); RT(ctx, -s * (butt * 0.5 + wind * 0.3)); ctx.translate(-0.6, 0); ctx.scale(0.8, 0.8 + up * 0.08); crown(ctx, s, gold, T(k.goldL), down ? 0 : pulse * 0.5 + cast * 0.6, blossom, shine); RS(ctx); }
    ell(ctx, 0, 0, 3, 2.15, coat);
    ell(ctx, 2.6, 0, 1.8, 1.35, T(k.muzzle));
    ctx.fillStyle = T('#3a2a34'); ctx.beginPath(); ctx.ellipse(4.1, 0, 0.5, 0.75, 0, 0, TAU); ctx.fill();
    if (!down) glow(ctx, -0.3, 0, 1.8 + pulse * 0.8 + cast * 1.6, shine, 0.5);
    ctx.beginPath(); star4(ctx, -0.3, 0, 1.25); ctx.fillStyle = gold; ctx.fill(); ctx.stroke();                 // the star on its brow
    if (!down) eyes(ctx, 0.9, 1.55, 0.45, T(k.eye), pulse); else shut(ctx, 0.9, 1.55, 0.5);
    RS(ctx);
    if (down) return;
    // ---- lights that fall from the antlers; on cast, petals and light go out to the whole squad
    for (let i = 0; i < 4; i++) { const ph = (t * 0.45 + i * 0.25 + id * 0.17) % 1; glow(ctx, 12 - ph * 10, (i & 1 ? 1 : -1) * (9 - ph * 2) + sin(t * 2 + i) * 1.2, 0.8 * (1 - ph) + 0.25, i & 1 ? blossom : shine, (1 - ph) * 0.8); }
    if (butt > 0.3) { ctx.beginPath(); ctx.arc(Lb + 4, 0, 9, -0.7, 0.7); faint(ctx, shine, 1, (butt - 0.3) * 1.3); }
    if (cast > 0) {
      const r = 9 + (1 - cast) * 11;
      ctx.beginPath(); ctx.arc(3, 0, r, 0, TAU); faint(ctx, shine, 1.1, cast * 0.8);
      ctx.beginPath(); ctx.arc(3, 0, r * 0.62, 0, TAU); faint(ctx, white, 0.6, cast * 0.6);
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.7 + (i % 2) * 0.2, rr = r * (i % 2 ? 0.8 : 1.04), x = 3 + cos(a) * rr, y = sin(a) * rr, b = a + 1 + t; leaf(ctx, x - cos(b) * 1.1, y - sin(b) * 1.1, x + cos(b) * 1.1, y + sin(b) * 1.1, 0.7, 0); }
      wash(ctx, blossom, Math.min(1, cast * 1.5));
    }
  };

  // ================= Fenrir =================
  function chain(ctx, x0, y0, cx, cy, x1, y1, n, iron, lite) {        // links along a curve, the last one broken open
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const m = i / (n - 1), x = qx(x0, cx, x1, m), y = qx(y0, cy, y1, m), m2 = Math.min(1, m + 0.05), a = Math.atan2(qx(y0, cy, y1, m2) - qx(y0, cy, y1, m2 - 0.1), qx(x0, cx, x1, m2) - qx(x0, cx, x1, m2 - 0.1));
      if (i % 2) { ctx.moveTo(x - cos(a) * 1.1, y - sin(a) * 1.1); ctx.lineTo(x + cos(a) * 1.1, y + sin(a) * 1.1); }
      else { ctx.moveTo(x + cos(a) * 1.25, y + sin(a) * 1.25); ctx.ellipse(x, y, 1.25, 0.85, a, 0, i === n - 1 ? 4.6 : TAU); }
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = iron; ctx.lineWidth = 0.85; ctx.stroke();
    faint(ctx, lite, 0.3, 0.7);
  }
  CUSTOM.fenrir = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const charge = jab(S.atk, 0.3), crouch = S.wind, howl = down ? 0 : smooth(S.cast);
    const fur = P.cloth, dark = P.clothD, lite = P.clothL, mane = P.trim, iron = T(k.iron), ironL = T(k.ironL), eye = T(k.eye), white = T('#ffffff');
    const Lb = 10, W = 4.7 + crouch * 0.3, by = walk * 0.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2.6 + id) * 0.22 + howl * 0.4;
    ctx.translate(charge * 4.4 - crouch * 1.9, 0);
    if (!down) glow(ctx, 3, 0, 14 + howl * 5, eye, 0.06 + howl * 0.14);
    // ---- the tail: a ragged brush
    const tw = down ? 2 : sin(t * 2.2 + id) * 2.2 + walk * 1.6, tx = -Lb - 9.6, ty = tw * 1.5;
    ctx.beginPath(); ctx.moveTo(-Lb + 1.4, -1.7);
    for (let i = 1; i <= 4; i++) { const m = i / 5, x = lerp(-Lb + 1, tx, m), y = tw * m * m * 1.5; ctx.lineTo(x + 0.6, y - 2.7 * sin(m * PI * 0.9 + 0.3)); ctx.lineTo(x - 1.5, y - 3.3 * sin(m * PI * 0.9 + 0.3)); }
    ctx.lineTo(tx, ty);
    for (let i = 4; i >= 1; i--) { const m = i / 5, x = lerp(-Lb + 1, tx, m), y = tw * m * m * 1.5; ctx.lineTo(x - 1.5, y + 3.3 * sin(m * PI * 0.9 + 0.3)); ctx.lineTo(x + 0.6, y + 2.7 * sin(m * PI * 0.9 + 0.3)); }
    ctx.lineTo(-Lb + 1.4, 1.7); ctx.closePath(); FS(ctx, fur);
    ctx.beginPath(); leaf(ctx, lerp(-Lb, tx, 0.5), tw * 0.37, tx + 0.6, ty, 1.5, 0); ctx.fillStyle = mane; ctx.fill();
    // ---- legs: heavy paws, pale claws; the right foreleg still wears its shackle and three links
    for (const s of [-1, 1]) {
      const fx = Lb * 0.64 + walk * s * 3.4 + charge * 3.4 - crouch * 0.6, fy = s * (W + 1.1 + (down ? 0.9 : 0));
      const hx = -Lb * 0.6 - walk * s * 3.4 - charge * 2.4, hy = s * (W + 0.8 + (down ? 0.9 : 0));
      if (s > 0) chain(ctx, fx - 1.8, fy + 0.9, fx - 4.4, fy + 3 + walk * 0.8, fx - 7.6 + charge * 2, fy + 2.4 + (down ? 0 : sin(t * 3 + id) * 0.7), 5, iron, ironL);
      limb(ctx, Lb * 0.44, s * W * 0.5, fx - 1.3, fy, 2.6, dark); limb(ctx, -Lb * 0.44, s * W * 0.5, hx + 1.3, hy, 2.8, dark);
      ell(ctx, fx, fy, 2.9, 2.1, fur); ell(ctx, hx, hy, 2.9, 2.1, fur);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.5, fy + i * 0.95); ctx.lineTo(fx + 3.8, fy + i * 1.1); ctx.moveTo(hx + 2.5, hy + i * 0.95); ctx.lineTo(hx + 3.6, hy + i * 1.1); } inked(ctx, T(k.claw), 0.5);
      if (s > 0) { ctx.beginPath(); ctx.moveTo(fx - 2.2, fy - 1.7); ctx.lineTo(fx - 2.2, fy + 1.7); inked(ctx, iron, 1.3); }
    }
    // ---- the body, its hackles a pale jagged ridge
    ell(ctx, 0, by, Lb, W, fur);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-2.4, by, Lb * 0.6, W * 0.42, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(Lb * 0.8, by);
    for (let i = 0; i < 7; i++) { const x = Lb * 0.7 - i * 2.1, w = 3 - i * 0.3; ctx.lineTo(x - 0.4, by - w * 0.55); ctx.lineTo(x - 2.7, by - w - (crouch + howl) * 0.5); }
    ctx.lineTo(-Lb * 0.74, by);
    for (let i = 6; i >= 0; i--) { const x = Lb * 0.7 - i * 2.1, w = 3 - i * 0.3; ctx.lineTo(x - 2.7, by + w + (crouch + howl) * 0.5); ctx.lineTo(x - 0.4, by + w * 0.55); }
    ctx.closePath(); FS(ctx, mane);
    ctx.beginPath(); ctx.moveTo(Lb * 0.66, by); ctx.lineTo(-Lb * 0.62, by); faint(ctx, dark, 0.6, 0.7);
    ctx.beginPath(); ctx.moveTo(-6.4, by + 2); ctx.lineTo(-3.4, by + 3.6); ctx.moveTo(-5.6, by + 1.5); ctx.lineTo(-3, by + 2.9); ctx.moveTo(-1.6, by - 3.8); ctx.lineTo(1, by - 2.9); ink(ctx, T(k.scar), 0.5);            // old scars
    // ---- the iron collar, and the broken chain that swings from it
    const sway = down ? 0 : sin(t * 2.4 + id) * 1 + walk * 1.2;
    chain(ctx, Lb * 0.56, by - W * 0.84, 1.5, by - W - 4.2 - sway * 0.6, -6.4 - charge * 2.6, by - W - 2.4 + sway, 8, iron, ironL);
    tube(ctx, Lb * 0.6, by - W * 0.86, Lb * 0.42, by, Lb * 0.6, by + W * 0.86, 1.7, iron);
    ell(ctx, Lb * 0.56, by - W * 0.84, 1.2, 1.2, ironL);
    // ---- the ruff of the neck, swept back
    const hx = Lb + 3 + charge * 1 - howl * 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) { const a = PI * 0.42 + i * PI * 1.16 / 12, r = i % 2 ? 6.3 : 4.5; const x = hx - 1.6 + cos(a) * r * 0.92, y = by + sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); FS(ctx, mane);
    // ---- the head: scarred muzzle, burning eyes; thrown back to howl
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.5 : S.look * 0.6);
    const m = 1 - howl * 0.36, gape = Math.max(howl, charge * 0.7);
    for (const s of [-1, 1]) { poly(ctx, [-0.6, s * 1.8, -4 - howl * 1.2, s * (4.6 - howl * 1.2), -2.8, s * 1.4], fur); poly(ctx, [-1.2, s * 2.1, -3.3 - howl, s * (3.8 - howl), -2.5, s * 1.9], T(k.ear), true); }
    ell(ctx, 0, 0, 3.8, 3.5, fur);
    ctx.beginPath(); ctx.moveTo(-3.4, 0); ctx.lineTo(-1.4, -1.1); ctx.lineTo(0.8, 0); ctx.lineTo(-1.4, 1.1); ctx.closePath(); ctx.fillStyle = mane; ctx.fill();
    if (gape > 0.15) { ctx.beginPath(); ctx.ellipse(1.6 + 5.2 * m, 0, 1 + gape * 0.9, 1 + gape * 1.3, 0, 0, TAU); ctx.fillStyle = T('#4a1420'); ctx.fill(); ctx.stroke(); }
    poly(ctx, [1.5, -2.2, 1.6 + 4.6 * m, -1.25 - gape * 0.5, 1.6 + 5.8 * m, 0, 1.6 + 4.6 * m, 1.25 + gape * 0.5, 1.5, 2.2], lite);
    ell(ctx, 1.6 + 5.5 * m, 0, 0.9, 0.8, T('#1a1418'));
    ctx.beginPath(); ctx.moveTo(2.4, -1.8); ctx.lineTo(4.6 * m + 0.6, 0.5); ctx.moveTo(3.4, -1.7); ctx.lineTo(5.2 * m + 0.8, 0); ctx.moveTo(-0.6, 0.8); ctx.lineTo(2.2, 2.6); ink(ctx, T(k.scar), 0.5);
    if (gape > 0.15) { ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.6 + 4.2 * m, s * (1.3 + gape * 0.5)); ctx.lineTo(1.6 + 5 * m, s * (2.3 + gape * 0.9)); ctx.lineTo(1.6 + 5.4 * m, s * (0.9 + gape * 0.4)); } ctx.fill(); ctx.stroke(); }
    if (!down) {
      for (const s of [-1, 1]) { const fw = sin(t * 9 + id + s) * 0.5; ctx.beginPath(); ctx.moveTo(1, s * 1.9); ctx.quadraticCurveTo(-0.6, s * 2.7 + fw * 0.4, -2.6 - pulse, s * 3.1 + fw); faint(ctx, eye, 0.9, 0.55); faint(ctx, white, 0.3, 0.8); }      // cold fire trails from the eyes
      eyes(ctx, 1.1, 1.85, 0.6, eye, pulse + charge * 0.5);
    } else shut(ctx, 1.1, 1.85, 0.6);
    RS(ctx);
    if (down) return;
    if (charge > 0.35) { ctx.beginPath(); ctx.arc(hx + 3, by, 7, -0.7, 0.7); ctx.arc(hx + 3, by, 4, 0.7, -0.7, true); ctx.closePath(); wash(ctx, white, (charge - 0.35) * 0.9); }
    if (howl > 0) { rings(ctx, hx, by, 6, 14, S.cast, eye, 1.3, PI); glow(ctx, hx + 2, by, 4 + howl * 3, white, 0.2 * howl); }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    thundertiger: { custom: 'thundertiger', fit: 0.76, cloth: '#f0d898', trim: '#e8b84a', white: '#fbf6e8', stripe: '#2f4aa8', glow: '#8ac8ff', eye: '#a8e0ff' },
    glacierwyvern: { custom: 'glacierwyvern', fit: 0.66, cloth: '#8ec8ec', trim: '#f0faff', memb: '#bfe8fb', facet: '#f4fcff', deep: '#244a78', glow: '#bfeaff', eye: '#e8fbff' },
    voidjelly: { custom: 'voidjelly', fit: 0.84, cloth: '#1c1030', trim: '#b98aff', rim: '#c9a2ff', glow: '#7a48e0', neb: '#4a7ae8', core: '#05030a' },
    templelion: { custom: 'templelion', fit: 0.76, cloth: '#a9b8a6', trim: '#e8c050', mane: '#c4d2bc', groove: '#56685a', ball: '#c9d6c2', glow: '#ffe28a', eye: '#ffd860' },
    moonhare: { custom: 'moonhare', fit: 0.92, cloth: '#e6ebf6', trim: '#ffe9a8', ear: '#d9c4dc', moon: '#ffe9a8', glow: '#cfe0ff', eye: '#9ac8ff' },
    frostmammoth: { custom: 'frostmammoth', fit: 0.76, cloth: '#7d6a62', trim: '#e8f6ff', frost: '#e2f4ff', ice: '#9fd8f8', snow: '#f6fcff', shade: '#c4dcf0', tusk: '#efe6cc', eye: '#a8e4ff' },
    garuda: { custom: 'garuda', fit: 0.66, cloth: '#d2321e', trim: '#ffd04a', mid: '#f47a22', claw: '#3a2418', beak: '#f0a830', gem: '#3ad0b0', glow: '#ffd880', eye: '#fff6c8' },
    quetzal: { custom: 'quetzal', fit: 0.7, cloth: '#1fa868', trim: '#f4c840', teal: '#1e9ab8', red: '#d8342e', wing: '#8ae078', glow: '#ffe070', eye: '#ffd640' },
    dreameater: { custom: 'dreameater', fit: 0.78, cloth: '#2e2a66', trim: '#b48af0', band: '#b9b2de', bandL: '#d6d0ee', tusk: '#ece4d0', star: '#fff0b8', glow: '#a87ae8', eye: '#e8d0ff' },
    atlasgolem: { custom: 'atlasgolem', fit: 0.78, cloth: '#8a8c92', trim: '#c98a3a', bronzeD: '#6a4418', globe: '#a4aab0', cut: '#4a5058', land: '#8f9a84', glow: '#ffd890' },
    whitehart: { custom: 'whitehart', fit: 0.72, cloth: '#f2f3f6', trim: '#f0c850', goldL: '#fff4c0', hoof: '#e8c050', ear: '#f0d0d8', muzzle: '#e6e4ee', blossom: '#ffd0e0', glow: '#fff0b8', eye: '#8ab8f0' },
    fenrir: { custom: 'fenrir', fit: 0.74, cloth: '#4a4f5a', trim: '#c4c8d2', iron: '#3a3c44', ironL: '#9aa0ac', claw: '#e4e0d4', ear: '#2a2c34', scar: '#d8b8b4', eye: '#7ad8ff' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
