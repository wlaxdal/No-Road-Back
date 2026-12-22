// NO ROAD BACK - the third calling, the casters: their figures on the field and their calling tokens. The static mote,
// frost pixie, sand djinni, hex owl, aurora serpent and eclipse dragon. Same space as js/figures.js: body radius 10,
// facing +x, +y on the right. Their tokens follow: a bottled spark, a snowflake in a ring, an hourglass, a hexed feather,
// a shed scale of the northern lights and an eclipse in a gold setting.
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
  function dots(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, r, col, w, a) { if (a <= 0.01) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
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
  function flake(ctx, x, y, r, rot) {                                  // a six-armed snowflake, as one open path
    for (let i = 0; i < 6; i++) {
      const a = rot + i * PI / 3, c = cos(a), s = sin(a);
      ctx.moveTo(x, y); ctx.lineTo(x + c * r, y + s * r);
      for (const m of [0.45, 0.72]) {
        const bx = x + c * r * m, by = y + s * r * m, b = r * (0.95 - m) * 0.75;
        ctx.moveTo(bx + cos(a + 0.8) * b, by + sin(a + 0.8) * b); ctx.lineTo(bx, by); ctx.lineTo(bx + cos(a - 0.8) * b, by + sin(a - 0.8) * b);
      }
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
  }

  // ================= the static mote =================
  // a ball of yellow static, its fur on end and never twice the same; two round eyes and a mouth that cannot decide
  const MOTE_N = 21;
  function fuzz(ctx, r0, len, q, id, flat) {                          // a ring of zigzag fur, every tuft its own length, as a path
    ctx.beginPath();
    for (let i = 0; i < MOTE_N * 2; i++) {
      const tipd = !(i & 1), j = flat ? 0 : (rnd(q * 0.61 + i * 2.17 + id) - 0.5) * 0.16, a = i * PI / MOTE_N + 0.11 + j;
      const r = tipd ? r0 + len * (flat ? 0.4 : 0.3 + 1.05 * rnd(q * 0.37 + i * 1.73 + id)) * (cos(a) < -0.3 ? 1.15 : 1) : r0 - (flat ? 0 : rnd(i * 3.1 + q) * 0.5);
      const x = cos(a) * r, y = sin(a) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  CUSTOM.staticmote = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.28), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const body = P.cloth, fur = T(k.fur), core = T(k.core), glo = T(k.glow), white = T('#ffffff'), dark = T(k.eye);
    const q = down ? 3 : Math.floor(t * 14 + id * 0.7), charge = Math.max(wind, cast);
    const mood = down ? 0 : sin(t * 0.7 + id * 1.7);                   // pleased above nought, cross below
    const cross = mood < -0.25 || charge > 0.4;
    ctx.translate(hit * 2.6 - wind * 1.3, down ? 0.6 : sin(t * 2.3 + id) * 0.5);
    if (!down) {
      glow(ctx, 0, 0, 9.5 + charge * 4 + hit * 2, glo, 0.16 + charge * 0.16 + hit * 0.12);
      for (let i = 0; i < 3; i++) { const ph = (t * 1.1 + i / 3 + id * 0.21) % 1; glow(ctx, -5.5 - ph * 8, sin(t * 4 + i * 2.1) * 2 * ph + (i - 1) * 1.5, 0.7 * (1 - ph) + 0.25, i & 1 ? white : glo, 0.9 * (1 - ph)); }
    }
    const R = down ? 3.9 : 4.4 + sin(t * 3.1 + id) * 0.15, len = down ? 1.3 : 2.1 + charge * 2 + (cross ? 0.5 : 0) + hit * 0.8;
    // ---- the fur: an outer dark ring of it, then the bright ball inside
    fuzz(ctx, R + 0.3, len, q, id, down); FS(ctx, fur);
    fuzz(ctx, R - 0.2, len * 0.7, q + 5, id, down); ctx.fillStyle = body; ctx.fill();
    ctx.beginPath(); ctx.arc(0.1, 0, R - 0.4, 0, TAU); ctx.fillStyle = body; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-0.3, -0.2, R * 0.62, R * 0.58, 0, 0, TAU); wash(ctx, core, down ? 0.3 : 0.75);
    ctx.beginPath(); ctx.ellipse(0.4, -1.8, 1.4, 0.6, -0.3, 0, TAU); wash(ctx, white, down ? 0.3 : 0.75);
    if (!down) {                                                       // the crackle in its fur
      ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = rnd(q * 0.91 + i * 2.3 + id) * TAU, r0 = R * 0.5, r1 = R + len * 0.4; ctx.moveTo(cos(a) * r0, sin(a) * r0); ctx.lineTo(cos(a + 0.35) * (r0 + r1) / 2, sin(a + 0.35) * (r0 + r1) / 2); ctx.lineTo(cos(a) * r1, sin(a) * r1); }
      faint(ctx, white, 0.45, 0.85);
    }
    // ---- the face: two round eyes and a mouth that grins, then sulks
    if (down) {
      ctx.beginPath(); ctx.moveTo(1.4, -1.9); ctx.lineTo(2.6, -1.3); ctx.moveTo(1.4, 1.9); ctx.lineTo(2.6, 1.3); ink(ctx, dark, 0.5);
      ctx.beginPath(); ctx.moveTo(3.3, -0.8); ctx.quadraticCurveTo(3.6, 0, 3.3, 0.8); ink(ctx, dark, 0.4);
      return;
    }
    const ex = 1.9, ey = 1.55, er = 0.95 + charge * 0.15;
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(ex, -ey, er + 0.25, 0, TAU); ctx.moveTo(ex + er + 0.25, ey); ctx.arc(ex, ey, er + 0.25, 0, TAU); ctx.fill();
    dots(ctx, ex, ey, er, white);
    dots(ctx, ex + 0.35, ey * 0.92, er * 0.55, dark);
    if (cross) { ctx.beginPath(); ctx.moveTo(ex - 1.1, -ey - 1.2); ctx.lineTo(ex + 0.9, -ey - 0.4); ctx.moveTo(ex - 1.1, ey + 1.2); ctx.lineTo(ex + 0.9, ey + 0.4); ink(ctx, dark, 0.55); }
    ctx.beginPath();
    if (cross) { ctx.moveTo(3.4, -1.1); ctx.lineTo(3.9, -0.55); ctx.lineTo(3.4, 0); ctx.lineTo(3.9, 0.55); ctx.lineTo(3.4, 1.1); }
    else ctx.arc(2.2, 0, 1.75, -0.75, 0.75);
    ink(ctx, dark, 0.5);
    // ---- little sparks leaping off it
    const live = charge > 0.2 ? 3 : 2;
    for (let j = 0; j < live; j++) {
      if (rnd(q * 1.7 + j * 4.1 + id) < 0.35) continue;
      const a = rnd(q * 0.53 + j * 2.9 + id) * TAU, r0 = R + 0.6, r1 = R + 3 + charge * 2.4;
      bolt(ctx, cos(a) * r0, sin(a) * r0, cos(a + 0.3) * r1, sin(a + 0.3) * r1, q * 3 + j, white, 0.5, glo);
    }
    // ---- the wind-up: a spark gathered at its front; the strike: a crack of lightning
    if (wind > 0.1 && atk < 0) { glow(ctx, 6.4, 0, 1.6 + wind * 1.8, glo, 0.7 * wind); glow(ctx, 6.4, 0, 0.6 + wind * 0.6, white, 1); }
    if (atk >= 0 && atk < 0.7) {
      const a = 1 - atk / 0.7, x1 = 7 + easeOut(Math.min(1, atk * 2.4)) * 15;
      const A = lib.alpha(); ctx.globalAlpha = A * a;
      bolt(ctx, 4.6, 0, x1, (rnd(q) - 0.5) * 3, q + 11, white, 0.75, glo);
      ctx.globalAlpha = A;
      glow(ctx, x1, 0, 2.4, glo, 0.7 * a);
    }
    // ---- the cast: fur on end, and a bolt that leaps from one foe to the next
    if (cast > 0.05) {
      const A = lib.alpha(); ctx.globalAlpha = A * Math.min(1, cast * 1.6);
      bolt(ctx, R + 1, -1, 13, -6, q + 21, white, 0.7, glo);
      bolt(ctx, 13, -6, 16, 6.5, q + 31, white, 0.6, glo);
      ctx.globalAlpha = A;
      glow(ctx, 13, -6, 2.2, glo, 0.7 * cast); glow(ctx, 16, 6.5, 2.2, glo, 0.7 * cast);
      ring(ctx, 0, 0, R + 3 + (1 - cast) * 6, glo, 0.8, cast * 0.7);
    }
  };

  // ================= the frost pixie =================
  // a small laughing thing with hair like broken icicles, four wings of faceted ice veined with frost-fern, a skirt of
  // frozen petals; she throws a bead of ice, and laughs out a ring of snowflakes
  function iceWingPath(ctx, len, w) {                                 // a long wing of clear ice, its tip cut square
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.42, -w * 1.35, len, -w * 0.3); ctx.lineTo(len * 0.9, w * 0.42); ctx.quadraticCurveTo(len * 0.42, w * 0.95, 0, 0); ctx.closePath();
  }
  const PHEM = [0.7, -1.9, -2.4, -3.5, -3, -1.9, -4.5, -1.7, -3.8, -0.5, -5.2, 0, -3.8, 0.5, -4.5, 1.7, -3, 1.9, -2.4, 3.5, 0.7, 1.9];
  CUSTOM.frostpixie = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, fling = cast > 0 ? Math.min(1, cast * 2.4) : 0;
    const skin = T(k.skin), hair = T(k.hair), tip = T(k.tip), dress = T(k.dress), wingC = T(k.wing), vein = T(k.vein), glo = T(k.glow), white = T('#ffffff'), eye = T(k.eye);
    const bob = down ? 0 : sin(t * 2.8 + id), laugh = down ? 0 : (fling > 0 ? sin(t * 22) * 0.25 * fling : 0);
    ctx.translate(hit * 1.4 - wind * 0.7, 0);
    if (!down) {
      glow(ctx, 0, 0, 9 + bob * 0.5 + cast * 4, glo, 0.12 + cast * 0.12);
      for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + i / 4 + id * 0.17) % 1; const x = -6 - ph * 8, y = sin(t * 2.2 + i * 1.9) * 3 * (0.4 + ph); glow(ctx, x, y, 0.65 * (1 - ph) + 0.25, i & 1 ? white : glo, 0.85 * (1 - ph)); }      // rime shed behind
    }
    // ---- four wings of clear ice, buzzing, veined with frost-fern
    const fl = down ? 0 : sin(t * 30 + id * 2);
    for (const s of [-1, 1]) for (let w = 1; w >= 0; w--) {
      const len = w ? 8 : 10.4, wd = w ? 1.9 : 2.3, a = (w ? 2.3 : 1.72) + (down ? (w ? 0.45 : 0.6) : fl * 0.13 - fling * (w ? 0.2 : 0.35) + wind * 0.18);
      SV(ctx); ctx.translate(-0.2 - w * 1.2, s * 1.1); ctx.scale(1, s); RT(ctx, a);
      if (!down) { ctx.rotate(-fl * 0.28); iceWingPath(ctx, len, wd); wash(ctx, white, 0.12); ctx.rotate(fl * 0.28); }
      iceWingPath(ctx, len, wd); wash(ctx, wingC, down ? 0.35 : 0.42); ctx.strokeStyle = T('#5a8ab0'); ctx.lineWidth = 0.45 * lib.pk(); ctx.stroke(); pen(ctx);
      ctx.beginPath(); ctx.moveTo(0.5, 0); ctx.quadraticCurveTo(len * 0.5, -wd * 0.35, len * 0.94, -wd * 0.05);
      for (const m of [0.3, 0.5, 0.7]) { const bx = len * m, by = -wd * 0.25; ctx.moveTo(bx, by); ctx.lineTo(bx + len * 0.12, -wd * 0.9); ctx.moveTo(bx, by); ctx.lineTo(bx + len * 0.1, wd * 0.4); }
      faint(ctx, T('#6aa0c8'), 0.32, 0.8);
      ctx.beginPath(); ctx.moveTo(len * 0.15, -wd * 0.5); ctx.quadraticCurveTo(len * 0.45, -wd * 1.2, len * 0.95, -wd * 0.32); faint(ctx, vein, 0.55, 0.95);
      RS(ctx);
    }
    // ---- the skirt: a bell of frozen petals, pointed at the hem
    const sk = down ? 0.4 : sin(t * 2.2 + id) * 0.35;
    ctx.beginPath(); ctx.moveTo(PHEM[0], PHEM[1]);
    for (let i = 2; i < PHEM.length; i += 4) { const j = Math.min(i + 2, PHEM.length - 2); ctx.quadraticCurveTo(PHEM[i] - (PHEM[i] < -4 ? abs(sk) * 0.4 : 0), PHEM[i + 1] + (PHEM[i] < -3 ? sk * 0.5 : 0), PHEM[j], PHEM[j + 1] + (PHEM[j] < -3 ? sk * 0.3 : 0)); }
    ctx.closePath(); FS(ctx, dress);
    ctx.beginPath(); ctx.moveTo(-3.6, -1.4); ctx.lineTo(-1.4, -0.6); ctx.moveTo(-4.6, 0 + sk * 0.5); ctx.lineTo(-1.6, 0); ctx.moveTo(-3.6, 1.4); ctx.lineTo(-1.4, 0.6); faint(ctx, white, 0.4, 0.75);
    // ---- arms: by her sides; one drawn back and flung to throw; both thrown wide to laugh out the frost
    for (const s of [-1, 1]) {
      let hx = 2.6 + bob * 0.2, hy = 3.2;
      const thrower = s > 0;
      if (down) { hx = -0.4; hy = 4.2; }
      else {
        if (thrower) { hx = lerp(hx, -0.6, wind) + hit * 5; hy = lerp(hy, 4.4, wind) - hit * 2; }
        hx = lerp(hx, 3.4, fling); hy = lerp(hy, 6.2, fling);
      }
      limb(ctx, 0.9, s * 1.5, hx, s * hy, 0.9, skin); ell(ctx, hx, s * hy, 0.72, 0.72, skin);
    }
    // ---- the body
    ell(ctx, 0.2, 0, 2.1, 1.9, dress);
    ctx.beginPath(); ctx.moveTo(1.5, -1.2); ctx.lineTo(0.6, 0); ctx.lineTo(1.5, 1.2); faint(ctx, white, 0.45, 0.8);
    // ---- the head: pointed ears, a cap of icicle hair swept back, a wide laugh
    SV(ctx); ctx.translate(2.8, 0); RT(ctx, (down ? 0.5 : S.look * 0.8) + laugh);
    for (const s of [-1, 1]) poly(ctx, [1, s * 1.6, -0.2, s * 3.7, -0.3, s * 1.5], skin);
    ell(ctx, 0.3, 0, 2.25, 2.1, skin);
    ctx.beginPath();
    const N = 10, a0 = -1.7, a1 = -(TAU - 1.7);
    for (let i = 0; i <= N; i++) {
      const a = lerp(a0, a1, i / N), back = Math.max(0, -cos(a)), r = i & 1 ? 2.75 + back * 1.3 + (down ? 0 : sin(t * 2 + i) * 0.1) : 2.2;
      const x = 0.3 + cos(a) * r, y = sin(a) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.quadraticCurveTo(0.9, 0, 0.3 + cos(a0) * 2.2, sin(a0) * 2.2); ctx.closePath(); FS(ctx, hair);
    ctx.beginPath(); for (let i = 1; i < N; i += 2) { const a = lerp(a0, a1, i / N), back = Math.max(0, -cos(a)), r = 2.75 + back * 1.3; ctx.moveTo(0.3 + cos(a) * r, sin(a) * r); ctx.lineTo(0.3 + cos(a) * (r - 0.7), sin(a) * (r - 0.7)); } ink(ctx, tip, 0.55);
    ctx.beginPath(); ctx.moveTo(-1.4, 0); ctx.quadraticCurveTo(-0.4, -0.9, 0.6, -1.4); faint(ctx, white, 0.5, 0.9);
    if (down) { ctx.beginPath(); ctx.moveTo(1.5, -0.95); ctx.lineTo(2.2, -0.75); ctx.moveTo(1.5, 0.95); ctx.lineTo(2.2, 0.75); ink(ctx, eye, 0.4); RS(ctx); return; }
    dots(ctx, 1.75, 0.85, 0.5, eye); dots(ctx, 1.6, 0.7, 0.18, white);
    ctx.beginPath(); ctx.ellipse(1.7, -1.55, 0.4, 0.3, 0, 0, TAU); ctx.ellipse(1.7, 1.55, 0.4, 0.3, 0, 0, TAU); wash(ctx, T(k.cheek), 0.75);
    ctx.beginPath(); if (fling > 0.2 || hit > 0.3) ctx.ellipse(2.25, 0, 0.32, 0.5, 0, 0, TAU); else ctx.arc(1.6, 0, 0.85, -0.6, 0.6); ink(ctx, eye, 0.38);
    RS(ctx);
    // ---- the bead of ice: grown in her hand, then thrown
    if (wind > 0.15 && atk < 0) { glow(ctx, -0.6, 4.6, 1.2 + wind, glo, 0.6 * wind); ctx.beginPath(); flake(ctx, -0.6, 4.6, 0.7 + wind * 0.6, t * 3); ink(ctx, white, 0.35); }
    if (atk >= 0 && atk < 0.72) {
      const x = 7 + atk * 17, y = 1.2 - atk * 1.2, a = 1 - atk / 0.72;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2, y + sin(i * 2 + t * 9) * 0.4, 1 - i * 0.2, i & 1 ? white : glo, 0.5 * a);
      glow(ctx, x, y, 2.2, glo, 0.6 * a);
      ctx.beginPath(); flake(ctx, x, y, 1.4, t * 5); faint(ctx, white, 0.45, Math.min(1, a * 2));
    }
    // ---- the frost nova: a ring of snowflakes thrown out all round
    if (cast > 0) {
      const r = 6 + (1 - cast) * 9;
      ring(ctx, 0, 0, r - 1.4, glo, 0.9, cast * 0.6);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5 + t * 0.6; flake(ctx, cos(a) * r, sin(a) * r, 1.4, a); }
      faint(ctx, white, 0.45, Math.min(1, cast * 2));
    }
  };

  // ================= the sand djinni =================
  // a hooded spirit of the dunes: no legs, only a whirling funnel of sand; a veil where its face should be and two hot
  // eyes in it; about its neck a string of glass eyes it has taken. It flings sand, and raises a storm of it round itself.
  const DJ = spine(9);
  CUSTOM.sanddjinni = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, wide = smooth(cast);
    const skin = T(k.skin), skinD = T(k.skinD), sand = P.cloth, sandD = T(k.sandD), sandL = T(k.sand), grain = T(k.grain), gold = P.trim, hood = T(k.hood), veil = T(k.veil), glo = T(k.glow), eye = T(k.eye);
    const pulse = down ? 0 : 0.6 + sin(t * 2.4 + id) * 0.25 + cast * 0.4;
    const sp = t * 5 + id;                                             // how far the funnel has turned
    ctx.translate(hit * 1.4 - wind * 0.8, 0);
    if (!down) glow(ctx, -2, 0, 12 + cast * 4, glo, 0.08 + cast * 0.1);
    // ---- the whirl of sand it rides on: puffs of dust turning, thinning away behind it
    if (down) {
      ctx.beginPath(); ctx.ellipse(-4.6, 0.3, 5.2, 4.2, 0.1, 0, TAU); FS(ctx, sand);
      ctx.beginPath(); ctx.ellipse(-4.2, -0.6, 3.4, 2.2, 0.1, 0, TAU); wash(ctx, sandL, 0.6);
      ctx.beginPath(); for (const r of [2.2, 3.6]) { ctx.moveTo(-4.6 - r, 0.3); ctx.quadraticCurveTo(-4.6, 0.3 - r * 0.9, -4.6 + r, 0.3); } ink(ctx, grain, 0.45);
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 1 + (i % 5) * 0.8; ctx.moveTo(-4.6 + cos(a) * r + 0.3, 0.3 + sin(a) * r * 0.8); ctx.arc(-4.6 + cos(a) * r, 0.3 + sin(a) * r * 0.8, 0.3, 0, TAU); } ctx.fillStyle = grain; ctx.fill();
    } else {
      const n = 9;
      for (let i = 0; i < n; i++) { const s = i / (n - 1); DJ.x[i] = -1.6 - s * 12.5; DJ.y[i] = sin(t * 2.2 + id - s * 3.8) * s * 4.4 + S.walk * s * 1.2; DJ.w[i] = 4.3 * Math.pow(1 - s, 0.8) + 0.6; }
      DJ.n = n;
      const puffs = function (k, dx, dy, col, a) {                    // the puffs, fading out toward the end
        for (let i = n - 1; i >= 0; i--) { const r = DJ.w[i] * k * (1 + sin(sp * 0.7 + i * 1.9) * 0.06), x = DJ.x[i] + dx, y = DJ.y[i] + dy; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); wash(ctx, col, a * Math.min(1, 1.25 - i / (n - 1) * 0.95)); }
      };
      puffs(1.14, 0, 0, sandD, 0.75); puffs(1, 0, 0, sand, 1); puffs(0.6, 0.4, -0.5, sandL, 0.8);
      // the turning of it: arcs of wind round each puff
      ctx.beginPath();
      for (let i = 0; i < n - 1; i++) { const r = DJ.w[i] * 0.82, a = sp * (1.4 - i * 0.08) + i * 1.3; ctx.moveTo(DJ.x[i] + cos(a) * r, DJ.y[i] + sin(a) * r); ctx.arc(DJ.x[i], DJ.y[i], r, a, a + 1.9); }
      ink(ctx, grain, 0.5);
      ctx.beginPath();
      for (let i = 0; i < n - 2; i += 2) { const r = DJ.w[i] * 0.5, a = sp * 1.6 + i * 2.2 + PI; ctx.moveTo(DJ.x[i] + cos(a) * r, DJ.y[i] + sin(a) * r); ctx.arc(DJ.x[i], DJ.y[i], r, a, a + 1.6); }
      faint(ctx, T('#fff6dc'), 0.45, 0.8);
      // grains whirled off it
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const m = (j / 10 + t * 0.35) % 1, i = Math.min(n - 2, Math.floor(m * (n - 1))), a = sp * 1.3 + j * 2.1, w = DJ.w[i] + 1.2 + m * 2.4;
        const x = DJ.x[i] + cos(a) * 0.8, y = DJ.y[i] + sin(a) * w;
        ctx.moveTo(x + 0.32, y); ctx.arc(x, y, 0.32, 0, TAU);
      }
      ctx.fillStyle = grain; ctx.fill();
    }
    // the wrap where the spirit rises out of the sand
    ell(ctx, -2.6, 0, 1.8, 3.9, hood);
    ctx.beginPath(); ctx.moveTo(-3.6, -3); ctx.quadraticCurveTo(-2, 0, -3.6, 3); ink(ctx, gold, 0.5);
    // ---- the arms: long, ringed in gold; one flings the sand
    for (const s of [-1, 1]) {
      let hx = 4.2, hy = 6.2 + sin(t * 1.9 + id + s) * 0.3;
      const thrower = s > 0;
      if (down) { hx = 1.6; hy = 7.6; }
      else {
        if (thrower) { hx = lerp(hx, -1.4, wind) + hit * 6; hy = lerp(hy, 7.4, wind) - hit * 3.6; }
        hx = lerp(hx, 2, wide); hy = lerp(hy, 9.6, wide);
      }
      const ex = (hx + 0) / 2 - 1.2, ey = (hy + 4) / 2 + 0.8;
      limb(ctx, 0, s * 3.8, ex, s * ey, 2, skin); limb(ctx, ex, s * ey, hx, s * hy, 1.7, skin);
      SV(ctx); ctx.translate(lerp(ex, hx, 0.55), s * lerp(ey, hy, 0.55)); RT(ctx, Math.atan2(s * (hy - ey), hx - ex)); ctx.beginPath(); ctx.rect(-0.5, -1.25, 1, 2.5); FS(ctx, gold); RS(ctx);
      // the hand, long-fingered
      const ha = Math.atan2(s * (hy - ey), hx - ex);
      ctx.beginPath(); for (let f = -1; f <= 1; f++) { const a = ha + f * 0.38; ctx.moveTo(hx, s * hy); ctx.lineTo(hx + cos(a) * 2.2, s * hy + sin(a) * 2.2); } inked(ctx, skinD, 0.45);
      ell(ctx, hx, s * hy, 1.15, 1.05, skin);
    }
    // ---- the body: bare shoulders, and the string of taken eyes
    ell(ctx, -0.4, 0, 3.4, 4.8, skin);
    ctx.beginPath(); ctx.arc(-0.2, 0, 3.2, -1.05, 1.05); ink(ctx, gold, 0.5);
    const bead = T(k.bead), beadW = T(k.beadW);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.48, x = -0.2 + cos(a) * 3.2, y = sin(a) * 3.2, br = i ? 0.62 : 0.8;
      ell(ctx, x, y, br, br, bead);
      ctx.fillStyle = beadW; ctx.beginPath(); ctx.arc(x, y, br * 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x + 0.1, y, br * 0.3, 0, TAU); ctx.fill();
    }
    // ---- the head: a hood drawn to a point behind, a veil across the face, two eyes burning in the slit
    SV(ctx); ctx.translate(2.4, 0); RT(ctx, down ? 0.45 : S.look * 0.6);
    poly(ctx, [0.4, -2.5, -4.4, -0.6 + (down ? 0 : sin(t * 1.6 + id) * 0.4), -4.4, 0.6 + (down ? 0 : sin(t * 1.6 + id) * 0.4), 0.4, 2.5], hood);
    ell(ctx, 0, 0, 2.9, 2.7, hood);
    ctx.beginPath(); ctx.ellipse(1.1, 0, 1.75, 2.15, 0, -1.6, 1.6); ctx.closePath(); FS(ctx, veil);
    ctx.beginPath(); ctx.moveTo(-1.6, -2.2); ctx.quadraticCurveTo(-0.4, 0, -1.6, 2.2); ink(ctx, gold, 0.5);
    ell(ctx, -1.2, 0, 0.6, 0.6, T(k.bead));
    if (down) { ctx.beginPath(); ctx.moveTo(1.6, -1); ctx.lineTo(2.4, -0.8); ctx.moveTo(1.6, 1); ctx.lineTo(2.4, 0.8); ink(ctx, OUT, 0.4); RS(ctx); return; }
    eyes(ctx, 1.9, 0.85, 0.42, eye, pulse + wind * 0.6);
    RS(ctx);
    // ---- a fist of sand gathered, then flung in a spray
    if (wind > 0.15 && atk < 0) { ctx.beginPath(); for (let j = 0; j < 6; j++) { const a = t * 9 + j * TAU / 6, r = 1.2 + wind * 0.8, x = -1.4 + cos(a) * r, y = 7.4 + sin(a) * r; ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, TAU); } ctx.fillStyle = grain; ctx.fill(); glow(ctx, -1.4, 7.4, 1.6, glo, 0.4 * wind); }
    if (atk >= 0 && atk < 0.75) {
      const a = 1 - atk / 0.75, d = 4 + atk * 18;
      ctx.beginPath();
      for (let j = 0; j < 12; j++) { const sp2 = (rnd(j * 1.7 + id) - 0.5) * 0.5, dd = d * (0.6 + rnd(j * 3.1) * 0.5), x = 6 + cos(sp2 - 0.12) * dd, y = 2 + sin(sp2 - 0.12) * dd; ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); }
      wash(ctx, sandL, a); glow(ctx, 6 + d, 2 - d * 0.12, 2.4, glo, 0.4 * a);
    }
    // ---- the sandstorm: a whirl of sand thrown out round it
    if (cast > 0) {
      for (let j = 0; j < 3; j++) {
        const r = 8 + j * 2.6 + (1 - cast) * 4, a0 = t * (2.2 - j * 0.4) + j * 2.1;
        ctx.beginPath(); ctx.arc(0, 0, r, a0, a0 + 2.2); faint(ctx, sandL, 1.4 - j * 0.3, cast * 0.75);
        ctx.beginPath(); ctx.arc(0, 0, r, a0 + PI, a0 + PI + 1.8); faint(ctx, grain, 0.9, cast * 0.6);
      }
      ctx.beginPath(); for (let j = 0; j < 14; j++) { const a = t * 2.4 + j * TAU / 14, r = 9 + rnd(j * 2.3) * 6 + (1 - cast) * 3, x = cos(a) * r, y = sin(a) * r; ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); } wash(ctx, grain, cast);
    }
  };

  // ================= the hex owl =================
  // a great horned owl in the colours of a bruise: ear tufts like horns, a dark face disc with two cold green eyes,
  // a glowing hex-mark on each wing. It turns its head too far, and looks at you.
  const OWING = { span: 15.5, x0: 0.6, back: 2.6, ch: 7.6, bow: 2.6, n: 7 };
  function hexMark(ctx, x, y, r, rot, col, w, a) {                   // a ring, a triangle in it, a tick on each point
    if (a <= 0.01) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    for (let i = 0; i < 3; i++) { const q = rot + i * TAU / 3, px = x + cos(q) * r, py = y + sin(q) * r; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
    for (let i = 0; i < 3; i++) { const q = rot + i * TAU / 3 + PI / 3; ctx.moveTo(x + cos(q) * r, y + sin(q) * r); ctx.lineTo(x + cos(q) * r * 1.35, y + sin(q) * r * 1.35); }
    faint(ctx, col, w, a);
  }
  CUSTOM.hexowl = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, high = smooth(cast);
    const plum = P.cloth, plumD = T(k.dark), bar = T(k.bar), pale = T(k.pale), face = T(k.face), rim = T(k.rim), rune = T(k.rune), glo = T(k.glow), beak = T(k.beak), white = T('#ffffff');
    const fl = down ? -0.2 : sin(t * 3.8 + id * 1.3) * (1 - high * 0.85);
    const f = down ? 0.94 : 0.86 + 0.14 * fl - wind * 0.08 + hit * 0.04 + high * 0.12, sw = down ? 2.2 : (1 - fl) * 1.2 + wind * 2.2 - hit * 1.5 - high * 5.2;
    const pulse = down ? 0 : 0.55 + sin(t * 2 + id) * 0.25 + cast * 0.5 + wind * 0.3;
    ctx.translate(hit * 1.8 - wind * 0.9, 0);
    if (!down) {
      glow(ctx, 0, 0, 13 + cast * 4, glo, 0.08 + cast * 0.12);
      for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3 + id * 0.11) % 1; glow(ctx, -7 - ph * 10, sin(i * 2.6 + id) * (2 + ph * 6), 1.8 + ph * 2.2, plumD, (1 - ph) * 0.3); }
    }
    // ---- the hex circle under it as it casts
    if (cast > 0.02) {
      const r = 13 + (1 - cast) * 4, rot = t * 0.9;
      glow(ctx, 0, 0, r, glo, 0.1 * cast);
      ring(ctx, 0, 0, r, rune, 1.1, cast * 0.85);
      ring(ctx, 0, 0, r - 1.5, rune, 0.5, cast * 0.6);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = rot + i * TAU / 6, px = cos(q) * (r - 1.5), py = sin(q) * (r - 1.5); if (i % 2 === 0) { if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } } ctx.closePath();
      ctx.moveTo(cos(rot + PI / 3) * (r - 1.5), sin(rot + PI / 3) * (r - 1.5)); ctx.lineTo(cos(rot + PI) * (r - 1.5), sin(rot + PI) * (r - 1.5)); ctx.lineTo(cos(rot + 5 * PI / 3) * (r - 1.5), sin(rot + 5 * PI / 3) * (r - 1.5)); ctx.closePath();
      faint(ctx, rune, 0.7, cast * 0.7);
      for (let i = 0; i < 6; i++) { const q = rot + i * TAU / 6 + PI / 6; hexMark(ctx, cos(q) * (r + 0.2), sin(q) * (r + 0.2), 1, -rot * 2 + i, rune, 0.45, cast * 0.9); }
    }
    // ---- the tail: a short fan, barred
    const sway = down ? 0.25 : sin(t * 1.2 + id) * 0.05;
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.25 + sway; leaf(ctx, -3.4, i * 0.5, -3.4 + cos(a) * (8 - abs(i) * 0.7), sin(a) * (8 - abs(i) * 0.7), 1.35, 0); } FS(ctx, plum);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.25 + sway; for (const m of [0.55, 0.8]) { const r = (8 - abs(i) * 0.7) * m, x = -3.4 + cos(a) * r, y = sin(a) * r; ctx.moveTo(x - sin(a) * 0.9, y + cos(a) * 0.9); ctx.lineTo(x + sin(a) * 0.9, y - cos(a) * 0.9); } } ink(ctx, bar, 0.6);
    // ---- talons: tucked under, thrown forward on the strike
    for (const s of [-1, 1]) {
      const fx = lerp(-3, 6.5, hit), fy = s * 2.4;
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx, fy); ctx.quadraticCurveTo(fx + 1.3, fy + i * 1.1, fx + 2.1, fy + i * 1.2 + s * 0.4); } inked(ctx, T(k.claw), 0.6);
      ell(ctx, fx, fy, 1.1, 1, pale);
    }
    // ---- the wings, each marked with a hex that wakes when it casts
    for (const s of [-1, 1]) {
      plumeWing(ctx, s, OWING, f, sw, plum, bar, pale, plumD, plumD);
      const sp = OWING.span * f, mx = OWING.x0 - 1.8 - sw * 0.5, my = s * sp * 0.6;
      if (!down) glow(ctx, mx, my, 2.6 + pulse, glo, 0.25 * pulse);
      hexMark(ctx, mx, my, 1.55, -s * (t * 0.6 + id), down ? bar : rune, 0.55, down ? 0.5 : 0.5 + pulse * 0.5);
    }
    // ---- the body: barred breast in chevrons
    ell(ctx, -0.8, 0, 5.4, 4.4, plum);
    ctx.beginPath(); for (const x of [-4, -2, 0]) for (const y of [-1.8, 0, 1.8]) { const xx = x + (y ? 0 : 1); ctx.moveTo(xx - 0.8, y - 0.8); ctx.lineTo(xx, y); ctx.lineTo(xx - 0.8, y + 0.8); } ink(ctx, bar, 0.5);
    // ---- the head: turned too far; horns of feather, a dark disc of a face, two cold eyes
    SV(ctx); ctx.translate(3.8, 0); RT(ctx, down ? 0.6 : S.look * 1.8 + (cast > 0 ? sin(t * 1.4) * 0.15 : 0));
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, 0.4, s * 2.2, -2.8 - wind * 0.6, s * (5.8 + cast * 0.6), 1.25, s * 0.3); FS(ctx, plumD); ctx.beginPath(); ctx.moveTo(-0.2, s * 2.6); ctx.lineTo(-2.4, s * 5.2); faint(ctx, pale, 0.45, 0.85); }
    ell(ctx, 0, 0, 3.9, 4.1, plum);
    ctx.beginPath(); ctx.moveTo(-2.4, -1.6); ctx.lineTo(-1.4, -0.9); ctx.moveTo(-2.4, 1.6); ctx.lineTo(-1.4, 0.9); ctx.moveTo(-2.8, 0); ctx.lineTo(-1.6, 0); ink(ctx, bar, 0.5);
    for (const s of [-1, 1]) ell(ctx, 1.5, s * 1.55, 1.95, 1.8, face);
    ctx.beginPath(); ctx.arc(1.3, -1.55, 2.15, -2.1, 1.2); ctx.moveTo(1.3 + cos(-1.2) * 2.15, 1.55 + sin(-1.2) * 2.15); ctx.arc(1.3, 1.55, 2.15, -1.2, 2.1); ink(ctx, rim, 0.5);
    if (!down) {
      eyes(ctx, 1.9, 1.55, 0.95, T(k.eye), pulse);
      ctx.fillStyle = T('#120a18'); ctx.beginPath(); ctx.ellipse(2.1, -1.55, 0.3, 0.7, 0, 0, TAU); ctx.ellipse(2.1, 1.55, 0.3, 0.7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(1.7, -1.95, 0.18, 0, TAU); ctx.arc(1.7, 1.15, 0.18, 0, TAU); ctx.fill();
    } else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.2, s * 1.55); ctx.lineTo(2.6, s * 1.55); } ink(ctx, T('#120a18'), 0.45); }
    poly(ctx, [2.9, -0.6, 4.6, 0, 2.9, 0.6], beak);
    RS(ctx);
    if (down) return;
    // ---- the hex: a mark gathered before its face, then cast
    const grow = Math.max(wind, cast * 0.6);
    if (atk < 0 && grow > 0.08) { glow(ctx, 9.2, 0, 1.8 + grow * 2, glo, 0.55 * grow); hexMark(ctx, 9.2, 0, 0.8 + grow * 1.1, t * 4, white, 0.4, grow); }
    if (atk >= 0 && atk < 0.75) {
      const x = 9 + atk * 20, a = 1 - atk / 0.75;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2.2, sin(i * 2.2 + t * 7) * 0.6, 1.2 - i * 0.2, i & 1 ? rune : glo, 0.55 * a);
      glow(ctx, x, 0, 2.8, glo, 0.6 * a);
      hexMark(ctx, x, 0, 1.4, t * 6, white, 0.45, Math.min(1, a * 2));
    }
  };

  // ================= the aurora serpent =================
  // a long serpent of light, green to teal to violet, its flanks fringed with the curtains of the northern lights; a
  // slender horned head with two long feelers. Its ribbon of light runs out ahead of it along a line.
  const AU = spine(14), AUC = ['#7ae0c0', '#5ad0e0', '#9a7ae8', '#f08ac8'];
  CUSTOM.auroraserpent = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, cs = smooth(cast);
    const green = P.cloth, teal = T(k.teal), violet = T(k.violet), pink = T(k.pink), belly = T(k.belly), glo = T(k.glow), white = T('#ffffff'), horn = T(k.horn);
    const cols = [green, T(AUC[1]), violet, pink];
    const n = 14, ph = t * 2.4 + id, amp = down ? 0 : (1 - cs * 0.6) * (1 - hit * 0.5);
    ctx.translate(hit * 1.4 - wind * 1.2, 0);
    // ---- the spine: a slow wave down it; gathered back on the wind-up, straightened as it strikes and casts
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      AU.x[i] = 6.4 - s * 25 + hit * 2.6 * (1 - s) * (1 - s) - wind * 2.4 * (1 - s) * (1 - s);
      AU.y[i] = down ? sin(s * 5.2 + id) * (1.4 + s * 5) * 0.9 : sin(ph - s * 4.6) * (0.6 + s * 4.2) * amp + wind * sin(s * 6) * 1.6 * (1 - s);
      AU.w[i] = (s < 0.12 ? 1.7 + s * 6 : 2.42 * Math.pow(1 - (s - 0.12) / 0.88, 0.75)) + 0.3;
    }
    AU.n = n;
    // ---- the curtains of light on its flanks: sheets that ripple, green at the hem, violet and rose above, fine rays in them
    if (!down) {
      glow(ctx, -4, 0, 15 + cast * 4, glo, 0.07 + cast * 0.1);
      for (const sd of [-1, 1]) {
        for (let layer = 0; layer < 2; layer++) {
          const kL = layer ? 0.55 : 1;
          ctx.beginPath();
          for (let i = 1; i < n - 1; i++) { dirAt(AU, i); const w = AU.w[i] * 0.8; const x = AU.x[i] - FY * sd * w, y = AU.y[i] + FX * sd * w; if (i > 1) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          for (let i = n - 2; i >= 1; i--) {
            dirAt(AU, i);
            const s = i / (n - 1), w = AU.w[i], L = (2.4 + 2.2 * (0.5 + 0.5 * sin(t * 2.2 - i * 0.7 + sd * 1.7 + id))) * (1 - s * 0.5) * (1 + cs * 0.6) * kL;
            ctx.lineTo(AU.x[i] - FY * sd * (w + L) - FX * 0.8, AU.y[i] + FX * sd * (w + L) - FY * 0.8);
          }
          ctx.closePath(); wash(ctx, layer ? (sd > 0 ? pink : violet) : green, (layer ? 0.26 : 0.22) + cs * 0.15);
        }
        ctx.beginPath();
        for (let i = 1; i < n - 1; i++) {
          dirAt(AU, i);
          const s = i / (n - 1), w = AU.w[i], L = (2.4 + 2.2 * (0.5 + 0.5 * sin(t * 2.2 - i * 0.7 + sd * 1.7 + id))) * (1 - s * 0.5) * (1 + cs * 0.6);
          for (const m of [0, 0.5]) { const ii = Math.min(n - 2, i + m), x = lerp(AU.x[i], AU.x[Math.min(n - 2, i + 1)], m), y = lerp(AU.y[i], AU.y[Math.min(n - 2, i + 1)], m); if (ii !== i + m) continue; ctx.moveTo(x - FY * sd * w, y + FX * sd * w); ctx.lineTo(x - FY * sd * (w + L * 0.9) - FX * 0.7, y + FX * sd * (w + L * 0.9) - FY * 0.7); }
        }
        faint(ctx, white, 0.3, 0.16 + cs * 0.2);
        ctx.beginPath();
        for (let i = 1; i < n - 1; i++) { dirAt(AU, i); const s = i / (n - 1), w = AU.w[i], L = (2.4 + 2.2 * (0.5 + 0.5 * sin(t * 2.2 - i * 0.7 + sd * 1.7 + id))) * (1 - s * 0.5) * (1 + cs * 0.6), x = AU.x[i] - FY * sd * (w + L) - FX * 0.8, y = AU.y[i] + FX * sd * (w + L) - FY * 0.8; if (i > 1) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        faint(ctx, glo, 1.2, 0.2 + cs * 0.2); faint(ctx, green, 0.4, 0.4 + cs * 0.3);
      }
    }
    // ---- the streaming end of it: two long ribbons of light
    { const e = n - 1; dirAt(AU, e); const x = AU.x[e], y = AU.y[e];
      for (const sd of [-1, 1]) {
        const w1 = down ? 0.5 : sin(t * 3 + id + sd) * 2.2, ex = x - FX * 7, ey = y - FY * 7 + sd * 2 + w1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - FX * 3.5 + sd * 0.4, y - FY * 3.5 - w1, ex, ey);
        faint(ctx, sd > 0 ? violet : green, 1.3, down ? 0.35 : 0.6); faint(ctx, white, 0.35, down ? 0.2 : 0.6);
      } }
    // ---- the body, banded through its colours
    ribbon(ctx, AU, teal);
    ribbon(ctx, AU, green, true, 0.7);
    ctx.save(); ribbon(ctx, AU, green, true, 0.98); ctx.clip();
    for (let i = 2; i < n - 1; i += 1) {
      dirAt(AU, i); const c = cols[(i + 1) % 4], w = AU.w[i] * 1.3;
      ctx.beginPath(); ctx.moveTo(AU.x[i] - FY * w, AU.y[i] + FX * w); ctx.lineTo(AU.x[i] + FY * w, AU.y[i] - FX * w);
      faint(ctx, c, 1.5, down ? 0.3 : 0.55);
    }
    ctx.restore();
    ribbon(ctx, AU, belly, true, 0.28);
    // a line of stars along the spine
    if (!down) { ctx.beginPath(); for (let i = 2; i < n - 1; i += 2) { const x = AU.x[i], y = AU.y[i], tw = 0.25 + 0.2 * sin(t * 5 + i * 1.3); ctx.moveTo(x + tw, y); ctx.arc(x, y, tw, 0, TAU); } ctx.fillStyle = white; ctx.fill(); }
    // ---- the head: slender, two swept horns, two long feelers trailing
    dirAt(AU, 0);
    const ha = Math.atan2(FY, FX) + (down ? 0.5 : S.look * 0.5);
    SV(ctx); ctx.translate(AU.x[0] + FX * 0.6, AU.y[0] + FY * 0.6); RT(ctx, ha);
    for (const s of [-1, 1]) {                                        // the feelers
      const w1 = down ? s * 1 : sin(t * 2.2 + id + s * 1.3) * 1.6;
      ctx.beginPath(); ctx.moveTo(3.4, s * 0.8); ctx.bezierCurveTo(4.6, s * 3.6, -2, s * 3.4 + w1, -7.4, s * 4.6 + w1 * 1.6);
      if (!down) faint(ctx, glo, 1.3, 0.35); ink(ctx, T(k.fin), 0.45);
    }
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.2, s * 1); ctx.quadraticCurveTo(-1.8, s * 2.6, -4.2, s * 2.4); ctx.quadraticCurveTo(-1.8, s * 1.6, -0.6, s * 0.4); ctx.closePath(); FS(ctx, horn); }
    const jaw = Math.max(wind * 0.6, hit, cs * 0.7);
    poly(ctx, [-1.5, -1.7, 1.2, -1.9, 4.2, -0.85 - jaw * 0.35, 5.2, 0, 4.2, 0.85 + jaw * 0.35, 1.2, 1.9, -1.5, 1.7], green);
    ctx.fillStyle = belly; ctx.beginPath(); ctx.moveTo(-0.6, -0.8); ctx.lineTo(2.2, -0.8); ctx.lineTo(4.4, 0); ctx.lineTo(2.2, 0.8); ctx.lineTo(-0.6, 0.8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(3.2, 0); faint(ctx, violet, 0.5, 0.8);
    if (!down) {
      eyes(ctx, 1.6, 1.25, 0.48, T(k.eye), 0.8 + cast + wind * 0.5);
      if (jaw > 0.1) { glow(ctx, 6, 0, 1.4 + jaw * 2, glo, 0.6 * jaw); glow(ctx, 6, 0, 0.6 + jaw * 0.6, white, 0.9); }
    } else shut(ctx, 1.6, 1.25, 0.5);
    RS(ctx);
    if (down) return;
    // ---- the strike: a bolt of light; the cast: a ribbon of it laid out along a line ahead
    const hx = AU.x[0] + cos(ha) * 6, hy = AU.y[0] + sin(ha) * 6;
    if (atk >= 0 && atk < 0.72) {
      const a = 1 - atk / 0.72, x = hx + atk * 18;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2.2, hy + sin(i * 2.1 + t * 8) * 0.5, 1.2 - i * 0.2, cols[i], 0.6 * a);
      glow(ctx, x, hy, 2.6, glo, 0.65 * a); glow(ctx, x, hy, 1, white, a);
    }
    if (cast > 0.03) {
      const len = 26 * Math.min(1, cast * 1.8);
      for (let j = 0; j < 4; j++) {
        ctx.beginPath(); ctx.moveTo(hx, hy);
        for (let i = 1; i <= 8; i++) { const q = i / 8; ctx.lineTo(hx + q * len, hy + sin(q * 7 - t * 6 + j * 1.6) * (0.8 + q * 1.8)); }
        faint(ctx, cols[j], 1.6 - j * 0.2, cast * 0.7);
      }
      ctx.beginPath(); ctx.moveTo(hx, hy); for (let i = 1; i <= 8; i++) { const q = i / 8; ctx.lineTo(hx + q * len, hy + sin(q * 7 - t * 6 + 0.8) * (0.4 + q)); } faint(ctx, white, 0.5, cast);
    }
  };

  // ================= the eclipse dragon =================
  // a great dragon the colour of a night with no moon: the trailing edges of its wings burn with a thin corona, and on
  // its back between the shoulders sits a black sun in a ring of fire. Its tail ends in a crescent blade.
  const ED = spine(11);
  function nightWing(ctx, s, f, sw, bone, memb, rimC, hot, a, flare) {
    const wx = 6.6 - sw * 0.5, wy = s * 10 * f;
    const P = [3.6 - sw * 1.7, s * 25 * f, -4.6 - sw * 1.3, s * 22.4 * f, -10.4 - sw, s * 16.6 * f, -13, s * 9.8 * f, -10.4, s * 3.4];
    ctx.beginPath(); ctx.moveTo(2.8, s * 2.4); ctx.lineTo(wx, wy); ctx.lineTo(P[0], P[1]);
    for (let i = 2; i < P.length; i += 2) { const mx = (P[i - 2] + P[i]) / 2, my = (P[i - 1] + P[i + 1]) / 2; ctx.quadraticCurveTo(lerp(mx, wx, 0.3), lerp(my, wy, 0.3), P[i], P[i + 1]); }
    ctx.quadraticCurveTo(-6.6, s * 3, -4.6, s * 2); ctx.closePath();
    ctx.fillStyle = memb; ctx.fill(); ctx.strokeStyle = lib.inkOf(memb); ctx.lineWidth = 0.6 * lib.pk(); ctx.stroke(); pen(ctx);
    ctx.beginPath(); ctx.moveTo(3.2, s * 3.4); ctx.quadraticCurveTo(wx - 1.6, wy * 0.6, P[2] + 3, P[3] * 0.62); ctx.quadraticCurveTo(-8, s * 6, -4, s * 3); ctx.closePath(); wash(ctx, bone, 0.35);
    // the corona: the trailing edge, burning
    ctx.beginPath(); ctx.moveTo(P[0], P[1]);
    for (let i = 2; i < P.length; i += 2) { const mx = (P[i - 2] + P[i]) / 2, my = (P[i - 1] + P[i + 1]) / 2; ctx.quadraticCurveTo(lerp(mx, wx, 0.3), lerp(my, wy, 0.3), P[i], P[i + 1]); }
    if (a > 0) { faint(ctx, rimC, 2.4 + flare * 2, (0.3 + flare * 0.4) * a); faint(ctx, hot, 0.55 + flare * 0.3, (0.6 + flare * 0.4) * a); }
    else faint(ctx, rimC, 0.5, 0.4);
    // the fingers, and the arm
    ctx.beginPath(); for (let i = 2; i < P.length - 2; i += 2) { ctx.moveTo(wx, wy); ctx.lineTo(P[i], P[i + 1]); } ink(ctx, bone, 0.7);
    limb(ctx, 2.8, s * 2.4, wx, wy, 2, bone); limb(ctx, wx, wy, P[0], P[1], 1.3, bone);
    poly(ctx, [wx + 0.4, wy - s * 0.5, wx + 3, wy + s * 1.2, wx + 0.6, wy + s * 1], T_HORN);
  }
  let T_HORN = '#c8b8a0';
  CUSTOM.eclipsedragon = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, snapF = jab(atk, 0.25), cast = down ? 0 : S.cast, cs = smooth(cast), pull = Math.max(S.wind, cast * 0.5) * (1 - snapF);
    const hide = P.cloth, scale = T(k.scale), belly = T(k.belly), bone = T(k.bone), memb = T(k.memb), horn = T(k.horn), corona = T(k.corona), ringC = T(k.ring), voidC = T(k.void), glo = T(k.glow), white = T('#ffffff');
    T_HORN = horn;
    const fl = down ? -0.3 : sin(t * 3 + id * 1.3) * (1 - cs * 0.8);
    const f = down ? 0.86 : 0.86 + 0.14 * fl - pull * 0.06 + snapF * 0.04 + cs * 0.14, sw = down ? 3 : (1 - fl) * 1.3 + pull * 1.8 - snapF * 1.4 - cs * 3;
    const pulse = down ? 0 : 0.6 + sin(t * 1.8 + id) * 0.25 + cast * 0.5 + pull * 0.3;
    ctx.translate(snapF * 1.4 - pull * 0.9, 0);
    // ---- the day going out: a dark halo spread under it as it casts
    if (cast > 0.02) {
      ctx.beginPath(); ctx.arc(0, 0, 22 + (1 - cast) * 6, 0, TAU); wash(ctx, voidC, 0.28 * cast);
      ctx.beginPath(); ctx.arc(0, 0, 22 + (1 - cast) * 6, 0, TAU); faint(ctx, ringC, 1.2, 0.6 * cast);
    }
    if (!down) glow(ctx, 0, 0, 16 + cast * 5, glo, 0.06 + cast * 0.08);
    // ---- the tail, its crescent blade
    const n = 11, ph = t * 2 + id;
    for (let i = 0; i < n; i++) { const s = i / (n - 1); ED.x[i] = -5.6 - s * 22; ED.y[i] = down ? sin(s * 3.4 + id) * s * 5 : sin(ph - s * 3.2) * s * 3.2; ED.w[i] = 3.1 * Math.pow(1 - s, 0.85) + 0.4; }
    ED.n = n;
    ribbon(ctx, ED, hide); ribbon(ctx, ED, scale, true, 0.45);
    ctx.beginPath(); for (let i = 1; i < n - 1; i++) { dirAt(ED, i); const x = ED.x[i], y = ED.y[i], h = 1.6 - i * 0.12; ctx.moveTo(x + FX * 0.8, y + FY * 0.8); ctx.lineTo(x - FY * 0.5, y + FX * 0.5); ctx.lineTo(x - FX * h, y - FY * h); ctx.lineTo(x + FY * 0.5, y - FX * 0.5); ctx.closePath(); } FS(ctx, horn);
    dirAt(ED, n - 1);
    { const x = ED.x[n - 1] - FX * 2.9, y = ED.y[n - 1] - FY * 2.9, a = Math.atan2(-FY, -FX);
      crescent(ctx, x, y, 3.4, a); FS(ctx, horn);
      if (!down) { crescent(ctx, x, y, 3.4, a); faint(ctx, corona, 0.6, 0.4 + pulse * 0.4); } }
    // ---- hind legs, tucked
    for (const s of [-1, 1]) {
      limb(ctx, -3.6, s * 3, -6.6, s * 5.8, 2.3, hide);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-6.6, s * 5.8); ctx.lineTo(-8.8, s * (6.2 + i * 1.1)); } inked(ctx, horn, 0.55);
    }
    // ---- the wings
    for (const s of [-1, 1]) nightWing(ctx, s, f, sw, bone, memb, ringC, corona, down ? 0 : 1, cs + pull * 0.3);
    // ---- the body: dark plates, a paler throat
    poly(ctx, [7, 0, 5, -4, 0, -5, -5.4, -4.2, -8.2, -1.6, -8.2, 1.6, -5.4, 4.2, 0, 5, 5, 4], hide);
    ctx.beginPath(); for (const x of [3.4, 0.8, -1.8, -4.4]) { ctx.moveTo(x + 0.9, -3.8); ctx.quadraticCurveTo(x - 0.6, -2.2, x + 0.2, -0.9); ctx.moveTo(x + 0.9, 3.8); ctx.quadraticCurveTo(x - 0.6, 2.2, x + 0.2, 0.9); } ink(ctx, scale, 0.6);
    // ---- the black sun on its back
    { const r = 2.6 + cs * 0.8 + pull * 0.3, sx = -1.4;
      if (!down) {
        glow(ctx, sx, 0, r * 2.2 + pulse, glo, 0.3 + pulse * 0.25);
        ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.3, r1 = r + 1 + (i & 1 ? 0.6 : 1.4) * (1 + cs) + sin(t * 4 + i) * 0.3; ctx.moveTo(sx + cos(a) * (r + 0.3), sin(a) * (r + 0.3)); ctx.lineTo(sx + cos(a) * r1, sin(a) * r1); }
        faint(ctx, corona, 0.6, 0.6 + pulse * 0.3);
      }
      ctx.beginPath(); ctx.arc(sx, 0, r + 0.55, 0, TAU); ctx.fillStyle = down ? scale : ringC; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); ctx.stroke();
      ctx.beginPath(); ctx.arc(sx, 0, r, 0, TAU); ctx.fillStyle = voidC; ctx.fill();
      if (!down) { ctx.beginPath(); ctx.arc(sx, 0, r + 0.2, -2.4, -1.4); faint(ctx, white, 0.7, 0.9); glow(ctx, sx + cos(-1.9) * (r + 0.3), sin(-1.9) * (r + 0.3), 0.9, white, 0.9); }
    }
    // spines down the back
    ctx.beginPath(); for (const x of [4.4, -4.8, -6.8]) { ctx.moveTo(x + 1.3, 0); ctx.lineTo(x - 0.2, -0.75); ctx.lineTo(x - 2, 0); ctx.lineTo(x - 0.2, 0.75); ctx.closePath(); } FS(ctx, horn);
    // ---- forelegs, clawed, held under the chest
    for (const s of [-1, 1]) {
      const fx = 6.4 + snapF * 2, fy = s * 4.6;
      limb(ctx, 3.6, s * 3.4, fx, fy, 2, hide);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx, fy); ctx.lineTo(fx + 1.8, fy + i * 0.9); } inked(ctx, horn, 0.5);
    }
    // ---- the neck: drawn back, then thrown out
    const hx = 13.4 - pull * 4.6 + snapF * 3.8, hy = -pull * 1.2, ncx = 9.6 - pull * 0.6, ncy = pull * 3.8;
    tube(ctx, 5.6, 0, ncx, ncy, hx - 0.8, hy, 3.4, hide);
    ctx.beginPath(); for (const m of [0.3, 0.55, 0.8]) { const x = qx(5.6, ncx, hx - 0.8, m), y = qx(0, ncy, hy, m); ctx.moveTo(x + 1, y); ctx.lineTo(x - 0.2, y - 0.7); ctx.lineTo(x - 1.6, y); ctx.lineTo(x - 0.2, y + 0.7); ctx.closePath(); } FS(ctx, horn);
    // ---- the head: a crown of swept horns, a long jaw, two gold eyes
    SV(ctx); ctx.translate(hx, hy); RT(ctx, (down ? 0.55 : S.look * 0.5) - pull * 0.3);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(-0.2, s * 1.6); ctx.quadraticCurveTo(-3.4, s * 4.4, -7.4, s * 3.6); ctx.quadraticCurveTo(-3.6, s * 3, -1.4, s * 0.8); ctx.closePath(); FS(ctx, horn);
      ctx.beginPath(); ctx.moveTo(-0.8, s * 2.2); ctx.quadraticCurveTo(-2.4, s * 4.4, -4.6, s * 5.4); ctx.quadraticCurveTo(-2.8, s * 3.6, -1.8, s * 1.6); ctx.closePath(); FS(ctx, horn);
    }
    const jaw = Math.max(pull * 0.7, snapF);
    if (jaw > 0.05) { poly(ctx, [1.4, -1.4, 6.6, -0.9 - jaw * 1.4, 6.9, -0.2 - jaw * 0.9, 1.8, -0.4], belly); poly(ctx, [1.4, 1.4, 6.6, 0.9 + jaw * 1.4, 6.9, 0.2 + jaw * 0.9, 1.8, 0.4], belly); if (!down) glow(ctx, 5.4, 0, 1.6 + jaw * 2.2, glo, 0.5 * jaw); }
    poly(ctx, [-2, -2.3, 1.6, -2.5, 5.4, -1.3, 7, -0.5, 7, 0.5, 5.4, 1.3, 1.6, 2.5, -2, 2.3], hide);
    ctx.fillStyle = scale; ctx.beginPath(); ctx.moveTo(-1, -1.1); ctx.lineTo(2.4, -1.2); ctx.lineTo(5.8, 0); ctx.lineTo(2.4, 1.2); ctx.lineTo(-1, 1.1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-0.6, 0); ctx.lineTo(4.4, 0); faint(ctx, horn, 0.45, 0.7);
    dots(ctx, 6.3, 0.5, 0.24, voidC);
    if (!down) {
      eyes(ctx, 2.1, 1.65, 0.55, T(k.eye), pulse);
      ctx.fillStyle = voidC; ctx.beginPath(); ctx.ellipse(2.2, -1.65, 0.16, 0.45, 0, 0, TAU); ctx.ellipse(2.2, 1.65, 0.16, 0.45, 0, 0, TAU); ctx.fill();
    } else shut(ctx, 2.1, 1.65, 0.6);
    RS(ctx);
    if (down) return;
    // ---- the strike: a ball of black fire in a gold ring, spat from the jaws
    const mx = hx + 7, my = hy;
    if (atk >= 0 && atk < 0.72) {
      const a = 1 - atk / 0.72, x = mx + atk * 20;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2.6, my + sin(i * 2 + t * 8) * 0.6, 1.5 - i * 0.25, ringC, 0.5 * a);
      glow(ctx, x, my, 3.4, glo, 0.55 * a);
      ctx.beginPath(); ctx.arc(x, my, 1.9, 0, TAU); wash(ctx, voidC, Math.min(1, a * 2));
      ctx.beginPath(); ctx.arc(x, my, 2.1, 0, TAU); faint(ctx, corona, 0.6, Math.min(1, a * 2));
    }
    // ---- the cast: wings flung wide and the black sun rising over it, its corona flaring
    if (cast > 0.05) {
      const r = 4 + cs * 3, y0 = 0, x0 = -1.4;
      ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 - t * 0.5, r1 = r + 3 + (i & 1 ? 1 : 3) * cs; ctx.moveTo(x0 + cos(a) * (r + 0.6), y0 + sin(a) * (r + 0.6)); ctx.lineTo(x0 + cos(a) * r1, y0 + sin(a) * r1); }
      faint(ctx, corona, 0.8, cast * 0.8);
      ring(ctx, x0, y0, r + 0.4, ringC, 1.1, cast * 0.9);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    staticmote: { custom: 'staticmote', fit: 0.98, cloth: '#e8f070', trim: '#fffbd0', fur: '#d8cc3a', core: '#fffbe0', glow: '#f4f080', eye: '#2a2410' },
    frostpixie: { custom: 'frostpixie', fit: 0.98, cloth: '#bfe8ff', trim: '#ffffff', skin: '#e2f4ff', hair: '#dff2ff', tip: '#6ab4e8', dress: '#a8daf6', wing: '#cdeeff', vein: '#ffffff', glow: '#bfeaff', eye: '#2f5f96', cheek: '#9ccff4' },
    sanddjinni: { custom: 'sanddjinni', fit: 0.9, sandD: '#a8804a', cloth: '#d8b070', trim: '#e8c050', skin: '#b8865a', skinD: '#7a5432', sand: '#f0d8a0', grain: '#9a7442', hood: '#7a3a2a', veil: '#2e2224', bead: '#2f6ad0', beadW: '#f2f4ff', glow: '#ffd890', eye: '#ffe89a' },
    hexowl: { custom: 'hexowl', fit: 0.88, cloth: '#6a4a8a', trim: '#c8a0ff', dark: '#3c2a54', bar: '#4a3268', pale: '#a68ac6', face: '#2c1e3c', rim: '#b898e0', rune: '#d6a8ff', glow: '#a060f0', eye: '#b8ff6a', beak: '#e0d2a0', claw: '#2a2030' },
    auroraserpent: { custom: 'auroraserpent', fit: 0.74, cloth: '#7ae0c0', trim: '#e8fff8', teal: '#2e9aa0', violet: '#9a7ae8', pink: '#f08ac8', belly: '#dcfff2', horn: '#e8f8f0', fin: '#c8fff0', glow: '#8affd0', eye: '#ffffff' },
    eclipsedragon: { custom: 'eclipsedragon', fit: 0.7, cloth: '#2a1a3a', trim: '#ffd870', scale: '#45305c', belly: '#5a4468', bone: '#4e3a66', memb: '#1c1226', horn: '#c8b8a0', corona: '#fff0b0', ring: '#ffb84a', void: '#050308', glow: '#ffc860', eye: '#ffcc40' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) (function () {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, poly2, circ, oval, rr, line, glow2, star, lin, rad, at, clip, trace, bez, rib;
    function use() {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; poly2 = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow2 = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip; trace = A.trace; bez = A.bez; rib = A.ribbon;
      X = L.ctx();
    }
    function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }
    function zig(x0, y0, x1, y1, seed, n) {                            // the points of a jagged spark
      const o = [x0, y0], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for (let i = 1; i < n; i++) { const j = (rnd(seed + i * 1.37) - 0.5) * len * 0.5; o.push(x0 + dx * i / n + nx * j, y0 + dy * i / n + ny * j); }
      o.push(x1, y1); return o;
    }

    // the Static Mote's bottle: a round flask, corked and bound in copper wire, the mote inside it crackling at the glass
    def('c_staticmote', function () {
      glow2(32, 38, 26, 'rgba(240,240,100,0.5)');
      at(32, 35, -0.22, function () {
        const flask = function () { X.moveTo(-5, -13); X.lineTo(-5, -8); X.bezierCurveTo(-16, -5, -17, 15, 0, 16.5); X.bezierCurveTo(17, 15, 16, -5, 5, -8); X.lineTo(5, -13); X.closePath(); };
        path(flask, lin(-14, 0, 14, 0, ['rgba(210,235,240,0.6)', 'rgba(130,160,150,0.4)', 'rgba(70,90,80,0.55)']), null);
        clip(flask, function () {
          glow2(0, 4, 19, 'rgba(255,250,160,1)');
          // the mote: a fuzzy ball of yellow static
          const fz = []; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i & 1 ? 5.6 : 8.4 + rnd(i * 2.1) * 1.6; fz.push(Math.cos(a) * r, 5 + Math.sin(a) * r); }
          poly2(fz, '#f0ec58', INK, 1.4);
          circ(0, 5, 5, rad(0, 5, 5.4, ['#fffde0', '#f4f070', '#d8c830'], -1.5, 3), null);
          oval(-2, 4, 1.3, 1.6, '#fff', INK, 1); oval(2, 4, 1.3, 1.6, '#fff', INK, 1);
          circ(-1.7, 4.4, 0.7, INK, null); circ(2.3, 4.4, 0.7, INK, null);
          path(function () { X.arc(0, 6, 2.2, 0.35 * Math.PI, 0.65 * Math.PI); }, null, INK, 1.1);
          // sparks leaping from it to the glass
          [[7, 1, 13, -4, 3], [-6, 9, -13, 7, 7], [3, 12, 7, 15, 11], [-5, -1, -9, -6, 13]].forEach(function (b) { const p = zig(b[0], b[1], b[2], b[3], b[4], 3); line(p, 'rgba(255,250,140,0.7)', 3); line(p, '#ffffff', 1.1); });
        });
        path(flask, null, INK, 2.3);
        path(function () { X.moveTo(-9.5, -2); X.bezierCurveTo(-13.5, 2, -13.5, 9, -9.5, 12.5); }, null, 'rgba(255,255,255,0.7)', 1.8);
        // the cork, and the copper wire wound round the neck, its loose end sparking
        rr(-6.4, -20, 12.8, 8, 2.2, lin(-6, -20, 6, -12, ['#e0b880', '#a87a48', '#6a4a28']), INK, 1.8);
        [[-2.6, -18.6], [2, -16.4], [-1, -14.2]].forEach(function (p) { circ(p[0], p[1], 0.7, 'rgba(70,40,20,0.6)', null); });
        [-11.6, -9.4, -7.4].forEach(function (y) { line([-6.4, y + 1, 6.4, y - 1], INK, 3.2); line([-6, y + 0.9, 6, y - 0.9], '#d88a4a', 1.6); });
        const wire = [6.2, -8.6, 10, -11, 9, -15, 12.5, -17.5]; line(wire, INK, 3); line(wire, '#e8a060', 1.4);
      });
      star(50, 12, 2.6, '#fffbd0'); star(13, 52, 2, '#fffbd0');
    });

    // the Frost Pixie's charm: a snowflake caught in a silver ring, hung from a bow of pale blue ribbon
    def('c_frostpixie', function () {
      glow2(32, 37, 25, 'rgba(170,230,255,0.5)');
      // the ribbon: two loops and two tails
      [-1, 1].forEach(function (s) {
        path(function () { X.moveTo(32, 15); X.bezierCurveTo(32 + s * 6, 5, 32 + s * 14, 8, 32 + s * 11, 14); X.bezierCurveTo(32 + s * 9, 17, 32 + s * 4, 16, 32, 15); X.closePath(); }, lin(32, 6, 32 + s * 12, 16, ['#d8f0ff', '#8cc8f0', '#4a88c0']), INK, 1.6);
        path(function () { X.moveTo(32, 15.5); X.quadraticCurveTo(32 + s * 3, 20, 32 + s * 5, 23); X.lineTo(32 + s * 7.4, 21.6); X.quadraticCurveTo(32 + s * 4, 18.5, 32.6, 15); X.closePath(); }, '#7ab8e4', INK, 1.3);
      });
      circ(32, 15.2, 2.3, '#a8dcff', INK, 1.4);
      // the silver ring
      circ(32, 38, 16.5, null, INK, 6);
      circ(32, 38, 16.5, null, lin(16, 22, 48, 54, ['#ffffff', '#b8c4d4', '#6a788a', '#d8e2ee']), 3.4);
      path(function () { X.arc(32, 38, 16.5, 3.6, 4.6); }, null, 'rgba(255,255,255,0.85)', 1.1);
      // the flake: six arms with branches, inked dark then cut in ice
      const flakePts = [];
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r = 13;
        flakePts.push([32, 38, 32 + c * r, 38 + s * r]);
        [0.45, 0.72].forEach(function (m) { const bx = 32 + c * r * m, by = 38 + s * r * m, b = r * (0.98 - m) * 0.7; flakePts.push([bx + Math.cos(a + 0.85) * b, by + Math.sin(a + 0.85) * b, bx, by, bx + Math.cos(a - 0.85) * b, by + Math.sin(a - 0.85) * b]); });
      }
      flakePts.forEach(function (p) { line(p, INK, 4.4); });
      flakePts.forEach(function (p) { line(p, '#bfe8ff', 2.4); });
      flakePts.forEach(function (p) { line(p, '#ffffff', 0.9); });
      poly2((function () { const o = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; o.push(32 + Math.cos(a) * 3.6, 38 + Math.sin(a) * 3.6); } return o; })(), rad(32, 38, 4, ['#ffffff', '#a8dcff', '#4a90c8'], 31, 37), INK, 1.4);
      line([32, 21.5, 32, 17.4], INK, 3); line([32, 21.5, 32, 17.4], '#c8d4e0', 1.3);
      star(51, 22, 2.4, '#ffffff'); star(13, 50, 2, '#e8f8ff'); star(50, 55, 1.6, '#e8f8ff');
    });

    // the Sand Djinni's hourglass: brass and old glass, gold sand half run through, a glass eye bead tied to it on a cord
    def('c_sanddjinni', function () {
      glow2(32, 36, 25, 'rgba(255,210,130,0.42)');
      at(31, 33, -0.16, function () {
        const brass = function (y0, y1) { return lin(-14, y0, 14, y1, ['#fff0b0', '#e0b04a', '#8a5a14']); };
        // the posts behind
        [-11.5, 11.5].forEach(function (x) { rr(x - 1.5, -20, 3, 40, 1.4, brass(-20, 20), INK, 1.5); });
        const glass = function () { X.moveTo(-9, -19); X.bezierCurveTo(-10, -8, -2, -4, -1.2, 0); X.bezierCurveTo(-2, 4, -10, 8, -9, 19); X.lineTo(9, 19); X.bezierCurveTo(10, 8, 2, 4, 1.2, 0); X.bezierCurveTo(2, -4, 10, -8, 9, -19); X.closePath(); };
        path(glass, 'rgba(190,220,230,0.28)', null);
        clip(glass, function () {
          // the sand: what is left above, the thread of it, the heap below
          path(function () { X.moveTo(-9, -8); X.quadraticCurveTo(0, -5, 9, -8); X.lineTo(9, 2); X.lineTo(-9, 2); X.closePath(); }, lin(0, -8, 0, 0, ['#f8dc90', '#d8a848']), null);
          path(function () { X.moveTo(-10, 19.5); X.lineTo(-10, 15); X.quadraticCurveTo(-3, 6, 0, 5.5); X.quadraticCurveTo(3, 6, 10, 15); X.lineTo(10, 19.5); X.closePath(); }, lin(0, 6, 0, 19, ['#f8dc90', '#e0b050', '#a87a30']), null);
          line([0, -1, 0, 6], '#f0c860', 1.2);
          path(function () { X.moveTo(-7.5, -17); X.bezierCurveTo(-8, -9, -3, -5, -2.4, -2); }, null, 'rgba(255,255,255,0.65)', 1.4);
          path(function () { X.moveTo(-7.5, 17); X.bezierCurveTo(-8, 12, -5, 9, -3.4, 7.4); }, null, 'rgba(255,255,255,0.5)', 1.2);
        });
        path(glass, null, INK, 2);
        // the brass ends
        [-1, 1].forEach(function (s) { const y = s * 21; rr(-15, y - 3, 30, 6, 2, brass(y - 3, y + 3), INK, 1.9); line([-13, y - 1.4, 13, y - 1.4], 'rgba(255,250,210,0.7)', 1); });
        // the cord, and the eye bead hanging from it
        const cord = [13, -21, 16.5, -14, 17.5, -5, 17, 2];
        line(cord, INK, 2.8); line(cord, '#b84a30', 1.3);
        circ(17, 6.5, 5.2, rad(17, 6.5, 5.4, ['#7ab4ff', '#2a62c8', '#112a70'], 15.4, 5), INK, 1.6);
        circ(17, 6.5, 3.2, '#f4f6ff', null); circ(17, 6.5, 2.1, '#6ab8f0', null); circ(17, 6.5, 1.15, '#101018', null);
        circ(15.8, 5.2, 0.7, '#ffffff', null);
      });
      // a little sand spilled
      [[12, 55, 1], [16, 57, 0.8], [47, 56, 0.9], [51, 54, 0.7]].forEach(function (g) { circ(g[0], g[1], g[2], '#e8c070', null); });
      star(50, 11, 2.3, '#fff2c0');
    });

    // the Hex Owl's feather: long, the colour of a bruise and barred, a hex-mark glowing on it, its quill bound in red thread
    // with a bone bead hung from it
    def('c_hexowl', function () {
      glow2(32, 32, 26, 'rgba(170,100,255,0.4)');
      at(32, 32, 0.6, function () {
        const vane = function () { X.moveTo(0, 17); X.bezierCurveTo(-12, 12, -13, -10, 1.5, -28); X.bezierCurveTo(11, -14, 12.5, 8, 0, 17); X.closePath(); };
        path(vane, lin(-10, 0, 10, 0, ['#9a7abc', '#6a4a8a', '#3a2656']), null);
        clip(vane, function () {
          // the owl's barring: pale bands across, and the splits between the barbs
          for (let i = 0; i < 5; i++) { const y = 11 - i * 7.6; path(function () { X.moveTo(-13, y + 4); X.quadraticCurveTo(0, y - 2, 13, y + 4); X.lineTo(13, y + 6.4); X.quadraticCurveTo(0, y + 0.4, -13, y + 6.4); X.closePath(); }, 'rgba(220,200,255,0.32)', null); }
          [[-1, 6, -9, 2], [1, -2, 9, -7], [-1, -12, -7, -17], [1, 10, 8, 7]].forEach(function (b) { line(b, '#2a1a3e', 1.2); });
          path(function () { X.moveTo(-8, 8); X.bezierCurveTo(-11, -4, -8, -16, 0, -25); }, null, 'rgba(255,255,255,0.35)', 1.4);
        });
        path(vane, null, INK, 2.1);
        line([0, 26, 0.4, 14, 1, -2, 1.4, -24], INK, 3); line([0, 26, 0.4, 14, 1, -2, 1.4, -24], '#efe4cc', 1.4);
        // the hex-mark: a ring, a triangle in it
        glow2(0.8, -4, 11, 'rgba(210,140,255,0.95)');
        const hm = function (col, w) {
          path(function () { X.arc(0.8, -4, 5.4, 0, Math.PI * 2); }, null, col, w);
          poly2([0.8, -9.4, 5.48, -1.3, -3.88, -1.3], null, col, w);
          [Math.PI / 6, Math.PI * 5 / 6, -Math.PI / 2].forEach(function (a) { line([0.8 + Math.cos(a + Math.PI) * 5.4, -4 + Math.sin(a + Math.PI) * 5.4, 0.8 + Math.cos(a + Math.PI) * 7.8, -4 + Math.sin(a + Math.PI) * 7.8], col, w); });
        };
        hm('rgba(50,16,80,0.95)', 3); hm('#e4c0ff', 1.4); hm('#ffffff', 0.5);
        // the red thread about the quill, and a bone bead hung from it
        [19.5, 22].forEach(function (y) { line([-2.6, y + 0.6, 2.6, y - 0.6], INK, 2.8); line([-2.4, y + 0.6, 2.4, y - 0.6], '#c83a3a', 1.4); });
        const th = [2.4, 21, 6.5, 24, 7.5, 27.5]; line(th, INK, 2.2); line(th, '#c83a3a', 1);
        oval(7.6, 30.5, 2.4, 3, lin(5, 28, 10, 34, ['#fffaf0', '#d8ccb0', '#8a7a5a']), INK, 1.4);
      });
      star(51, 13, 2.2, '#f0d8ff'); star(13, 50, 1.8, '#f0d8ff');
    });

    // the Aurora Serpent's scale: a shed scale the size of a palm, its face running green to violet like the northern
    // lights, set in a silver cap to hang by
    def('c_auroraserpent', function () {
      glow2(32, 36, 26, 'rgba(120,255,210,0.45)');
      at(32, 35, -0.18, function () {
        const sc = function () { X.moveTo(0, -18); X.bezierCurveTo(13, -18, 17, -4, 14, 4); X.bezierCurveTo(11, 12, 5, 18, 0, 22); X.bezierCurveTo(-5, 18, -11, 12, -14, 4); X.bezierCurveTo(-17, -4, -13, -18, 0, -18); X.closePath(); };
        path(sc, lin(-12, -16, 12, 20, ['#c8fff0', '#7ae0c0', '#3ab8c8', '#8a6ae0', '#f08ac8']), null);
        clip(sc, function () {
          // curtains of light hanging in it
          for (let i = 0; i < 9; i++) {
            const x = -14 + i * 3.6, c = ['rgba(150,255,210,0.6)', 'rgba(255,255,255,0.45)', 'rgba(180,140,255,0.5)'][i % 3];
            path(function () { X.moveTo(x, -20); X.bezierCurveTo(x + 3, -6, x - 3, 6, x + 1.5, 24); }, null, c, 1.6 + (i % 2));
          }
          // the growth ridges of the scale
          [10, 16].forEach(function (r) { path(function () { X.arc(0, 26, r + 12, -2.2, -0.94); }, null, 'rgba(20,40,60,0.3)', 1.2); });
          path(function () { X.moveTo(-10, -10); X.bezierCurveTo(-13, -2, -11, 6, -7, 11); }, null, 'rgba(255,255,255,0.7)', 2);
        });
        path(sc, null, INK, 2.3);
        // the silver cap and its ring
        path(function () { X.moveTo(-8, -15.5); X.quadraticCurveTo(0, -21.5, 8, -15.5); X.lineTo(6.5, -12); X.quadraticCurveTo(0, -15.5, -6.5, -12); X.closePath(); }, lin(-8, -18, 8, -12, ['#ffffff', '#a8b4c4', '#5a6678']), INK, 1.6);
        circ(0, -22, 3.4, null, INK, 3.4); circ(0, -22, 3.4, null, '#d8e2ee', 1.6);
      });
      [[50, 13, 2.4], [14, 18, 1.8], [50, 52, 1.8]].forEach(function (s) { star(s[0], s[1], s[2], '#e8fff8'); });
    });

    // the Eclipse Dragon's seal: a black disc in a ring of gold, the corona flaring all round it, one bead of light at its rim
    def('c_eclipsedragon', function () {
      glow2(32, 33, 28, 'rgba(255,190,80,0.55)');
      const cx = 32, cy = 33;
      // the corona: long and short flares
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8 + 0.1, r0 = 14, r1 = i & 1 ? 20 : 25.5, w = i & 1 ? 0.12 : 0.1;
        const tip = [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], b0 = [cx + Math.cos(a - w * 1.6) * r0, cy + Math.sin(a - w * 1.6) * r0], b1 = [cx + Math.cos(a + w * 1.6) * r0, cy + Math.sin(a + w * 1.6) * r0], m = (r0 + r1) / 2, bend = 0.12;
        path(function () { X.moveTo(b0[0], b0[1]); X.quadraticCurveTo(cx + Math.cos(a - bend) * m, cy + Math.sin(a - bend) * m, tip[0], tip[1]); X.quadraticCurveTo(cx + Math.cos(a + bend * 0.2) * m, cy + Math.sin(a + bend * 0.2) * m, b1[0], b1[1]); X.closePath(); }, i & 1 ? 'rgba(255,170,60,0.9)' : 'rgba(255,240,180,0.95)', 'rgba(120,50,10,0.7)', 0.8);
      }
      // the gold ring, set with small claws
      circ(cx, cy, 16, lin(cx - 16, cy - 16, cx + 16, cy + 16, ['#fff2b4', '#f0bc44', '#a8700e', '#e8b040']), INK, 2.2);
      [0.25, 0.75, 1.25, 1.75].forEach(function (k) { const a = k * Math.PI; poly2([cx + Math.cos(a - 0.16) * 15, cy + Math.sin(a - 0.16) * 15, cx + Math.cos(a) * 10.6, cy + Math.sin(a) * 10.6, cx + Math.cos(a + 0.16) * 15, cy + Math.sin(a + 0.16) * 15], '#c8b8a0', INK, 1.1); });
      // the black sun itself
      circ(cx, cy, 11.6, rad(cx, cy, 12, ['#1a1024', '#0a0610', '#000000'], cx - 3, cy - 3), INK, 1.8);
      path(function () { X.arc(cx, cy, 10.4, 3.5, 4.6); }, null, 'rgba(160,120,220,0.5)', 1.2);
      // the diamond ring: one bead of light breaking at the edge
      glow2(cx + 8.5, cy - 8.5, 8, 'rgba(255,255,240,1)');
      star(cx + 8.5, cy - 8.5, 4.4, '#ffffff');
      star(51, 52, 1.8, '#fff0c0'); star(12, 14, 1.8, '#fff0c0');
    });

    const MINE = {
      staticmote: { k: 'c_staticmote' }, frostpixie: { k: 'c_frostpixie' }, sanddjinni: { k: 'c_sanddjinni' },
      hexowl: { k: 'c_hexowl' }, auroraserpent: { k: 'c_auroraserpent' }, eclipsedragon: { k: 'c_eclipsedragon' },
    };
    for (const id in MINE) TOKENS[id] = MINE[id];
  })();
})(typeof window !== 'undefined' ? window : globalThis);
