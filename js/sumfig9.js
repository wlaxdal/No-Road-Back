// NO ROAD BACK - the third calling, the guardians: their figures on the field and their calling tokens. The granite snail,
// the sapling treant, the iron pangolin, the bastion rhino, the elder treant and the steam titan. Same space as
// js/figures.js: body radius 10, facing +x, +y on the right. Their tokens follow, drawn as js/sumart3.js draws.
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
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function puff(ctx, x, y, rx, ry, n, d, fill) {
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  function taunt(ctx, cast, col, r0) {                                // the challenge a guardian throws out: rings pushing away from it
    if (cast <= 0) return;
    hoop(ctx, 0, 0, r0 + (1 - cast) * 8, col, 1.3, cast * 0.85);
    hoop(ctx, 0, 0, r0 - 2 + (1 - cast) * 4, col, 0.7, cast * 0.5);
  }
  // a bunch of leaves on one path: n leaves about (x, y), pointing out from a, spread over sp
  function leaves(ctx, x, y, a, sp, n, len, w, col, rib) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - 0.5 : 0, b = a + q * sp, l = len * (1 - Math.abs(q) * 0.35); leaf(ctx, x, y, x + cos(b) * l, y + sin(b) * l, w, q * 0.6); }
    FS(ctx, col);
    if (rib) { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - 0.5 : 0, b = a + q * sp, l = len * (1 - Math.abs(q) * 0.35); ctx.moveTo(x + cos(b) * l * 0.2, y + sin(b) * l * 0.2); ctx.lineTo(x + cos(b) * l * 0.85, y + sin(b) * l * 0.85); } faint(ctx, rib, 0.35, 0.7); }
  }
  // a tapering body along a spine (point 0 at the front)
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
  let FX = 1, FY = 0;
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }

  // ================= the granite snail =================
  const GSP = [];
  for (let i = 0; i < 30; i++) { const a = rnd(i * 3.1 + 1) * TAU, r = Math.sqrt(rnd(i * 7.3 + 2)) * 6.3; GSP.push(cos(a) * r, sin(a) * r * 0.92, 0.2 + rnd(i * 5.1 + 3) * 0.3); }
  function whorl(ctx, cx, cy, a0, kk, th0, th1) {                     // a spiral's path, r = a0 e^(kk th)
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const th = th0 + (th1 - th0) * i / 48, r = a0 * Math.exp(kk * th), x = cx + cos(th) * r, y = cy + sin(th) * r * 0.94; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  }
  CUSTOM.granitesnail = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const butt = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, hide = smooth(clamp01(cast * 1.8));
    const stone = P.cloth, dark = P.clothD, lite = P.clothL, foot = T(k.foot), footL = T(k.footL), footD = T(mix(k.foot, '#000000', 0.3));
    const seal = T(k.glow), speck = T(k.speck), fleck = T(k.fleck), white = T('#ffffff');
    const glide = down ? 0 : S.walk, out = down ? 0.6 : 1 - hide, stretch = 1 + glide * 0.05;
    // ---- the silver trail behind it
    if (!down) { ctx.beginPath(); ctx.ellipse(-12 - glide * 0.5, 0, 6.4, 2.4, 0, 0, TAU); wash(ctx, T(k.slime), 0.08); ctx.beginPath(); ctx.moveTo(-8.5, -1.2); ctx.quadraticCurveTo(-13, -1.6, -18, -0.9); ctx.moveTo(-9, 1); ctx.quadraticCurveTo(-13, 1.4, -16.5, 0.8); faint(ctx, white, 0.4, 0.18); }
    // ---- the tail of the foot, and its frilled skirt where it shows under the shell
    ctx.beginPath(); leaf(ctx, -2, 0, -12 * stretch, 0, 6.6, 0); FS(ctx, foot);
    ctx.beginPath(); ctx.moveTo(-6.4, 0); ctx.lineTo(-10.8 * stretch, 0); faint(ctx, footL, 0.6, 0.6);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = -7.4 - i * 1.1 * stretch, w = 2 - i * 0.42; ctx.moveTo(x, -w); ctx.quadraticCurveTo(x - 0.6, 0, x, w); } faint(ctx, footD, 0.4, 0.5);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-1, 0, 7.6, 7.2, 0, s > 0 ? 0.5 : -2.65, s > 0 ? 2.65 : -0.5); inked(ctx, foot, 1.1); }
    // ---- the head on its neck, the stalked eyes: drawn in to seal the shell
    const hx = lerp(3.2, 8.2 + glide * 0.6 + butt * 3.2 - wind * 1.8, out), hy = down ? 1.2 : 0;
    tube(ctx, 3, 0, (3 + hx) / 2, hy * 0.5, hx - 0.6, hy, 4.6, foot);
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.5 : S.look * 0.5);
    for (const s of [-1, 1]) limb(ctx, 1.8, s * 0.8, 3 + butt * 0.4, s * (1.5 - butt * 0.3), 0.8, footL);    // the lower feelers
    ell(ctx, 0.3, 0, 2.7, 2.4, foot);
    ctx.fillStyle = footD; ctx.beginPath(); for (const p of [-1, -1.2, 0.2, 1.1, -1.4, -0.4, -0.6, 0.6, 0.4, -1.6]) { }
    for (let i = 0; i < 5; i++) { const x = -1.4 + i * 0.7, y = (i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.4); ctx.moveTo(x + 0.28, y); ctx.arc(x, y, 0.28, 0, TAU); } ctx.fill();
    for (const s of [-1, 1]) {
      const L = down ? 2.8 : (5 - wind * 1.6 + butt * 0.4) * out, a = down ? s * 1.35 : s * (0.42 + sin(t * 1.3 + id + s) * 0.12 + wind * 0.25);
      if (L < 0.5) continue;
      const ex = 0.9 + cos(a) * L, ey = s * 0.9 + sin(a) * L;
      limb(ctx, 0.9, s * 0.9, ex, ey, 0.95, footL);
      ell(ctx, ex, ey, 0.9, 0.9, T(k.eyeC));
      if (!down) { ctx.fillStyle = white; ctx.beginPath(); ctx.arc(ex + 0.3, ey - 0.25, 0.3, 0, TAU); ctx.fill(); }
    }
    RS(ctx);
    // ---- the shell: a dome of speckled granite, its whorl cut deep, lichen in the old grooves
    const sx = -1.4 + butt * 0.6 - wind * 0.3;
    SV(ctx); ctx.translate(sx, 0); if (hide > 0) ctx.scale(1 + hide * 0.05, 1 + hide * 0.05);
    if (cast > 0) glow(ctx, 0, 0, 10, seal, 0.3 * cast);
    ell(ctx, 0, 0, 7.4, 6.9, stone);
    ctx.beginPath(); for (let i = 0; i < GSP.length; i += 3) if ((i / 3) % 3) { ctx.moveTo(GSP[i] + GSP[i + 2], GSP[i + 1]); ctx.arc(GSP[i], GSP[i + 1], GSP[i + 2], 0, TAU); } ctx.fillStyle = speck; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < GSP.length; i += 9) { ctx.moveTo(GSP[i] + 0.5 + GSP[i + 2], GSP[i + 1] - 0.4); ctx.arc(GSP[i] + 0.5, GSP[i + 1] - 0.4, GSP[i + 2] * 0.9, 0, TAU); } ctx.fillStyle = fleck; ctx.fill();
    const a0 = 0.42, kk = 0.205, cx = -0.9, cy = 0.4;
    ctx.beginPath();                                                  // growth lines across the outer whorls
    for (let th = 6.6; th < 12.6; th += 0.48) { const r1 = a0 * Math.exp(kk * th), r0 = a0 * Math.exp(kk * (th - TAU)); ctx.moveTo(cx + cos(th) * r0 * 1.08, cy + sin(th) * r0 * 1.02); ctx.lineTo(cx + cos(th) * r1 * 0.93, cy + sin(th) * r1 * 0.88); }
    faint(ctx, dark, 0.4, 0.55);
    whorl(ctx, cx, cy, a0, kk, 0, 12.6); ink(ctx, dark, 1);
    whorl(ctx, cx + 0.3, cy - 0.3, a0 * 1.02, kk, 1.2, 12.2); faint(ctx, lite, 0.55, 0.85);
    ell(ctx, cx, cy, 0.9, 0.85, lite);                               // the apex, worn smooth
    ctx.fillStyle = T(k.lichen); ctx.beginPath(); for (const p of [3.2, -3.9, 0.7, 4.1, -3, 0.5, 2.4, -4.6, 0.45, -4.6, 3.4, 0.6, -5.2, 2.4, 0.4]) { }
    for (const q of [[3.2, -3.9, 0.7], [4.1, -3, 0.5], [2.4, -4.6, 0.45], [-4.6, 3.4, 0.6], [-5.3, 2.4, 0.42]]) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU); } ctx.fill();
    ctx.beginPath(); ctx.ellipse(-0.6, -0.4, 6.2, 5.7, 0, 3.5, 4.7); faint(ctx, white, 0.7, 0.35);
    if (cast > 0) { whorl(ctx, cx, cy, a0, kk, 0, 12.6); faint(ctx, seal, 1.8, cast * 0.6); faint(ctx, white, 0.4, cast * 0.8); glow(ctx, cx, cy, 2.2, seal, cast * 0.8); }
    // the stone lid it shuts its door with
    if (hide > 0.08) {
      ell(ctx, 6.6, 0.4, 0.5 + hide * 1.1, hide * 3.4, lite);
      ctx.beginPath(); ctx.ellipse(6.6, 0.4, 0.3 + hide * 0.6, hide * 2, 0, 0, TAU); faint(ctx, dark, 0.4, 0.7);
    }
    RS(ctx);
    if (down) return;
    taunt(ctx, cast, seal, 11);
    if (butt > 0.35) { ctx.beginPath(); ctx.arc(hx + 1.6, 0, 4.4, -0.8, 0.8); faint(ctx, white, 0.9, (butt - 0.35) * 1.5); }
  };

  // ================= the sapling treant =================
  CUSTOM.sapling = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const swing = jab(S.atk, 0.32), wind = S.wind, cast = down ? 0 : S.cast, grip = smooth(clamp01(cast * 1.6));
    const leafC = P.cloth, leafD = P.clothD, leafL = T(k.leafL), bark = T(k.bark), barkD = T(k.barkD), barkL = T(k.barkL), sap = T(k.glow), eye = T(k.eye), white = T('#ffffff');
    const sway = down ? 0 : sin(t * 1.4 + id) * 0.08;
    ctx.translate(swing * 1.6 - wind * 0.8, 0);
    // ---- Rootgrasp: roots run out through the ground and close on whatever stands there
    if (grip > 0.02) {
      glow(ctx, 0, 0, 14, sap, 0.16 * cast);
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7 + 0.35 + id, r1 = 4 + grip * (8 + (i % 3) * 1.6), b = a + (i % 2 ? 0.35 : -0.35);
        const x1 = cos(a) * r1, y1 = sin(a) * r1;
        tube(ctx, cos(a) * 3, sin(a) * 3, cos(b) * r1 * 0.6, sin(b) * r1 * 0.6, x1, y1, 1.2, barkD);
        ctx.beginPath(); ctx.arc(x1, y1, 1.3, a + 1, a + 4.4); faint(ctx, barkD, 0.8, grip);
        glow(ctx, x1, y1, 1.8, sap, 0.6 * cast);
      }
    }
    // ---- feet: knots of root that step
    for (const s of [-1, 1]) {
      const fx = -0.4 + (down ? -1 : walk * s * 2.6), fy = s * (3.4 + (down ? 0.6 : 0));
      ctx.beginPath(); for (const q of [-0.6, 0.15, 0.8]) { ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + 1.4, fy + q * s * 1.6, fx + 2.8, fy + q * s * 2.4); } inked(ctx, barkD, 0.7);
      ell(ctx, fx, fy, 1.9, 1.6, barkD);
    }
    // ---- arms: young branches, a twig hand, a leaf at the elbow; the right one swings
    for (const s of [-1, 1]) {
      const act = s > 0 ? swing : 0, back = s > 0 ? wind : wind * 0.3;
      let hx = 4.8 - walk * s * 1.2, hy = s * 7;
      if (down) { hx = 1; hy = s * 9.4; }
      else { hx = lerp(hx, 9.8, act) - back * 5.8 - grip * 2.6; hy = lerp(hy, s * 1.4, act) + s * (back * 1.6 + grip * 2.4); }
      const sx = 0.4, sy = s * 4.4, ex = (sx + hx) / 2 - 0.6, ey = (sy + hy) / 2 + s * (1.6 - act * 0.8);
      limb(ctx, sx, sy, ex, ey, 1.9, bark); limb(ctx, ex, ey, hx, hy, 1.5, bark);
      const a = Math.atan2(hy - ey, hx - ex);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { const b = a + i * 0.5 + (down ? 0.3 * s : 0); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + cos(b) * 1.2, hy + sin(b) * 1.2, hx + cos(b + i * 0.25) * 2.4, hy + sin(b + i * 0.25) * 2.4); } inked(ctx, barkL, 0.55);
      leaves(ctx, ex, ey, Math.atan2(ey - sy, ex - sx) - s * 1.2 + (down ? s * 0.6 : 0), 0.7, 2, 2.8, 0.9, leafC, leafD);
      if (act > 0.4) { ctx.beginPath(); ctx.arc(4, 0, 8.4, 0.05, 0.9); faint(ctx, white, 1, (act - 0.4) * 1.5); }
    }
    // ---- the trunk: cracked bark, a knot-hole, leaves sprung at the shoulders
    SV(ctx); RT(ctx, sway);
    ell(ctx, -0.8, 0, 3.8, 5.2, bark);
    ctx.beginPath();
    for (const c of [[1.6, -3.4], [0.4, -1.4], [2, 0.6], [0.2, 2.6], [1.2, 4]]) { const x = c[0], y = c[1]; ctx.moveTo(x, y); ctx.lineTo(x - 1.3, y + 0.4); ctx.lineTo(x - 2.4, y - 0.2); ctx.lineTo(x - 3.4, y + 0.3); ctx.moveTo(x - 1.3, y + 0.4); ctx.lineTo(x - 1.6, y + 1.1); }
    ink(ctx, barkD, 0.5);
    ell(ctx, 1.4, -2, 0.7, 0.55, barkD);
    for (const s of [-1, 1]) leaves(ctx, -0.4, s * 4.2, s * 1.75, 1.5, 3, 3.6 + grip * 0.6, 1.15, s > 0 ? leafC : leafL, leafD);
    // ---- the crown: a young canopy over its back, its leaves lifting when it takes root
    const lift = 1 + grip * 0.25 - (down ? 0.3 : 0), rus = down ? 0 : sin(t * 2.1 + id) * 0.06;
    leaves(ctx, 0.2, 0, PI + rus, 3.6 * lift, 9, 6.6 * lift, 1.55, leafC, leafD);
    leaves(ctx, -0.2, 0, PI - rus, 2.4 * lift, 6, 4.8 * lift, 1.3, leafL, leafD);
    // ---- the head: a knot with two green eyes, one shoot still curled on its brow
    SV(ctx); ctx.translate(2.8 + swing * 0.6, 0); RT(ctx, down ? 0.4 : S.look * 0.6);
    ell(ctx, 0, 0, 2.8, 2.6, barkL);
    ctx.beginPath(); ctx.moveTo(1.1, -2); ctx.quadraticCurveTo(1.9, 0, 1.1, 2); ink(ctx, barkD, 0.6);
    ctx.beginPath(); ctx.moveTo(-1.2, -1.2); ctx.lineTo(-0.2, -0.6); ctx.moveTo(-1.4, 0.8); ctx.lineTo(-0.4, 0.5); faint(ctx, barkD, 0.45, 0.7);
    leaves(ctx, -1.2, 0, PI, 1.4, 3, 3 * lift, 1, leafL, leafD);
    ctx.beginPath(); ctx.moveTo(0, -0.4); ctx.quadraticCurveTo(-0.8, -2.6, 0.4, -3); ctx.arc(0.6, -2.5, 0.5, -1.6, 2.4); inked(ctx, leafL, 0.5);
    if (!down) eyes(ctx, 1.9, 1, 0.45, eye, 0.7 + grip * 0.6); else shut(ctx, 1.9, 1, 0.42);
    RS(ctx);
    RS(ctx);
    if (down) return;
    taunt(ctx, cast, sap, 10.5);
  };

  // ================= the iron pangolin =================
  const PG = spine(14);
  CUSTOM.ironpangolin = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const rake = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, c = down ? 0.28 : smooth(clamp01(cast * 1.7));
    const hide = P.cloth, iron = T(k.scale), ironL = T(k.scaleL), ironD = T(k.scaleD), edge = T(k.edge), skin = T(k.skin), claw = T(k.claw), shine = T(k.glow), white = T('#ffffff');
    const going = walk !== 0;
    ctx.translate((rake * 1.8 - wind * 1) * (1 - c), 0);
    // ---- the spine: nose to tail; on Curl it rolls into a ball, the tail over its face
    const n = 13;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      const xs = 9.6 - s * 23 + (i === 0 ? rake * 1.4 - wind * 0.6 : 0);
      const ys = down ? sin(s * 3 + id) * s * 2.4 : going ? sin(S.step * 0.5 - s * 3) * s * 1.6 : sin(t * 1.2 + id - s * 2.5) * s * 0.9;
      const a = 0.9 - s * 5.9, R = 5.4 - s * 0.9;
      PG.x[i] = lerp(xs, cos(a) * R, c); PG.y[i] = lerp(ys, sin(a) * R, c);
      PG.w[i] = (s < 0.12 ? lerp(2.4, 4.6, s / 0.12) : s < 0.42 ? 4.6 : 4.6 - (s - 0.42) / 0.58 * 3.9) * (1 - c * 0.12);
    }
    PG.n = n;
    // ---- legs, with the long digging claws in front: drawn in as it curls
    if (c < 0.6) {
      const g = 1 - c / 0.6;
      for (const s of [-1, 1]) {
        const fx = (6.2 + walk * s * 2.4 + rake * 4.4 - wind * 0.8) * g, fy = s * (5.4 + (down ? 1.2 : 0)) * g, hx = (-2.4 - walk * s * 2.4) * g, hy = s * (5.2 + (down ? 1 : 0)) * g;
        limb(ctx, 5.6 * g, s * 2.6 * g, fx - 0.8, fy, 2, hide); limb(ctx, -1.8 * g, s * 2.8 * g, hx + 0.8, hy, 2.2, hide);
        ell(ctx, fx, fy, 1.7, 1.4, skin); ell(ctx, hx, hy, 1.7, 1.4, skin);
        ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 1, fy + i * 0.7); ctx.quadraticCurveTo(fx + 2.6 + rake, fy + i * 0.9, fx + 3.4 + rake * 1.2, fy + i * 0.6 + s * 0.6); ctx.moveTo(hx + 1, hy + i * 0.7); ctx.lineTo(hx + 2.1, hy + i * 0.8); } inked(ctx, claw, 0.55);
      }
    }
    // ---- the head, under the first row of scales
    dirAt(PG, 0);
    const ha = Math.atan2(FY, FX);
    SV(ctx); ctx.translate(PG.x[0] + FX * 1.2, PG.y[0] + FY * 1.2); RT(ctx, ha + (down ? 0.3 : S.look * 0.4 * (1 - c)));
    for (const s of [-1, 1]) ell(ctx, -0.4, s * 1.9, 0.7, 0.6, skin);
    ctx.beginPath(); ctx.moveTo(-1, -2.3); ctx.quadraticCurveTo(2.6, -2.2, 5.4 + rake * 0.4, -0.5); ctx.quadraticCurveTo(6, 0, 5.4 + rake * 0.4, 0.5); ctx.quadraticCurveTo(2.6, 2.2, -1, 2.3); ctx.closePath(); FS(ctx, skin);
    ell(ctx, 5.6 + rake * 0.4, 0, 0.6, 0.55, T(k.nose));
    if (!down && c < 0.5) { for (const s of [-1, 1]) { ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(1.6, s * 1.45, 0.42, 0, TAU); ctx.fill(); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(1.75, s * 1.45 - 0.15, 0.15, 0, TAU); ctx.fill(); } }
    else shut(ctx, 1.6, 1.45, 0.45);
    RS(ctx);
    // ---- the body, and its armour: rows of blades laid flat, each over the root of the next
    ribbon(ctx, PG, hide);
    for (let i = n - 1; i >= 1; i--) {
      dirAt(PG, i);
      const x = PG.x[i], y = PG.y[i], w = PG.w[i], rx = -FY, ry = FX, len = 1.4 + w * 0.42;
      for (const j of [-1, 1, 0]) {
        const o = j * w * 0.56, hw = w * (j ? 0.44 : 0.5), bx = x + rx * o + FX * 1.1, by = y + ry * o + FY * 1.1, tx = bx - FX * len - rx * j * 0.25, ty = by - FY * len - ry * j * 0.25;
        ctx.beginPath();
        ctx.moveTo(bx + rx * hw, by + ry * hw);
        ctx.quadraticCurveTo(bx + rx * hw - FX * len * 0.75, by + ry * hw - FY * len * 0.75, tx, ty);
        ctx.quadraticCurveTo(bx - rx * hw - FX * len * 0.75, by - ry * hw - FY * len * 0.75, bx - rx * hw, by - ry * hw);
        ctx.quadraticCurveTo(bx + FX * 0.9, by + FY * 0.9, bx + rx * hw, by + ry * hw);
        ctx.closePath(); FS(ctx, j ? ironD : iron);
        ctx.beginPath(); ctx.moveTo(bx + rx * hw * 0.8 - FX * len * 0.45, by + ry * hw * 0.8 - FY * len * 0.45); ctx.quadraticCurveTo(tx + FX * 0.3 + rx * hw * 0.2, ty + FY * 0.3 + ry * hw * 0.2, tx, ty);
        faint(ctx, edge, 0.4, 0.55 + cast * 0.45);
        ctx.beginPath(); ctx.moveTo(bx - FX * 0.2, by - FY * 0.2); ctx.lineTo(tx + FX * 0.7, ty + FY * 0.7); faint(ctx, ironL, 0.35, 0.6);
      }
    }
    if (down) return;
    // ---- Scale Shield and the taunt: every edge flashes, and a ring of light goes out over its allies
    if (cast > 0) {
      glow(ctx, 0, 0, 12, shine, 0.18 * cast);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.8, r = 9.5 + (1 - cast) * 6; ctx.moveTo(cos(a) * r, sin(a) * r); ctx.lineTo(cos(a + 0.22) * (r + 1.6), sin(a + 0.22) * (r + 1.6)); } faint(ctx, white, 0.8, cast);
      taunt(ctx, cast, shine, 12);
    }
    if (rake > 0.35) for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(9 + i * 0.6, i * 1.8, 4, -0.7, 0.7); faint(ctx, white, 0.7, (rake - 0.35) * 1.5); }
  };

  // ================= the bastion rhino =================
  CUSTOM.bastionrhino = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const charge = jab(S.atk, 0.32), wind = S.wind, cast = down ? 0 : S.cast, low = Math.max(charge, wind * 0.6);
    const hide = P.cloth, hideD = P.clothD, hideL = P.clothL, brass = P.trim, plate = T(k.plate), plateL = T(k.plateL), plateD = T(mix(k.plate, '#000000', 0.35)), rivet = T(k.rivet);
    const horn = T(k.horn), hornD = T(mix(k.horn, '#3a3020', 0.35)), shine = T(k.glow), dust = T(k.dust), white = T('#ffffff');
    const Lb = 9.4, W = 5.2, by = walk * 0.35;
    const pulse = down ? 0 : 0.6 + sin(t * 1.8 + id) * 0.2;
    ctx.translate(charge * 4 - wind * 1.8 - 1, 0);
    // ---- Trample: dust thrown out all round it
    if (cast > 0) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + id, r = 10 + (1 - cast) * 9; glow(ctx, 1 + cos(a) * r, sin(a) * r * 0.95, 2.6 + (1 - cast) * 2, dust, cast * 0.5); }
    // ---- four thick legs, stepping, three broad nails to each
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 4.2 : -5.4, st = down ? e * 1.2 : walk * s * e * 2.6 + (e > 0 ? charge * 1.8 : -charge * 0.8);
      const fx = bx + st + e * 0.6, fy = s * (W + 1.5 + (down ? 1.4 : 0));
      limb(ctx, bx, s * W * 0.45, fx, fy, 3.6, hideD);
      ell(ctx, fx + 0.4, fy, 2.3, 2, hideD);
      ctx.beginPath(); ctx.moveTo(fx - 0.6, fy - s * 1.8); ctx.quadraticCurveTo(fx + 0.2, fy - s * 1.1, fx - 0.3, fy - s * 0.4); faint(ctx, hide, 0.5, 0.8);
      ctx.fillStyle = horn; ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.6, fy + i * 0.95); ctx.ellipse(fx + 2.2, fy + i * 0.95, 0.5, 0.42, 0, 0, TAU); } ctx.fill();
    }
    // ---- the tail and its tuft
    const tw = down ? 1.4 : sin(t * 2.6 + id) * 1.4;
    limb(ctx, -Lb + 0.8, 0, -Lb - 2.4, tw, 0.8, hideD); ell(ctx, -Lb - 2.8, tw * 1.15, 0.8, 0.65, T('#3a3436'));
    // ---- the body: thick grey hide in folds, a heavy hump over the shoulders
    ell(ctx, -0.6, by, Lb, W, hide);
    ell(ctx, 3.4, by, 4.6, W * 1.04, hide);
    ctx.fillStyle = hideL; ctx.beginPath(); ctx.ellipse(3.2, by - 0.6, 2.6, W * 0.5, 0, 0, TAU); ctx.fill();
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(-0.4, by + s * W * 0.98); ctx.quadraticCurveTo(-1.6, by + s * W * 0.6, -0.8, by + s * W * 0.25);     // the fold behind the shoulder
      ctx.moveTo(-6.6, by + s * W * 0.9); ctx.quadraticCurveTo(-5.4, by + s * W * 0.55, -6.2, by + s * W * 0.2);       // the fold before the haunch
      ctx.moveTo(6.6, by + s * W * 0.85); ctx.quadraticCurveTo(5.6, by + s * W * 0.5, 6.4, by + s * W * 0.15);         // the neck
      ctx.moveTo(-8.4, by + s * 1.6); ctx.quadraticCurveTo(-9, by + s * 2.8, -8, by + s * 3.6);
    }
    ink(ctx, hideD, 0.6);
    ctx.fillStyle = hideD; ctx.beginPath(); for (let i = 0; i < 14; i++) { const x = -8 + rnd(i * 2.3 + id) * 14, y = by + (rnd(i * 5.1) - 0.5) * W * 1.5; ctx.moveTo(x + 0.25, y); ctx.arc(x, y, 0.25, 0, TAU); } ctx.fill();
    // ---- the iron saddle on its back, strapped on with two riveted bands
    ctx.beginPath(); for (const x of [-3.6, -0.6]) { ctx.moveTo(x, by - W * 0.96); ctx.quadraticCurveTo(x - 0.5, by, x, by + W * 0.96); } inked(ctx, plate, 1.1);
    ctx.beginPath(); ctx.moveTo(0.6, by - 2.6); ctx.quadraticCurveTo(1.2, by, 0.6, by + 2.6); ctx.lineTo(-4.4, by + 2.9); ctx.quadraticCurveTo(-5.2, by, -4.4, by - 2.9); ctx.closePath(); FS(ctx, plate);
    ctx.beginPath(); ctx.moveTo(0.2, by - 2.2); ctx.lineTo(-4.2, by - 2.4); ctx.moveTo(0.2, by + 2.2); ctx.lineTo(-4.2, by + 2.4); ink(ctx, brass, 0.55);
    ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(-4, by); faint(ctx, plateL, 0.6, 0.8);
    ctx.fillStyle = rivet; ctx.beginPath(); for (const x of [-3.6, -0.6]) for (const f of [-0.85, -0.5, 0.5, 0.85]) { const y = by + f * W; ctx.moveTo(x + 0.28, y); ctx.arc(x - Math.abs(f) * 0.1, y, 0.28, 0, TAU); } ctx.fill();
    ell(ctx, -1.8, by, 0.9, 0.9, brass);
    if (cast > 0) { ctx.beginPath(); ctx.moveTo(0.6, by - 2.6); ctx.quadraticCurveTo(1.2, by, 0.6, by + 2.6); ctx.lineTo(-4.4, by + 2.9); ctx.quadraticCurveTo(-5.2, by, -4.4, by - 2.9); ctx.closePath(); faint(ctx, shine, 1, cast); }
    // ---- the head: broad and long, an iron chamfron, a great horn banded in brass and a second behind it
    const hx = Lb - 0.2 + low * 1.6;
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.4 : S.look * 0.4);
    for (const s of [-1, 1]) {
      const fl = down ? 0.3 : sin(t * 3.1 + id + s * 1.7) * 0.12;
      ctx.beginPath(); leaf(ctx, -0.2, s * 2.4, -2.4, s * (6 + fl * 3), 1.5, -s * 0.4); FS(ctx, hide);
      ctx.beginPath(); leaf(ctx, -0.8, s * 3.2, -2.2, s * (5.6 + fl * 3), 0.6, -s * 0.3); ctx.fillStyle = hideD; ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(-1.6, -3.6); ctx.quadraticCurveTo(4, -3.9, 7.6, -2.7); ctx.quadraticCurveTo(9.4, -2.3, 9.5, 0); ctx.quadraticCurveTo(9.4, 2.3, 7.6, 2.7); ctx.quadraticCurveTo(4, 3.9, -1.6, 3.6); ctx.quadraticCurveTo(-3.2, 0, -1.6, -3.6); ctx.closePath(); FS(ctx, hide);
    ctx.beginPath(); ctx.moveTo(8.6, -2.2); ctx.quadraticCurveTo(9.8, 0, 8.6, 2.2); ink(ctx, hideD, 0.55);
    ctx.fillStyle = T('#2a2224'); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(8.8, s * 1.5); ctx.ellipse(8.4, s * 1.5, 0.45, 0.32, 0, 0, TAU); } ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.4, -3.3); ctx.quadraticCurveTo(1.1, 0, 0.4, 3.3); inked(ctx, plate, 1.1);
    ctx.beginPath(); ctx.moveTo(1.6, -2.2); ctx.quadraticCurveTo(4, -1.6, 5.4, -1.4); ctx.moveTo(1.6, 2.2); ctx.quadraticCurveTo(4, 1.6, 5.4, 1.4); faint(ctx, hideD, 0.5, 0.8);
    
    ctx.fillStyle = rivet; ctx.beginPath(); for (const q of [-2, 0, 2]) { ctx.moveTo(0.82 + 0.26, q); ctx.arc(0.82, q, 0.26, 0, TAU); } ctx.fill();
    poly(ctx, [3.4, -1.2, 6.4 + low * 0.3, -0.1, 3.4, 1.2], horn);                                                   // the second horn
    const hl = 12 + low * 1.4;
    ctx.beginPath(); ctx.moveTo(5.4, -2.5); ctx.quadraticCurveTo(9.8, -1.9, hl, 0); ctx.quadraticCurveTo(9.8, 1.9, 5.4, 2.5); ctx.quadraticCurveTo(4.6, 0, 5.4, -2.5); ctx.closePath(); FS(ctx, horn);
    ctx.beginPath(); for (const x of [8.4, 10]) { const w = 2.5 * (hl - x) / (hl - 5.4); ctx.moveTo(x, -w * 0.8); ctx.quadraticCurveTo(x + 0.4, 0, x, w * 0.8); } faint(ctx, hornD, 0.4, 0.8);
    ctx.beginPath(); ctx.moveTo(6.4, -1.1); ctx.quadraticCurveTo(9.6, -0.8, hl - 1.2, -0.1); faint(ctx, white, 0.5, 0.6);
    if (!down) { for (const s of [-1, 1]) { ell(ctx, 1.6, s * 3.05, 0.5, 0.42, T('#2a1c16')); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(1.75, s * 3.05 - 0.15, 0.16, 0, TAU); ctx.fill(); } if (charge > 0.1 || wind > 0.3) eyes(ctx, 1.6, 3.05, 0.3, T(k.eye), Math.max(charge, wind)); } else shut(ctx, 1.6, 3.05, 0.45);
    RS(ctx);
    if (down) return;
    // ---- the charge: dust kicked up behind, a flash at the point of the horn
    if (charge > 0.2) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) glow(ctx, -Lb * 0.6 - 2 - i * 3 - charge * 2, s * (W + 1 + i), 2 + i, dust, (charge - 0.2) * 0.5); }
    if (charge > 0.4) { ctx.beginPath(); ctx.arc(hx + 8, by, 7, -0.6, 0.6); faint(ctx, white, 1.1, (charge - 0.4) * 1.5); }
    // ---- Horn Wall: a wall of light stands up before it
    if (cast > 0) {
      const r = 14 + (1 - cast) * 4;
      ctx.beginPath(); ctx.arc(1, 0, r, -1, 1); faint(ctx, shine, 2.6, cast * 0.5); faint(ctx, white, 0.8, cast * 0.9);
      ctx.beginPath(); for (let i = -4; i <= 4; i++) { const a = i * 0.22; ctx.moveTo(1 + cos(a) * r, sin(a) * r); ctx.lineTo(1 + cos(a) * (r + 1.6), sin(a) * (r + 1.6)); } faint(ctx, shine, 1.2, cast * 0.8);
      SV(ctx); ctx.translate(1, 0); taunt(ctx, cast, shine, 13); RS(ctx);
    }
  };

  // ================= the elder treant =================
  const ETHORN = [0.3, 0.58, 0.86];
  CUSTOM.eldertreant = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const slam = jab(S.atk, 0.36), wind = S.wind, cast = down ? 0 : S.cast, field = smooth(clamp01(cast * 1.5));
    const moss = P.cloth, mossD = P.clothD, mossL = T(k.mossL), bark = T(k.bark), barkD = T(k.barkD), barkL = T(k.barkL), leafC = T(k.leaf), leafL = T(k.leafL);
    const thorn = T(k.thorn), venom = T(k.venom), sap = T(k.glow), eye = T(k.eye), bloom = T(k.bloom), white = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 1.5 + id) * 0.2 + cast * 0.4;
    ctx.translate(slam * 1.8 - wind * 1.1, 0);
    // ---- Root Field: roots break out across the ground in every direction
    if (field > 0.02) {
      glow(ctx, 0, 0, 17, sap, 0.18 * cast);
      for (let i = 0; i < 11; i++) {
        const a = i * TAU / 11 + id * 0.7, r1 = 6 + field * (9 + (i % 3) * 2), b = a + (i % 2 ? 0.3 : -0.3);
        const x1 = cos(a) * r1, y1 = sin(a) * r1, mx = cos(b) * r1 * 0.6, my = sin(b) * r1 * 0.6;
        tube(ctx, cos(a) * 4, sin(a) * 4, (cos(a) * 4 + mx) / 2, (sin(a) * 4 + my) / 2, mx, my, 1.9, barkD); tube(ctx, mx, my, (mx + x1) / 2 + cos(b) * 0.8, (my + y1) / 2 + sin(b) * 0.8, x1, y1, 1, barkD);
        const c2 = a + (i % 2 ? -0.5 : 0.5); tube(ctx, mx, my, mx + cos(c2) * 2.6, my + sin(c2) * 2.6, mx + cos(c2) * 4 * field, my + sin(c2) * 4 * field, 0.8, barkD);
        glow(ctx, x1, y1, 2.2, sap, 0.65 * cast); glow(ctx, x1, y1, 0.8, white, 0.6 * cast);
      }
    }
    // ---- feet: great knots of root
    for (const s of [-1, 1]) {
      const fx = -1.6 + (down ? -1.4 : walk * s * 2.4), fy = s * (4.6 + (down ? 0.8 : 0));
      ctx.beginPath(); for (const q of [-0.9, -0.2, 0.5, 1.1]) { ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + 2.2, fy + q * s * 1.4, fx + 3.8, fy + q * s * 2.8); } inked(ctx, barkD, 1);
      ell(ctx, fx, fy, 3, 2.4, barkD);
    }
    // ---- arms: old boughs, thorned, ending in long twig fingers
    for (const s of [-1, 1]) {
      let hx = 8 - walk * s * 1.2, hy = s * 8.6;
      if (down) { hx = 2.4; hy = s * 12.4; }
      else { hx = lerp(hx, 12.8, slam) - wind * 5 - field * 3.2; hy = lerp(hy, s * 3.2, slam) + s * (wind * 2.6 + field * 3.6); }
      const sx = 0.4, sy = s * 7, ex = (sx + hx) / 2 - 1.2 + slam * 0.6, ey = (sy + hy) / 2 + s * (2.4 - slam * 1.4);
      limb(ctx, sx, sy, ex, ey, 3.4, bark); limb(ctx, ex, ey, hx, hy, 2.8, bark);
      ell(ctx, ex, ey, 1.9, 1.7, barkL);                                                              // the burl at the elbow
      // thorns down the forearm, their tips wet with venom
      const fa = Math.atan2(hy - ey, hx - ex), nx = -sin(fa) * s, ny = cos(fa) * s, tl = 1.9 + cast * 1.2;
      ctx.beginPath(); for (const q of ETHORN) { const x = lerp(ex, hx, q), y = lerp(ey, hy, q); ctx.moveTo(x - cos(fa) * 0.9 + nx * 1, y - sin(fa) * 0.9 + ny * 1); ctx.lineTo(x - cos(fa) * 1.3 + nx * (1.2 + tl), y - sin(fa) * 1.3 + ny * (1.2 + tl)); ctx.lineTo(x + cos(fa) * 0.8 + nx * 1, y + sin(fa) * 0.8 + ny * 1); ctx.closePath(); } FS(ctx, thorn);
      ctx.fillStyle = venom; ctx.beginPath(); for (const q of ETHORN) { const x = lerp(ex, hx, q) - cos(fa) * 1.3 + nx * (1.2 + tl), y = lerp(ey, hy, q) - sin(fa) * 1.3 + ny * (1.2 + tl); ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); } ctx.fill();
      // moss hung on the upper arm
      ctx.beginPath(); leaf(ctx, lerp(sx, ex, 0.2), lerp(sy, ey, 0.2), lerp(sx, ex, 0.8), lerp(sy, ey, 0.8) + s * 0.6, 1.4, s * 0.5); FS(ctx, moss);
      // the hand: a burl, five long twig fingers
      ell(ctx, hx, hy, 2, 1.8, barkD);
      ctx.beginPath(); for (let i = -2; i <= 2; i++) { const b = fa + i * 0.36 + (down ? 0.4 * s : 0), l = 4.6 - Math.abs(i) * 0.5 + slam * 0.6; ctx.moveTo(hx + cos(b) * 1.2, hy + sin(b) * 1.2); ctx.quadraticCurveTo(hx + cos(b) * l * 0.7, hy + sin(b) * l * 0.7, hx + cos(b + s * 0.3) * l, hy + sin(b + s * 0.3) * l); } inked(ctx, barkL, 0.5);
      if (slam > 0.45) { glow(ctx, hx + 2, hy, 3 + slam * 2, T(k.dust), (slam - 0.45) * 0.8); }
    }
    // ---- the body: broad shoulders of bark under a mantle of moss, leaves, blossom and shelf fungus
    ell(ctx, -0.8, 0, 6, 8.6, bark);
    ctx.beginPath(); for (const y of [-6, -3.6, -1.2, 1.2, 3.6, 6]) { ctx.moveTo(-5.4, y * 0.86); ctx.quadraticCurveTo(-1.6, y + 0.8, 4, y * 0.9); } ink(ctx, barkD, 0.6);
    puff(ctx, -3.8, 0, 3, 6.4, 12, 0.16, moss);
    ctx.fillStyle = mossL; ctx.beginPath(); for (const q of [[-3.2, -4, 1.2], [-4.2, 1.6, 1.4], [-3, 4.6, 1], [-5, -1.6, 0.8]]) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU); } ctx.fill();
    for (const s of [-1, 1]) { leaves(ctx, -2.4, s * 6, s * 1.9, 1.6, 3, 3.8 + field * 0.8, 1.2, leafC, mossD); leaves(ctx, -6, s * 2.6, PI - s * 0.5, 1.4, 3, 3.4, 1.1, leafL, mossD); }
    ctx.fillStyle = T(k.fungus); ctx.beginPath(); for (const q of [[1.6, -7.6], [2.8, -6.6], [1.4, 7.6]]) { ctx.moveTo(q[0] + 1.1, q[1]); ctx.ellipse(q[0], q[1], 1.1, 0.7, q[1] > 0 ? -0.5 : 0.5, 0, TAU); } ctx.fill(); ctx.stroke();
    ctx.fillStyle = bloom; ctx.beginPath(); for (const q of [[-2.4, -6.6], [-4.8, 3.4], [-2.2, 6.8], [-6.2, -2.6]]) for (let j = 0; j < 5; j++) { const a = j * TAU / 5, x = q[0] + cos(a) * 0.55, y = q[1] + sin(a) * 0.55; ctx.moveTo(x + 0.42, y); ctx.arc(x, y, 0.42, 0, TAU); } ctx.fill();
    ctx.fillStyle = T('#f0c040'); ctx.beginPath(); for (const q of [[-2.4, -6.6], [-4.8, 3.4], [-2.2, 6.8], [-6.2, -2.6]]) { ctx.moveTo(q[0] + 0.3, q[1]); ctx.arc(q[0], q[1], 0.3, 0, TAU); } ctx.fill();
    // ---- the head: a crown of branches, a brow like a root, a beard of moss
    SV(ctx); ctx.translate(4.4 + slam * 0.8 - wind * 0.4, 0); RT(ctx, down ? 0.3 : S.look * 0.4); ctx.scale(1.15, 1.15);
    const spread = down ? 0.7 : 1 + field * 0.12;
    for (const s of [-1, 1]) {
      const bx = -4.6, byy = s * 5.2 * spread;
      tube(ctx, -0.6, s * 1.2, -2.6, s * 2.2 * spread, bx, byy, 1.3, bark);
      tube(ctx, -2.4, s * 2.6 * spread, -3.6, s * 4.4 * spread, -3, s * 6.6 * spread, 0.8, bark);
      tube(ctx, -1.6, s * 1.8 * spread, -3.6, s * 1.6, -5.6, s * 2.2 * spread, 0.8, bark);
      leaves(ctx, bx, byy, PI + s * 0.9, 1.6, 4, 3.4, 1.1, leafC, mossD);
      leaves(ctx, -3, s * 6.6 * spread, s * 1.6, 1.2, 3, 2.8, 1, leafL, mossD);
      leaves(ctx, -5.6, s * 2.2 * spread, PI, 1, 3, 2.8, 0.95, leafC, mossD);
    }
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const y = i * 0.8, w = down ? 0.3 : sin(t * 1.2 + id + i) * 0.25; ctx.moveTo(1.6, y); ctx.quadraticCurveTo(3.6, y * 1.4 + w, 5 - Math.abs(i) * 0.5, y * 1.6 + w * 2); } inked(ctx, moss, 0.8);
    ell(ctx, 0, 0, 3.4, 3.2, bark);
    ctx.beginPath(); ctx.moveTo(-1.8, -2.4); ctx.quadraticCurveTo(-0.6, -1, -1.6, 0); ctx.moveTo(-1.8, 2.4); ctx.quadraticCurveTo(-0.6, 1, -1.6, 0); faint(ctx, barkL, 0.5, 0.8);
    ctx.beginPath(); ctx.moveTo(1, -2.6); ctx.quadraticCurveTo(2.4, 0, 1, 2.6); inked(ctx, barkD, 0.9);                  // the brow
    for (const s of [-1, 1]) ell(ctx, 1.9, s * 1.25, 0.75, 0.6, T('#1a120c'));
    if (!down) eyes(ctx, 2, 1.25, 0.42, eye, pulse); else shut(ctx, 1.9, 1.25, 0.5);
    poly(ctx, [2.6, -0.5, 4, 0, 2.6, 0.5], barkL);                                                                  // a nose like a broken branch
    RS(ctx);
    if (down) return;
    // ---- Thornwall: a ring of thorns bristles round it
    if (cast > 0) {
      ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + 0.2, r0 = 10.4, r1 = r0 + 2.6 * Math.min(1, cast * 1.6); ctx.moveTo(cos(a - 0.08) * r0, sin(a - 0.08) * r0); ctx.lineTo(cos(a) * r1, sin(a) * r1); ctx.lineTo(cos(a + 0.08) * r0, sin(a + 0.08) * r0); }
      wash(ctx, thorn, cast); faint(ctx, venom, 0.5, cast);
      taunt(ctx, cast, sap, 14);
    }
    if (slam > 0.45) { ctx.beginPath(); ctx.arc(9, 0, 8, -0.8, 0.8); faint(ctx, white, 1.2, (slam - 0.45) * 1.6); }
  };

  // ================= the steam titan =================
  function puffs(ctx, x, y, r, col, a, n, seed) {                    // a cloud of steam: soft balls, a pale edge
    for (let i = 0; i < n; i++) { const b = i * TAU / n + seed, rr = r * (0.55 + 0.2 * sin(seed * 3 + i)); glow(ctx, x + cos(b) * r * 0.45, y + sin(b) * r * 0.45, rr * 1.3, col, a * 0.55); }
    ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, TAU); faint(ctx, col, 0.5, a * 0.5);
  }
  CUSTOM.steamtitan = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, u = S.u;
    const a = S.atk;
    if (u) { if (a >= 0 && !u.stOn) { u.stOn = true; u.stSide = !u.stSide; } else if (a < 0) u.stOn = false; }
    const hs = u && u.stSide ? -1 : 1;
    const punch = down ? 0 : jab(a, 0.26), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const brass = P.cloth, brassD = P.clothD, brassL = P.clothL, iron = T(k.iron), ironL = T(k.ironL), copper = T(k.copper), steel = T(k.steel);
    const fire = T(k.fire), hot = T(k.hot), steam = T(k.steam), verd = T(k.verd), white = T('#ffffff');
    const heat = down ? 0 : 0.55 + 0.2 * sin(t * 3.1 + id) + cast * 0.45;
    ctx.translate(punch * 1.2 - wind * 0.6, 0);
    if (!down) glow(ctx, -6, 0, 9, fire, 0.08 + cast * 0.12);
    // ---- feet: iron, broad as anchors
    for (const s of [-1, 1]) {
      const fx = 1 + (down ? -1 : walk * s * 2.8), fy = s * (5.2 + (down ? 0.6 : 0));
      ell(ctx, fx, fy, 3.4, 2.5, iron);
      ctx.beginPath(); ctx.moveTo(fx + 1.4, fy - 2); ctx.quadraticCurveTo(fx + 2.6, fy, fx + 1.4, fy + 2); faint(ctx, ironL, 0.5, 0.8);
    }
    // ---- the boiler on its back, the firebox in it, two stacks
    ctx.beginPath(); ctx.moveTo(-2.4, -5.4); ctx.lineTo(-8.6, -5.4); ctx.quadraticCurveTo(-10.2, -5.4, -10.2, -3.8); ctx.lineTo(-10.2, 3.8); ctx.quadraticCurveTo(-10.2, 5.4, -8.6, 5.4); ctx.lineTo(-2.4, 5.4); ctx.closePath(); FS(ctx, copper);
    ctx.beginPath(); for (const y of [-3.8, 3.8]) { ctx.moveTo(-10, y); ctx.lineTo(-2.6, y); } inked(ctx, iron, 0.9);
    ctx.beginPath(); ctx.moveTo(-9.6, -1.2); ctx.lineTo(-3, -1.2); faint(ctx, white, 0.5, 0.4);
    ctx.fillStyle = iron; ctx.beginPath(); for (const x of [-9, -7.4, -5.8, -4.2]) for (const y of [-4.6, 4.6]) { ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, TAU); } ctx.fill();
    // the firebox door at the back, its grate glowing
    ctx.beginPath(); ctx.rect(-11.2, -2.2, 1.4, 4.4); FS(ctx, iron);
    ctx.beginPath(); for (const y of [-1.4, -0.45, 0.5, 1.45]) { ctx.moveTo(-11, y); ctx.lineTo(-10, y); } if (heat > 0) { faint(ctx, fire, 0.7, heat); glow(ctx, -10.6, 0, 2.6, fire, heat * 0.5); } else ink(ctx, T('#1a1414'), 0.6);
    for (const s of [-1, 1]) {
      ell(ctx, -6.4, s * 2.1, 1.8, 1.8, iron);
      ell(ctx, -6.4, s * 2.1, 1.1, 1.1, T('#1a1410'));
      if (heat > 0) glow(ctx, -6.4, s * 2.1, 1, fire, heat * 0.7);
      ctx.beginPath(); ctx.arc(-6.4, s * 2.1, 1.5, 3.4, 4.8); faint(ctx, ironL, 0.5, 0.9);
    }
    // ---- arms: an iron upper arm, a piston along it, a brass forearm and a riveted fist
    for (const s of [-1, 1]) {
      const act = s === hs ? punch : 0, back = s === hs ? wind : wind * 0.3;
      let hx = 5.6 - walk * s * 1.4, hy = s * 9.4;
      if (down) { hx = 2; hy = s * 11.6; }
      else { hx = lerp(hx, 14.4, act) - back * 4.4 - cast * 2.4; hy = lerp(hy, s * 3.6, act) + s * (back * 1 + cast * 2); }
      const sx = 0.2, sy = s * 7.8, ex = (sx + hx) / 2 - 1.4 + act * 1.2, ey = (sy + hy) / 2 + s * (2 - act * 1.6);
      limb(ctx, sx, sy, ex, ey, 3, iron);
      const ux = ex - sx, uy = ey - sy, ul = Math.sqrt(ux * ux + uy * uy) || 1, nx = -uy / ul * s, ny = ux / ul * s;
      ctx.beginPath(); ctx.moveTo(sx + ux * 0.15 - nx * 2, sy + uy * 0.15 - ny * 2); ctx.lineTo(ex - nx * 1.7, ey - ny * 1.7); inked(ctx, steel, 0.7);        // the piston rod
      ell(ctx, sx + ux * 0.3 - nx * 2, sy + uy * 0.3 - ny * 2, 1, 1, brassD);
      limb(ctx, ex, ey, hx, hy, 3.4, brass);
      const fa = Math.atan2(hy - ey, hx - ex);
      ctx.beginPath(); for (const q of [0.3, 0.65]) { const x = lerp(ex, hx, q), y = lerp(ey, hy, q); ctx.moveTo(x - sin(fa) * 1.6, y + cos(fa) * 1.6); ctx.lineTo(x + sin(fa) * 1.6, y - cos(fa) * 1.6); } ink(ctx, brassD, 0.6);
      ell(ctx, ex, ey, 1.6, 1.6, ironL);
      SV(ctx); ctx.translate(hx, hy); RT(ctx, fa); ctx.scale(1.3, 1.3);
      ctx.beginPath(); ctx.moveTo(-1.8, -2.1); ctx.lineTo(1.6, -2.3); ctx.quadraticCurveTo(2.8, -2.3, 2.8, -1); ctx.lineTo(2.8, 1); ctx.quadraticCurveTo(2.8, 2.3, 1.6, 2.3); ctx.lineTo(-1.8, 2.1); ctx.closePath(); FS(ctx, brass);
      ctx.fillStyle = ironL; ctx.beginPath(); for (let i = -1.5; i <= 1.6; i += 1) { ctx.moveTo(3.1, i * 1.05); ctx.ellipse(2.65, i * 1.05, 0.5, 0.46, 0, 0, TAU); } ctx.fill(); ctx.stroke();
      ctx.fillStyle = brassD; ctx.beginPath(); for (const q of [[-0.9, -1.3], [-0.9, 1.3], [0.9, 0]]) { ctx.moveTo(q[0] + 0.3, q[1]); ctx.arc(q[0], q[1], 0.3, 0, TAU); } ctx.fill();
      RS(ctx);
      if (!down && (act > 0.05 || back > 0.3)) puffs(ctx, ex - 1, ey + s * 1, 1.6 + act * 1.6, steam, Math.max(act, back * 0.6), 4, t * 3 + s);
      if (act > 0.4) { ctx.beginPath(); ctx.arc(hx + 2, hy, 4.4, -0.9, 0.9); faint(ctx, white, 1.1, (act - 0.4) * 1.6); }
    }
    // ---- the chest: riveted brass gone green at the seams, the harbour's mark on it
    ell(ctx, 0.4, 0, 5.2, 7.8, brass);
    ctx.beginPath(); ctx.moveTo(4.6, -2.6); ctx.quadraticCurveTo(2.6, 0, 4.6, 2.6); ctx.moveTo(-3.6, -6); ctx.quadraticCurveTo(-1.4, 0, -3.6, 6); ink(ctx, brassD, 0.6);
    ctx.beginPath(); ctx.ellipse(-1.6, -5, 1.1, 0.7, 0.4, 0, TAU); ctx.ellipse(1.8, 5.6, 0.9, 0.6, -0.3, 0, TAU); ctx.ellipse(-3.4, 2.8, 0.6, 0.9, 0, 0, TAU); wash(ctx, verd, 0.3);
    ctx.beginPath(); ctx.moveTo(4.2, 0); ctx.lineTo(-4.4, 0); inked(ctx, brassL, 0.8);
    ctx.fillStyle = brassD; ctx.beginPath(); for (const x of [-3, -1.2, 0.6, 2.4]) { ctx.moveTo(x + 0.3, 0.9); ctx.arc(x, 0.9, 0.3, 0, TAU); ctx.moveTo(x + 0.3, -0.9); ctx.arc(x, -0.9, 0.3, 0, TAU); } ctx.fill();
    ctx.fillStyle = brassD; ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10, x = 0.4 + cos(q) * 4.5, y = sin(q) * 7; ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, TAU); } ctx.fill();
    // ---- pauldrons: domes with a vent in each
    for (const s of [-1, 1]) {
      ell(ctx, 0, s * 7.4, 3.6, 3.1, brass);
      ctx.beginPath(); ctx.ellipse(0, s * 7.4, 2.6, 2.2, 0, 0, TAU); faint(ctx, brassD, 0.5, 0.8);
      ctx.fillStyle = brassD; ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = i * TAU / 7 + 0.3, x = cos(q) * 2.6, y = s * 7.4 + sin(q) * 2.2; ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, TAU); } ctx.fill();
      ctx.beginPath(); for (const d of [-0.5, 0.5]) { ctx.moveTo(-1.6, s * 7.4 + d); ctx.lineTo(0.6, s * 7.4 + d); } ink(ctx, T('#2a1e14'), 0.45);
      if (cast > 0) { glow(ctx, -0.5, s * 7.4, 2.8, steam, cast * 0.8); }
    }
    // ---- the head: a diving helm, its glass lit from the fire inside
    SV(ctx); ctx.translate(3.6, 0); RT(ctx, down ? 0.3 : S.look * 0.4);
    ell(ctx, 0, 0, 3.4, 3.2, copper);
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(2.6, 0); inked(ctx, brassL, 0.6);
    ctx.beginPath(); ctx.arc(-0.4, 0, 3.2, 1.2, 5.08, false); faint(ctx, brassD, 0.6, 0.7);
    for (const s of [-1, 1]) { ell(ctx, 0.2, s * 2.5, 0.9, 0.75, brass); ctx.fillStyle = heat > 0 ? fire : T('#2a1e14'); ctx.beginPath(); ctx.ellipse(0.2, s * 2.5, 0.5, 0.42, 0, 0, TAU); ctx.fill(); }
    ell(ctx, 2.3, 0, 1.4, 2.1, brass);
    ctx.fillStyle = heat > 0 ? T(k.glass) : T('#1e1612'); ctx.beginPath(); ctx.ellipse(2.4, 0, 0.95, 1.6, 0, 0, TAU); ctx.fill();
    if (heat > 0) { glow(ctx, 2.5, 0, 1.4 + punch * 0.6, fire, heat * 0.85); glow(ctx, 2.6, 0, 0.55, hot, heat); }
    ctx.beginPath(); ctx.moveTo(1.6, -1.2); ctx.lineTo(3.2, -1.2); ctx.moveTo(1.5, 0); ctx.lineTo(3.3, 0); ctx.moveTo(1.6, 1.2); ctx.lineTo(3.2, 1.2); ink(ctx, brassD, 0.4);
    RS(ctx);
    if (down) return;
    // ---- steam from the stacks, drifting back
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const ph = (t * 0.55 + i / 3 + (s > 0 ? 0.17 : 0) + id * 0.07) % 1;
      puffs(ctx, -6.4 - ph * 8, s * (2.1 + ph * 1.6) + sin(t + i * 2) * ph, 1 + ph * 2.4, steam, (1 - ph) * (0.6 + cast * 0.4), 3, i * 2.1 + s);
    }
    // ---- Steam Vent: a scalding ring blown out on every side
    if (cast > 0) {
      const r = 8 + (1 - cast) * 11;
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12 + id; puffs(ctx, cos(b) * r, sin(b) * r, 2.2 + (1 - cast) * 2.4, steam, cast, 3, i + t); }
      hoop(ctx, 0, 0, r + 1.5, white, 1, cast * 0.6);
      taunt(ctx, cast, hot, 15);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    granitesnail: { custom: 'granitesnail', fit: 0.84, cloth: '#9c9384', trim: '#f0d890', foot: '#8c7a60', footL: '#b8a484', speck: '#4e4840', fleck: '#ebe5da', lichen: '#b4b84a', slime: '#d8ece4', eyeC: '#2a221c', glow: '#f0d890' },
    sapling: { custom: 'sapling', fit: 0.94, cloth: '#6a9a4a', trim: '#b8e070', leafL: '#a2d064', bark: '#7c5a38', barkD: '#4e3622', barkL: '#a07a50', glow: '#c8f07a', eye: '#eaf58a' },
    ironpangolin: { custom: 'ironpangolin', fit: 0.82, cloth: '#7a6a5a', trim: '#d8dce4', scale: '#8a8e98', scaleL: '#cdd2da', scaleD: '#646872', edge: '#f4f8ff', skin: '#a88a70', claw: '#2e2620', nose: '#3a2a24', eye: '#1a1410', glow: '#bfe0ff' },
    bastionrhino: { custom: 'bastionrhino', fit: 0.76, cloth: '#96928e', trim: '#c8a24a', plate: '#4c5462', plateL: '#b0b8c4', rivet: '#2a2c34', horn: '#d6ccb4', dust: '#b8a888', glow: '#ffe08a', eye: '#ffb84a' },
    eldertreant: { custom: 'eldertreant', fit: 0.74, cloth: '#4a6a32', trim: '#c8e070', mossL: '#7ea048', bark: '#5e4630', barkD: '#3a2a1c', barkL: '#866548', leaf: '#3e6a2a', leafL: '#6aa040', thorn: '#e0d4b0', venom: '#a8e040', bloom: '#f2d6e6', fungus: '#b88a5a', dust: '#a89a7a', glow: '#c8f070', eye: '#ffd860' },
    steamtitan: { custom: 'steamtitan', fit: 0.76, cloth: '#c8963a', trim: '#e8c070', iron: '#4a4c54', ironL: '#8a8e98', copper: '#b0643a', steel: '#d4dae2', fire: '#ff7a2a', hot: '#ffd27a', steam: '#eef2f6', verd: '#5ab4a0', glass: '#ffb040' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) (function () {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip;
    function use() {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip;
      X = L.ctx();
    }
    function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }
    function spiralPts(cx, cy, a0, kk, th0, th1, sy) { const o = []; for (let i = 0; i <= 60; i++) { const th = th0 + (th1 - th0) * i / 60, r = a0 * Math.exp(kk * th); o.push(cx + Math.cos(th) * r, cy + Math.sin(th) * r * (sy || 1)); } return o; }

    // the Granite Snail's shell: an empty whorl of speckled granite, its door shut with a stone lid
    def('c_granitesnail', function () {
      glow(32, 34, 24, 'rgba(240,216,150,0.28)');
      at(31, 34, -0.2, function () {
        const shell = function () { X.ellipse(0, 0, 20, 18.5, 0, 0, Math.PI * 2); };
        path(shell, rad(0, 0, 21, ['#d8d0c2', '#a49a8a', '#625a50'], -7, -8), null);
        clip(shell, function () {
          for (let i = 0; i < 60; i++) { const a = Math.sin(i * 12.9898) * 43758.5453, f = a - Math.floor(a), b = Math.sin(i * 7.233) * 9631.17, g = b - Math.floor(b); circ(-20 + f * 40, -19 + g * 38, 0.6 + (i % 3) * 0.35, i % 4 ? 'rgba(50,44,40,0.55)' : 'rgba(255,250,240,0.8)', null); }
          const sp = spiralPts(-2, 1, 0.9, 0.205, 0, 15.2, 0.94);
          line(sp, 'rgba(255,250,235,0.55)', 4.2);
          line(sp, '#3a342e', 2);
          for (let th = 8.6; th < 15.2; th += 0.42) { const r1 = 0.9 * Math.exp(0.205 * th), r0 = 0.9 * Math.exp(0.205 * (th - Math.PI * 2)); line([-2 + Math.cos(th) * r0 * 1.06, 1 + Math.sin(th) * r0, -2 + Math.cos(th) * r1 * 0.94, 1 + Math.sin(th) * r1 * 0.88], 'rgba(40,34,30,0.35)', 0.8); }
          [[9, -10, 3], [12, -6, 2.2], [6, -13, 1.8], [-14, 9, 2.6]].forEach(function (q) { circ(q[0], q[1], q[2], 'rgba(180,184,74,0.85)', null); });
          path(function () { X.ellipse(-2, -2, 16, 14, 0, 3.4, 4.6); }, null, 'rgba(255,255,255,0.55)', 2);
        });
        path(shell, null, INK, 2.4);
        // the mouth of it at the lower right, sealed with a stone lid
        at(13, 12, -0.7, function () {
          oval(0, 0, 9, 6, lin(0, -6, 0, 6, ['#f0e8da', '#b0a690']), INK, 2.2);
          oval(0.6, 0.4, 6.6, 4.2, rad(-1, -1, 7, ['#c8bfae', '#8a8070', '#5a524a']), INK, 1.4);
          path(function () { X.ellipse(0.6, 0.4, 4, 2.5, 0, 0, Math.PI * 2); }, null, 'rgba(40,34,30,0.5)', 0.9);
          path(function () { X.ellipse(0.6, 0.4, 1.8, 1.1, 0, 0, Math.PI * 2); }, null, 'rgba(40,34,30,0.5)', 0.9);
        });
        circ(-2, 1, 2.2, rad(-2.6, 0.4, 2.6, ['#f4eee4', '#a8a090']), INK, 1.1);
      });
      star(51, 13, 2.2, '#fff4d8');
    });

    // the Sapling Treant's seed: an acorn split open, a green shoot already reaching up out of it
    def('c_sapling', function () {
      glow(34, 30, 24, 'rgba(190,240,120,0.32)');
      at(28, 40, -0.4, function () {
        // root hairs from the point of the nut
        line([0, 17, -2, 22, -1, 25], '#e8dcc0', 1.1); line([0.6, 17, 3, 21, 5, 22], '#e8dcc0', 0.9); line([-0.6, 17, -4, 19], '#e8dcc0', 0.9);
        const nut = function () { X.moveTo(-10, -2); X.bezierCurveTo(-11, 9, -4, 17, 0, 18); X.bezierCurveTo(4, 17, 11, 9, 10, -2); X.closePath(); };
        path(nut, lin(-10, 0, 10, 10, ['#e0a860', '#a8682a', '#5a3214']), null);
        clip(nut, function () { line([-6, 0, -6.4, 10, -3, 15], 'rgba(255,240,200,0.55)', 1.6); line([4, 2, 5, 10], 'rgba(60,30,10,0.4)', 1); });
        path(nut, null, INK, 2.2);
        const cap = function () { X.moveTo(-12, -1); X.quadraticCurveTo(-13, -13, 0, -13); X.quadraticCurveTo(13, -13, 12, -1); X.quadraticCurveTo(0, 3, -12, -1); X.closePath(); };
        path(cap, lin(-12, -13, 12, 0, ['#b8955a', '#7a5a30', '#4a3218']), null);
        clip(cap, function () {
          for (let i = -4; i <= 4; i++) { line([i * 3.2 - 6, -15, i * 3.2 + 6, 3], 'rgba(40,24,10,0.55)', 0.9); line([i * 3.2 + 6, -15, i * 3.2 - 6, 3], 'rgba(40,24,10,0.55)', 0.9); }
          path(function () { X.moveTo(-10, -6); X.quadraticCurveTo(-8, -11, 0, -11.5); }, null, 'rgba(255,240,200,0.5)', 1.4);
        });
        path(cap, null, INK, 2.2);
        // the shoot, curling up and over, two leaves open on it
        const stem = function () { X.moveTo(1, -12); X.bezierCurveTo(1, -22, 12, -26, 14, -34); };
        path(stem, null, INK, 4.4); path(stem, null, '#7ab840', 2.4);
        const lf = function (x, y, a, l, col) { at(x, y, a, function () { const s = function () { X.moveTo(0, 0); X.quadraticCurveTo(l * 0.5, -l * 0.42, l, 0); X.quadraticCurveTo(l * 0.5, l * 0.42, 0, 0); X.closePath(); }; path(s, lin(0, -l * 0.4, l, l * 0.4, col), INK, 1.6); line([1, 0, l * 0.85, 0], 'rgba(30,60,20,0.6)', 0.9); }); };
        lf(6, -21, -2.6, 13, ['#c8f07a', '#6aa040', '#3e6a2a']);
        lf(9, -25, -0.4, 14, ['#b8e870', '#5a9a3a', '#2e5a20']);
        circ(14, -34, 1.8, '#a8e060', INK, 1.1);
      });
      star(50, 46, 2.2, '#f0ffd8'); star(14, 14, 1.8, '#f0ffd8');
    });

    // the Iron Pangolin's scale: one blade of a scale, pierced and hung on a thong, its edge bright
    def('c_ironpangolin', function () {
      glow(32, 36, 24, 'rgba(190,220,255,0.32)');
      // the thong
      path(function () { X.moveTo(28, 21); X.bezierCurveTo(22, 10, 26, 3, 32, 3); X.bezierCurveTo(38, 3, 42, 10, 36, 21); }, null, INK, 3.6);
      path(function () { X.moveTo(28, 21); X.bezierCurveTo(22, 10, 26, 3, 32, 3); X.bezierCurveTo(38, 3, 42, 10, 36, 21); }, null, '#8a5a30', 2);
      at(32, 38, 0, function () {
        const sc = function () { X.moveTo(-15, -9); X.quadraticCurveTo(-16, -20, 0, -20); X.quadraticCurveTo(16, -20, 15, -9); X.quadraticCurveTo(13, 8, 0, 22); X.quadraticCurveTo(-13, 8, -15, -9); X.closePath(); };
        path(sc, lin(-15, -20, 15, 22, ['#e4e8f0', '#9aa0ac', '#5a5e6a', '#2e3038']), null);
        clip(sc, function () {
          for (let i = 0; i < 4; i++) { const d = i * 4.6; path(function () { X.moveTo(-15 + d * 0.3, -6 - d); X.quadraticCurveTo(-12 + d * 0.5, 7 - d * 0.8, 0, 20 - d * 1.3); X.quadraticCurveTo(12 - d * 0.5, 7 - d * 0.8, 15 - d * 0.3, -6 - d); }, null, 'rgba(30,32,40,0.45)', 1); }
          line([0, -12, 0, 16], 'rgba(255,255,255,0.4)', 1.6);
          path(function () { X.moveTo(-13.4, -8); X.quadraticCurveTo(-11.6, 7, 0, 20); }, null, 'rgba(255,255,255,0.9)', 2);
        });
        path(sc, null, INK, 2.4);
        path(function () { X.moveTo(13.2, -6); X.quadraticCurveTo(11.4, 7, 0.6, 19.4); }, null, '#f4f8ff', 1.1);
        circ(0, -15, 3, '#1e1c24', INK, 1.4);
        path(function () { X.moveTo(-2.6, -16); X.lineTo(-4, -26); }, null, INK, 3.6); path(function () { X.moveTo(-2.6, -16); X.lineTo(-4, -26); }, null, '#8a5a30', 2);
        path(function () { X.moveTo(2.6, -16); X.lineTo(4, -26); }, null, INK, 3.6); path(function () { X.moveTo(2.6, -16); X.lineTo(4, -26); }, null, '#8a5a30', 2);
      });
      star(40, 59, 3, '#ffffff'); star(13, 46, 1.8, '#e8f4ff');
    });

    // the Bastion Rhino's horn: a great grey horn in an iron sheath walled with merlons
    def('c_bastionrhino', function () {
      glow(32, 34, 25, 'rgba(255,224,140,0.3)');
      at(31, 34, 0.42, function () {
        const horn = function () { X.moveTo(-11, 10); X.bezierCurveTo(-10, -6, -2, -18, 6, -28); X.bezierCurveTo(4, -16, 10, -2, 11, 10); X.closePath(); };
        path(horn, lin(-10, 0, 10, -10, ['#f0e8d4', '#c4b898', '#7e7460']), null);
        clip(horn, function () {
          [-6, -12, -18].forEach(function (y, i) { path(function () { X.moveTo(-12, y + 4); X.quadraticCurveTo(0, y + 7 - i, 12, y + 2); }, null, 'rgba(70,60,46,0.35)', 0.9); });
          path(function () { X.moveTo(-8, 6); X.bezierCurveTo(-7, -6, -1, -16, 5, -25); }, null, 'rgba(255,255,255,0.65)', 1.8);
        });
        path(horn, null, INK, 2.4);
        // the sheath: a ring of iron round the root of the horn, crenellated along its top
        const T = -1, B = 16, w = 13.5;
        const sheath = function () {
          X.moveTo(-w, B); X.lineTo(-w, T);
          for (let i = 0; i < 4; i++) { const x0 = -w + i * 7.4; X.lineTo(x0, T - 4.4); X.lineTo(x0 + 4.4, T - 4.4); X.lineTo(x0 + 4.4, T); X.lineTo(Math.min(w, x0 + 7.4), T); }
          X.lineTo(w, T - 4.4); X.lineTo(w, B); X.quadraticCurveTo(0, B + 5, -w, B); X.closePath();
        };
        path(sheath, lin(-w, 0, w, 0, ['#b8c0cc', '#6c7280', '#3a3e48', '#22242c']), null);
        clip(sheath, function () {
          path(function () { X.moveTo(-w, 7); X.quadraticCurveTo(0, 11, w, 7); X.lineTo(w, 10); X.quadraticCurveTo(0, 14, -w, 10); X.closePath(); }, lin(-w, 0, w, 0, ['#ffe9a0', '#d8a440', '#8a5a14']), null);
          [-9.6, -3.2, 3.2, 9.6].forEach(function (x) { circ(x, 3.6, 1.2, '#1c1e24', null); circ(x - 0.3, 3.3, 0.45, 'rgba(255,255,255,0.7)', null); circ(x, 14.4 + Math.abs(x) * -0.05, 1.1, '#1c1e24', null); });
          line([-w + 1.4, T - 3, -w + 1.4, B], 'rgba(255,255,255,0.5)', 1.4);
        });
        path(sheath, null, INK, 2.2);
        path(function () { X.moveTo(-w, 7); X.quadraticCurveTo(0, 11, w, 7); X.moveTo(-w, 10); X.quadraticCurveTo(0, 14, w, 10); }, null, INK, 1);
      });
      star(50, 13, 2.4, '#fff4d0'); star(13, 50, 2, '#fff4d0');
    });

    // the Elder Treant's heartwood: a slice of a tree older than any forest, its rings past counting, a green shoot from its bark
    def('c_eldertreant', function () {
      glow(32, 34, 26, 'rgba(200,240,110,0.34)');
      at(31, 37, -0.18, function () {
        const rx = 21, ry = 14;
        // the side of the slice: bark
        path(function () { X.ellipse(0, 4.5, rx, ry, 0, 0, Math.PI); X.lineTo(-rx, 0); X.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true); X.closePath(); }, lin(0, 0, 0, 19, ['#6a4e32', '#3e2a18', '#22160c']), INK, 2.2);
        [-16, -9, -2, 5, 12, 18].forEach(function (x) { const y = ry * Math.sqrt(Math.max(0, 1 - x * x / (rx * rx))); line([x, y + 0.6, x + 0.8, y + 4.2], 'rgba(20,12,6,0.7)', 1); });
        // the cut face, its rings
        const face = function () { X.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); };
        path(face, rad(-2, -1, rx, ['#f0d8a8', '#d8b47a', '#a8804a']), null);
        clip(face, function () {
          for (let i = 1; i <= 9; i++) { const f = i / 9.6; path(function () { X.ellipse(-2 + f * 2, -1 + f * 1, rx * f * (1 + Math.sin(i) * 0.03), ry * f, 0.05 * Math.sin(i * 2), 0, Math.PI * 2); }, null, i % 3 ? 'rgba(110,70,30,0.55)' : 'rgba(90,54,20,0.8)', i % 3 ? 0.8 : 1.3); }
          line([-2, -1, 4, 3, 7, 2.6, 12, 7, 15, 8.4], '#3a2210', 2); line([-2, -1, 4, 3, 7, 2.6, 12, 7], 'rgba(200,240,110,0.8)', 0.6);
          circ(-2, -1, 1.3, '#6a3e18', null);
        });
        path(face, null, '#3a2616', 3.2); path(face, null, INK, 1.2);
        // moss on its edge
        [[-17, 6, 3.2], [-13, 9, 2.6], [-19, 2, 2.2], [17, -6, 2], [15, -8.4, 1.6]].forEach(function (q) { circ(q[0], q[1], q[2], rad(q[0] - 0.6, q[1] - 0.6, q[2], ['#a8d060', '#4a7a2a']), INK, 0.9); });
        // the shoot out of the bark, two leaves and a thorn
        const stem = function () { X.moveTo(12, -10); X.bezierCurveTo(13, -18, 18, -20, 19, -27); };
        path(stem, null, INK, 3.8); path(stem, null, '#6a4a2a', 2);
        path(function () { X.moveTo(15, -18); X.lineTo(19.6, -17.4); X.lineTo(15.8, -16); X.closePath(); }, '#e8dcc0', INK, 0.9);
        const lf = function (x, y, a, l) { at(x, y, a, function () { const s = function () { X.moveTo(0, 0); X.quadraticCurveTo(l * 0.5, -l * 0.42, l, 0); X.quadraticCurveTo(l * 0.5, l * 0.42, 0, 0); X.closePath(); }; path(s, lin(0, -l * 0.4, l, l * 0.4, ['#c8f07a', '#5a9a3a', '#2e5a20']), INK, 1.5); line([1, 0, l * 0.85, 0], 'rgba(30,60,20,0.6)', 0.8); }); };
        lf(19, -27, -2.4, 10); lf(18.6, -26, -0.6, 11);
      });
      star(12, 14, 2.4, '#f4ffd8'); star(52, 50, 2, '#f4ffd8');
    });

    // the Steam Titan's gauge: a brass pressure gauge off its boiler, the needle hard in the red, steam still leaking
    def('c_steamtitan', function () {
      glow(32, 32, 27, 'rgba(255,200,110,0.34)');
      // the pipe it was torn from
      rr(27.5, 44, 9, 15, 2, lin(27, 0, 37, 0, ['#9aa0aa', '#4a4c54', '#24262c']), INK, 1.8);
      poly([25, 50, 39, 50, 40, 54, 24, 54], lin(24, 0, 40, 0, ['#e8c070', '#a8742a', '#5a3a10']), INK, 1.6);
      at(32, 28, 0, function () {
        circ(0, 0, 19, lin(-14, -16, 14, 16, ['#fff0b8', '#d8a040', '#8a5a14', '#4a2c08']), INK, 2.4);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; circ(Math.cos(a) * 16.6, Math.sin(a) * 16.6, 1.2, '#6a4410', null); circ(Math.cos(a) * 16.6 - 0.35, Math.sin(a) * 16.6 - 0.35, 0.45, '#fff4c8', null); }
        path(function () { X.arc(0, 0, 17.5, 2.2, 2.9); }, null, 'rgba(90,180,160,0.8)', 2.2);
        circ(0, 0, 14.4, rad(-3, -4, 15, ['#fffaf0', '#f0e6d0', '#c8bca0']), INK, 1.6);
        const a0 = 0.75 * Math.PI, a1 = 2.25 * Math.PI;
        path(function () { X.arc(0, 0, 11.6, a0 + (a1 - a0) * 0.74, a1); }, null, '#d0281c', 3.4);
        for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12, r0 = i % 3 ? 10.6 : 9.2; line([Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * 13.2, Math.sin(a) * 13.2], INK, i % 3 ? 0.8 : 1.4); }
        const na = a0 + (a1 - a0) * 0.93;
        poly([Math.cos(na) * 12.6, Math.sin(na) * 12.6, Math.cos(na + 1.57) * 1.4, Math.sin(na + 1.57) * 1.4, Math.cos(na + Math.PI) * 3.6, Math.sin(na + Math.PI) * 3.6, Math.cos(na - 1.57) * 1.4, Math.sin(na - 1.57) * 1.4], '#1a1418', INK, 0.8);
        circ(0, 0, 2.4, lin(-2, -2, 2, 2, ['#fff0b8', '#a8742a']), INK, 1.2);
        // the glass over it, cracked
        path(function () { X.arc(0, 0, 13, 3.6, 4.6); }, null, 'rgba(255,255,255,0.8)', 2);
        line([-3, -13, -1.6, -8, -4.4, -4.6, -2.4, -1.4], 'rgba(255,255,255,0.85)', 0.9);
        line([-1.6, -8, 2.6, -9.6], 'rgba(255,255,255,0.7)', 0.7);
      });
      // steam out of the cracked seam
      [[46, 15, 5], [52, 9, 4], [56, 4, 3]].forEach(function (q, i) { glow(q[0], q[1], q[2] * 1.8, 'rgba(255,255,255,' + (0.75 - i * 0.18) + ')'); circ(q[0], q[1], q[2], 'rgba(250,252,255,' + (0.85 - i * 0.2) + ')', 'rgba(150,160,180,0.6)', 0.8); });
    });

    const MINE = {
      granitesnail: { k: 'c_granitesnail' }, sapling: { k: 'c_sapling' }, ironpangolin: { k: 'c_ironpangolin' },
      bastionrhino: { k: 'c_bastionrhino' }, eldertreant: { k: 'c_eldertreant' }, steamtitan: { k: 'c_steamtitan' },
    };
    for (const id in MINE) TOKENS[id] = MINE[id];
  })();
})(typeof window !== 'undefined' ? window : globalThis);
