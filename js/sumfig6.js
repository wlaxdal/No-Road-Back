// NO ROAD BACK - the third calling, the strikers: their figures on the field and their calling tokens. The tin beetle, the
// spark newt, the thornback raptor, the brass minotaur, the sabre drake and the behemoth; then a wind-up key, a spark in a
// bottle, a sickle claw in a thorn wrap, a brass nose ring with its maze tag, an edged wing-scale and a hoofprint in stone.
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, lerp = lib.lerp, clamp01 = lib.clamp01, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function dots(ctx, a, col, my) {
    ctx.beginPath();
    for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2], 0, TAU); if (my) { ctx.moveTo(a[i] + a[i + 2], -a[i + 1]); ctx.arc(a[i], -a[i + 1], a[i + 2], 0, TAU); } }
    ctx.fillStyle = col; ctx.fill();
  }
  function bolt(ctx, x0, y0, x1, y1, seed, col, w, halo) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.7 + i * 1.31) - 0.5) * len * 0.45; ctx.lineTo(x0 + dx * i / 4 + nx * j, y0 + dy * i / 4 + ny * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3, 0.45);
    ink(ctx, col, w);
  }
  function snap(ctx, x, y, r, k, col) {                               // the pale flash of a bite or a cut
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath(); wash(ctx, col || '#ffffff', 0.6 * k);
  }
  function rakes(ctx, x, y, r, a0, a1, n, gap, col, w, a) {           // the arcs of a slash of claws, side by side
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x, y, r + (i - (n - 1) / 2) * gap, a0, a1); faint(ctx, col, w, a); }
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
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
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u && S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }

  // ================= the tin beetle =================
  const TB_RIV = [-6.2, 2.6, 0.32, -4.4, 4.2, 0.32, -2, 4.9, 0.32, 0.6, 4.7, 0.32, -7, 0.9, 0.3];
  function mandible(ctx, s, col, edge) {                              // a jaw pointing along +x, curling in toward y = 0
    ctx.beginPath(); ctx.moveTo(-0.4, s * 0.9);
    ctx.quadraticCurveTo(3.4, s * 1.9, 5.4, -s * 0.7);
    ctx.lineTo(4.4, -s * 0.2); ctx.lineTo(4.1, -s * 0.7); ctx.lineTo(3.4, -s * 0.1); ctx.lineTo(2.9, -s * 0.5); ctx.lineTo(2.2, s * 0.05);
    ctx.quadraticCurveTo(1, -s * 0.2, -0.4, -s * 0.5); ctx.closePath(); FS(ctx, col);
    ctx.beginPath(); ctx.moveTo(0.6, s * 0.95); ctx.quadraticCurveTo(3.4, s * 1.5, 4.9, -s * 0.4); faint(ctx, edge, 0.45, 0.85);
  }
  CUSTOM.tinbeetle = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.22), wind = S.wind, cast = down ? 0 : S.cast;
    const tin = P.cloth, dark = P.clothD, lite = P.clothL, brass = T(k.brass), jaw = T(k.jaw), leg = T(k.leg), lamp = T(k.eye), white = T('#ffffff');
    const rattle = down ? 0 : GAMP * sin(GSTEP * 2) * 0.18;
    ctx.translate(hit * 2.2 - wind * 1, rattle);
    // ---- six wire legs, a tripod at a time; curled up under it when it has run down
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const st = down ? 0 : GAMP > 0 ? sin(GSTEP + (i === 1 ? PI : 0) + (s > 0 ? PI : 0)) * GAMP : sin(t * 1.4 + i * 2 + id) * 0.05;
      const a = [0.75, 1.55, 2.35][i] + st * 0.32, b = down ? [1.6, 1.8, 2][i] : [-0.75, 0.05, 0.75][i], f = down ? 0.62 : 1;
      const bx = 2.4 - i * 2.6, by = 3.4;
      const kx = bx + cos(a) * 3.3 * f, ky = by + sin(a) * 3.3 * f, fx = kx + cos(a + b) * 3.6 * f, fy = ky + sin(a + b) * 3.6 * f;
      limb(ctx, bx, s * by, kx, s * ky, 1.15, leg); limb(ctx, kx, s * ky, fx, s * fy, 0.8, leg);
      ell(ctx, kx, s * ky, 0.55, 0.55, brass);
    }
    // ---- the jaws: wide before the snap, crossed on it
    const open = down ? 0.12 : Math.max(-0.22, 0.28 + sin(t * 2.6 + id) * 0.06 + wind * 0.62 + cast * 0.55 - hit * 1.1);
    for (const s of [-1, 1]) { SV(ctx); ctx.translate(6.9, s * 1.3); RT(ctx, s * open); mandible(ctx, s, jaw, white); RS(ctx); }
    if (hit > 0.4) snap(ctx, 12.6, 0, 2.8, (hit - 0.4) * 1.8);
    // ---- the head and the plate behind it
    ell(ctx, 5.9, 0, 1.9, 2.5, dark);
    ell(ctx, 3.5, 0, 2.3, 3.7, tin);
    ctx.beginPath(); ctx.ellipse(3.5, 0, 2.3, 3.7, 0, -1.2, 1.2); faint(ctx, brass, 0.7, 0.9);
    // ---- the shell: pressed tin, a seam down its back, rivets round its rim
    ell(ctx, -1.8, 0, 6, 5.2, tin);
    ctx.beginPath(); ctx.ellipse(-2.2, -1.6, 3.6, 1.8, -0.1, 0, TAU); wash(ctx, lite, 0.5);
    ctx.beginPath(); ctx.ellipse(-1.8, 0, 4.6, 3.8, 0, 0.5, PI - 0.4); ctx.moveTo(-1.8 + cos(PI + 0.4) * 4.6, -sin(PI + 0.4) * 3.8);
    ctx.ellipse(-1.8, 0, 4.6, 3.8, 0, PI + 0.4, TAU - 0.5); ink(ctx, dark, 0.45);
    ctx.beginPath(); ctx.moveTo(1.7, 0); ctx.lineTo(-7.6, 0); ink(ctx, dark, 0.8);
    ctx.beginPath(); ctx.moveTo(1.5, -0.5); ctx.lineTo(-7.2, -0.5); faint(ctx, white, 0.35, 0.5);
    dots(ctx, TB_RIV, brass, true);
    // ---- lamp eyes
    if (!down) eyes(ctx, 6.9, 1.5, 0.55, lamp, 0.7 + cast + hit * 0.6); else { ctx.fillStyle = T('#3a3a40'); ctx.beginPath(); ctx.arc(6.9, -1.5, 0.5, 0, TAU); ctx.arc(6.9, 1.5, 0.5, 0, TAU); ctx.fill(); }
    // ---- the wind-up key on its back, turning (fast, with a whirr of sparks, on the cast; still when run down)
    const sp = down ? 0.7 : t * (2.4 + cast * 12) + id;
    const kx = -4.2, c = cos(sp), sn = sin(sp);
    ell(ctx, kx, 0, 0.9, 0.9, brass);
    for (const s of [-1, 1]) {
      const lx = kx + c * s * 2.3, ly = sn * s * 2.3;
      limb(ctx, kx, 0, lx, ly, 0.9, brass);
      ell(ctx, lx + c * s * 0.6, ly + sn * s * 0.6, 1.5, 1.1, brass, sp);
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(lx + c * s * 0.7, ly + sn * s * 0.7, 0.6, 0.4, sp, 0, TAU); ctx.fill();
    }
    if (down) return;
    if (cast > 0.05) {
      for (let i = 0; i < 4; i++) { const a = sp * 1.3 + i * TAU / 4, r0 = 3.6, r1 = 5 + cast * 1.6; ctx.beginPath(); ctx.moveTo(kx + cos(a) * r0, sin(a) * r0); ctx.lineTo(kx + cos(a + 0.2) * r1, sin(a + 0.2) * r1); faint(ctx, T(k.spark), 0.6, cast); }
      glow(ctx, kx, 0, 4 + cast * 2, T(k.spark), 0.25 * cast);
      hoop(ctx, 2, 0, 10 + (1 - cast) * 4, T(k.spark), 0.8, cast * 0.6);
    }
  };

  // ================= the spark newt =================
  const NW = spine(11), NW_W = [1.95, 2.4, 2.75, 2.85, 2.7, 2.3, 1.8, 1.35, 1, 0.65, 0.36];
  CUSTOM.sparknewt = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.2), wind = S.wind, cast = down ? 0 : S.cast;
    const skin = P.cloth, dark = P.clothD, lite = P.clothL, belly = T(k.belly), spot = T(k.spot), spark = T(k.glow), hot = T('#ffffff');
    const q = Math.floor(t * 13 + id * 0.7), fk = down ? 0 : 0.5 + 0.5 * sin(t * 17 + id) * sin(t * 5.3 + id * 2);
    const ph = down ? 1.2 : GAMP > 0 ? GSTEP : t * 1.5 + id, amp = down ? 0.9 : 0.7 + GAMP * 1.5 - hit * 0.5 + wind * 0.5 + cast * 0.6;
    const reach = hit * 3.4 - wind * 1.6, gap = 2.25 - wind * 0.15 + hit * 0.12;
    NW.n = 11;
    for (let i = 0; i < 11; i++) {
      const m = i / 10;
      NW.x[i] = 8.4 + reach * (1 - m) * (1 - m) - i * gap;
      NW.y[i] = sin(ph - i * 0.72) * amp * (0.25 + m) + (down ? sin(i * 0.9) * 0.8 : 0);
      NW.w[i] = NW_W[i] * (1 + wind * 0.06);
    }
    if (!down) glow(ctx, -2, 0, 12, spark, 0.06 + cast * 0.16 + fk * 0.04);
    // ---- legs: splayed out at the shoulders and the hips, in step with the sway
    const LEG = [1, 5];
    for (let j = 0; j < 2; j++) {
      const i = LEG[j]; dirAt(NW, i);
      const x = NW.x[i], y = NW.y[i], rx = -FY, ry = FX;
      for (const s of [-1, 1]) {
        const st = down ? 0.4 * s : GAMP > 0 ? sin(GSTEP + (j ? PI : 0) + (s > 0 ? PI : 0)) * GAMP : 0.1;
        const fwd = (j ? -0.6 : 1.4) + st * 1.8 + (j ? -wind : wind) * 0.6, out = 4.4 + (down ? 0.8 : 0);
        const kx = x + rx * s * 2.6 + FX * fwd * 0.3, ky = y + ry * s * 2.6 + FY * fwd * 0.3;
        const fx = x + rx * s * out + FX * fwd, fy = y + ry * s * out + FY * fwd;
        limb(ctx, x + rx * s * 1.4, y + ry * s * 1.4, kx, ky, 1.25, skin); limb(ctx, kx, ky, fx, fy, 1, skin);
        ctx.beginPath();
        for (let n = -1; n <= 2; n++) { const a = Math.atan2(fy - ky, fx - kx) + n * 0.5 - 0.25; ctx.moveTo(fx, fy); ctx.lineTo(fx + cos(a) * 1.3, fy + sin(a) * 1.3); }
        inked(ctx, belly, 0.4);
      }
    }
    // ---- the body
    ribbon(ctx, NW, skin);
    ribbon(ctx, NW, lite, true, 0.45);
    ctx.beginPath(); ctx.moveTo(NW.x[0], NW.y[0]); for (let i = 1; i < 10; i++) ctx.lineTo(NW.x[i], NW.y[i]);
    faint(ctx, lite, 1.6, 0.55); faint(ctx, dark, 0.35, 0.6);
    // the spots: pale, and lit when the charge in it builds
    ctx.beginPath();
    for (let i = 1; i < 9; i++) {
      dirAt(NW, i); const s = i & 1 ? 1 : -1, r = 0.42 + (i < 6 ? 0.18 : 0) - i * 0.02, off = NW.w[i] * 0.52;
      const x = NW.x[i] - FY * s * off, y = NW.y[i] + FX * s * off; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fillStyle = spot; ctx.fill();
    if (!down) for (let i = 1; i < 9; i += 2) { dirAt(NW, i); glow(ctx, NW.x[i] - FY * NW.w[i] * 0.52, NW.y[i] + FX * NW.w[i] * 0.52, 1.1, spark, 0.25 + fk * 0.45 + cast * 0.3); }
    // ---- the head: broad and flat, eyes set high on its sides
    dirAt(NW, 0);
    const ha = Math.atan2(FY, FX) + (down ? 0.3 : S.look * 0.5);
    SV(ctx); ctx.translate(NW.x[0] + FX * 1.6, NW.y[0] + FY * 1.6); RT(ctx, ha);
    ctx.beginPath(); ctx.moveTo(-1.6, -1.8); ctx.quadraticCurveTo(1.6, -2.9, 3.6, -1.2); ctx.quadraticCurveTo(4.6, 0, 3.6, 1.2); ctx.quadraticCurveTo(1.6, 2.9, -1.6, 1.8); ctx.closePath(); FS(ctx, skin);
    const gape = hit * 0.9 + cast * 0.3;
    if (gape > 0.15) { ctx.beginPath(); ctx.moveTo(1.2, 0); ctx.lineTo(4.2, -gape * 1.1); ctx.lineTo(4.2, gape * 1.1); ctx.closePath(); ctx.fillStyle = T('#2a1a2a'); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(1.4, -1.5); ctx.quadraticCurveTo(3.6, -1, 3.9, 0); ctx.quadraticCurveTo(3.6, 1, 1.4, 1.5); ink(ctx, dark, 0.4); }
    for (const s of [-1, 1]) ell(ctx, 1, s * 1.75, 0.95, 0.85, skin);
    if (!down) { for (const s of [-1, 1]) { ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(1.25, s * 1.85, 0.55, 0, TAU); ctx.fill(); ctx.fillStyle = spark; ctx.beginPath(); ctx.arc(1.4, s * 1.75, 0.22, 0, TAU); ctx.fill(); } }
    else shut(ctx, 1.2, 1.8, 0.5);
    if (hit > 0.3) { glow(ctx, 4.6, 0, 2.2, spark, hit * 0.6); bolt(ctx, 3.8, 0, 7.6, (rnd(q) - 0.5) * 2, q, hot, 0.5, spark); }
    RS(ctx);
    if (down) return;
    // ---- the crackle: a stray spark off a spot now and then; on the leap, arcs all along its back
    const live = cast > 0.05 || hit > 0.1 || wind > 0.5;
    for (let i = 2; i < 9; i += 3) {
      if (rnd(q * 1.7 + i * 3.1 + id) < (live ? 0.3 : 0.72)) continue;
      const a = rnd(q * 2.3 + i) * TAU, x = NW.x[i], y = NW.y[i];
      bolt(ctx, x, y, x + cos(a) * 3.6, y + sin(a) * 3.6, q * 5 + i, hot, 0.45, spark);
    }
    if (cast > 0.05) {
      for (let i = 1; i < 8; i += 2) { const s = i % 4 === 1 ? 1 : -1; bolt(ctx, NW.x[i], NW.y[i], NW.x[i + 2], NW.y[i + 2] + s * (2.6 + cast * 1.4), q * 3 + i, hot, 0.55, spark); }
      hoop(ctx, 0, 0, 9 + (1 - cast) * 6, spark, 0.9, cast * 0.6);
    }
  };

  // ================= the thornback raptor =================
  const RT_TAIL = spine(8), RT_W = [2.7, 2.3, 1.9, 1.5, 1.15, 0.85, 0.55, 0.3];
  function thorn(ctx, x, y, a, len, wd) {                             // a spike pointing along a, its base across it
    const c = cos(a), s = sin(a);
    ctx.moveTo(x - s * wd, y + c * wd); ctx.quadraticCurveTo(x + c * len * 0.5 - s * wd * 0.3, y + s * len * 0.5 + c * wd * 0.3, x + c * len, y + s * len); ctx.lineTo(x + s * wd, y - c * wd); ctx.closePath();
  }
  function thorns(ctx, col) { ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = 0.4 * lib.pk(); ctx.stroke(); pen(ctx); }
  CUSTOM.thornraptor = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.24), wind = S.wind, cast = down ? 0 : S.cast;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, thornC = T(k.thorn), claw = T(k.claw), venom = T(k.venom), stripe = T(k.stripe);
    const lean = hit * 2.6 - wind * 1.2, raise = Math.max(cast, wind * 0.6);
    ctx.translate(2 + lean * 0.6, 0);
    // ---- the tail: long and stiff, swinging for balance
    const sw = down ? 0.8 : sin(t * 2 + id) * 0.6 + walk * 0.9 - hit * 0.4;
    RT_TAIL.n = 8;
    for (let i = 0; i < 8; i++) { const m = i / 7; RT_TAIL.x[i] = -3.4 - i * 2; RT_TAIL.y[i] = sin(m * 1.6) * sw * 2.6 * m + (down ? m * m * 3 : 0); RT_TAIL.w[i] = RT_W[i]; }
    // ---- legs: big thighs, long three-toed feet, the sickle claw held up off the ground
    for (const s of [-1, 1]) {
      const st = down ? 0 : walk * s * 3.6, fx = 0.4 + st + hit * 0.8 - wind * 0.6, fy = s * (5.2 + (down ? 1 : 0));
      limb(ctx, -1.6, s * 3.4, fx - 1.6, fy, 1.7, dark);
      ctx.beginPath(); for (let n = -1; n <= 1; n++) { ctx.moveTo(fx - 1.6, fy); ctx.lineTo(fx + 1.6, fy + n * 1); } inked(ctx, dark, 0.75);
      ctx.beginPath(); for (let n = -1; n <= 1; n++) { ctx.moveTo(fx + 1.5, fy + n * 1); ctx.lineTo(fx + 2.3, fy + n * 1.1); } ink(ctx, claw, 0.5);
      ctx.beginPath(); ctx.moveTo(fx - 1, fy - s * 0.4); ctx.quadraticCurveTo(fx - 0.2, fy - s * 2.4, fx + 1.4, fy - s * 2); inked(ctx, claw, 0.65);
      ell(ctx, -1.4, s * 3.2, 3.2, 2.2, hide, s * 0.15);
    }
    ribbon(ctx, RT_TAIL, hide);
    // ---- the body
    ctx.beginPath(); ctx.moveTo(4.6, 0); ctx.bezierCurveTo(4.4, 3.4, -1.4, 3.8, -4, 2.6); ctx.quadraticCurveTo(-5, 0, -4, -2.6); ctx.bezierCurveTo(-1.4, -3.8, 4.4, -3.4, 4.6, 0); ctx.closePath(); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(0.2, 0, 3.8, 1.5, 0, 0, TAU); wash(ctx, lite, 0.45);
    // dark bars across the back and down the tail
    ctx.beginPath(); for (const x of [-2.8, -0.6, 1.6]) for (const s of [-1, 1]) { ctx.moveTo(x - 0.4, s * 3.1); ctx.quadraticCurveTo(x - 0.6, s * 2, x + 0.3, s * 1.2); }
    for (let i = 1; i < 7; i += 1) { dirAt(RT_TAIL, i); const w = RT_TAIL.w[i] * 0.9; for (const s of [-1, 1]) { ctx.moveTo(RT_TAIL.x[i] - FY * s * w, RT_TAIL.y[i] + FX * s * w); ctx.lineTo(RT_TAIL.x[i] - FY * s * w * 0.45 + FX * 0.5, RT_TAIL.y[i] + FX * s * w * 0.45 + FY * 0.5); } }
    ink(ctx, stripe, 0.7);
    // ---- the arms: small, but every finger a hook; thrown forward on the rend, raised and dripping on the cast
    const reach = hit * 3.4;
    for (const s of [-1, 1]) {
      const hx = 5.4 + reach - raise * 0.6, hy = s * (2.8 - hit * 0.9 + raise * 2.4);
      limb(ctx, 3.2, s * 2.2, hx - 0.8, hy, 1.1, hide);
      ctx.beginPath(); for (let n = -1; n <= 1; n++) { ctx.moveTo(hx - 0.8, hy + n * 0.35); ctx.quadraticCurveTo(hx + 0.6, hy + n * 0.55, hx + 1.2, hy + n * 0.45 - s * 0.6); } ink(ctx, claw, 0.4);
      if (!down && cast > 0.05) { glow(ctx, hx + 1, hy, 1.8, venom, 0.6 * cast); glow(ctx, hx + 0.6, hy + s * 1.4 * (1 - cast), 0.6, venom, cast); }
    }
    // ---- the thornback: one row of spikes from the neck to the tail's end, bristling on the cast
    const up = 1 + raise * 0.5 + hit * 0.2 - (down ? 0.3 : 0);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) thorn(ctx, 4 - i * 2.3, 0, PI, (2.7 - i * 0.1) * up, 0.85);
    for (let i = 1; i < 7; i++) { dirAt(RT_TAIL, i); thorn(ctx, RT_TAIL.x[i], RT_TAIL.y[i], Math.atan2(-FY, -FX), (2 - i * 0.2) * up, 0.7 - i * 0.06); }
    thorns(ctx, thornC);
    if (!down && cast > 0.05) { ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = 4 - i * 2.3 - (2.7 - i * 0.1) * up; ctx.moveTo(x + 0.5, 0); ctx.arc(x, 0, 0.5, 0, TAU); } wash(ctx, venom, cast); }
    // ---- neck and head: long jaws, a brow of thorns
    const hx = 7.8 + lean, hy = down ? 1.2 : 0, ha = down ? 0.35 : S.look * 0.6;
    tube(ctx, 3.6, 0, 5.6, 0, hx - 1.4, hy, 2.8, hide);
    SV(ctx); ctx.translate(hx, hy); RT(ctx, ha); ctx.scale(1.2, 1.2);
    const gape = Math.max(hit * 0.9, wind * 0.4, cast * 0.5);
    if (gape > 0.1) { ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(5, -0.8 - gape * 0.9); ctx.lineTo(5, 0.8 + gape * 0.9); ctx.closePath(); ctx.fillStyle = T('#5a1a1a'); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-1.6, -1.6); ctx.quadraticCurveTo(1, -2.2, 3, -1.2 - gape * 0.4); ctx.quadraticCurveTo(5, -0.8 - gape * 0.6, 5.4, -gape * 0.4); ctx.lineTo(5.4, gape * 0.4);
    ctx.quadraticCurveTo(5, 0.8 + gape * 0.6, 3, 1.2 + gape * 0.4); ctx.quadraticCurveTo(1, 2.2, -1.6, 1.6); ctx.closePath(); FS(ctx, hide);
    if (gape > 0.1) { ctx.fillStyle = T('#f4ecd4'); ctx.beginPath(); for (const s of [-1, 1]) for (const x of [3, 4, 4.9]) { ctx.moveTo(x - 0.25, s * (0.9 + gape * 0.5)); ctx.lineTo(x, s * (0.4 + gape * 0.3)); ctx.lineTo(x + 0.25, s * (0.9 + gape * 0.5)); } ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-1.2, 0); ctx.lineTo(3.4, 0); ink(ctx, stripe, 0.35);
    ctx.beginPath(); for (const s of [-1, 1]) thorn(ctx, 0.4, s * 1.4, PI - s * 0.55, 2.2, 0.45); thorns(ctx, thornC);
    if (!down) eyes(ctx, 1.4, 1.15, 0.42, T(k.eye), 0.6 + hit + cast); else shut(ctx, 1.4, 1.15, 0.45);
    RS(ctx);
    if (down) return;
    // ---- the rend: three raking arcs, green at the end of them
    if (hit > 0.2) { rakes(ctx, 4, 0, 9, -0.9 + (1 - hit) * 0.3, 0.9, 3, 1.1, T('#ffffff'), 0.7, (hit - 0.2) * 1.2); rakes(ctx, 4, 0, 9, 0.4, 0.9, 3, 1.1, venom, 0.9, (hit - 0.2)); }
    if (cast > 0.05) hoop(ctx, 2, 0, 9 + (1 - cast) * 5, venom, 0.9, cast * 0.55);
  };

  // ================= the brass minotaur =================
  function horn(ctx, s, len, col, tip) {                              // a bull's horn from the brow, out to the side and hooking forward
    const tx = 3.4 + len * 0.7, ty = s * (5.2 + len * 0.5);
    ctx.beginPath(); ctx.moveTo(-1.3, s * 1.8);
    ctx.quadraticCurveTo(-1, s * 7.6, tx, ty);
    ctx.quadraticCurveTo(1.2, s * 5, 1, s * 2.1); ctx.closePath(); FS(ctx, col);
    ctx.beginPath(); ctx.moveTo(qx(-1.3, -1, tx, 0.62), qx(s * 1.8, s * 7.6, ty, 0.62)); ctx.quadraticCurveTo(qx(-1.3, -1, tx, 0.85) - 0.2, qx(s * 1.8, s * 7.6, ty, 0.85) - s * 0.3, tx, ty); faint(ctx, tip, 0.6, 0.95);
    ctx.beginPath(); for (const m of [0.16, 0.28, 0.4]) { const x = qx(-1.3, -1, tx, m), y = qx(s * 1.8, s * 7.6, ty, m); ctx.moveTo(x - 0.1, y); ctx.lineTo(x + 1.5, y - s * 0.7); } ink(ctx, lib.inkOf(col), 0.4);
  }
  CUSTOM.minotaur = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const a = S.atk, wind = S.wind, cast = down ? 0 : S.cast;
    const brass = P.cloth, dark = P.clothD, lite = P.clothL, hornC = T(k.horn), iron = T(k.iron), fire = T(k.glow), hot = T(k.hot), steel = T(k.steel), white = T('#ffffff');
    // the gore: the head down and driven forward on the cast
    const gore = down ? 0 : cast > 0.55 ? smooth((1 - cast) / 0.45) : smooth(cast / 0.55);
    // the axe: where the arm points (from forward, toward the right)
    let th = 0.3 + wind * 1.7, hitk = 0;
    if (a >= 0) { if (a < 0.32) { const e = easeOut(a / 0.32); th = lerp(2, -1.05, e); hitk = e; } else { const e = smooth((a - 0.32) / 0.68); th = lerp(-1.05, 0.3, e); hitk = 1 - e; } }
    if (down) th = 0.9;
    const pulse = down ? 0 : 0.6 + sin(t * 2.4 + id) * 0.25;
    ctx.translate(gore * 2 - wind * 0.6, 0);
    if (!down) glow(ctx, 1, 0, 12, fire, 0.05 + gore * 0.1);
    // ---- hooves, cloven, iron-shod
    for (const s of [-1, 1]) {
      const fx = (down ? -1 : walk * s * 3.2) - gore * 0.8, fy = s * 3.2;
      ell(ctx, fx, fy, 2.2, 1.6, iron);
      ctx.beginPath(); ctx.moveTo(fx + 0.4, fy); ctx.lineTo(fx + 2.2, fy); ink(ctx, OUT, 0.5);
    }
    // ---- the cleave: a sweep of light behind the blade
    const sx = 0.4, sy = 5.8, R = 5.2;
    if (a >= 0 && a < 0.6) {
      const k1 = 1 - a / 0.6;
      ctx.beginPath(); ctx.arc(sx, sy, R + 8.4, th, Math.min(2, th + 1.9)); faint(ctx, white, 3.2, 0.35 * k1); faint(ctx, fire, 1, 0.6 * k1);
    }
    // ---- the right arm and the great axe
    const hx = sx + cos(th) * R, hy = sy + sin(th) * R, ex = sx + cos(th + 0.5) * R * 0.55, ey = sy + sin(th + 0.5) * R * 0.55 + 0.6;
    const ax = hx + cos(th) * 6.6, ay = hy + sin(th) * 6.6, nx = -sin(th), ny = cos(th);
    limb(ctx, hx - cos(th) * 2.4, hy - sin(th) * 2.4, ax + cos(th) * 1.4, ay + sin(th) * 1.4, 1.2, T(k.haft));
    for (const s of [-1, 1]) {                                        // two crescent blades either side of the haft
      const bx = ax + nx * s * 0.8, by = ay + ny * s * 0.8;
      ctx.beginPath(); ctx.moveTo(bx - cos(th) * 1.6, by - sin(th) * 1.6);
      ctx.lineTo(bx - cos(th) * 2.6 + nx * s * 3.6, by - sin(th) * 2.6 + ny * s * 3.6);
      ctx.quadraticCurveTo(bx + nx * s * 5.2, by + ny * s * 5.2, bx + cos(th) * 2.6 + nx * s * 3.6, by + sin(th) * 2.6 + ny * s * 3.6);
      ctx.lineTo(bx + cos(th) * 1.6, by + sin(th) * 1.6); ctx.closePath(); FS(ctx, steel);
      ctx.beginPath(); ctx.moveTo(bx - cos(th) * 2.3 + nx * s * 3.7, by - sin(th) * 2.3 + ny * s * 3.7); ctx.quadraticCurveTo(bx + nx * s * 4.9, by + ny * s * 4.9, bx + cos(th) * 2.3 + nx * s * 3.7, by + sin(th) * 2.3 + ny * s * 3.7); faint(ctx, white, 0.5, 0.9);
    }
    ell(ctx, ax, ay, 1.1, 1.1, brass);
    limb(ctx, sx, sy, ex, ey, 2.4, brass); limb(ctx, ex, ey, hx, hy, 2.1, brass);
    ell(ctx, hx, hy, 1.5, 1.5, dark);
    // ---- the left arm: a fist, or braced back for the gore
    const lx = 4 + gore * -1.6 + hitk * 1, ly = -5.6 - gore * 1.4;
    limb(ctx, 0.4, -5.8, 2.6, -7, 2.4, brass); limb(ctx, 2.6, -7, lx, ly, 2.1, brass); ell(ctx, lx, ly, 1.5, 1.5, dark);
    // ---- the body: broad brass plates, a furnace in the chest
    ell(ctx, -0.6, 0, 4.6, 6.6, brass);
    ctx.beginPath(); ctx.moveTo(-4.4, -2.8); ctx.quadraticCurveTo(-1.2, 0, -4.4, 2.8); ctx.moveTo(1, -5.6); ctx.quadraticCurveTo(-0.6, -2, -2, -0.2); ctx.moveTo(1, 5.6); ctx.quadraticCurveTo(-0.6, 2, -2, 0.2); ink(ctx, dark, 0.55);
    dots(ctx, [-3.2, 4.4, 0.3, -1.4, 5.8, 0.3, -4.1, 1.6, 0.28, 0.8, 4.8, 0.28], lite, true);
    ctx.beginPath(); ctx.moveTo(-1, -1.2); ctx.lineTo(-3.4, -1.2); ctx.lineTo(-3.4, 2.4); ctx.lineTo(-0.2, 2.4); ctx.lineTo(-0.2, -2.6); ctx.lineTo(-4.6, -2.6); ctx.moveTo(-2.2, -1.2); ctx.lineTo(-2.2, 1.2); ctx.lineTo(-1.2, 1.2); ink(ctx, dark, 0.45);      // the maze it was cast in, cut in its back
    for (const s of [-1, 1]) { ell(ctx, 0.2, s * 5.8, 2.9, 2.5, brass); ctx.beginPath(); ctx.arc(0.2, s * 5.8, 1.8, s > 0 ? -2.2 : 0.9, s > 0 ? -0.9 : 2.2); faint(ctx, lite, 0.6, 0.8); }
    ctx.beginPath(); ctx.ellipse(1.6, 0, 2, 3.2, 0, 0, TAU); ctx.fillStyle = T('#2a1a10'); ctx.fill(); ctx.stroke();
    if (!down) glow(ctx, 1.8, 0, 2.4, fire, pulse * 0.8 + gore * 0.3);
    ctx.beginPath(); for (const y of [-2, -0.7, 0.7, 2]) { ctx.moveTo(0.2, y); ctx.lineTo(3.2, y); } ink(ctx, down ? dark : hot, 0.45);
    ctx.beginPath(); ctx.ellipse(1.6, 0, 2, 3.2, 0, 0, TAU); ink(ctx, iron, 0.6);
    // ---- the bull's head: down and forward on the gore
    SV(ctx); ctx.translate(3.4 + gore * 3.4, 0); RT(ctx, down ? 0.3 : S.look * 0.5); ctx.scale(1.3 - gore * 0.1, 1.3);
    if (!down && gore > 0.1) { ctx.beginPath(); ctx.arc(4, 0, 9, -0.6, 0.6); faint(ctx, hot, 1.2, gore * 0.6); }
    for (const s of [-1, 1]) horn(ctx, s, 1.6 + gore * 1.2, hornC, gore > 0.2 ? hot : white);
    for (const s of [-1, 1]) poly(ctx, [-0.6, s * 2.6, -1.4, s * 4.2, 0.2, s * 3], dark);
    ell(ctx, 0.2, 0, 3, 2.9, brass);
    ell(ctx, 2.9, 0, 2, 2.2, lite);
    ctx.fillStyle = T('#1a1008'); ctx.beginPath(); ctx.ellipse(4.2, -0.8, 0.45, 0.35, 0, 0, TAU); ctx.ellipse(4.2, 0.8, 0.45, 0.35, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(4.9, 0, 1, -1.3, 1.3); inked(ctx, T(k.ring), 0.6);
    ctx.beginPath(); ctx.moveTo(-1.2, -1.6); ctx.lineTo(0.8, -1); ctx.moveTo(-1.2, 1.6); ctx.lineTo(0.8, 1); ink(ctx, dark, 0.6);
    if (!down) eyes(ctx, 1.3, 1.45, 0.4, fire, (pulse + gore) * 0.6);
    else shut(ctx, 1.2, 1.5, 0.5);
    RS(ctx);
    if (down) return;
    // ---- steam from the nostrils, a blast of it on the gore
    const nx0 = 3.4 + gore * 3.4 + 6;
    for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3 + id * 0.13) % 1, sp = 1 + gore * 2; for (const s of [-1, 1]) glow(ctx, nx0 + p * 3 * sp, s * (0.9 + p * 2.2), 0.8 + p * 1.6, white, (1 - p) * (0.14 + gore * 0.25)); }
  };

  // ================= the sabre drake =================
  const SD = spine(13), SD_W = [1.5, 1.8, 2.9, 3.5, 3.8, 3.7, 3.3, 2.7, 2.1, 1.5, 1.05, 0.7, 0.42];
  CUSTOM.sabredrake = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.24), wind = S.wind, cast = down ? 0 : S.cast;
    const scale = P.cloth, dark = P.clothD, lite = P.clothL, blade = T(k.blade), memb = T(k.memb), ember = T(k.ember), hot = T(k.hot), belly = T(k.belly), white = T('#ffffff');
    // the spin: one full turn over the cast, wings out wide through it
    const spin = cast > 0 ? smooth(1 - cast) * TAU : 0, spread = down ? 0.35 : Math.max(cast > 0 ? Math.min(1, cast * 3) : 0, wind * 0.4, hit * 0.25);
    const q = Math.floor(t * 10 + id);
    if (spin) RT(ctx, spin);
    ctx.translate(hit * 2.4 - wind * 1.2, 0);
    if (!down) glow(ctx, 0, 0, 13, ember, 0.04 + cast * 0.1);
    if (cast > 0.05) for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(0, 0, 13 + j * 3, -PI * 0.15 - j * 0.2, PI * 0.15 + 1.4 - j * 0.2); faint(ctx, j === 1 ? ember : white, 1.4 - j * 0.3, cast * (0.7 - j * 0.15)); }
    // ---- the spine: neck, body, a long tail that lashes
    const sw = down ? 1 : sin(t * 2.2 + id) * 0.9 + walk * 0.7;
    SD.n = 13;
    for (let i = 0; i < 13; i++) {
      const m = i / 12, tail = Math.max(0, (i - 6) / 6);
      SD.x[i] = 8.6 + hit * 1.4 - i * 2.15 + (i < 3 ? -wind * (3 - i) * 0.5 : 0);
      SD.y[i] = (i < 3 ? S.look * (3 - i) * 0.6 : 0) + sin(t * 2.2 + id - m * 3) * sw * tail * 2.6 + (down ? tail * tail * 4 + (i < 3 ? (3 - i) * 0.9 : 0) : 0);
      SD.w[i] = SD_W[i];
    }
    // ---- the tail's blade
    {
      dirAt(SD, 12); const ex = SD.x[12], ey = SD.y[12], bx = -FX, by = -FY, nx = -by, ny = bx;
      ctx.beginPath(); ctx.moveTo(ex + nx * 0.8, ey + ny * 0.8); ctx.quadraticCurveTo(ex + bx * 3 + nx * 2.6, ey + by * 3 + ny * 2.6, ex + bx * 6.4 + nx * 0.8, ey + by * 6.4 + ny * 0.8);
      ctx.quadraticCurveTo(ex + bx * 3 - nx * 0.6, ey + by * 3 - ny * 0.6, ex - nx * 0.8, ey - ny * 0.8); ctx.closePath(); FS(ctx, blade);
      ctx.beginPath(); ctx.moveTo(ex + bx * 0.6 + nx * 1.2, ey + by * 0.6 + ny * 1.2); ctx.quadraticCurveTo(ex + bx * 3 + nx * 2.3, ey + by * 3 + ny * 2.3, ex + bx * 6 + nx * 0.8, ey + by * 6 + ny * 0.8); faint(ctx, white, 0.5, 0.9);
    }
    // ---- legs: four, low and wide, the claws red-hot
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, i = hind ? 7 : 3, x = SD.x[i], y = SD.y[i];
      const st = down ? 0 : (hind ? -walk : walk) * s * 2.8;
      let fx = x + st + (hind ? -1.4 : 1.6), fy = y + s * (5.6 + (down ? 1 : 0));
      if (!hind && s > 0 && hit > 0) { fx += hit * 4.2; fy -= hit * 1.6; }
      limb(ctx, x, y + s * 1.6, fx - 0.6, fy, hind ? 2.1 : 1.8, dark);
      ell(ctx, fx, fy, 1.5, 1.2, scale);
      ctx.beginPath(); for (let n = -1; n <= 1; n++) { ctx.moveTo(fx + 1, fy + n * 0.6); ctx.lineTo(fx + 2.3, fy + n * 0.85); } ink(ctx, down ? dark : ember, 0.6);
      if (!down) { ctx.beginPath(); for (let n = -1; n <= 1; n++) { ctx.moveTo(fx + 1.6, fy + n * 0.75); ctx.lineTo(fx + 2.3, fy + n * 0.85); } ink(ctx, hot, 0.35); if (hit > 0.1 || cast > 0.05) glow(ctx, fx + 1.8, fy, 1.4, ember, 0.2 + hit * 0.4); }
    }
    // ---- the body
    ribbon(ctx, SD, scale);
    ctx.save(); ribbon(ctx, SD, belly, true, 0.38); ctx.restore();
    // scale rows down its back
    ctx.beginPath(); for (let i = 2; i < 12; i++) { dirAt(SD, i); const w = SD.w[i] * 0.6, x = SD.x[i], y = SD.y[i]; ctx.moveTo(x - FY * w, y + FX * w); ctx.quadraticCurveTo(x + FX * 0.9, y + FY * 0.9, x + FY * w, y - FX * w); } ink(ctx, dark, 0.45);
    // ---- the wings: folded along the flanks, every rib a blade; out wide for the spin
    for (const s of [-1, 1]) {
      dirAt(SD, 3);
      const rx = SD.x[3] - FY * s * 1.6, ry = SD.y[3] + FX * s * 1.6, f = spread;
      const wx = rx + lerp(-1.8, 2.6, f), wy = ry + s * lerp(4.4, 9.6, f);
      const tx = rx + lerp(-13.4, -4.6, f), ty = ry + s * lerp(5.6, 17, f);
      const pts = [];
      for (let n = 0; n <= 4; n++) { const m = n / 4; pts.push(lerp(tx, rx - lerp(9, 8, f), m) + sin(m * PI) * lerp(0.6, 3, f), lerp(ty, ry + s * lerp(0.6, 1.4, f), m)); }
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(wx, wy); ctx.lineTo(tx, ty);
      for (let n = 1; n <= 4; n++) { const x0 = pts[(n - 1) * 2], y0 = pts[(n - 1) * 2 + 1], x1 = pts[n * 2], y1 = pts[n * 2 + 1]; ctx.quadraticCurveTo((x0 + x1) / 2 + lerp(1.6, 3, f), (y0 + y1) / 2 - s * lerp(0.4, 1.4, f), x1, y1); }
      ctx.closePath(); FS(ctx, memb);
      ctx.beginPath(); for (let n = 1; n < 4; n++) { ctx.moveTo(wx, wy); ctx.lineTo(pts[n * 2], pts[n * 2 + 1]); } ink(ctx, dark, 0.55);
      // the edged leading bone: steel, with a bright edge
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(wx, wy); ctx.lineTo(tx, ty); inked(ctx, scale, 1.2);
      ctx.beginPath(); ctx.moveTo(wx + 0.2, wy + s * 0.6); ctx.lineTo(tx + 0.3, ty + s * 0.6); inked(ctx, blade, 0.55); ctx.beginPath(); ctx.moveTo(rx + 0.3, ry + s * 0.5); ctx.lineTo(wx + 0.2, wy + s * 0.6); inked(ctx, blade, 0.45);
      ctx.beginPath(); for (let n = 1; n < 4; n++) { const x = pts[n * 2], y = pts[n * 2 + 1]; ctx.moveTo(x, y); ctx.lineTo(x - 1.6, y + s * 0.3); } inked(ctx, blade, 0.5);
      poly(ctx, [wx + 0.4, wy - s * 0.4, wx + 2.8, wy + s * 0.6, wx + 0.4, wy + s * 0.8], blade);
    }
    // ---- the head: narrow, swept-back blades for horns
    dirAt(SD, 0);
    SV(ctx); ctx.translate(SD.x[0] + FX * 1.4, SD.y[0] + FY * 1.4); RT(ctx, Math.atan2(FY, FX) + (down ? 0.3 : 0)); ctx.scale(1.3, 1.3);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.6, s * 1.3); ctx.quadraticCurveTo(-2.2, s * 3.4, -5.8, s * 3.8); ctx.quadraticCurveTo(-2.6, s * 2.2, -0.8, s * 0.7); ctx.closePath(); FS(ctx, blade); }
    const gape = hit * 0.8 + wind * 0.3;
    if (gape > 0.1) { ctx.beginPath(); ctx.moveTo(1.6, 0); ctx.lineTo(5.6, -0.7 - gape * 0.9); ctx.lineTo(5.6, 0.7 + gape * 0.9); ctx.closePath(); ctx.fillStyle = T('#3a1410'); ctx.fill(); glow(ctx, 4.4, 0, 1.6, ember, gape); }
    ctx.beginPath(); ctx.moveTo(-1.8, -1.6); ctx.quadraticCurveTo(0.6, -2.6, 2.4, -1.6); ctx.quadraticCurveTo(4.4, -1.1 - gape * 0.7, 5.8, -0.5 - gape * 0.7); ctx.lineTo(5.8, 0.5 + gape * 0.7);
    ctx.quadraticCurveTo(4.4, 1.1 + gape * 0.7, 2.4, 1.6); ctx.quadraticCurveTo(0.6, 2.6, -1.8, 1.6); ctx.closePath(); FS(ctx, scale);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.6, s * 1.6); ctx.quadraticCurveTo(1.2, s * 1.1, 2.6, s * 1.3); } ink(ctx, dark, 0.4);
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(3.4, 0); ink(ctx, lite, 0.4);
    ctx.fillStyle = T('#1a1420'); ctx.beginPath(); ctx.arc(5.1, -0.5, 0.22, 0, TAU); ctx.arc(5.1, 0.5, 0.22, 0, TAU); ctx.fill();
    if (!down) eyes(ctx, 1.2, 1.5, 0.4, T(k.eye), 0.7 + hit + cast);
    else shut(ctx, 1.2, 1.5, 0.45);
    RS(ctx);
    if (down) return;
    // ---- the burning cut of the claws
    if (hit > 0.2) { rakes(ctx, SD.x[3] + 2, 3, 8.4, -1.2, 0.5, 3, 1.1, ember, 1, (hit - 0.2) * 1.2); rakes(ctx, SD.x[3] + 2, 3, 8.4, -1.2, 0.5, 3, 1.1, hot, 0.4, (hit - 0.2) * 1.2); }
    if (cast > 0.05 || hit > 0.2) for (let i = 0; i < 3; i++) { const p = (t * 1.3 + i / 3 + id * 0.17) % 1, a = rnd(q + i) * TAU; glow(ctx, cos(a) * (6 + p * 8), sin(a) * (6 + p * 8), 0.7, hot, (1 - p) * 0.8); }
  };

  // ================= the behemoth =================
  const BH_RIM = [], BH_PLATE = [[5, 0, 2.8, 2.4, 0.1], [0.8, 0.2, 3.4, 2.9, -0.2], [-3.6, -0.2, 3, 2.5, 0.3], [-7.2, 0.2, 2.1, 1.8, 0], [2.6, -4, 1.6, 1.2, 0.5], [-1.4, 4.1, 1.7, 1.2, 0.2], [-5.6, -3.6, 1.4, 1.1, 0], [3, 4.2, 1.2, 0.9, 0.3]];
  for (let i = 0; i < 22; i++) { const a = i * TAU / 22; BH_RIM.push(a, 1 + (rnd(i * 4.1) - 0.5) * 0.08); }
  const BH_CRACK = [[0.4, -2.6, 1.6, -1.2, 0.8, 0.4], [-3, 2.2, -4, 0.8, -3.4, -1], [5.4, -2.2, 4.6, -0.6], [-7.6, 1.6, -6.8, 0.2]];
  function rock(ctx, x, y, rx, ry, rot, seed) {                      // a slab of stone, rounded corners, a little uneven
    ctx.beginPath();
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + rot, m = 0.86 + rnd(seed + i * 1.7) * 0.22, px = x + cos(a) * rx * m, py = y + sin(a) * ry * m; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
  }
  CUSTOM.behemoth = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const a = S.atk, wind = S.wind, cast = down ? 0 : S.cast;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, stone = T(k.stone), stoneL = T(k.stoneL), moss = T(k.moss), hornC = T(k.horn), magma = T(k.glow), hot = T(k.hot), dust = T(k.dust), white = T('#ffffff');
    // the stomp: up on the hind legs (the forehand nearer us, a touch larger), then down
    const rear = down ? 0 : a >= 0 ? (a < 0.3 ? 1 - easeOut(a / 0.3) : 0) : wind;
    const slam = !down && a >= 0.28 ? 1 - (a - 0.28) / 0.72 : 0;
    // the earthsplitter: head down, a crack run out ahead along the ground
    const split = down ? 0 : cast;
    const Lb = 10, W = 7.4, by = walk * 0.3, pulse = down ? 0 : 0.55 + sin(t * 1.4 + id) * 0.2;
    ctx.translate(-rear * 1.2 + split * 0.6, 0);
    // ---- the split in the earth, out in front of it
    if (split > 0.02) {
      const len = 10 + (1 - split) * 26, x0 = Lb + 6;
      ctx.beginPath(); ctx.moveTo(x0, 0);
      for (let i = 1; i <= 8; i++) { const x = x0 + len * i / 8, y = (rnd(i * 2.3 + 1) - 0.5) * 2.8; ctx.lineTo(x, y); }
      faint(ctx, dust, 4.2, split * 0.6); faint(ctx, T('#1a0c06'), 2, split * 0.95); faint(ctx, magma, 1, split); faint(ctx, hot, 0.35, split);
      for (let i = 0; i < 5; i++) { const x = x0 + len * (i + 0.5) / 5, s = i & 1 ? 1 : -1; ell(ctx, x, s * (2 + rnd(i) * 1.6), 0.9 + rnd(i * 3) * 0.6, 0.7, stone, i); }
      glow(ctx, x0 + len * 0.5, 0, 6 + len * 0.2, magma, 0.18 * split);
    }
    // ---- the slam: dust and a ring in the ground round the forefeet
    if (slam > 0.02) {
      glow(ctx, Lb * 0.6, 0, 12 + (1 - slam) * 8, dust, 0.35 * slam);
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(Lb * 0.4, 0, 8 + (1 - slam) * 16 + j * 3.4, 0, TAU); faint(ctx, j === 1 ? T('#fff0d0') : dust, 1.8 - j * 0.4, slam * (0.85 - j * 0.22)); }
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + 0.2, r0 = 9, r1 = 11 + (1 - slam) * 10; ctx.moveTo(Lb * 0.4 + cos(q) * r0, sin(q) * r0); ctx.lineTo(Lb * 0.4 + cos(q + 0.12) * (r0 + r1) / 2, sin(q + 0.12) * (r0 + r1) / 2); ctx.lineTo(Lb * 0.4 + cos(q) * r1, sin(q) * r1); }
      ink(ctx, T('#2a1a10'), 0.8);
    }
    // ---- the tail: short, heavy, a knob of stone at its end
    const tw = down ? 1.4 : sin(t * 1.4 + id) * 1.2;
    tube(ctx, -Lb + 1.5, 0, -Lb - 1.6, tw * 0.5, -Lb - 3.4, tw, 3.4, hide);
    rock(ctx, -Lb - 4, tw * 1.1, 2, 1.8, 0.4, 3); FS(ctx, stone);
    // ---- legs: pillars on wide round feet; the fore pair lifted on a rearing
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const fore = e > 0, lift = fore ? rear : 0;
      const fx = e * Lb * 0.56 + walk * s * e * 2.2 - lift * 2.2 + (fore ? split * 0.6 : 0), fy = s * (W - 0.4 + (fore ? 0.6 : 0) + (down ? 1 : 0) - lift * 1.4);
      const fr = (fore ? 3.4 : 3.1) * (1 + lift * 0.18);
      ell(ctx, fx, fy, fr, fr * 0.88, dark);
      for (let i = -1; i <= 1; i++) { const na = e * 0.55 * i; ell(ctx, fx + cos(na) * fr * 0.8 * e, fy + sin(na) * fr * 0.8, 0.85, 0.7, hornC, na); }
    }
    // ---- the body: a hill of hide with stone grown into its back
    SV(ctx); ctx.translate(0, by); ctx.scale(1 + rear * 0.04, 1 + rear * 0.06);
    ctx.beginPath();
    for (let i = 0; i < BH_RIM.length; i += 2) { const q = BH_RIM[i], m = BH_RIM[i + 1], x = cos(q) * Lb * m, y = sin(q) * W * m * (1 + cos(q) * 0.12); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(3, 0, Lb * 0.5, W * 0.72, 0, 0, TAU); wash(ctx, lite, 0.22);
    // wrinkles in the hide along the flanks
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -7 + i * 2.8, y = s * W * 0.82; ctx.moveTo(x - 0.8, y); ctx.quadraticCurveTo(x, y - s * 0.6, x + 0.8, y); } ink(ctx, dark, 0.5);
    // the slabs
    for (let i = 0; i < BH_PLATE.length; i++) { const p = BH_PLATE[i]; rock(ctx, p[0], p[1], p[2] * 1.15, p[3] * 1.15, p[4], i * 5.3); FS(ctx, i % 2 ? stone : stoneL); }
    ctx.beginPath(); for (let i = 0; i < BH_PLATE.length; i++) { const p = BH_PLATE[i]; ctx.moveTo(p[0] - p[2] * 0.6, p[1] - p[3] * 0.4); ctx.quadraticCurveTo(p[0], p[1] - p[3] * 0.8, p[0] + p[2] * 0.5, p[1] - p[3] * 0.5); } faint(ctx, white, 0.5, 0.45);
    // moss on the stones
    ctx.beginPath(); for (const m of [[0, -3.6, 1.4, 0.8], [-4.6, 1.2, 1.6, 0.9], [4.2, 1.2, 1.1, 0.7], [-7.4, -2.6, 1, 0.6]]) { ctx.moveTo(m[0] + m[2], m[1]); ctx.ellipse(m[0], m[1], m[2], m[3], 0.3, 0, TAU); } ctx.fillStyle = moss; ctx.fill();
    // the cracks between them, warm, brighter on the cast
    ctx.beginPath(); for (const c of BH_CRACK) { ctx.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i], c[i + 1]); }
    ctx.moveTo(7.4, 0); ctx.lineTo(3.4, 0.4); ctx.lineTo(1.6, -0.2); ctx.lineTo(-0.6, 0.3); ctx.lineTo(-4.6, -0.2);
    ink(ctx, T('#1e120a'), 0.6);
    if (!down) { faint(ctx, magma, 0.4, pulse * 0.6 + split * 0.6 + slam * 0.3); faint(ctx, hot, 0.15, pulse * 0.4 + split * 0.6); }
    RS(ctx);
    // ---- the head: low and broad, great horns sweeping forward, tusks under them
    const hx = Lb + 0.8 + split * 1.6 - rear * 0.6, hs = 1.3 + rear * 0.12 - split * 0.06;
    SV(ctx); ctx.translate(hx, by * 0.6); RT(ctx, down ? 0.35 : S.look * 0.35); ctx.scale(hs, hs);
    for (const s of [-1, 1]) {                                        // horns
      ctx.beginPath(); ctx.moveTo(-2.2, s * 2.8);
      ctx.bezierCurveTo(-1.8, s * 8.6, 3.2, s * 9.4, 6.2, s * 6.4);
      ctx.quadraticCurveTo(2.4, s * 7, 0.2, s * 2.6); ctx.closePath(); FS(ctx, hornC);
      ctx.beginPath(); for (const m of [0.25, 0.42, 0.58]) { const x = lerp(-2, 3.6, m), y = s * lerp(4, 8.2, m * 1.2); ctx.moveTo(x - 0.8, y - s * 0.5); ctx.lineTo(x + 0.4, y + s * 0.9); } ink(ctx, lib.inkOf(hornC), 0.45);
      ctx.beginPath(); ctx.moveTo(2.6, s * 7.6); ctx.quadraticCurveTo(4.8, s * 7.6, 6, s * 6.5); faint(ctx, white, 0.7, 0.7);
    }
    ell(ctx, 0.6, 0, 4.4, 4.6, hide);
    ell(ctx, 3.6, 0, 2.6, 3.2, lite);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(3.4, s * 2.2); ctx.quadraticCurveTo(5.6, s * 3.4, 6.6, s * 2.2); inked(ctx, T(k.tusk), 0.9); }
    rock(ctx, -1.2, 0, 1.9, 3.3, 0.2, 9); FS(ctx, stone);
    ctx.beginPath(); ctx.moveTo(-0.4, -2.2); ctx.quadraticCurveTo(0.4, 0, -0.4, 2.2); ink(ctx, T('#1e120a'), 0.5); if (!down) faint(ctx, magma, 0.3, pulse + split * 0.4);
    ctx.fillStyle = T('#1a120c'); ctx.beginPath(); ctx.ellipse(5.6, -0.9, 0.45, 0.35, 0, 0, TAU); ctx.ellipse(5.6, 0.9, 0.45, 0.35, 0, 0, TAU); ctx.fill();
    if (!down) eyes(ctx, 2.4, 2.4, 0.45, T(k.eye), pulse + split + slam * 0.5); else shut(ctx, 2.4, 2.4, 0.5);
    RS(ctx);
    if (down) return;
    // ---- dust shaken off its back as it walks
    if (walk) for (let i = 0; i < 2; i++) { const p = (t * 0.9 + i * 0.5 + id * 0.1) % 1; glow(ctx, -Lb * 0.4 - p * 3, (i ? 1 : -1) * (W + 1 + p * 2), 1.4 + p * 1.6, dust, (1 - p) * 0.25 * abs(walk)); }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    tinbeetle: { custom: 'tinbeetle', fit: 0.86, cloth: '#8a9aa8', trim: '#d8b45a', brass: '#c9a24a', jaw: '#b4bec8', leg: '#4a525c', eye: '#ffc86a', spark: '#ffe8a0' },
    sparknewt: { custom: 'sparknewt', fit: 0.72, cloth: '#4ab0d8', trim: '#f4f06a', belly: '#f0b040', spot: '#f6f6b0', glow: '#9ae4ff', eye: '#f4f06a' },
    thornraptor: { custom: 'thornraptor', fit: 0.8, cloth: '#6a8a3a', trim: '#d8c890', belly: '#c8c48a', thorn: '#d8cc98', claw: '#efe6cc', venom: '#a8f04a', stripe: '#3a4a1e', eye: '#ffcc3a' },
    minotaur: { custom: 'minotaur', fit: 0.8, cloth: '#b8863a', trim: '#f0c860', horn: '#e8dcbc', iron: '#4a4448', glow: '#ff8a2a', hot: '#ffd070', steel: '#c4ccd4', haft: '#5a3a22', ring: '#d8b050' },
    sabredrake: { custom: 'sabredrake', fit: 0.64, cloth: '#4a6a8a', trim: '#d8e2ea', belly: '#8aa8c0', blade: '#cfdae4', memb: '#2e4660', ember: '#ff7a2a', hot: '#ffe08a', eye: '#ffb84a' },
    behemoth: { custom: 'behemoth', fit: 0.68, cloth: '#6a5a4a', trim: '#ffb050', stone: '#8a8270', stoneL: '#a49a84', moss: '#6a7e3a', horn: '#d8ccb0', tusk: '#ece2c8', glow: '#ff9a3a', hot: '#ffe0a0', dust: '#b8a684', eye: '#ffb050' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, tpoly, circ, oval, rr, tline, tglow, star, lin, rad, at, clip, trace, bez, tribbon, tbolt;
    const use = function () {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; tpoly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; tline = L.line; tglow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip; trace = A.trace; bez = A.bez; tribbon = A.ribbon; tbolt = A.bolt;
      X = L.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const BRASS = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#fff0b0', '#e0b04a', '#8a5a14']); };

    // the Tin Beetle's key: a brass wind-up key, a lobe either side of its bow
    def('c_tinbeetle', function () {
      tglow(32, 32, 26, 'rgba(255,220,140,0.3)');
      at(34, 31, -0.95, function () {
        // the shaft and its bit
        rr(-7, -2.8, 24, 5.6, 2.2, lin(0, -3, 0, 3, ['#fff0b0', '#d0a040', '#7a4e10']), INK, 1.8);
        tpoly([13, -2.8, 13, -8.4, 17.4, -8.4, 17.4, -5.6, 20.4, -5.6, 20.4, -2.8], BRASS(13, -8, 20, -3), INK, 1.6);
        tpoly([13, 2.8, 13, 7, 16.4, 7, 16.4, 2.8], BRASS(13, 3, 16, 7), INK, 1.4);
        // the collar
        rr(-9.4, -4.4, 4.2, 8.8, 1.6, BRASS(-9, -4, -5, 4), INK, 1.6);
        // the bow: two broad rounded wings, a boss between them
        [-1, 1].forEach(function (s) {
          const lobe = function () { X.moveTo(-8, s * 1.4); X.bezierCurveTo(-8, s * 10, -14, s * 15.5, -20, s * 14); X.bezierCurveTo(-25, s * 12.6, -25.5, s * 5, -22, s * 1.6); X.quadraticCurveTo(-15, s * 0.4, -8, s * 1.4); X.closePath(); };
          path(lobe, BRASS(-24, s * 14, -9, 0), null);
          clip(lobe, function () {
            path(function () { X.moveTo(-10, s * 3); X.bezierCurveTo(-10.5, s * 9.6, -15, s * 13, -20, s * 12.2); }, null, 'rgba(255,255,240,0.65)', 1.5);
            path(function () { X.moveTo(-12, s * 3.4); X.bezierCurveTo(-12.6, s * 7.6, -16, s * 9.6, -19.5, s * 9); X.bezierCurveTo(-22, s * 8.4, -22, s * 4.6, -20.4, s * 3); }, null, 'rgba(90,56,10,0.5)', 1.2);
          });
          path(lobe, null, INK, 2);
        });
        circ(-9.6, 0, 3, rad(-9.6, 0, 3.2, ['#fff4c0', '#d0a040', '#7a4e10'], -10.4, -1), INK, 1.4);
        tline([-5, -1.6, 12, -1.6], 'rgba(255,255,240,0.7)', 1.1);
      });
      star(50, 47, 2.2, '#fff0c0'); star(14, 15, 1.8, '#fff0c0');
    });

    // the Spark Newt's bottle: a stoppered flask, a spark caught crackling inside it
    def('c_sparknewt', function () {
      tglow(32, 38, 24, 'rgba(120,210,255,0.45)');
      const flask = function () { X.moveTo(27, 11); X.lineTo(27, 21); X.bezierCurveTo(14, 24, 11, 36, 15, 44); X.bezierCurveTo(19, 54, 45, 54, 49, 44); X.bezierCurveTo(53, 36, 50, 24, 37, 21); X.lineTo(37, 11); X.closePath(); };
      path(flask, lin(14, 20, 50, 54, ['rgba(200,240,255,0.5)', 'rgba(60,120,170,0.55)', 'rgba(20,50,90,0.75)']), null);
      clip(flask, function () {
        tglow(32, 38, 14, 'rgba(160,235,255,0.9)');
        tglow(32, 38, 6, 'rgba(255,255,255,0.95)');
        [[32, 38, 20, 30, 1], [32, 38, 45, 33, 2], [32, 38, 24, 49, 3], [32, 38, 42, 48, 4]].forEach(function (b) {
          const mx = (b[0] + b[2]) / 2 + (b[4] % 2 ? 2.4 : -2.4), my = (b[1] + b[3]) / 2 + (b[4] > 2 ? -2 : 2);
          tline([b[0], b[1], mx, my, b[2], b[3]], 'rgba(150,230,255,0.85)', 2.6); tline([b[0], b[1], mx, my, b[2], b[3]], '#ffffff', 1);
        });
        path(function () { X.moveTo(18, 40); X.bezierCurveTo(17, 32, 21, 26, 27, 24.5); }, null, 'rgba(255,255,255,0.7)', 2);
        path(function () { X.moveTo(17, 46); X.quadraticCurveTo(32, 52, 47, 46); }, null, 'rgba(10,30,60,0.4)', 2);
      });
      path(flask, null, INK, 2.2);
      // the lip and the cork, bound with a twist of wire
      rr(25, 9, 14, 3.6, 1.6, lin(0, 9, 0, 13, ['#e8f6ff', '#8ab0c8']), INK, 1.6);
      path(function () { X.moveTo(27.4, 9.4); X.lineTo(26.4, 3); X.quadraticCurveTo(32, 1, 37.6, 3); X.lineTo(36.6, 9.4); X.closePath(); }, lin(26, 3, 38, 9, ['#e0b078', '#a8703a', '#6a4220']), INK, 1.6);
      tline([25, 13.6, 28, 6, 32, 13.6, 36, 6, 39, 13.6], '#c8a050', 1.1);
      star(52, 14, 2.4, '#e8fbff'); star(11, 26, 1.8, '#e8fbff');
    });

    // the Thornback Raptor's claw: one hooked sickle claw, its root bound in a thorned vine
    def('c_thornraptor', function () {
      tglow(32, 32, 24, 'rgba(170,240,90,0.3)');
      at(32, 33, 0.2, function () {
        const P = bez([-14, 18], [-20, -4], [-4, -22], [16, -18]);
        const cl = tribbon(P, function (t) { return 12 * Math.pow(1 - t, 0.8) + 0.4; }, 30);
        path(cl.shape, lin(-16, 18, 16, -18, [[0, '#8a7a5a'], [0.25, '#f4ecd4'], [0.7, '#e8dcbc'], [1, '#4a3a2a']]), null);
        clip(cl.shape, function () { trace(cl.Z, 'rgba(40,30,20,0.35)', 4); trace(cl.A.slice(4, 24), 'rgba(255,255,255,0.75)', 1.6); [8, 12, 16].forEach(function (i) { trace([cl.A[i], cl.Z[i]], 'rgba(80,60,40,0.3)', 1); }); });
        path(cl.shape, null, INK, 2.2);
        // a bead of venom at the point
        path(function () { X.moveTo(16, -17); X.bezierCurveTo(19, -13, 18.6, -9, 16.4, -9); X.bezierCurveTo(14, -9, 13.6, -13, 16, -17); X.closePath(); }, rad(16.2, -11.5, 4, ['#f0ffc0', '#90e040', '#3a7a1a'], 15.4, -12.4), INK, 1.2);
        // the vine: wound twice about the root, thorns standing off it
        [[-19.5, 8, -6.5, 12], [-18.5, 14, -5, 18.5]].forEach(function (v) {
          const f = function () { X.moveTo(v[0], v[1]); X.quadraticCurveTo((v[0] + v[2]) / 2, v[1] + 6, v[2], v[3]); };
          path(f, null, INK, 5); path(f, null, '#5a8a2a', 3); path(f, null, 'rgba(200,240,140,0.6)', 1);
        });
        [[-17, 12.4, -19, 16.6], [-11, 14.4, -10, 19.4], [-8, 17.5, -4, 20.6], [-15, 18.4, -14, 22.6], [-8.5, 11.4, -5.4, 8]].forEach(function (th) {
          tpoly([th[0] - 1.1, th[1], th[2], th[3], th[0] + 1.1, th[1]], '#d8cc98', INK, 1);
        });
      });
      star(50, 50, 2, '#eaffc8');
    });

    // the Brass Minotaur's ring: a heavy brass nose ring, a tag hung from it cut with a maze
    def('c_minotaur', function () {
      tglow(32, 34, 26, 'rgba(255,170,70,0.35)');
      // the tag first: it hangs behind the ring's lower bar
      at(32, 44, 0.12, function () {
        const tag = function () { X.moveTo(-9, -8); X.lineTo(9, -8); X.lineTo(10, 8); X.quadraticCurveTo(0, 12, -10, 8); X.closePath(); };
        path(tag, BRASS(-10, -8, 10, 10), null);
        clip(tag, function () {
          const M = [[-6, -5, 6, -5, 6, 6, -6, 6, -6, -2], [-3.4, -2.4, 3.4, -2.4, 3.4, 3.4, -1, 3.4], [-6, 1.6, -3.4, 1.6], [0, -2.4, 0, 0.6]];
          M.forEach(function (m) { tline(m, 'rgba(70,40,10,0.9)', 1.5); });
          M.forEach(function (m) { tline(m.map(function (v, i) { return v + (i % 2 ? 0.7 : 0.5); }), 'rgba(255,240,190,0.55)', 0.6); });
        });
        path(tag, null, INK, 1.9);
        circ(0, -5.6, 1.6, '#2a1a0c', INK, 1);
      });
      // the ring: thick, open at the top where its ends meet the nose
      const ring = function () { X.arc(32, 25, 14, -1.25, PI + 1.25); };
      path(ring, null, INK, 9.6);
      path(ring, null, lin(18, 12, 46, 40, ['#fff2b4', '#e0a840', '#8a5410']), 6.6);
      path(function () { X.arc(32, 25, 14, PI * 0.62, PI + 1.1); }, null, 'rgba(255,255,240,0.75)', 1.6);
      path(function () { X.arc(32, 25, 15.6, 0.1, PI * 0.45); }, null, 'rgba(90,50,10,0.55)', 1.4);
      // the knobbed ends
      [-1.25, PI + 1.25].forEach(function (q) { circ(32 + Math.cos(q) * 14, 25 + Math.sin(q) * 14, 4.4, rad(32 + Math.cos(q) * 14, 25 + Math.sin(q) * 14, 4.6, ['#fff4c0', '#d89a38', '#7a4a10'], 31 + Math.cos(q) * 14, 24 + Math.sin(q) * 14), INK, 1.8); });
      star(53, 50, 2.2, '#ffe8b0'); star(12, 52, 1.8, '#ffe8b0');
    });

    // the Sabre Drake's scale: a long edged wing-vane, steel, its cutting edge still glowing hot
    def('c_sabredrake', function () {
      tglow(32, 32, 26, 'rgba(255,140,60,0.35)');
      at(32, 32, -0.78, function () {
        const vane = function () { X.moveTo(-22, 2); X.bezierCurveTo(-10, -8, 10, -9, 25, -1); X.bezierCurveTo(12, 1.5, -4, 6, -18, 9); X.quadraticCurveTo(-24, 7, -22, 2); X.closePath(); };
        path(vane, lin(0, -9, 0, 9, [[0, '#ffffff'], [0.2, '#cfdae4'], [0.6, '#6a86a2'], [1, '#2e4660']]), null);
        clip(vane, function () {
          // the hot edge along its top
          path(function () { X.moveTo(-21, 1.4); X.bezierCurveTo(-10, -8.4, 10, -9.4, 25, -1.4); }, null, 'rgba(255,120,40,0.9)', 3.6);
          path(function () { X.moveTo(-18, 0.6); X.bezierCurveTo(-8, -7.6, 10, -8.6, 24, -1.6); }, null, '#ffe8a0', 1.1);
          // the grain of the steel, and the scale's ridges
          [-12, -5, 2, 9].forEach(function (x) { path(function () { X.moveTo(x, -5); X.quadraticCurveTo(x - 3, 1, x - 6, 6); }, null, 'rgba(20,40,70,0.45)', 1.1); });
          path(function () { X.moveTo(-17, 3); X.bezierCurveTo(-6, -2.4, 10, -3.6, 22, -1.2); }, null, 'rgba(255,255,255,0.5)', 1.2);
        });
        path(vane, null, INK, 2.2);
        // the root: a hole and a thong through it
        circ(-18, 4.4, 2, '#1a1420', INK, 1.3);
        path(function () { X.moveTo(-18, 4.4); X.bezierCurveTo(-24, 10, -20, 16, -26, 20); }, null, INK, 3.4);
        path(function () { X.moveTo(-18, 4.4); X.bezierCurveTo(-24, 10, -20, 16, -26, 20); }, null, '#8a5a34', 1.6);
      });
      // embers off the edge
      [[44, 14, 1.4], [50, 22, 1], [38, 9, 1.1], [24, 28, 0.9]].forEach(function (e) { tglow(e[0], e[1], e[2] * 4, 'rgba(255,150,60,0.8)'); circ(e[0], e[1], e[2], '#ffe8a0', null); });
      star(14, 50, 2, '#ffe8c0');
    });

    // the Behemoth's stone: a slab of earth with one great footprint pressed into it, a warm crack across it
    def('c_behemoth', function () {
      tglow(32, 34, 27, 'rgba(255,160,70,0.3)');
      const slab = function () { X.moveTo(12, 16); X.lineTo(30, 9); X.lineTo(50, 13); X.lineTo(56, 30); X.lineTo(51, 50); X.lineTo(31, 56); X.lineTo(12, 50); X.lineTo(8, 32); X.closePath(); };
      // its thickness, below
      path(function () { X.moveTo(8, 32); X.lineTo(12, 50); X.lineTo(31, 56); X.lineTo(51, 50); X.lineTo(56, 30); X.lineTo(56, 34); X.lineTo(51, 54); X.lineTo(31, 60); X.lineTo(12, 54); X.lineTo(8, 36); X.closePath(); }, '#4a3e32', INK, 1.8);
      path(slab, lin(10, 10, 54, 56, ['#b0a48c', '#8a7e68', '#5e5446']), null);
      clip(slab, function () {
        // moss on one edge, grit across it
        tglow(16, 18, 9, 'rgba(110,140,60,0.7)'); tglow(50, 48, 7, 'rgba(110,140,60,0.55)');
        [[20, 44], [44, 18], [26, 22], [48, 36], [16, 34]].forEach(function (p, i) { circ(p[0], p[1], 0.9 + (i % 2) * 0.4, 'rgba(40,30,20,0.4)', null); });
        // the print: a broad pad and three toes, pressed in (shadow above, light below)
        const pad = function () { X.ellipse(31, 37, 11, 9, 0, 0, TAU); };
        const toes = function () { [[19.5, 22, 4.4, 5.6, -0.4], [31, 18.5, 4.6, 5.8, 0], [42.5, 22, 4.4, 5.6, 0.4]].forEach(function (q) { X.moveTo(q[0] + q[2], q[1]); X.ellipse(q[0], q[1], q[2], q[3], q[4], 0, TAU); }); };
        [pad, toes].forEach(function (f) {
          path(f, '#4a3e30', null);
          at(0.8, 1.4, 0, function () { path(f, 'rgba(30,22,16,0.55)', null); });
          path(f, null, 'rgba(20,14,10,0.7)', 1.2);
        });
        path(function () { X.ellipse(31, 37, 11, 9, 0, 0.2, PI - 0.2); }, null, 'rgba(240,220,180,0.5)', 1.3);
        // the crack, glowing
        const cr = [6, 30, 14, 31, 19, 35, 22, 33, 28, 41, 34, 39, 40, 46, 47, 44, 58, 52];
        tline(cr, '#1a0c06', 3.6); tline(cr, '#ff9a3a', 1.6); tline(cr, '#fff0b0', 0.6);
        tline([34, 39, 37, 32, 41, 30], '#1a0c06', 2.2); tline([34, 39, 37, 32, 41, 30], '#ffa040', 0.9);
        path(function () { X.moveTo(12, 16); X.lineTo(30, 9); X.lineTo(50, 13); }, null, 'rgba(255,250,230,0.55)', 2);
      });
      path(slab, null, INK, 2.2);
      star(55, 10, 2, '#ffe8c0');
    });

    const MINE = { tinbeetle: 'c_tinbeetle', sparknewt: 'c_sparknewt', thornraptor: 'c_thornraptor', minotaur: 'c_minotaur', sabredrake: 'c_sabredrake', behemoth: 'c_behemoth' };
    for (const id in MINE) TOKENS[id] = { k: MINE[id] };
  }
})(typeof window !== 'undefined' ? window : globalThis);
