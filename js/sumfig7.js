// NO ROAD BACK - the third calling, the marksmen: the pebble monkey, the ink squid, the lightning eel, the iron roc, the
// comet falcon and the sky leviathan, their figures on the field (same space as js/figures.js: body radius 10, facing +x,
// +y on the right) and then their calling tokens (as js/sumart3.js draws them, on the 64-unit tile).
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, lerp = lib.lerp, clamp01 = lib.clamp01, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * Math.min(1, a)); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  // eyes with an iris, a pupil and a point of light (shut when down)
  function peep(ctx, S, x, y, r, col) {
    if (S.down) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ink(ctx, OUT, 0.5); return; }
    const c = S.T(col);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x, -y, r + 0.22, 0, TAU); ctx.moveTo(x + r + 0.22, y); ctx.arc(x, y, r + 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#16100c'; ctx.beginPath(); ctx.arc(x + r * 0.2, -y, r * 0.55, 0, TAU); ctx.moveTo(x + r * 0.75, y); ctx.arc(x + r * 0.2, y, r * 0.55, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.05, -y - r * 0.35, r * 0.3, 0, TAU); ctx.arc(x + r * 0.05, y - r * 0.35, r * 0.3, 0, TAU); ctx.fill();
  }
  function bolt(ctx, x0, y0, x1, y1, seed, col, w, halo) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) { const j = (rnd(seed * 3.7 + i * 1.31) - 0.5) * len * 0.45; ctx.lineTo(x0 + dx * i / 4 + nx * j, y0 + dy * i / 4 + ny * j); }
    ctx.lineTo(x1, y1);
    if (halo) faint(ctx, halo, w * 3, 0.45);
    ink(ctx, col, w);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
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
  let FX = 1, FY = 0;                                                 // the way a spine points at one of its points; its right is (-FY, FX)
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  // a broad feathered wing in three bands, its flight feathers parted at the tips (as js/sumfig5.js draws them)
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
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.6, ey - s * 0.2); ctx.lineTo(lerp(ex, wx, 0.5), lerp(ey, wy, 0.5)); }
    ink(ctx, rib, 0.45);
    if (tip) { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.5, ey - s * 0.15); ctx.lineTo(lerp(ex, wx, 0.16), lerp(ey, wy, 0.16)); } ink(ctx, tip, 1); }
    const mx = o.x0 - o.ch * 0.56;
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.8); ctx.quadraticCurveTo(o.x0 + 2.6 - sw * 0.1, s * sp * 0.2, wx - 0.3, wy);
    ctx.quadraticCurveTo(o.x0 + 2 - sw * 0.6, s * sp * 0.62, o.x0 - o.back * 0.5 - sw * 0.8, s * sp * 0.76);
    for (let i = 1; i <= 4; i++) { const q = i / 4, ex = lerp(o.x0 - o.back * 0.5 - sw * 0.8, mx, q) - sin(q * PI) * o.bow * 0.5, ey = lerp(s * sp * 0.76, s * 1.9, q); ctx.quadraticCurveTo(ex + 1.6, ey + s * sp * 0.1, ex, ey); }
    ctx.closePath(); ctx.fillStyle = c1; ctx.fill(); ink(ctx, rib, 0.4);
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.9); ctx.quadraticCurveTo(o.x0 + 2.4 - sw * 0.1, s * sp * 0.2, wx - 0.6, wy - s * 0.3);
    ctx.quadraticCurveTo(o.x0 - sw * 0.4, s * sp * 0.4, o.x0 - o.ch * 0.25, s * 2); ctx.closePath(); ctx.fillStyle = c2; ctx.fill();
    WTX = tx; WTY = ty; WWX = wx; WWY = wy;
  }
  let WTX = 0, WTY = 0, WWX = 0, WWY = 0;                              // where the last wing's tip and wrist fell
  // a see-through tongue of light trailing from (x0, y0) toward angle a
  const ST = spine(8);
  function streak(ctx, x0, y0, a, len, w0, wv, ph, col, al) {
    const n = 7, ca = cos(a), sa = sin(a);
    for (let i = 0; i < n; i++) { const s = i / (n - 1), wob = sin(ph - s * 4) * s * wv; ST.x[i] = x0 + ca * len * s - sa * wob; ST.y[i] = y0 + sa * len * s + ca * wob; ST.w[i] = w0 * (1 - s) * (1 - s * 0.25) + 0.12; }
    ST.n = n;
    const A = lib.alpha(); ctx.globalAlpha = A * Math.max(0, Math.min(1, al)); ribbon(ctx, ST, col, true); ctx.globalAlpha = A;
  }

  // ================= the pebble monkey =================
  CUSTOM.pebblemonkey = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = S.atk, thr = jab(atk, 0.22), wind = S.wind, cast = down ? 0 : S.cast, up = smooth(Math.min(1, cast * 1.6));
    const fur = P.cloth, dark = P.clothD, lite = P.clothL, face = T(k.face), stone = T(k.stone), hide = T(k.pouch), palm = T(k.palm);
    const by = down ? 0 : walk * 0.35;
    ctx.translate(thr * 1.4 - wind * 0.9, 0);
    // ---- the tail: long, curled at its end
    const sw = down ? 1.8 : sin(t * 1.7 + id) * 1 + walk * 1.2;
    ctx.beginPath(); ctx.moveTo(-4.4, 0); ctx.bezierCurveTo(-8.2, 2.6 + sw, -12, 2.2 + sw * 1.3, -12.2, -0.9 + sw);
    ctx.arc(-10.8, -0.9 + sw, 1.4, PI, PI * 2.5); inked(ctx, fur, 1.35);
    // ---- hind feet, long-toed
    for (const s of [-1, 1]) {
      const fx = -3.4 - (down ? -0.6 : walk * s * 2.6), fy = s * (4.7 + (down ? 1.2 : 0));
      limb(ctx, -2.4, s * 2.5, fx + 0.5, fy, 2, dark);
      ell(ctx, fx, fy, 1.8, 1.15, palm);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 1.3, fy + i * 0.6); ctx.lineTo(fx + 2.3, fy + i * 0.85); } ink(ctx, palm, 0.5);
    }
    // ---- arms: the right one throws, wound back and then flung out; both thrown up for the shower
    const HX = [0, 0], HY = [0, 0];
    for (const s of [-1, 1]) {
      const sx = 2.6, sy = s * 3.3;
      let hx = 5.8 + (down ? -1.6 : walk * s * 1.8), hy = s * (4.6 + (down ? 1.8 : 0));
      if (s > 0) { hx = lerp(hx, -2.4, wind); hy = lerp(hy, 6.9, wind); hx += thr * 4.4; hy -= thr * 2.6; }
      else hx -= wind * 0.8;
      hx = lerp(hx, 8.6, up); hy = lerp(hy, s * 6.6, up);
      const ex = (sx + hx) / 2 - 1.1, ey = (sy + hy) / 2 + s * 1.5;
      limb(ctx, sx, sy, ex, ey, 1.75, fur); limb(ctx, ex, ey, hx, hy, 1.55, fur);
      ell(ctx, hx, hy, 1.25, 1.1, palm);
      HX[s > 0 ? 1 : 0] = hx; HY[s > 0 ? 1 : 0] = hy;
    }
    // the next stone, already in hand
    if (!down && cast < 0.05 && (atk < 0 || atk > 0.72)) ell(ctx, HX[1] + 0.8, HY[1] - 0.2, 1.15, 1, stone);
    // ---- the body, a pale saddle down the back, the shoulders over the arms
    ell(ctx, 0, by, 5.3, 4.2, fur);
    ctx.beginPath(); ctx.ellipse(-0.8, by - 0.2, 3.4, 2.1, 0, 0, TAU); wash(ctx, lite, 0.55);
    ctx.beginPath(); for (const x of [-3.6, -1.8, 0]) for (const s of [-1, 1]) { ctx.moveTo(x + 0.7, by + s * 2.2); ctx.lineTo(x - 0.4, by + s * 2.8); } ink(ctx, dark, 0.45);
    for (const s of [-1, 1]) ell(ctx, 2.7, by + s * 3.1, 1.8, 1.5, fur);
    // the pouch of stones at its hip
    ctx.beginPath(); ctx.moveTo(2.4, by - 2.8); ctx.quadraticCurveTo(-0.4, by - 3.2, -2.8, by - 3.6); ink(ctx, T('#3a2414'), 0.55);
    ell(ctx, -3.3, by - 3.9, 1.7, 1.4, hide, 0.3);
    ctx.beginPath(); ctx.moveTo(-4.6, by - 3.7); ctx.quadraticCurveTo(-3.3, by - 2.9, -2, by - 3.4); ink(ctx, T('#3a2414'), 0.5);
    // ---- the head: a pale face, round ears, a cheeky tuft
    SV(ctx); ctx.translate(5.6 + thr * 0.5 - wind * 0.4, by); RT(ctx, down ? 0.5 : S.look * 0.7 + thr * 0.15);
    for (const s of [-1, 1]) { ell(ctx, -0.5, s * 3, 1.35, 1.55, fur); ell(ctx, -0.35, s * 3.1, 0.75, 0.95, face); }
    ell(ctx, 0, 0, 3.15, 3, fur);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-0.4, i * 0.8); ctx.quadraticCurveTo(-1.8, i * 1.1, -2.8, i * 1.3 - 0.3); } ink(ctx, dark, 0.7);
    ell(ctx, 1.35, 0, 1.85, 2.3, face);
    ell(ctx, 2.75, 0, 1.05, 1.35, face);
    ctx.beginPath(); ctx.moveTo(0.7, -2); ctx.quadraticCurveTo(1.5, 0, 0.7, 2); ink(ctx, dark, 0.6);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(3.45, -0.35, 0.2, 0, TAU); ctx.arc(3.45, 0.35, 0.2, 0, TAU); ctx.fill();
    if (!down && (wind > 0.3 || cast > 0.1)) { ctx.beginPath(); ctx.arc(2.6, 0, 1.05, -0.9, 0.9); ink(ctx, dark, 0.5); }
    peep(ctx, S, 1.55, 0.95, 0.5, k.eye);
    RS(ctx);
    if (down) return;
    // ---- the stone in flight
    if (atk >= 0.16 && atk < 0.86) {
      const q = (atk - 0.16) / 0.7, x = 10 + q * 18, y = 2 - sin(q * PI) * 1.6;
      ctx.beginPath(); ctx.moveTo(x - 2.4, y + 0.6); ctx.lineTo(x - 5, y + 1.2); ctx.moveTo(x - 2.2, y - 0.4); ctx.lineTo(x - 4.2, y - 0.4); faint(ctx, T('#ffffff'), 0.5, 0.7 * (1 - q));
      ell(ctx, x, y, 1.2, 1.05, stone);
    }
    // ---- the shower: three stones flung out at once, and the dust they leave
    if (cast > 0) {
      for (let i = 0; i < 3; i++) {
        const a = (i - 1) * 0.46, r = 9.5 + (1 - cast) * 13, x = 3 + cos(a) * r, y = sin(a) * r;
        ctx.beginPath(); ctx.moveTo(x - cos(a) * 2.4, y - sin(a) * 2.4); ctx.lineTo(x - cos(a) * 5.2, y - sin(a) * 5.2); faint(ctx, T('#ffffff'), 0.5, cast * 0.8);
        ell(ctx, x, y, 1.15, 1, stone);
      }
      for (const j of [0, 1]) glow(ctx, HX[j], HY[j], 2.6, T(k.dust), 0.4 * cast);
    }
  };

  // ================= the ink squid =================
  const SQ = spine(6);
  const SQSPOT = [-2, -2.2, 0.55, -4.6, 1.6, 0.5, -7, -0.8, 0.45, -1.2, 2.4, 0.45, -5.6, -2.3, 0.4, -3.4, 0.2, 0.42, 0.2, -0.6, 0.4, -8.6, 0.9, 0.32];
  function arm(ctx, x0, y0, a, len, w, ph, amp, fill, dot) {
    const ca = cos(a), sa = sin(a);
    for (let j = 0; j < 5; j++) { const s = j / 4, wob = sin(ph - s * 3.2) * s * amp; SQ.x[j] = x0 + ca * len * s - sa * wob; SQ.y[j] = y0 + sa * len * s + ca * wob; SQ.w[j] = w * (1 - s * 0.8) + 0.16; }
    SQ.n = 5; ribbon(ctx, SQ, fill);
    if (dot) { ctx.fillStyle = dot; ctx.beginPath(); for (let j = 1; j < 4; j++) { ctx.moveTo(SQ.x[j] + 0.22, SQ.y[j]); ctx.arc(SQ.x[j], SQ.y[j], 0.22, 0, TAU); } ctx.fill(); }
  }
  CUSTOM.inksquid = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, fire = jab(atk, 0.2), wind = S.wind, cast = down ? 0 : S.cast, going = S.walk !== 0 || S.bounce !== 0;
    const skin = P.cloth, dark = P.clothD, lite = P.clothL, spot = T(k.spot), inkC = T(k.ink), haze = T(k.glow), sucker = T(k.sucker);
    const pulse = down ? 0 : sin(t * (going ? 7 : 2.4) + id);
    const mw = 4.1 + wind * 0.6 - fire * 0.8 + pulse * 0.2 + cast * 0.3;
    ctx.translate(-fire * 1.6 + wind * 0.5, 0);
    if (!down) glow(ctx, 2, 0, 12, haze, 0.06 + cast * 0.14);
    // ---- the two long tentacles, clubbed, then the eight arms: gathered to a point before a shot, flared with it
    const spread = down ? 1.25 : 0.62 - wind * 0.42 + fire * 0.55 + cast * 0.5, amp = down ? 1.6 : going ? 1.5 : 0.9, ph = t * (going ? 6 : 2.6) + id;
    for (const s of [-1, 1]) {
      const a = s * (0.16 + spread * 0.32), len = down ? 9 : 9.2 + fire * 2.4 + cast * 1.4 - wind * 1.2;
      arm(ctx, 4.4, s * 1, a, len, 0.55, ph + s, amp * 0.8, skin, null);
      const ex = SQ.x[4], ey = SQ.y[4];
      ell(ctx, ex, ey, 1.25, 0.85, skin, a);
      ctx.fillStyle = sucker; ctx.beginPath(); ctx.arc(ex + 0.2, ey, 0.3, 0, TAU); ctx.arc(ex - 0.5, ey - s * 0.15, 0.25, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const q = i / 7 - 0.5, a = q * 2 * (0.25 + spread * 0.6), len = 5 + (abs(q) < 0.2 ? 0.9 : abs(q) < 0.4 ? 0.4 : 0);
      arm(ctx, 4.3, q * 3.4, a, len * (down ? 1.1 : 1), 0.95, ph + i * 1.3, amp, i & 1 ? skin : lite, sucker);
    }
    // ---- the fins at the back of the mantle, rippling
    for (const s of [-1, 1]) {
      const fl = down ? 0.6 : sin(t * 3.2 + id + (going ? t * 3 : 0)) * 0.7;
      ctx.beginPath(); ctx.moveTo(-5.2, s * mw * 0.6); ctx.quadraticCurveTo(-7.2, s * (6.8 + fl), -10.2, s * (5.2 + fl * 0.6)); ctx.quadraticCurveTo(-11.6, s * 2.6, -11, s * 0.4); ctx.closePath(); FS(ctx, lite);
      ctx.beginPath(); ctx.moveTo(-6.4, s * mw * 0.65); ctx.lineTo(-8.6, s * (4.8 + fl * 0.6)); ctx.moveTo(-8.4, s * 2); ctx.lineTo(-10.2, s * (4.2 + fl * 0.5)); faint(ctx, dark, 0.45, 0.7);
    }
    // ---- the mantle: a long cone, spotted, its spots flickering
    ctx.beginPath(); ctx.moveTo(1.8, -mw); ctx.bezierCurveTo(-3.5, -mw * 1.08, -8.2, -mw * 0.6, -11.4, 0); ctx.bezierCurveTo(-8.2, mw * 0.6, -3.5, mw * 1.08, 1.8, mw); ctx.quadraticCurveTo(3, 0, 1.8, -mw); ctx.closePath(); FS(ctx, skin);
    ctx.beginPath(); ctx.moveTo(0.6, 0); ctx.lineTo(-9.6, 0); faint(ctx, dark, 0.9, 0.6);
    ctx.beginPath(); ctx.ellipse(-3.4, -mw * 0.36, 4.6, mw * 0.3, 0, 0, TAU); wash(ctx, lite, 0.35);
    ctx.fillStyle = spot; ctx.beginPath();
    for (let i = 0; i < SQSPOT.length; i += 3) { const r = SQSPOT[i + 2] * (down ? 0.8 : 0.85 + 0.25 * sin(t * 4 + i * 1.7)), y = SQSPOT[i + 1] * mw / 4.1; ctx.moveTo(SQSPOT[i] + r, y); ctx.arc(SQSPOT[i], y, r, 0, TAU); }
    ctx.fill();
    if (!down) for (let i = 0; i < 3; i++) glow(ctx, SQSPOT[i * 3], SQSPOT[i * 3 + 1] * mw / 4.1, 1.3, spot, 0.25 + 0.25 * sin(t * 4 + i * 5.1));
    ctx.beginPath(); ctx.moveTo(1.6, -mw * 0.92); ctx.quadraticCurveTo(2.8, 0, 1.6, mw * 0.92); ink(ctx, lite, 0.6);       // the collar
    // ---- the head and its great eyes
    ell(ctx, 3.3, 0, 2.3, 3.4, skin);
    for (const s of [-1, 1]) ell(ctx, 3.2, s * 2.8, 1.3, 1.15, T(k.socket));
    if (!down) {
      ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(3.3, -2.85, 0.85, 0, TAU); ctx.arc(3.3, 2.85, 0.85, 0, TAU); ctx.fill();
      ctx.fillStyle = '#0c0814'; ctx.beginPath(); ctx.ellipse(3.4, -2.85, 0.5, 0.3, 0, 0, TAU); ctx.ellipse(3.4, 2.85, 0.5, 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(3.1, -3.15, 0.22, 0, TAU); ctx.arc(3.1, 2.55, 0.22, 0, TAU); ctx.fill();
    } else shut(ctx, 3.3, 2.85, 0.8);
    if (down) return;
    // ---- a bead of ink gathering, then the shot
    if (wind > 0.1) { glow(ctx, 6.6, 0, 1.2 + wind * 1.4, haze, 0.4 * wind); ctx.fillStyle = inkC; ctx.beginPath(); ctx.arc(6.6, 0, 0.5 + wind * 0.7, 0, TAU); ctx.fill(); }
    if (atk >= 0 && atk < 0.8) {
      const x = 7 + atk * 20, a = 1 - atk / 0.8, r = 1.7 - atk * 0.6;
      glow(ctx, x, 0, r * 2.2, haze, 0.5 * a);
      ctx.fillStyle = inkC; ctx.beginPath(); ctx.ellipse(x, 0, r * 1.2, r, 0, 0, TAU);
      for (let j = 1; j <= 3; j++) { const dx = x - j * 2.2, dr = r * (0.5 - j * 0.1); ctx.moveTo(dx + dr, sin(j * 2.1) * 0.6); ctx.arc(dx, sin(j * 2.1) * 0.6, dr, 0, TAU); }
      ctx.fill(); ctx.beginPath(); ctx.arc(x + r * 0.3, -r * 0.35, r * 0.3, 0, TAU); wash(ctx, T(k.spot), 0.8);
    }
    // ---- cast: it writes in the air, curling strokes of ink before it
    if (cast > 0) {
      const prog = clamp01((1 - cast) * 1.5 + 0.35);
      for (let j = 0; j < 3; j++) {
        const cx = 10 + (j === 1 ? 2.5 : 0), cy = (j - 1) * 6, n = Math.max(2, Math.floor(prog * 14));
        ctx.beginPath();
        for (let m = 0; m <= n; m++) { const u = m / 14, a = j * 2 + u * 9, r = 2.6 * (1 - u * 0.75), x = cx + cos(a) * r + u * 3, y = cy + sin(a) * r; if (m) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        faint(ctx, haze, 2.2, cast * 0.5); faint(ctx, inkC, 0.95, Math.min(1, cast * 2));
      }
      glow(ctx, 6.4, 0, 3 + cast * 2, haze, 0.35 * cast);
    }
  };

  // ================= the lightning eel =================
  const EL = spine(16), EF = spine(16);
  CUSTOM.lightningeel = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, snap = jab(atk, 0.25), wind = S.wind, cast = down ? 0 : S.cast, going = S.walk !== 0 || S.bounce !== 0;
    const body = P.cloth, dark = P.clothD, lite = P.clothL, fin = T(k.fin), spark = T(k.spark), haze = T(k.glow), hot = T('#ffffff');
    const q = Math.floor(t * 12 + id * 0.7), fk = down ? 0 : 0.5 + 0.5 * sin(t * 13 + id) * sin(t * 5.1 + id * 2);
    const charge = down ? 0 : Math.max(wind, cast, 0.2 + fk * 0.25);
    if (!down) glow(ctx, -2, 0, 14, haze, 0.05 + charge * 0.1);
    // ---- the spine: a slow ripple at rest, a fast one on the move, drawn into an S before it strikes
    const n = 14, ph = t * (going ? 8 : 2.6) + id, amp = going ? 1.25 : 0.8;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      EL.x[i] = 6.8 - s * 19.5 + snap * 3.6 * (1 - s) - wind * 1.8 * (1 - s);
      EL.y[i] = down ? sin(s * 5 + id) * (0.8 + s * 3.4) : sin(ph - s * 5.6) * (0.3 + s * 3) * amp + wind * sin(s * 6.3) * 2.4 * (1 - s * 0.4);
      EL.w[i] = s < 0.07 ? lerp(2.5, 2.9, s / 0.07) : s < 0.35 ? 2.9 : 2.9 * Math.pow(1 - (s - 0.35) / 0.65, 0.9) + 0.35;
    }
    EL.n = n;
    // ---- the fin: a frill along the back half that runs round the tail
    let m = 0;
    for (let i = 4; i < n; i++) { EF.x[m] = EL.x[i]; EF.y[m] = EL.y[i]; EF.w[m] = EL.w[i] + 0.4 + (i - 4) / (n - 5) * 1.3; m++; }
    dirAt(EL, n - 1); EF.x[m] = EL.x[n - 1] - FX * 2.8; EF.y[m] = EL.y[n - 1] - FY * 2.8; EF.w[m] = 1.1; m++; EF.n = m;
    ribbon(ctx, EF, fin);
    ctx.beginPath();
    for (let i = 1; i < m - 1; i++) { dirAt(EF, i); const w0 = EL.w[i + 4] || 0.4, w1 = EF.w[i]; for (const s of [-1, 1]) { ctx.moveTo(EF.x[i] - FY * w0 * s, EF.y[i] + FX * w0 * s); ctx.lineTo(EF.x[i] - FY * w1 * s * 0.95 + FX * 0.6, EF.y[i] + FX * w1 * s * 0.95 + FY * 0.6); } }
    faint(ctx, dark, 0.4, 0.7);
    // ---- the body, a dark line down the back, rows of light along the flanks
    ribbon(ctx, EL, body);
    ribbon(ctx, EL, dark, true, 0.32);
    const SPX = [], SPY = [];
    for (let i = 2; i < n - 2; i++) {
      dirAt(EL, i); const w = EL.w[i] * 0.62, r = 0.42 * (1 - i / n * 0.5);
      for (const s of [-1, 1]) {
        const x = EL.x[i] - FY * w * s, y = EL.y[i] + FX * w * s;
        SPX.push(x); SPY.push(y);
        if (!down) glow(ctx, x, y, r * 3, haze, 0.15 + charge * 0.35 * (0.6 + 0.4 * sin(t * 9 + i * 1.7 + s)));
        ctx.fillStyle = down ? lite : spark; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    }
    // ---- the head: a blunt wedge, jaws that open to bite out the spark
    dirAt(EL, 0);
    SV(ctx); ctx.translate(EL.x[0], EL.y[0]); RT(ctx, Math.atan2(FY, FX) + (down ? 0.3 : S.look * 0.3));
    const open = down ? 0.1 : snap * 0.85 + cast * 0.4, jw = 1 + open * 0.25;
    // the head: a blunt rounded wedge, the gape running back along each side, gill slits behind
    const headP = function () { ctx.beginPath(); ctx.moveTo(-2.6, -2.7); ctx.bezierCurveTo(1.4, -3 * jw, 4.6, -1.8 * jw, 5.4 + open * 0.4, 0); ctx.bezierCurveTo(4.6, 1.8 * jw, 1.4, 3 * jw, -2.6, 2.7); };
    headP(); ctx.closePath(); ctx.fillStyle = body; ctx.fill();
    headP(); ctx.strokeStyle = lib.inkOf(body); ctx.lineWidth = lib.pw(); ctx.stroke(); pen(ctx);
    ctx.beginPath(); ctx.ellipse(0.6, 0, 2.6, 1.1, 0, 0, TAU); wash(ctx, dark, 0.7);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(5 + open * 0.3, s * 0.5); ctx.quadraticCurveTo(3.6, s * (1.8 + open * 0.6), 1.2, s * 2.3); } ink(ctx, T('#101826'), 0.55 + open * 0.5);
    if (open > 0.2) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(4.6, s * 1.1); ctx.quadraticCurveTo(3.4, s * 2, 1.6, s * 2.4); } faint(ctx, hot, 0.45, open); }
    ctx.beginPath(); for (const s of [-1, 1]) for (const x of [-1.3, -0.4]) { ctx.moveTo(x, s * 1.9); ctx.quadraticCurveTo(x - 0.5, s * 2.3, x - 0.2, s * 2.7); } ink(ctx, T('#101826'), 0.4);
    ctx.fillStyle = T('#101826'); ctx.beginPath(); ctx.arc(4.4, -0.55, 0.2, 0, TAU); ctx.arc(4.4, 0.55, 0.2, 0, TAU); ctx.fill();
    if (!down) {
      eyes(ctx, 1.4, 1.45, 0.42, T(k.eye), 0.6 + charge);
      if (wind > 0.2 || cast > 0.1) for (let i = 0; i < 2; i++) { const a = rnd(q * 1.7 + i * 4.3) * TAU; bolt(ctx, 1 + cos(a) * 1.6, sin(a) * 2, 1 + cos(a) * 4.6, sin(a) * 4.8, q * 3 + i, hot, 0.45, haze); }
      if (atk >= 0 && atk < 0.6) {
        const a = 1 - atk / 0.6, x = 6 + 6 + atk * 16;
        glow(ctx, 5.4, 0, 2.4, haze, 0.6 * a);
        bolt(ctx, 5.2, 0, x, (rnd(q) - 0.5) * 3, q, hot, 0.8, haze);
        glow(ctx, x, 0, 2.6, spark, 0.6 * a);
        for (const s of [-1, 1]) bolt(ctx, x, 0, x + 2.4, s * 3.4, q + s * 3, spark, 0.45, null);
      }
    } else shut(ctx, 1.4, 1.45, 0.45);
    RS(ctx);
    if (down) return;
    // ---- a crackle running between its lights, and on cast the whole body discharges
    if (fk > 0.55 || wind > 0.3) { const i = Math.floor(rnd(q * 0.37) * (SPX.length - 4)) & ~1; bolt(ctx, SPX[i], SPY[i], SPX[i + 2], SPY[i + 2], q, hot, 0.4, haze); }
    if (cast > 0) {
      for (let j = 0; j < 7; j++) {
        const i = Math.min(SPX.length - 1, j * 3), cx = SPX[i], cy = SPY[i], a = Math.atan2(cy - (i < SPX.length ? 0 : 0), cx + 4) + (rnd(q + j) - 0.5) * 1.2, r = 2.6 + cast * 2.6;
        bolt(ctx, cx, cy, cx + cos(a) * r, cy + sin(a) * r + (j & 1 ? 1.4 : -1.4), q * 7 + j, hot, 0.42, haze);
      }
      glow(ctx, 0, 0, 14 + cast * 4, haze, 0.12 * cast);
    }
  };

  // ================= the iron roc =================
  const RWING = { span: 21, x0: 0.8, back: 4.2, ch: 9, bow: 3, n: 8 };
  const ROCK = [3.6, 3.2, 3.8, 3.3, 3.5, 3.9, 3.4, 3.7, 3.2];
  function talons(ctx, x, y, s, a, foot, claw) {
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0.3, i * 0.5); ctx.quadraticCurveTo(1.5, i * 1.1 - s * 0.2, 2.3, i * 0.9 + s * 0.6); inked(ctx, claw, 0.55); }
    ell(ctx, 0, 0, 1.1, 1, foot);
    RS(ctx);
  }
  CUSTOM.ironroc = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, peck = jab(atk, 0.28), wind = S.wind, cast = down ? 0 : S.cast, up = smooth(cast), drop = cast > 0 ? clamp01((1 - cast) * 1.5) : 0;
    const iron = P.cloth, ironD = P.clothD, ironL = P.clothL, steel = T(k.steel), rust = T(k.rust), rock = T(k.rock), claw = T(k.claw), hot = T('#ffffff');
    const fl = down ? -0.2 : sin(t * 2.8 + id * 1.3) * (1 - up * 0.7);
    const f = down ? 0.92 : 0.86 + 0.14 * fl - wind * 0.1 + peck * 0.04 + up * 0.12, sw = down ? 2 : (1 - fl) * 1.3 + wind * 2.6 - peck * 1.6 - up * 4.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + cast * 0.4;
    ctx.translate(peck * 1.6 - wind * 1.2, 0);
    // ---- the tail: a fan of iron feathers, each barred dark near its end
    ctx.beginPath(); for (let i = -3; i <= 3; i++) { const a = PI + i * 0.17 + (down ? 0 : sin(t * 1.3 + id) * 0.04), len = 10.4 - abs(i) * 0.5; leaf(ctx, -4.6, i * 0.5, -4.6 + cos(a) * len, sin(a) * len, 2.1, 0); } FS(ctx, iron);
    ctx.beginPath(); for (let i = -3; i <= 3; i++) { const a = PI + i * 0.17 + (down ? 0 : sin(t * 1.3 + id) * 0.04), len = 10.4 - abs(i) * 0.5; leaf(ctx, -4.6 + cos(a) * len * 0.66, sin(a) * len * 0.66, -4.6 + cos(a) * len * 0.9, sin(a) * len * 0.9, 1.2, 0); } ctx.fillStyle = ironD; ctx.fill();
    // ---- wings: iron flight feathers, dark coverts riveted, a steel leading edge
    const TIP = [0, 0, 0, 0];
    for (const s of [-1, 1]) {
      plumeWing(ctx, s, RWING, f, sw, iron, ironD, steel, T(k.rib), ironL);
      const j = s < 0 ? 0 : 2; TIP[j] = WTX; TIP[j + 1] = WTY;
      ctx.fillStyle = steel; ctx.beginPath();
      for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.17, x = lerp(RWING.x0 - 1, WWX - 2.4, u), y = lerp(s * 2.4, WWY, u) * 1.02; ctx.moveTo(x + 0.32, y); ctx.arc(x, y, 0.32, 0, TAU); }
      ctx.fill();
    }
    // ---- the boulder in its talons: let go on cast, falling away toward the foe
    if (drop < 1) {
      const bs = 1 - drop * 0.45, bx = -10.6 + drop * 2, A = lib.alpha();
      ctx.globalAlpha = A * (1 - drop);
      SV(ctx); ctx.translate(bx, 0); ctx.scale(bs * 1.25, bs * 1.25); RT(ctx, drop * 1.4);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = ROCK[i]; if (i) ctx.lineTo(cos(a) * r, sin(a) * r); else ctx.moveTo(r, 0); } ctx.closePath(); FS(ctx, rock);
      ctx.beginPath(); ctx.moveTo(-1.6, -2.2); ctx.lineTo(0, -0.6); ctx.lineTo(-0.4, 1.4); ctx.moveTo(0, -0.6); ctx.lineTo(1.8, -1); ctx.moveTo(1.2, 1.8); ctx.lineTo(2.4, 0.9); ink(ctx, T('#3a3228'), 0.5);
      ctx.beginPath(); ctx.arc(-1.6, 1.6, 0.7, 0, TAU); ctx.arc(1.6, -2.2, 0.5, 0, TAU); wash(ctx, T(k.lichen), 0.8);
      RS(ctx);
      ctx.globalAlpha = A;
    }
    for (const s of [-1, 1]) {
      const opn = up, fx = -9.6 + opn * 1.4, fy = s * (4 + opn * 1.2), a = s > 0 ? -PI / 2 - 0.25 - opn * 1.2 : PI / 2 + 0.25 + opn * 1.2;
      limb(ctx, -3.6, s * 2.4, fx, fy, 1.3, T(k.foot));
      talons(ctx, fx, fy, -s, a, T(k.foot), claw);
    }
    // ---- the body: plated like scale armour, rivets down the spine, rust in the seams
    ell(ctx, -0.6, 0, 6.6, 4.4, iron);
    ctx.beginPath();
    for (const x of [-4.6, -2.6, -0.6, 1.4]) for (const y of [-2.2, -0.7, 0.8, 2.3]) { const xx = x + (abs(y) < 1 ? 1 : 0); ctx.moveTo(xx - 0.9, y - 0.7); ctx.quadraticCurveTo(xx + 0.5, y, xx - 0.9, y + 0.7); }
    ink(ctx, steel, 0.5);
    ctx.beginPath(); ctx.moveTo(-3.8, 2.6); ctx.lineTo(-2.4, 3.4); ctx.moveTo(0.4, -3.2); ctx.lineTo(1.8, -2.8); faint(ctx, rust, 0.8, 0.7);
    ctx.fillStyle = T('#2a2a30'); ctx.beginPath(); for (const x of [-5, -3, -1, 1]) { ctx.moveTo(x + 0.4, 0); ctx.arc(x, 0, 0.4, 0, TAU); } ctx.fill();
    // ---- a ruff of hackles, then the head: a heavy brow, a hooked beak
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { const a = PI * 0.5 + i * PI / 10, r = i % 2 ? 4.4 : 3.2; const x = 4.4 + cos(a) * r * 0.8, y = sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.closePath(); FS(ctx, ironD);
    SV(ctx); ctx.translate(5.8 + peck * 1.8 - wind * 1.1, 0); RT(ctx, down ? 0.4 : S.look * 0.6);
    ell(ctx, 0, 0, 3.1, 2.8, iron);
    poly(ctx, [1.8, -1.5, 4.6, -1.05, 6.8, 0, 4.6, 1.05, 1.8, 1.5], T(k.beak));
    poly(ctx, [5.2, -0.6, 7, 0, 5.2, 0.6], steel);
    ctx.beginPath(); ctx.moveTo(2.1, -1.4); ctx.quadraticCurveTo(2.6, 0, 2.1, 1.4); ink(ctx, steel, 0.6);
    for (const s of [-1, 1]) poly(ctx, [-1.4, s * 1, 1.2, s * 2.3, 2.4, s * 1.5, 0.6, s * 0.7], ironD);
    if (!down) eyes(ctx, 1.1, 1.8, 0.4, T(k.eye), pulse); else shut(ctx, 1.1, 1.8, 0.5);
    RS(ctx);
    if (down) return;
    // ---- the shot: a shed iron quill thrown spinning
    if (atk >= 0 && atk < 0.7) {
      const x = 12 + atk * 18, a = 1 - atk / 0.7;
      ctx.beginPath(); ctx.moveTo(x - 3, -0.4); ctx.lineTo(x - 7, -0.4); ctx.moveTo(x - 3, 0.5); ctx.lineTo(x - 6, 0.5); faint(ctx, hot, 0.5, a * 0.7);
      ctx.beginPath(); leaf(ctx, x - 2.4, 0, x + 2.4, 0, 0.9, 0); FS(ctx, steel);
    }
    if (peck > 0.4) { ctx.beginPath(); ctx.arc(9, 0, 6, -0.6, 0.6); faint(ctx, hot, 0.9, (peck - 0.4) * 1.4); }
    // ---- cast: wings thrown high, the boulder falls, and the ring where it lands
    if (cast > 0) {
      const lx = -10, r = 3 + drop * 8;
      ctx.beginPath(); ctx.arc(lx, 0, r, 0, TAU); faint(ctx, rock, 1.2, cast * drop);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4; glow(ctx, lx + cos(a) * r, sin(a) * r, 2.2, T(k.dust), 0.35 * cast * drop); }
    }
  };

  // ================= the comet falcon =================
  const FWING = { span: 19, x0: 0.6, back: 5.6, ch: 5.8, bow: 1.4, n: 7 };
  CUSTOM.cometfalcon = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, stoop = jab(atk, 0.25), wind = S.wind, cast = down ? 0 : S.cast, open = smooth(Math.min(1, cast * 1.4));
    const gold = P.cloth, goldD = P.clothD, white = T(k.white), slate = T(k.slate), fire = T(k.fire), shine = T(k.glow), hot = T('#ffffff');
    const fl = down ? -0.2 : sin(t * 4.2 + id * 1.3) * (1 - open * 0.7);
    const f = down ? 0.9 : 0.84 + 0.16 * fl - wind * 0.24 + stoop * 0.04 + open * 0.14, sw = down ? 2.2 : (1 - fl) * 1.2 + wind * 3.8 - stoop * 1.2 - open * 3;
    const pulse = down ? 0 : 0.6 + sin(t * 2.6 + id) * 0.22 + cast * 0.4;
    ctx.translate(stoop * 2.6 - wind * 1.1, 0);
    if (!down) glow(ctx, -2, 0, 14 + cast * 4, shine, 0.1 + cast * 0.14);
    // ---- the comet's tail: three tongues of fire streaming back, white at the heart
    if (!down) {
      const L0 = 19 + wind * 5 + stoop * 6 + cast * 3;
      for (let j = 0; j < 3; j++) { const a = PI + (j - 1) * 0.14 + sin(t * 1.7 + j * 2) * 0.04, len = L0 * (j === 1 ? 1.2 : 0.9); streak(ctx, -4.4, (j - 1) * 0.9, a, len, 3.1 - abs(j - 1) * 0.6, 1.6, t * 6 + j * 1.7, fire, 0.45); }
      streak(ctx, -4.4, 0, PI, L0 * 1.05, 2.1, 1.2, t * 6 + 0.6, shine, 0.65);
      streak(ctx, -4.4, 0, PI, L0 * 0.7, 1, 0.8, t * 6 + 1.1, hot, 0.85);
      for (let i = 0; i < 4; i++) { const ph = (t * 1.2 + i / 4 + id * 0.17) % 1; glow(ctx, -6 - ph * L0, sin(i * 2.3 + t * 3) * (1 + ph * 4), 0.7 * (1 - ph) + 0.25, i & 1 ? shine : hot, (1 - ph) * 0.9); }
    } else for (let i = 0; i < 3; i++) glow(ctx, -8 - i * 3, (i - 1) * 1.5, 1.4, fire, 0.25);
    // ---- the tail fan: narrow, white-tipped, barred
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.13, len = 7.6 - abs(i) * 0.4; leaf(ctx, -3.6, i * 0.4, -3.6 + cos(a) * len, sin(a) * len, 1.05, 0); } FS(ctx, gold);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.13, len = 7.6 - abs(i) * 0.4; leaf(ctx, -3.6 + cos(a) * len * 0.78, sin(a) * len * 0.78, -3.6 + cos(a) * len, sin(a) * len, 0.65, 0); } ctx.fillStyle = white; ctx.fill();
    // ---- wings: long and pointed, sparks streaming from their tips
    for (const s of [-1, 1]) {
      plumeWing(ctx, s, FWING, f, sw, goldD, gold, white, T(k.rib), shine);
      if (!down) { streak(ctx, WTX, WTY, PI + s * 0.08, 7 + wind * 3, 1.1, 0.6, t * 7 + s, fire, 0.55); glow(ctx, WTX, WTY, 1.6, shine, 0.5); }
    }
    // ---- the body: gold, the breast flecked with dark arrowheads
    ell(ctx, -0.5, 0, 5.4, 3.2, gold);
    ctx.beginPath(); ctx.ellipse(-1, 0, 3.6, 1.6, 0, 0, TAU); wash(ctx, white, 0.35);
    ctx.beginPath(); for (const x of [-3.4, -1.4, 0.6]) for (const y of [-1.4, 0, 1.4]) { const xx = x + (y === 0 ? 1 : 0); ctx.moveTo(xx + 0.5, y - 0.55); ctx.lineTo(xx - 0.3, y); ctx.lineTo(xx + 0.5, y + 0.55); } ink(ctx, slate, 0.5);
    // ---- the head: a dark cap, the falcon's moustache, a short hooked beak, a star on the brow
    SV(ctx); ctx.translate(4.9 + stoop * 1.2 - wind * 0.6, 0); RT(ctx, down ? 0.4 : S.look * 0.6);
    ell(ctx, 0, 0, 2.6, 2.3, white);
    ctx.beginPath(); ctx.ellipse(-0.9, 0, 1.7, 1.5, 0, 0, TAU); ctx.fillStyle = slate; ctx.fill();
    for (const s of [-1, 1]) poly(ctx, [0.6, s * 1.3, 1.5, s * 2.1, 0.2, s * 2.5, -0.6, s * 2], slate);
    ell(ctx, 2.1, 0, 0.7, 0.95, T(k.cere));
    poly(ctx, [2.4, -0.8, 4, -0.45, 4.7, 0.1, 4, 0.45, 2.4, 0.8], T(k.beak));
    for (const s of [-1, 1]) { ell(ctx, 1, s * 1.4, 0.68, 0.62, T(k.cere)); }
    if (!down) {
      ctx.fillStyle = '#140e16'; ctx.beginPath(); ctx.arc(1.05, -1.4, 0.45, 0, TAU); ctx.arc(1.05, 1.4, 0.45, 0, TAU); ctx.fill();
      ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(1, -1.6, 0.15, 0, TAU); ctx.arc(1, 1.2, 0.15, 0, TAU); ctx.fill();
    } else shut(ctx, 1.05, 1.4, 0.45);
    ctx.beginPath(); star4(ctx, -1, 0, 0.75); ctx.fillStyle = down ? gold : T(k.trim); ctx.fill();
    RS(ctx);
    if (down) return;
    // ---- the shot: a burning streak that runs on through what it hits
    if (atk >= 0 && atk < 0.65) {
      const a = 1 - atk / 0.65, x = 9 + atk * 28;
      ctx.beginPath(); ctx.moveTo(Math.max(9, x - 14), 0); ctx.lineTo(x, 0); faint(ctx, fire, 2.4, 0.4 * a); faint(ctx, shine, 1.2, 0.8 * a); faint(ctx, hot, 0.5, a);
      glow(ctx, x, 0, 2.6, shine, 0.7 * a);
      ctx.beginPath(); star4(ctx, x, 0, 1.6); ctx.fillStyle = hot; ctx.fill();
    }
    // ---- cast: wings full wide, a fan of falling stars flung out before it
    if (cast > 0) {
      for (let i = 0; i < 6; i++) {
        const a = (i - 2.5) * 0.3, r = 7 + (1 - cast) * 16, x = 3 + cos(a) * r, y = sin(a) * r;
        ctx.beginPath(); ctx.moveTo(x - cos(a) * 5, y - sin(a) * 5); ctx.lineTo(x, y); faint(ctx, fire, 1.6, cast * 0.5); faint(ctx, hot, 0.5, cast);
        glow(ctx, x, y, 1.3, shine, 0.6 * cast);
        ctx.beginPath(); star4(ctx, x, y, 1.3); ctx.fillStyle = hot; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, 10 + (1 - cast) * 7, 0, TAU); faint(ctx, shine, 0.9, cast * 0.6);
    }
  };

  // ================= the sky leviathan =================
  const LV = spine(20);
  const BARN = [2, -0.4, 3, 0.3, 6, 0.6, 6, -0.5, 10, 0.4, 13, -0.3];
  function flipper(ctx, s, len, wid, fill, edge) {                    // a long humpback fin along +x from the root, its leading edge knobbed
    ctx.beginPath(); ctx.moveTo(0, -s * wid * 0.5);
    ctx.quadraticCurveTo(len * 0.5, -s * wid * 1.05, len, s * wid * 0.1);
    ctx.quadraticCurveTo(len * 0.6, s * wid * 0.9, 0, s * wid * 0.6); ctx.closePath(); FS(ctx, fill);
    ctx.fillStyle = edge; ctx.beginPath(); for (let i = 1; i < 6; i++) { const u = i / 6, x = len * u, y = -s * wid * (0.5 + sin(u * PI) * 0.45 - u * 0.4); ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); } ctx.fill();
  }
  CUSTOM.skyleviathan = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, lunge = jab(atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, ch = smooth(cast), going = S.walk !== 0 || S.bounce !== 0;
    const sea = P.cloth, deep = P.clothD, lite = P.clothL, foam = T(k.foam), horn = T(k.horn), water = T(k.water), cloud = T(k.cloud), haze = T(k.glow), hot = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 1.6 + id) * 0.2 + cast * 0.4;
    // ---- the spine: a slow sway, as if it swam
    const n = 18, ph = t * (going ? 2.4 : 1.3) + id;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      LV.x[i] = 8 - s * 29 + lunge * 2 * (1 - s) - (wind * 1.2 + ch * 1.8) * (1 - s);
      LV.y[i] = down ? sin(s * 4 + id) * (0.5 + s * 3) : sin(ph - s * 4.2) * (0.3 + s * 2.8);
      LV.w[i] = s < 0.08 ? lerp(3.9, 5.2, s / 0.08) : s < 0.3 ? 5.2 + sin((s - 0.08) / 0.22 * PI) * 0.3 : 5.2 * Math.pow(1 - (s - 0.3) / 0.7, 1.1) + 0.6;
    }
    LV.n = n;
    // ---- clouds it drags along beneath it
    if (!down) for (let i = 0; i < 6; i++) { const j = 3 + i * 2, d = (i & 1 ? 1 : -1) * (LV.w[j] + 1.5 + sin(t * 0.7 + i) * 0.8); dirAt(LV, j); glow(ctx, LV.x[j] - FY * d - 1, LV.y[j] + FX * d, 3.6 + (i % 3), cloud, 0.32); }
    // ---- the flukes
    dirAt(LV, n - 1);
    { const x = LV.x[n - 1], y = LV.y[n - 1], bx = -FX, by = -FY, fl = down ? 0 : sin(ph - 4.6) * 0.5;
      for (const s of [-1, 1]) { const ex = x + bx * 3.4 - FY * s * 6.6, ey = y + by * 3.4 + FX * s * 6.6 + fl; ctx.beginPath(); leaf(ctx, x + bx * 0.6, y + by * 0.6, ex, ey, 1.9, -s * 1.2); FS(ctx, sea); }
      ctx.beginPath(); leaf(ctx, x - FY * 1.6, y + FX * 1.6, x + FY * 1.6, y - FX * 1.6, 0.5, 0); ctx.fillStyle = deep; ctx.fill(); }
    // ---- the small hind fins, then the great flippers, slowly rowing
    dirAt(LV, 9);
    { const ba = Math.atan2(FY, FX); for (const s of [-1, 1]) { SV(ctx); ctx.translate(LV.x[9] - FY * s * LV.w[9] * 0.7, LV.y[9] + FX * s * LV.w[9] * 0.7); RT(ctx, ba + PI - s * (0.9 + (down ? 0.3 : sin(t * 1.8 + id + 1) * 0.15))); flipper(ctx, -s, 5, 1.6, sea, foam); RS(ctx); } }
    dirAt(LV, 3);
    const fa = Math.atan2(FY, FX), row = down ? 0.35 : sin(t * 1.8 + id) * 0.32 - wind * 0.2 + ch * 0.4;
    const DRIP = [0, 0, 0, 0];
    for (const s of [-1, 1]) {
      const rx = LV.x[3] - FY * s * LV.w[3] * 0.75, ry = LV.y[3] + FX * s * LV.w[3] * 0.75, a = fa + PI - s * (0.95 + row), len = 11.5;
      SV(ctx); ctx.translate(rx, ry); RT(ctx, a);
      flipper(ctx, -s, len, 3.4, sea, foam);
      ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(len * 0.8, 0); faint(ctx, lite, 0.6, 0.6);
      RS(ctx);
      const j = s < 0 ? 0 : 2; DRIP[j] = rx + cos(a) * len; DRIP[j + 1] = ry + sin(a) * len;
    }
    // ---- the body: deep blue, a darker back, a ridge of small fins, pale barnacles
    ribbon(ctx, LV, sea);
    ribbon(ctx, LV, deep, true, 0.36);
    ctx.beginPath();
    for (let i = 2; i < 6; i++) { dirAt(LV, i); for (const s of [-1, 1]) { const w = LV.w[i] * 0.82; ctx.moveTo(LV.x[i] - FY * w * s + FX * 1, LV.y[i] + FX * w * s + FY * 1); ctx.lineTo(LV.x[i] - FY * w * s * 0.6 - FX * 1, LV.y[i] + FX * w * s * 0.6 - FY * 1); } }
    faint(ctx, lite, 0.45, 0.7);
    ctx.beginPath(); for (let i = 4; i < 14; i += 2) { dirAt(LV, i); const x = LV.x[i], y = LV.y[i], h = 2.2 - i * 0.09; ctx.moveTo(x + FX * 0.9, y + FY * 0.9); ctx.lineTo(x - FY * 0.5, y + FX * 0.5); ctx.lineTo(x - FX * h, y - FY * h); ctx.lineTo(x + FY * 0.5, y - FX * 0.5); ctx.closePath(); } FS(ctx, lite);
    ctx.fillStyle = foam; ctx.beginPath();
    for (let i = 0; i < BARN.length; i += 2) { const j = BARN[i], x = LV.x[j], y = LV.y[j]; dirAt(LV, j); const o = BARN[i + 1] * LV.w[j], cx = x - FY * o, cy = y + FX * o; for (let m = 0; m < 3; m++) { const a = m * 2.1 + j; ctx.moveTo(cx + cos(a) * 0.6 + 0.35, cy + sin(a) * 0.6); ctx.arc(cx + cos(a) * 0.6, cy + sin(a) * 0.6, 0.35, 0, TAU); } }
    ctx.fill();
    // ---- the head: broad, a long spiral lance of a horn, the mouth a long line
    dirAt(LV, 0);
    SV(ctx); ctx.translate(LV.x[0], LV.y[0]); RT(ctx, Math.atan2(FY, FX) + (down ? 0.25 : S.look * 0.25));
    const hl = 12.5 + lunge * 1.4;
    for (const s of [-1, 1]) {                                        // long barbels from the corners of the mouth, streaming back like weed in a current
      const wv = down ? 0.6 : sin(t * 2.2 + id + s) * 1.4;
      ctx.beginPath(); ctx.moveTo(2.6, s * 3.2); ctx.bezierCurveTo(-1, s * (5.6 + wv * 0.4), -5, s * (4.6 - wv), -9.5, s * (6.4 + wv));
      inked(ctx, lite, 0.7);
      if (!down) glow(ctx, -9.5, s * (6.4 + wv), 1.4, haze, 0.5);
    }
    ell(ctx, 0.9, 0, 4.4, 3.9, sea);
    ctx.beginPath(); ctx.ellipse(0.2, 0, 3, 1.4, 0, 0, TAU); ctx.fillStyle = deep; ctx.fill();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(4.6, s * 1.2); ctx.quadraticCurveTo(3, s * 3.6, -2.4, s * 3.7); ink(ctx, T('#16243a'), 0.6); }
    if (wind > 0.05 || ch > 0.05) glow(ctx, hl, 0, 2 + (wind + ch) * 2, haze, 0.5 * Math.max(wind, ch));
    poly(ctx, [4.4, -1.15, hl, 0, 4.4, 1.15], horn);
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const x = 5.2 + i * (hl - 5.6) / 6, w = 1.1 * (1 - (x - 4.4) / (hl - 4.4)); ctx.moveTo(x, -w); ctx.lineTo(x + 0.9, w); } ink(ctx, T(k.hornD), 0.4);
    ctx.fillStyle = foam; ctx.beginPath(); for (const p of [[-1.6, -1.7], [-1, 2], [1.2, -2.6], [-2.4, 0.4]]) { ctx.moveTo(p[0] + 0.4, p[1]); ctx.arc(p[0], p[1], 0.4, 0, TAU); } ctx.fill();
    if (!down) eyes(ctx, 1.2, 3.2, 0.5, T(k.eye), pulse); else shut(ctx, 1.2, 3.2, 0.55);
    // the tidal lance gathering at the horn's point, water drawn in along spirals
    if (!down && cast > 0) {
      const r = 1.2 + ch * 2.6;
      for (let j = 0; j < 4; j++) {
        const a0 = j * TAU / 4 + t * 3; ctx.beginPath();
        for (let m = 0; m <= 6; m++) { const u = m / 6, rr = lerp(9, r, u), a = a0 + u * 2.4, x = hl + cos(a) * rr * 0.8 - (1 - u) * 3, y = sin(a) * rr; if (m) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        faint(ctx, water, 1.2, cast * 0.8); faint(ctx, hot, 0.4, cast);
      }
      glow(ctx, hl, 0, r * 2.2, haze, 0.5);
      ctx.beginPath(); ctx.arc(hl, 0, r, 0, TAU); wash(ctx, water, 0.85); faint(ctx, hot, 0.5, 0.9);
      ctx.beginPath(); ctx.arc(hl - r * 0.3, -r * 0.35, r * 0.35, 0, TAU); wash(ctx, hot, 0.8);
    }
    RS(ctx);
    if (down) return;
    // ---- water running off the flippers' tips
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const ph2 = (t * 0.9 + i * 0.5 + j * 0.25 + id * 0.1) % 1; glow(ctx, DRIP[j * 2] - ph2 * 4, DRIP[j * 2 + 1] + (j ? 1 : -1) * ph2 * 1.5, 0.5 + (1 - ph2) * 0.4, water, (1 - ph2) * 0.8); }
    // ---- the shot: a bolt of sea water
    if (atk >= 0 && atk < 0.7) {
      dirAt(LV, 0);
      const a = 1 - atk / 0.7, d = 12 + atk * 18, x = LV.x[0] + FX * d, y = LV.y[0] + FY * d, ang = Math.atan2(FY, FX);
      SV(ctx); ctx.translate(x, y); RT(ctx, ang);
      glow(ctx, 0, 0, 3, haze, 0.5 * a);
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(0, -1.4, -4, 0); ctx.quadraticCurveTo(0, 1.4, 2, 0); FS(ctx, water);
      ctx.beginPath(); ctx.arc(0.4, -0.4, 0.4, 0, TAU); wash(ctx, hot, 0.9);
      RS(ctx);
    }
    // ---- cast: a squall about it, rain slanting down
    if (cast > 0) {
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const x = -18 + rnd(i * 3.3 + id) * 30, y = (rnd(i * 7.1) - 0.5) * 24, l = 2.2; ctx.moveTo(x, y); ctx.lineTo(x - l * 0.5, y + l); } faint(ctx, water, 0.6, cast * 0.8);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    pebblemonkey: { custom: 'pebblemonkey', fit: 1.04, cloth: '#a8784a', trim: '#ecd2ac', face: '#ecd2ac', palm: '#4e3424', stone: '#a49c8e', pouch: '#8a6038', dust: '#e8d8b8', eye: '#9a6428' },
    inksquid: { custom: 'inksquid', fit: 0.82, cloth: '#5a4a7a', trim: '#c8a8e8', spot: '#d0a4f0', ink: '#140c20', glow: '#9a6ad8', sucker: '#ecd8f4', socket: '#ece0c8', eye: '#f0c050' },
    lightningeel: { custom: 'lightningeel', fit: 0.84, cloth: '#3a6a9a', trim: '#fff2a0', fin: '#5486b8', spark: '#fff2a0', glow: '#8ad8ff', eye: '#e8fbff' },
    ironroc: { custom: 'ironroc', fit: 0.66, cloth: '#7a7a80', trim: '#c4c8d2', steel: '#c4c8d2', rib: '#3a3a42', rust: '#9a5a34', rock: '#8e8070', lichen: '#8a9a5a', foot: '#6a6a72', claw: '#d8dce4', beak: '#3a3a42', dust: '#d8ccb4', eye: '#ffb03a' },
    cometfalcon: { custom: 'cometfalcon', fit: 0.74, cloth: '#f0c060', trim: '#fff0c0', white: '#fff6e0', slate: '#4a4258', rib: '#8a5a20', cere: '#ffd040', beak: '#3a2e2a', fire: '#ff7a2a', glow: '#ffe090' },
    skyleviathan: { custom: 'skyleviathan', fit: 0.58, cloth: '#3a7ab8', trim: '#e8f4ff', foam: '#e4f2fa', horn: '#ece4cc', hornD: '#8a7c5a', water: '#7ac8f0', cloud: '#f4f8ff', glow: '#a8e0ff', eye: '#e0fbff' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, tpoly, circ, oval, rr, tline, tglow, star, lin, rad, at, clip, trace, bez, band, tbolt;
    const use = function () {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; tpoly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; tline = L.line; tglow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip; trace = A.trace; bez = A.bez; band = A.ribbon; tbolt = A.bolt;
      X = L.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const cord = function (f, col, w, edge) { path(f, null, edge || INK, w + 2); path(f, null, col, w); };
    const pebble = function (x, y, rx, ry, rot, c) {
      oval(x, y, rx, ry, rad(x, y, Math.max(rx, ry) * 1.2, ['#efe8dc', c, '#4a4238'], x - rx * 0.4, y - ry * 0.45), INK, 1.5, rot);
      oval(x - rx * 0.35, y - ry * 0.4, rx * 0.3, ry * 0.2, 'rgba(255,255,255,0.6)', null, 0, rot);
    };

    // the Pebble Monkey's pouch: a drawstring bag of river stones, a few spilled
    def('c_pebblepouch', function () {
      tglow(32, 38, 25, 'rgba(232,186,120,0.36)');
      pebble(26.5, 15.5, 4, 3.4, 0.3, '#a89c8a'); pebble(37.5, 14.6, 3.6, 3.1, -0.2, '#b4a690'); pebble(32, 12.2, 3, 2.6, 0, '#8e887e');
      const sack = function () { X.moveTo(22.5, 24.5); X.bezierCurveTo(11, 30, 9.5, 50, 21.5, 54.5); X.quadraticCurveTo(32, 58, 42.5, 54.5); X.bezierCurveTo(54.5, 50, 53, 30, 41.5, 24.5); X.closePath(); };
      path(sack, lin(14, 26, 50, 56, ['#c29262', '#86562e', '#422614']), null);
      clip(sack, function () {
        tline([20, 30, 17, 40, 20, 50], 'rgba(40,20,8,0.45)', 1.3); tline([44, 30, 47, 40, 44, 50], 'rgba(40,20,8,0.45)', 1.3);
        tline([24, 30, 25, 42], 'rgba(40,20,8,0.3)', 1); tline([39, 31, 38, 44], 'rgba(40,20,8,0.3)', 1);
        rr(29, 39, 10, 9, 1.5, '#9a6a3c', null); [[30, 40], [38, 40], [30, 47], [38, 47]].forEach(function (p) { circ(p[0], p[1], 0.7, '#e8c890', null); });
        path(function () { X.moveTo(16, 33); X.bezierCurveTo(13, 42, 15, 49, 20, 52); }, null, 'rgba(255,236,200,0.5)', 1.8);
      });
      path(sack, null, INK, 2.3);
      const ruff = function () { X.moveTo(22.5, 25); X.quadraticCurveTo(18, 18.5, 22.5, 15.5); X.lineTo(25.5, 19); X.lineTo(28.5, 15); X.lineTo(31.5, 19); X.lineTo(34.5, 15); X.lineTo(37.5, 19); X.lineTo(40.5, 15.5); X.quadraticCurveTo(46, 18.5, 41.5, 25); X.closePath(); };
      path(ruff, lin(20, 15, 44, 25, ['#d4a674', '#9a6a3a']), INK, 1.9);
      cord(function () { X.moveTo(21.5, 25.5); X.quadraticCurveTo(32, 30, 42.5, 25.5); }, '#e4c080', 1.8);
      cord(function () { X.moveTo(41.5, 26.5); X.bezierCurveTo(47, 29, 49, 34, 46.5, 39); }, '#e4c080', 1.5);
      cord(function () { X.moveTo(41.5, 26.5); X.bezierCurveTo(45, 31, 44, 36, 41.5, 40); }, '#e4c080', 1.5);
      circ(46.5, 40, 1.8, '#e4c080', INK, 1.2); circ(41.5, 41, 1.8, '#e4c080', INK, 1.2);
      pebble(52, 52, 4.2, 3.3, 0.4, '#a49884'); pebble(57, 44.5, 2.6, 2.1, 0, '#8e8478'); pebble(11.5, 55, 3.2, 2.5, -0.3, '#b0a490');
    });

    // the Ink Squid's ink-pot: a squat glass bottle of violet-black ink, wax-sealed, an arm curled round it
    def('c_inkpot', function () {
      tglow(32, 36, 26, 'rgba(170,110,240,0.4)');
      const body = function () { X.moveTo(25, 24); X.bezierCurveTo(13, 27, 11, 52, 22, 55); X.quadraticCurveTo(32, 57.5, 42, 55); X.bezierCurveTo(53, 52, 51, 27, 39, 24); X.closePath(); };
      path(body, lin(14, 30, 50, 56, ['#6a5a9a', '#2c1c4a', '#120a20']), null);
      clip(body, function () {
        rr(10, 20, 44, 12, 0, 'rgba(210,200,245,0.32)', null);
        path(function () { X.moveTo(12, 32); X.quadraticCurveTo(32, 35, 52, 32); }, null, 'rgba(200,160,255,0.65)', 1.2);
        path(function () { X.moveTo(18, 30); X.bezierCurveTo(15, 38, 16, 46, 20, 51); }, null, 'rgba(255,255,255,0.65)', 2.2);
        tglow(36, 44, 8, 'rgba(170,110,255,0.35)');
      });
      path(body, null, INK, 2.3);
      rr(26.5, 15.5, 11, 10, 2, lin(26, 0, 38, 0, ['#c8c0e8', '#7a6aa8', '#3a2a5a']), INK, 1.8);
      tline([28.5, 17.5, 28.5, 23], 'rgba(255,255,255,0.65)', 1.2);
      const wax = function () { X.moveTo(24.5, 16.5); X.lineTo(24.5, 10); X.quadraticCurveTo(32, 6.5, 39.5, 10); X.lineTo(39.5, 16.5); X.lineTo(38, 19.5); X.lineTo(36.5, 16.8); X.lineTo(33.5, 17); X.lineTo(32.5, 21); X.lineTo(31, 17); X.lineTo(27, 17); X.lineTo(26, 19); X.closePath(); };
      path(wax, lin(24, 8, 40, 20, ['#e05a8a', '#a8204a', '#5a0e26']), INK, 1.8);
      tline([27, 11, 31, 9.6], 'rgba(255,220,235,0.7)', 1.3);
      // the arm: across the front and up the side, suckers along its inner edge, its tip curled
      const P1 = bez([4, 50], [18, 38], [40, 52], [50, 30]);
      const rb = band(P1, function (u) { return 7.5 * (1 - u * 0.55); }, 26);
      path(rb.shape, lin(4, 50, 50, 30, ['#8a72b8', '#5a4a7a', '#3a2c56']), INK, 1.9);
      clip(rb.shape, function () { trace(rb.A.slice(1, 24), 'rgba(255,240,255,0.45)', 1.6); });
      for (let i = 3; i < 24; i += 3) { const p = rb.Z[i], c = rb.C[i]; circ(lerp2(p[0], c[0], 0.35), lerp2(p[1], c[1], 0.35), 1.25 - i * 0.025, '#ecd8f4', INK, 0.8); }
      const P2 = bez([50, 30], [53, 20], [47, 14], [44, 19]);
      const tip = band(P2, function (u) { return 3.4 * (1 - u * 0.8); }, 16);
      path(tip.shape, '#5a4a7a', INK, 1.6);
      // a drip of ink
      path(function () { X.moveTo(22, 55.5); X.bezierCurveTo(23.5, 59, 21, 61.5, 19.5, 59.5); X.quadraticCurveTo(19, 57.5, 22, 55.5); X.closePath(); }, '#1a1028', INK, 1);
      star(51, 11, 2.2, '#f0dcff');
    });
    function lerp2(a, b, u) { return a + (b - a) * u; }

    // the Lightning Eel's storm jar: dark water stoppered with cork, copper wire wound about the neck, a bolt caught inside
    def('c_stormjar', function () {
      tglow(32, 36, 27, 'rgba(120,200,255,0.45)');
      const jar = function () { X.moveTo(20, 22); X.lineTo(44, 22); X.bezierCurveTo(53, 26, 53, 51, 44, 56); X.lineTo(20, 56); X.bezierCurveTo(11, 51, 11, 26, 20, 22); X.closePath(); };
      path(jar, lin(0, 22, 0, 56, ['#3a76aa', '#1c4274', '#0c1e3c']), null);
      clip(jar, function () {
        tglow(32, 39, 16, 'rgba(160,225,255,0.75)');
        const bp = [36, 25, 27, 38, 34, 38, 26, 53];
        tline(bp, 'rgba(140,210,255,0.8)', 5.5); tline(bp, '#fff4a0', 2.4); tline(bp, '#ffffff', 0.9);
        tline([30, 38, 22, 34], '#fff4a0', 1); tline([31, 46, 40, 50], '#fff4a0', 1);
        [[20, 48, 1.4], [43, 44, 1.1], [41, 31, 0.9], [23, 30, 0.8]].forEach(function (b) { circ(b[0], b[1], b[2], null, 'rgba(220,245,255,0.8)', 0.8); });
        path(function () { X.moveTo(17, 28); X.bezierCurveTo(14, 37, 15, 46, 18.5, 52); }, null, 'rgba(255,255,255,0.65)', 2.3);
      });
      path(jar, null, INK, 2.4);
      rr(21, 17, 22, 7, 2.5, lin(0, 17, 0, 24, ['#a8d0e8', '#5a88aa']), INK, 1.8);
      rr(23.5, 8.5, 17, 10, 2.5, lin(23, 0, 41, 0, ['#e4c08a', '#b08048', '#6a4620']), INK, 1.9);
      [[27, 11], [35, 14], [31, 16]].forEach(function (p) { circ(p[0], p[1], 0.8, 'rgba(90,56,24,0.7)', null); });
      cord(function () { X.moveTo(20.5, 19); X.lineTo(43.5, 21.5); }, '#d88a4a', 1.6);
      cord(function () { X.moveTo(20.5, 22); X.lineTo(43.5, 24); }, '#d88a4a', 1.6);
      cord(function () { X.moveTo(43.5, 21.5); X.bezierCurveTo(50, 20, 50, 13, 54, 11); }, '#d88a4a', 1.5);
      tglow(55, 10, 7, 'rgba(255,240,150,0.9)');
      star(55, 10, 4.2, '#fffbe0');
      tline([56, 12, 60, 17, 58, 18, 62, 23], '#fff4a0', 1.1);
    });

    // the Iron Roc's quill: a great flight feather forged in iron plates, riveted along its shaft, rust in the seams
    def('c_ironfeather', function () {
      tglow(32, 32, 26, 'rgba(200,210,235,0.34)');
      at(32, 33, -0.72, function () {
        const vane = function () { X.moveTo(-15, 0.5); X.bezierCurveTo(-11, -11, 9, -13, 26, 0); X.bezierCurveTo(10, 11, -9, 12.5, -15, 0.5); X.closePath(); };
        path(vane, lin(0, -10, 0, 10, ['#eef2f8', '#9aa0ac', '#484c56']), null);
        clip(vane, function () {
          for (let x = -11; x < 24; x += 5.5) { tline([x, 0, x - 6, -12], 'rgba(20,20,30,0.55)', 1.3); tline([x + 0.9, 0, x - 5.1, -12], 'rgba(255,255,255,0.45)', 0.8); tline([x, 0, x - 6, 12], 'rgba(20,20,30,0.55)', 1.3); tline([x + 0.9, 0, x - 5.1, 12], 'rgba(255,255,255,0.35)', 0.8); }
          [[-4, -6, 3, 2], [9, 5, 3.4, 2.2], [17, -3, 2.4, 1.6]].forEach(function (r) { oval(r[0], r[1], r[2], r[3], 'rgba(160,86,40,0.55)', null); });
          path(function () { X.moveTo(-12, -2.5); X.bezierCurveTo(-6, -7, 8, -8.6, 22, -1.6); }, null, 'rgba(255,255,255,0.55)', 1.4);
        });
        path(vane, null, INK, 2.2);
        tpoly([4, -9.6, 7, -6.5, 8.8, -10.2], '#00000000', INK, 1.4); tpoly([-3, 8.6, 0, 6, 1.4, 9.8], '#00000000', INK, 1.4);
        cord(function () { X.moveTo(-26, 1.2); X.quadraticCurveTo(0, -0.6, 25, 0); }, '#c8ccd6', 2.2);
        tline([-26, 0.5, -16, 0.2], '#f4f6fa', 0.8);
        [-11, -5, 1, 7, 13, 19].forEach(function (x) { circ(x, -0.2, 1.25, rad(x, -0.2, 1.4, ['#ffffff', '#8a8e98', '#3a3c44'], x - 0.4, -0.6), INK, 0.8); });
      }, 1.14);
      star(14, 13, 2.2, '#f0f4ff');
    });

    // the Comet Falcon's hood: a falconer's hood of red leather tooled in gold, its plume a tuft of burning feathers
    def('c_falconhood', function () {
      tglow(32, 34, 27, 'rgba(255,200,90,0.45)');
      // the comet it came down as, streaking behind
      path(function () { X.moveTo(56, 8); X.quadraticCurveTo(44, 18, 26, 22); X.quadraticCurveTo(44, 13, 56, 8); X.closePath(); }, 'rgba(255,170,70,0.55)', null);
      const plume = function (x1, y1, w, a, b) {
        path(function () { X.moveTo(31, 19); X.quadraticCurveTo((31 + x1) / 2 - w, (19 + y1) / 2, x1, y1); X.quadraticCurveTo((31 + x1) / 2 + w, (19 + y1) / 2, 31, 19); X.closePath(); }, lin(31, 19, x1, y1, a), INK, 1.4);
        path(function () { X.moveTo(31, 18); X.quadraticCurveTo((31 + x1) / 2, (19 + y1) / 2, x1 + (31 - x1) * 0.2, y1 + (19 - y1) * 0.2); }, null, b, 0.9);
      };
      plume(22, 3.5, 3.2, ['#ffd860', '#ff8a2a', '#d0301a'], 'rgba(255,250,220,0.85)');
      plume(41, 4.5, 3.2, ['#ffd860', '#ff8a2a', '#d0301a'], 'rgba(255,250,220,0.85)');
      plume(31.5, 1.5, 3.6, ['#fff4c0', '#ffc040', '#ff6a1a'], 'rgba(255,255,255,0.9)');
      const hood = function () { X.moveTo(15, 48); X.bezierCurveTo(9.5, 34, 15, 20, 30, 19.5); X.bezierCurveTo(42, 19, 50.5, 27, 51.5, 37); X.quadraticCurveTo(52, 42, 49, 45.5); X.quadraticCurveTo(44.5, 39.5, 40, 46); X.lineTo(39.5, 50); X.quadraticCurveTo(27, 53, 15, 48); X.closePath(); };
      path(hood, lin(14, 20, 50, 52, ['#d85042', '#8e2820', '#4a1210']), null);
      clip(hood, function () {
        const eye = function () { X.ellipse(37, 32, 7, 5, -0.15, 0, Math.PI * 2); };
        path(eye, lin(30, 27, 44, 37, ['#ffe08a', '#e0a030', '#9a6010']), null);
        path(function () { X.ellipse(37, 32, 5.4, 3.6, -0.15, 0, Math.PI * 2); }, null, 'rgba(90,40,10,0.6)', 0.9);
        path(function () { X.moveTo(30, 20); X.bezierCurveTo(27, 30, 26, 42, 28, 52); }, null, '#f0c050', 1.4);
        path(function () { X.moveTo(18, 34); X.bezierCurveTo(19, 26, 24, 22, 30, 21); }, null, 'rgba(255,230,210,0.45)', 2.2);
        for (let i = 0; i < 6; i++) circ(24.5 + i * 0.4, 25 + i * 4.4, 0.7, '#ffe090', null);
      });
      path(hood, null, INK, 2.4);
      circ(31, 19.5, 3.2, rad(31, 19.5, 3.4, ['#fff4c0', '#e8a830', '#8a5a10'], 30, 18.5), INK, 1.5);
      cord(function () { X.moveTo(16.5, 46); X.bezierCurveTo(13, 51, 10, 54, 8.5, 59); }, '#c89a5a', 1.6);
      cord(function () { X.moveTo(19, 48.5); X.bezierCurveTo(17.5, 53, 17, 56, 16.5, 61); }, '#c89a5a', 1.6);
      star(56, 8, 4.2, '#fffbe0');
    });

    // the Sky Leviathan's conch: a great spiral shell of sea-blue, its pearl lip flared, a raincloud under it
    def('c_conch', function () {
      tglow(32, 32, 27, 'rgba(120,190,255,0.42)');
      // the cloud and its rain
      [[17, 58], [23, 60.5], [29, 58.5]].forEach(function (p, i) { tline([p[0], p[1] - 4, p[0] - 1.6, p[1] + 1], 'rgba(140,210,255,0.9)', 1.3); });
      const cl = function () { X.moveTo(8, 54); X.arc(13, 52, 5, Math.PI * 0.9, Math.PI * 1.6); X.arc(21, 49, 6.2, Math.PI * 1.15, Math.PI * 1.9); X.arc(29.5, 52.5, 4.6, Math.PI * 1.35, Math.PI * 0.2); X.quadraticCurveTo(20, 57, 8, 54); X.closePath(); };
      path(cl, lin(0, 44, 0, 57, ['#ffffff', '#d4e4f2', '#9ab4cc']), INK, 1.7);
      at(34, 30, 0.72, function () {
        // the spire, whorl on whorl, knobbed at the shoulder
        for (let i = 3; i >= 0; i--) {
          const cx = -14 - i * 4.4, rx = 4.8 - i * 0.9, ry = 9 - i * 2.1;
          oval(cx, 0, rx, ry, lin(cx, -ry, cx, ry, ['#8ac4ee', '#3a7ab8', '#1a3a64']), INK, 1.6);
          tline([cx - rx * 0.6, -ry * 0.7, cx + rx * 0.2, ry * 0.7], 'rgba(230,245,255,0.55)', 0.9);
          circ(cx + 0.6, -ry + 0.8, 1.2 - i * 0.2, '#dff0fb', INK, 0.8);
        }
        // the body whorl, banded
        const bw = function () { X.moveTo(-12, -9.5); X.bezierCurveTo(4, -15, 18, -8, 26, 3); X.bezierCurveTo(16, 10, 2, 13, -12, 9.5); X.quadraticCurveTo(-16, 0, -12, -9.5); X.closePath(); };
        path(bw, lin(0, -13, 0, 12, ['#9ad0f4', '#3a7ab8', '#173458']), null);
        clip(bw, function () {
          [-6, 0, 6].forEach(function (y) { path(function () { X.moveTo(-14, y); X.quadraticCurveTo(6, y - 3, 26, y + 2.5); }, null, 'rgba(230,246,255,0.5)', 1.6); });
          path(function () { X.moveTo(-10, -7.5); X.bezierCurveTo(2, -12, 12, -8, 20, -2); }, null, 'rgba(255,255,255,0.6)', 1.6);
        });
        path(bw, null, INK, 2.2);
        [-7, -1, 5, 11].forEach(function (x, i) { tpoly([x - 1.6, -10.4 + i * 0.8, x, -14 + i * 1.2, x + 1.6, -10 + i * 0.9], '#dff0fb', INK, 1); });
        // the lip: flared wide, pearl within
        const lip = function () { X.moveTo(-8, -8); X.bezierCurveTo(-6, -24, 18, -26, 27, -6); X.quadraticCurveTo(28, 0, 26, 3); X.bezierCurveTo(18, -4, 6, -7, -8, -8); X.closePath(); };
        path(lip, lin(-4, -24, 20, -2, ['#fff4f8', '#f6c4d4', '#d88aa8']), INK, 2);
        clip(lip, function () {
          path(function () { X.moveTo(-3, -9); X.bezierCurveTo(2, -17, 14, -18, 22, -5); }, null, 'rgba(120,70,110,0.45)', 2.6);
          tglow(10, -10, 8, 'rgba(160,220,255,0.55)');
          path(function () { X.moveTo(-5, -12); X.bezierCurveTo(-2, -21, 14, -23, 23, -9); }, null, 'rgba(255,255,255,0.75)', 1.2);
        });
        tpoly([24, 1, 31, 4.5, 25, 5.6], '#2a5a8a', INK, 1.5);
      });
      star(52, 50, 2.4, '#e0f4ff'); star(10, 14, 1.8, '#e0f4ff');
    });

    const MINE = {
      pebblemonkey: { k: 'c_pebblepouch' }, inksquid: { k: 'c_inkpot' }, lightningeel: { k: 'c_stormjar' },
      ironroc: { k: 'c_ironfeather' }, cometfalcon: { k: 'c_falconhood' }, skyleviathan: { k: 'c_conch' },
    };
    for (const id in MINE) TOKENS[id] = MINE[id];
  }
})(typeof window !== 'undefined' ? window : globalThis);
