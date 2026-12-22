// NO ROAD BACK - the third calling, the beasts: their figures on the field and their calling tokens. The marsh otter,
// the laughing hyena, the blight leopard, the gryphon, the thunder bison and the sun wolf.
// Drawn the way js/figures.js draws: a body radius of 10, facing +x, +y the figure's right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const F = G.Fig, L = F.lib, CUSTOM = F.CUSTOM, KITS = F.KITS;
  const TAU = L.TAU, OUT = L.OUT, PI = Math.PI, lerp = L.lerp, clamp01 = L.clamp01, easeOut = L.easeOut, smooth = L.smooth;
  const ell = L.ell, limb = L.limb, poly = L.poly, glow = L.glow, FS = L.FS, SV = L.SV, RS = L.RS, RT = L.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- shared brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = L.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                  // stroke the open path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = L.inkOf(col); ctx.lineWidth = w + 1.2 * L.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = L.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function tint(ctx, col, a) { const A = L.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }   // fill the open path, see-through
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }                // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  // a closed, rounded outline through a ring of points
  function loop(ctx, p) {
    const n = p.length; ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath();
  }
  // the same from one half (nose to tail along the left side), mirrored
  const LP = [];
  function sym(ctx, h) {
    LP.length = 0; const n = h.length;
    for (let i = 0; i < n; i += 2) LP.push(h[i], h[i + 1]);
    for (let i = n - 2; i >= 0; i -= 2) if (h[i + 1] !== 0) LP.push(h[i], -h[i + 1]);
    loop(ctx, LP);
  }
  // round dots from a list of x, y, r: one path, one fill (my: mirrored to the other side as well)
  function dots(ctx, a, col, my) {
    ctx.beginPath();
    for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2], 0, TAU); if (my) { ctx.moveTo(a[i] + a[i + 2], -a[i + 1]); ctx.arc(a[i], -a[i + 1], a[i + 2], 0, TAU); } }
    ctx.fillStyle = col; ctx.fill();
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a feather, a flame or a petal from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: shag, manes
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
  // a tapering body along a spine (point 0 at the front)
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const EX = new Float64Array(64), EY = new Float64Array(64);
  let FX = 1, FY = 0;
  function dirAt(q, i) {
    const a = i > 0 ? i - 1 : 0, b = i < q.n - 1 ? i + 1 : q.n - 1;
    const dx = q.x[a] - q.x[b], dy = q.y[a] - q.y[b], d = Math.sqrt(dx * dx + dy * dy) || 1; FX = dx / d; FY = dy / d;
  }
  function ribbon(ctx, q, fill, noStroke, wk) {
    const n = q.n, m = wk || 1, e = n - 1;
    for (let i = 0; i < n; i++) { dirAt(q, i); const w = q.w[i] * m; EX[i] = q.x[i] - FY * w; EY[i] = q.y[i] + FX * w; EX[n + i] = q.x[i] + FY * w; EY[n + i] = q.y[i] - FX * w; }
    ctx.beginPath(); ctx.moveTo(EX[0], EY[0]);
    for (let i = 1; i < e; i++) ctx.quadraticCurveTo(EX[i], EY[i], (EX[i] + EX[i + 1]) / 2, (EY[i] + EY[i + 1]) / 2);
    ctx.lineTo(EX[e], EY[e]);
    dirAt(q, e); ctx.quadraticCurveTo(q.x[e] - FX * q.w[e] * m * 2, q.y[e] - FY * q.w[e] * m * 2, EX[n + e], EY[n + e]);
    for (let i = e - 1; i > 0; i--) ctx.quadraticCurveTo(EX[n + i], EY[n + i], (EX[n + i] + EX[n + i - 1]) / 2, (EY[n + i] + EY[n + i - 1]) / 2);
    ctx.lineTo(EX[n], EY[n]);
    dirAt(q, 0); ctx.quadraticCurveTo(q.x[0] + FX * q.w[0] * m * 2, q.y[0] + FY * q.w[0] * m * 2, EX[0], EY[0]);
    ctx.closePath(); if (noStroke) { ctx.fillStyle = fill; ctx.fill(); } else FS(ctx, fill);
  }
  function bands(ctx, q, from, to, step, col, lw, wk) {
    ctx.beginPath();
    for (let i = from; i <= to; i += step) { dirAt(q, i); const w = q.w[i] * (wk || 0.85); ctx.moveTo(q.x[i] - FY * w, q.y[i] + FX * w); ctx.lineTo(q.x[i] + FY * w, q.y[i] - FX * w); }
    ink(ctx, col, lw);
  }
  // the stride: GAMP is 0 standing, up to 1 on the move
  let GAMP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); }
  // a pair of eyes at (x, +-y): an iris, a dark pupil, a point of light; shut when down
  function eyes(ctx, S, x, y, r, col, lit, slit) {
    if (S.down) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ink(ctx, OUT, 0.5); return; }
    const c = S.T(col);
    if (lit > 0) { glow(ctx, x, -y, r * 2 + lit, c, 0.3 + lit * 0.12); glow(ctx, x, y, r * 2 + lit, c, 0.3 + lit * 0.12); }
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x, -y, r + 0.22, 0, TAU); ctx.moveTo(x + r + 0.22, y); ctx.arc(x, y, r + 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#16100c'; ctx.beginPath();
    if (slit) { ctx.ellipse(x + r * 0.15, -y, r * 0.3, r * 0.8, 0, 0, TAU); ctx.ellipse(x + r * 0.15, y, r * 0.3, r * 0.8, 0, 0, TAU); }
    else { ctx.arc(x + r * 0.2, -y, r * 0.52, 0, TAU); ctx.moveTo(x + r * 0.72, y); ctx.arc(x + r * 0.2, y, r * 0.52, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.1, -y - r * 0.35, r * 0.3, 0, TAU); ctx.arc(x + r * 0.1, y - r * 0.35, r * 0.3, 0, TAU); ctx.fill();
  }
  // burning eyes for the great ones: a halo and a bright point
  function fireEyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  // the pale flash of a bite or a cut
  function snap(ctx, x, y, r, k) {
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath(); tint(ctx, '#ffffff', 0.6 * k);
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  // claw marks raked across the air in front
  function rakes(ctx, x, y, r, k, col, n) {
    if (k <= 0.05) return;
    for (let i = 0; i < (n || 3); i++) { const o = (i - ((n || 3) - 1) / 2) * 1.5; ctx.beginPath(); ctx.arc(x - r + o * 0.3, y + o, r, -0.75, 0.75); faint(ctx, col, 0.9 - abs(o) * 0.12, k); }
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

  // ================= the marsh otter =================
  const OB = spine(10), OT = spine(9), OTW = [2.2, 2.3, 2.1, 1.85, 1.55, 1.2, 0.9, 0.6, 0.3];
  CUSTOM.marshotter = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const bite = jab(S.atk, 0.28), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, dive = cast > 0 ? sin(cast * PI) : 0;
    const run = down ? 0 : Math.min(1, GAMP), beat = t * 11 + id * 1.7, hump = run * (0.5 + 0.5 * sin(beat)), lk = down ? 0 : S.look;
    const pale = T(k.belly), wet = T(k.sheen), water = T(k.water), paw = T(k.paw), side = id & 1 ? 1 : -1;
    const n = 9;
    // a long supple tube of a body; it humps as it lopes, and on the dive bite it curls through a roll
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      OB.x[i] = (5.4 - s * 11.4) * (1 - hump * 0.13 - wind * 0.08) + bite * 3.6 * (1 - s * 0.7) - wind * 1.6 * (1 - s);
      OB.y[i] = lk * 1.4 * (1 - s) * (1 - s) + (down ? sin(s * 2.6 + id) * 2.2 : sin(t * 1.9 + id - s * 2.4) * 0.4 * (1 - run)) + side * dive * 3.4 * sin(s * PI);
      OB.w[i] = 1.9 + 1.25 * sin(PI * Math.min(1, s * 1.02 + 0.1)) * (1 + hump * 0.18);
    }
    OB.n = n;
    // the tail: thick at the root, a flat rudder tapering to a point
    for (let i = 0; i < 9; i++) {
      const s = i / 8;
      OT.x[i] = OB.x[n - 1] - 0.2 - s * (10 - hump * 1.2); OT.y[i] = OB.y[n - 1] * (1 - s) + (down ? sin(s * 2 + id) * 2.6 * s : sin(t * (run ? 9 : 2.2) + id - s * 1.8) * (run ? 0.9 : 1.4) * s) - side * dive * 3 * s * s;
      OT.w[i] = OTW[i];
    }
    OT.n = 9;
    ctx.translate(1.6, 0);
    // the water it rose from
    if (dive > 0.05) {
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(-1, 0, 7 + j * 3 + (1 - cast) * 4, 5 + j * 2.4 + (1 - cast) * 3, 0, 0, TAU); faint(ctx, j ? water : T('#ffffff'), 1 - j * 0.25, dive * (0.75 - j * 0.2)); }
    }
    ribbon(ctx, OT, P.cloth);
    ctx.beginPath(); ctx.moveTo(OT.x[1], OT.y[1]); for (let i = 2; i < 8; i++) ctx.lineTo(OT.x[i], OT.y[i]); faint(ctx, P.clothD, 1.1, 0.6);
    // short legs on webbed feet, paddling
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, i = hind ? 7 : 2; dirAt(OB, i);
      const st = down ? 0 : (hind ? -1 : 1) * S.walk * s * 2.2 + (hind ? -0.8 : 0.8) + (hind ? -bite : bite) * 1.4 - (hind ? -wind : wind) * 0.6;
      const o = down ? OB.w[i] + 1.6 : OB.w[i] + 0.9, bx = OB.x[i] - FY * s * 1.4, by = OB.y[i] + FX * s * 1.4, px = OB.x[i] - FY * s * o + FX * st, py = OB.y[i] + FX * s * o + FY * st;
      limb(ctx, bx, by, px, py, 1.4, P.clothD);
      SV(ctx); ctx.translate(px, py); RT(ctx, Math.atan2(FY, FX) + s * (hind ? -0.5 : 0.3));
      ctx.beginPath(); ctx.moveTo(-0.5, 0); ctx.lineTo(1.2, -1.25); ctx.quadraticCurveTo(1.5, 0, 1.2, 1.25); ctx.closePath(); FS(ctx, paw);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1.25, -0.8); ctx.moveTo(0, 0); ctx.lineTo(1.4, 0); ctx.moveTo(0, 0); ctx.lineTo(1.25, 0.8); ink(ctx, P.clothD, 0.3);
      RS(ctx);
    }
    // the coat: dark and sleek over, a cream bib under the chin, wet shine streaked along the back
    ribbon(ctx, OB, P.cloth);
    ribbon(ctx, OB, P.clothD, true, 0.45);
    ctx.beginPath(); dirAt(OB, 1); ctx.ellipse(OB.x[1] + FX * 0.6, OB.y[1] + FY * 0.6, 2.1, 1.9, Math.atan2(FY, FX), 0, TAU); tint(ctx, pale, 0.85);
    ctx.beginPath(); dirAt(OB, 2); ctx.moveTo(OB.x[2] - FY * OB.w[2] * 0.6, OB.y[2] + FX * OB.w[2] * 0.6); for (let i = 3; i < n - 1; i++) { dirAt(OB, i); ctx.lineTo(OB.x[i] - FY * OB.w[i] * 0.6, OB.y[i] + FX * OB.w[i] * 0.6); } faint(ctx, wet, 0.7, 0.45);
    ctx.beginPath(); dirAt(OB, 3); ctx.moveTo(OB.x[3] + FY * OB.w[3] * 0.5, OB.y[3] - FX * OB.w[3] * 0.5); dirAt(OB, 5); ctx.lineTo(OB.x[5] + FY * OB.w[5] * 0.5, OB.y[5] - FX * OB.w[5] * 0.5); faint(ctx, wet, 0.4, 0.35);
    // the head: broad and flat, small round ears, a pale muzzle bristling with whiskers
    dirAt(OB, 0);
    SV(ctx); ctx.translate(OB.x[0] + FX * 0.8, OB.y[0] + FY * 0.8); RT(ctx, Math.atan2(FY, FX) + lk * 0.5);
    for (const s of [-1, 1]) { ell(ctx, -1.1, s * 2.5, 0.85, 0.75, P.cloth); dots(ctx, [-1, s * 2.45, 0.35], P.clothD); }
    sym(ctx, [5, 0, 4.4, -1.55, 2.6, -2.55, 0, -2.7, -1.9, -2.1, -2.3, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(3.3, 0, 1.9, 1.75, 0, 0, TAU); tint(ctx, pale, 0.9);
    ctx.beginPath(); ctx.ellipse(-0.6, 0, 2, 1, 0, 0, TAU); tint(ctx, P.clothD, 0.5);
    dots(ctx, [4.85, 0, 0.62], T('#1c1412'));
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { ctx.moveTo(4.1 - i * 0.5, s * (1 + i * 0.3)); ctx.lineTo(5.2 - i * 1.2, s * (2.3 + i * 0.7)); } faint(ctx, T('#ffffff'), 0.16, 0.5);
    eyes(ctx, S, 1.7, 1.35, 0.5, k.eye, wind * 0.6);
    if (bite > 0.3) dots(ctx, [4.4, 0.75, 0.32], T('#ffffff'), true);
    snap(ctx, 5, 0, 2.4, bite);
    RS(ctx);
    if (down) return;
    // drops shaken off as it moves, and the spray of the dive
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.9 + i / 3 + id * 0.13) % 1, j = 2 + i * 2; dirAt(OB, j);
      const s = i & 1 ? 1 : -1, x = OB.x[j] - FY * s * (OB.w[j] + ph * 2.2), y = OB.y[j] + FX * s * (OB.w[j] + ph * 2.2);
      ctx.beginPath(); ctx.arc(x, y, 0.42 * (1 - ph * 0.5), 0, TAU); tint(ctx, water, (1 - ph) * 0.9);
    }
    if (dive > 0.1) { ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + id, r0 = 6 + (1 - cast) * 3; ctx.moveTo(cos(a) * r0, sin(a) * r0 * 0.8); ctx.lineTo(cos(a) * (r0 + 2.4), sin(a) * (r0 + 2.4) * 0.8); } faint(ctx, T('#ffffff'), 0.7, dive); }
  };

  // ================= the laughing hyena =================
  const HY_SPOT = [3, 2.2, 0.55, 1.4, 2.9, 0.5, -0.4, 2.1, 0.55, -2.2, 2.4, 0.5, -3.8, 1.7, 0.45, 0.6, 1.1, 0.4, -1.4, 1.1, 0.42, -5, 1, 0.38, 4.2, 1.2, 0.4];
  CUSTOM.laughhyena = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const bite = jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, laugh = cast > 0 ? sin(cast * PI) : 0;
    const walk = down ? 0 : S.walk, pale = T(k.belly), spot = T(k.spot), blk = T('#1e1814'), mane = T(k.mane);
    const hk = 1 + wind * 0.5 + laugh * 0.3 + bite * 0.2;               // the hackles rise
    ctx.translate(bite * 3.4 - wind * 1.8, 0);
    // a short tail with a black brush
    const tw = down ? 1.2 : sin(t * 3 + id) * 1 + walk * 0.8;
    limb(ctx, -5.6, 0, -8, tw, 1.1, P.cloth); ell(ctx, -9.1, tw * 1.25, 1.7, 0.85, blk, tw * 0.15);
    // long forelegs, short hind legs: the back slopes down to the rump
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 2.6;
      const bx = hind ? -3.6 : 3, px = hind ? bx - 0.8 + st - bite * 1.8 + wind * 0.8 : bx + 1.6 + st + bite * 2.2 - wind * 0.4, py = s * (down ? 4.6 : hind ? 3.1 : 3.9 + wind * 0.4);
      limb(ctx, bx, s * 1.6, px, py, hind ? 1.5 : 1.7, hind ? P.clothD : P.cloth);
      ell(ctx, px + 0.4, py, 1.25, 0.95, blk);
      ctx.beginPath(); for (const c of [-0.5, 0, 0.5]) { ctx.moveTo(px + 1.4, py + c); ctx.lineTo(px + 2, py + c * 1.3); } ink(ctx, T('#d8ccb0'), 0.3);
    }
    // the body: a heavy forehand, the hindquarters falling away small
    sym(ctx, [5.8, 0, 5, -3.5, 2.2, -3.9, -1.2, -3, -4.2, -2.1, -6, -1.3, -6.5, 0]); FS(ctx, P.cloth);
    sym(ctx, [5.2, 0, 3, -2, 0, -1.6, -4, -0.9, -6, 0]); tint(ctx, P.clothD, 0.35);
    dots(ctx, HY_SPOT, spot, true);
    // the bristling mane over the shoulders, thinning down the back
    ctx.beginPath(); ctx.moveTo(6.2, 0);
    for (let i = 0; i < 6; i++) { const x = 5.4 - i * 1.5, h = (1.7 - i * 0.24) * hk; ctx.lineTo(x - 0.3, -0.5 * (1 - i * 0.12)); ctx.lineTo(x - 1.2, -h); }
    ctx.lineTo(-4.4, 0);
    for (let i = 5; i >= 0; i--) { const x = 5.4 - i * 1.5, h = (1.7 - i * 0.24) * hk; ctx.lineTo(x - 1.2, h); ctx.lineTo(x - 0.3, 0.5 * (1 - i * 0.12)); }
    ctx.closePath(); FS(ctx, mane);
    // the head: big round ears, a black muzzle, jaws that crack bone
    const up = laugh * 0.8;                                            // thrown back to laugh
    SV(ctx); ctx.translate(6.4 + bite * 1.4 - up * 0.8, walk * 0.2); RT(ctx, down ? 0.5 : S.look * 0.6 + laugh * sin(t * 18) * 0.12);
    const flat = wind * 0.6 + bite * 0.5 + (down ? 0.5 : 0);
    for (const s of [-1, 1]) {
      ell(ctx, -1.5 - flat * 0.8, s * (2.9 - flat * 0.4), 1.3, 1.2, P.cloth, s * 0.3);
      ctx.beginPath(); ctx.ellipse(-1.4 - flat * 0.8, s * (2.9 - flat * 0.4), 0.75, 0.65, s * 0.3, 0, TAU); tint(ctx, T(k.ear), 0.85);
      ctx.beginPath(); ctx.ellipse(-1.5 - flat * 0.8, s * (2.9 - flat * 0.4), 1.3, 1.2, s * 0.3, s > 0 ? -0.6 : PI - 0.6, s > 0 ? 1.2 : PI + 1.2); ink(ctx, blk, 0.55);
    }
    const gape = Math.max(laugh, bite * 0.8, wind * 0.25);
    if (gape > 0.12) {                                               // the open jaws: a dark red throat, white fangs
      ctx.beginPath(); ctx.ellipse(4.4, 0, 2.4, 0.8 + gape * 1.5, 0, 0, TAU); ctx.fillStyle = T('#5a1a1e'); ctx.fill(); ctx.stroke();
      ctx.fillStyle = T('#ffffff'); ctx.beginPath(); for (const s of [-1, 1]) for (const x of [3.4, 5]) { ctx.moveTo(x, s * (0.6 + gape * 1.3)); ctx.lineTo(x + 0.4, s * (gape * 0.6)); ctx.lineTo(x + 0.8, s * (0.6 + gape * 1.3)); } ctx.fill();
    }
    sym(ctx, [6.3, 0, 6, -1.2 - gape * 0.4, 4.2, -1.8, 1.6, -2.9, -1.2, -2.8, -2.4, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(4.9, 0, 1.6, 1.3 + gape * 0.3, 0, 0, TAU); tint(ctx, blk, 0.82);
    dots(ctx, [6.15, 0, 0.6], blk);
    dots(ctx, [1.2, 0.4, 0.38, 2.4, 1.6, 0.3, 0.2, 1.7, 0.32], spot, true);
    eyes(ctx, S, 2.2, 1.3, 0.48, k.eye, wind * 0.7 + laugh * 0.6);
    snap(ctx, 5.8, 0, 2.5, bite);
    RS(ctx);
    if (down) return;
    // the laugh: barks of it ringing out
    if (laugh > 0.05) {
      for (let j = 0; j < 3; j++) {
        const q = (cast * 2.4 + j * 0.33) % 1, r = 4 + q * 7, x = 7.6 - up * 0.8;
        ctx.beginPath(); ctx.arc(x, 0, r, -0.6, 0.6); faint(ctx, T(k.glow), 1.1 - q * 0.6, laugh * (1 - q));
      }
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(10.5, s * 3.2); ctx.lineTo(11.8, s * 4.2); ctx.moveTo(11.2, s * 1.8); ctx.lineTo(12.8, s * 2.2); } faint(ctx, T('#ffffff'), 0.6, laugh * 0.8);
    }
  };

  // ================= the blight leopard =================
  // its spots: rings of black round a sickly green sore, x, y, r
  const BL_ROS = [3.2, 1.9, 0.75, 1, 2.6, 0.8, -1.2, 1.8, 0.85, -3.4, 2.6, 0.75, -5.4, 1.6, 0.65, 0.2, 0.7, 0.6, -2.4, 0.6, 0.65, -4.6, 0.3, 0.5];
  const BT = spine(10), BTW = [1.35, 1.3, 1.22, 1.15, 1.08, 1, 0.95, 0.9, 0.88, 0.9];
  CUSTOM.blightleopard = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.3), cast = down ? 0 : S.cast, cr = down ? 0 : S.wind, leap = down ? 0 : Math.max(hit, cast > 0 ? sin(cast * PI) * 0.8 : 0);
    const pale = T(k.belly), ros = T(k.spot), sore = T(k.sore), bile = T(k.glow), walk = down ? 0 : S.walk;
    const Lf = 1 - cr * 0.15 + leap * 0.22, Wd = 1 + cr * 0.14 - leap * 0.1;
    const throb = down ? 0 : 0.5 + 0.5 * sin(t * 3.2 + id) + cast * 0.8;
    ctx.translate(leap * 4 - cr * 2.2, 0);
    if (!down) glow(ctx, -1, 0, 11 + cast * 4, bile, 0.05 + cast * 0.14);
    // the long tail, curling at its end, ringed dark toward the tip
    const tw = down ? 0 : sin(t * 1.8 + id) * (1 - leap * 0.6), curl = down ? 0.4 : 0.8 + sin(t * 1.1 + id) * 0.4;
    for (let i = 0; i < 10; i++) { const s = i / 9; BT.x[i] = -6.6 * Lf - s * 9; BT.y[i] = tw * 2.4 * s + curl * 3.2 * s * s * s + (down ? sin(s * 2.4 + id) * 2.4 : 0); BT.w[i] = BTW[i]; }
    BT.n = 10; ribbon(ctx, BT, P.cloth);
    bands(ctx, BT, 6, 9, 1, ros, 0.7, 0.95);
    // legs: big padded paws, claws out on the maul
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 2.8;
      const bx = (hind ? -4 : 3.4) * Lf, px = hind ? bx - 0.8 + st - leap * 5 + cr * 1.8 : bx + 1.2 + st + leap * 5 - cr * 0.6, py = s * (down ? 4.4 : hind ? 3.3 + cr * 0.7 - leap * 1.1 : 3.1 - leap * 1.2);
      limb(ctx, bx, s * 1.4, px, py, 1.6, hind ? P.clothD : P.cloth);
      ell(ctx, px + 0.4, py, 1.2, 0.95, P.cloth);
      if (!hind && (leap > 0.25 || cr > 0.4)) { ctx.beginPath(); for (const c of [-0.65, 0, 0.65]) { ctx.moveTo(px + 1.6, py + c); ctx.quadraticCurveTo(px + 2.6, py + c * 1.3, px + 2.9, py + c * 1.6 + 0.4); } ink(ctx, T('#f0ead8'), 0.3); }
    }
    // the body: long and low, pale beneath
    sym(ctx, [6 * Lf, 0, 5 * Lf, -2.6 * Wd, 1.2, -2.4 * Wd, -3.2 * Lf, -2.7 * Wd, -6.4 * Lf, -1.9 * Wd, -7.2 * Lf, 0]); FS(ctx, P.cloth);
    sym(ctx, [4.6 * Lf, 0, 2, -1.3 * Wd, -3, -1.5 * Wd, -6.2 * Lf, -0.7, -6.5 * Lf, 0]); tint(ctx, P.clothD, 0.4);
    // the spots that are not spots: black rings round weeping green sores
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < BL_ROS.length; i += 3) for (const s of [-1, 1]) {
        const x = BL_ROS[i] * Lf + s * 0.6 * ((i / 3) % 2 ? 1 : -1), y = s * BL_ROS[i + 1] * Wd * 0.92, r = BL_ROS[i + 2];
        if (pass === 0) for (let j = 0; j < 3; j++) { const a0 = i + s + j * 2.1; ctx.moveTo(x + cos(a0) * r, y + sin(a0) * r * 0.85); ctx.ellipse(x, y, r, r * 0.85, 0, a0, a0 + 1.5); }
        else { const rr = r * 0.48 * (0.85 + throb * 0.15); ctx.moveTo(x + rr, y); ctx.arc(x, y, rr, 0, TAU); }
      }
      if (pass === 0) ink(ctx, ros, 0.55); else { ctx.fillStyle = sore; ctx.fill(); }
    }
    if (!down) for (let i = 0; i < BL_ROS.length; i += 6) glow(ctx, BL_ROS[i] * Lf, (i % 12 ? -1 : 1) * BL_ROS[i + 1] * Wd * 0.9, 0.9 + throb * 0.5, bile, 0.12 + throb * 0.12);
    // the head: a broad cat's skull, small round ears, green slits of eyes, the jaws dripping
    SV(ctx); ctx.translate(6 * Lf + leap * 0.9 - cr * 0.3, walk * 0.2); RT(ctx, down ? 0.4 : S.look * 0.6);
    const flat = cr * 0.6 + leap * 0.6 + (down ? 0.5 : 0);
    for (const s of [-1, 1]) {
      ell(ctx, -1.2 - flat * 0.7, s * (2.3 - flat * 0.3), 1, 0.9, P.cloth);
      dots(ctx, [-1.1 - flat * 0.7, s * (2.3 - flat * 0.3), 0.45], ros);
    }
    ell(ctx, 0.6, 0, 2.8, 2.6, P.cloth);
    ell(ctx, 2.7, 0, 1.4, 1.6, pale);
    dots(ctx, [-0.8, 0.9, 0.32, -1.4, 0.1, 0.28, 0.2, 1.8, 0.28, -1.8, 1.5, 0.26], ros, true);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.9, s * 0.8); ctx.lineTo(1.4, s * 0.3); ctx.lineTo(1.9, s * 0.1); } ink(ctx, ros, 0.4);      // tear marks
    poly(ctx, [3.4, -0.45, 4.05, 0, 3.4, 0.45], T(k.nose), true);
    eyes(ctx, S, 1.5, 1.2, 0.56, k.eye, cr * 0.4 + cast * 0.5, true);
    if (leap > 0.35) { dots(ctx, [3.7, 0.75, 0.34], T('#ffffff'), true); ctx.beginPath(); ctx.ellipse(4, 0, 0.6, 0.9, 0, 0, TAU); ctx.fillStyle = T('#4a1418'); ctx.fill(); }
    if (!down) {                                                        // venom drooling from the jaws
      const d = (t * 0.8 + id * 0.3) % 1;
      ctx.beginPath(); ctx.moveTo(3.6, 0.9); ctx.quadraticCurveTo(3.9, 1.3 + d, 3.5, 1.4 + d * 2); faint(ctx, bile, 0.55, 0.9 - d * 0.4);
      ctx.beginPath(); ctx.arc(3.5, 1.5 + d * 2, 0.35, 0, TAU); tint(ctx, bile, 1 - d);
    }
    snap(ctx, 4.2, 0, 2.7, hit);
    RS(ctx);
    if (down) return;
    // the maul: green rakes through the air
    rakes(ctx, 11 * Lf, 0, 5, (hit - 0.25) * 0.9, bile, 3);
    // cast: the blight lifts from its sores in spores
    if (cast > 0.05) for (let i = 0; i < 7; i++) {
      const ph = (cast * 1.4 + i / 7) % 1, a = i * 2.39 + id, r = 3 + ph * 8;
      glow(ctx, cos(a) * r - 1, sin(a) * r * 0.8, 1 + ph * 1.6, bile, cast * (1 - ph) * 0.6);
    }
  };

  // ================= the gryphon =================
  const GRW = { span: 18, x0: 1.4, back: 3.4, ch: 7.6, bow: 2.8, n: 8 };
  function talon(ctx, x, y, s, a, scale, claw) {                         // an eagle's foot: three hooked claws round a yellow pad
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(0.3, i * 0.45); ctx.quadraticCurveTo(1.9, i * 1.5 - s * 0.2, 3.3, i * 1.3 + s * 0.6); inked(ctx, claw, 0.75); }
    ell(ctx, 0, 0, 1.3, 1.2, scale);
    RS(ctx);
  }
  CUSTOM.gryphon = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const rake = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast, stoop = smooth(cast);
    const tawny = P.cloth, tawnyD = P.clothD, tawnyL = P.clothL, white = T(k.white), brown = T(k.wing), cream = T(k.covert), gold = P.trim, beak = T(k.beak), claw = T(k.claw), scale = T(k.scale);
    const fl = down ? -0.3 : sin(t * 3.8 + id * 1.3) * (1 - stoop * 0.85);
    const f = down ? 0.92 : 0.84 + 0.16 * fl - wind * 0.08 + rake * 0.05 - stoop * 0.22, sw = down ? 1.8 : (1 - fl) * 1.3 + wind * 2.2 - rake * 1.4 + stoop * 6.5;
    ctx.translate(rake * 2.4 - wind * 1.2 + stoop * 2.4, 0);
    // the swoop: wind streaming past the swept wings
    if (stoop > 0.1) { ctx.beginPath(); for (const y of [-6, -2.4, 2.4, 6]) { ctx.moveTo(-12 - abs(y) * 0.4, y); ctx.lineTo(-19 - stoop * 5 - abs(y) * 0.4, y * 1.1); } faint(ctx, T('#ffffff'), 0.7, stoop * 0.7); }
    // ---- the lion's tail, streaming, a dark tuft at its end
    const tw = down ? 2.4 : sin(t * 2.2 + id) * 2.4 * (1 - stoop * 0.6), tx = -17 - stoop * 2, ty = tw;
    tube(ctx, -8.6, 0, -12.6, -tw * 0.6, tx, ty, 1.3, tawny);
    ctx.beginPath(); ctx.ellipse(tx - 1.1, ty, 2, 1.25, Math.atan2(ty + tw * 0.6, tx + 12.6), 0, TAU); FS(ctx, tawnyD);
    // ---- the lion's hind legs, tucked back under it in flight
    for (const s of [-1, 1]) {
      const hx = -8.4 - stoop * 1.4 + (down ? 1 : 0), hy = s * (3.6 + (down ? 1.4 : 0));
      limb(ctx, -5.8, s * 2.2, hx, hy, 1.9, tawnyD); ell(ctx, hx - 0.4, hy, 1.4, 1.1, tawny);
    }
    // ---- wings: barred brown flight feathers, cream coverts, a gold leading edge
    for (const s of [-1, 1]) plumeWing(ctx, s, GRW, f, sw, brown, cream, T(k.edge), tawnyD, T(k.bar));
    const reach = rake + stoop * 0.8 - wind * 0.4;
    if (reach > 0.08 && reach <= 0.3) for (const s of [-1, 1]) talon(ctx, lerp(2.2, 6, clamp01(reach)), s * 2.6, s, s * 0.5, scale, claw);
    // ---- the body: a lion's hindquarters, an eagle's white breast
    ctx.beginPath(); ctx.ellipse(-3.2, 0, 6.2, 3.6, 0, 0, TAU); FS(ctx, tawny);
    ctx.beginPath(); ctx.ellipse(-4.6, 0, 3.4, 1.3, 0, 0, TAU); tint(ctx, tawnyL, 0.5);
    ctx.beginPath(); ctx.moveTo(-1.4, -3.4); ctx.quadraticCurveTo(-2.4, 0, -1.4, 3.4); ctx.quadraticCurveTo(3.4, 4.4, 5.6, 0); ctx.quadraticCurveTo(3.4, -4.4, -1.4, -3.4); ctx.closePath(); FS(ctx, white);
    ctx.beginPath(); for (const x of [-0.6, 1.2, 3]) for (const y of [-1.8, 0, 1.8]) { const xx = x + (y === 0 ? 0.9 : 0); if (xx > 4.2) continue; ctx.moveTo(xx - 0.8, y - 0.7); ctx.quadraticCurveTo(xx + 0.4, y, xx - 0.8, y + 0.7); } ink(ctx, T(k.shade), 0.45);
    // ---- the eagle's forefeet: tucked under the breast at rest, thrown forward to rake
    if (reach > 0.3) for (const s of [-1, 1]) {
      const fx = lerp(1.4, 11, clamp01(reach)) - Math.max(0, -reach) * 2, fy = s * lerp(2.6, 3.3, clamp01(reach)), a = lerp(PI - s * 0.6, s * 0.15, clamp01(reach * 1.6));
      if (reach > 0.05) limb(ctx, 2.2, s * 2, fx - 0.8, fy, 1.4, scale);
      talon(ctx, fx, fy, s, a, scale, claw);
    }
    // ---- the head: white, feather tufts swept back like ears, a gold hooked beak
    SV(ctx); ctx.translate(6.4, 0); RT(ctx, down ? 0.4 : S.look * 0.6); ctx.scale(1.22, 1.22);
    ctx.beginPath(); for (const s of [-1, 1]) { leaf(ctx, -0.6, s * 1.2, -4.4 - stoop * 1.2, s * (3.4 - stoop * 0.9), 0.75, s * 0.4); leaf(ctx, -0.8, s * 0.6, -3.6 - stoop, s * (2 - stoop * 0.5), 0.6, 0); } FS(ctx, white);
    ell(ctx, 0, 0, 2.9, 2.5, white);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-1.6, s * 0.6); ctx.lineTo(0.4, s * 0.9); ctx.moveTo(-1.2, s * 1.6); ctx.lineTo(0.2, s * 1.7); } ink(ctx, T(k.shade), 0.35);
    const open = rake * 0.7 + wind * 0.2;
    if (open > 0.1) { ctx.beginPath(); ctx.ellipse(3.6, 0, 1.6, 0.5 + open * 0.9, 0, 0, TAU); ctx.fillStyle = T('#5a1a1e'); ctx.fill(); }
    poly(ctx, [1.8, -1.2 - open * 0.4, 4.2, -0.8 - open * 0.5, 6, 0, 5.2, 0.6, 4, 0.4, 4.2, 0.8 + open * 0.5, 1.8, 1.2 + open * 0.4], beak);
    poly(ctx, [5, -0.4, 6.3, 0.2, 5.1, 0.8], claw);
    ctx.beginPath(); ctx.moveTo(2.2, -0.2); ctx.lineTo(4.4, 0); faint(ctx, T(k.beakD), 0.45, 0.7);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.4, s * 2.1); ctx.lineTo(2, s * 1.4); ink(ctx, T(k.shade), 0.55); }        // a fierce brow
    eyes(ctx, S, 1.2, 1.5, 0.5, k.eye, wind * 0.6 + stoop * 0.8);
    RS(ctx);
    if (down) return;
    if (rake > 0.25) rakes(ctx, 13.5, 0, 5.5, (rake - 0.25) * 1.3, T('#ffffff'), 3);
    if (stoop > 0.1) { glow(ctx, 10, 0, 4 + stoop * 3, T(k.glow), 0.25 * stoop); hoop(ctx, 6, 0, 9 + (1 - cast) * 6, T(k.glow), 1, stoop * 0.6); }
  };

  // ================= the thunder bison =================
  const BS_HUMP = [[-0.4, 0, 1.2, 4.6], [1.2, -0.4, 1.4, 4.2]];
  CUSTOM.thunderbison = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const charge = jab(S.atk, 0.32), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, run = cast > 0 ? sin(cast * PI) : 0;
    const low = Math.max(charge, wind * 0.8, run);
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, shag = T(k.shag), horn = T(k.horn), hoof = T(k.hoof), spark = T(k.glow), hot = T('#ffffff'), dust = T(k.dust);
    const Lb = 9.6, W = 5.8, by = walk * 0.35, q = Math.floor(t * 12 + id * 0.7);
    const fk = down ? 0 : 0.5 + 0.5 * sin(t * 13 + id) * sin(t * 5.1 + id * 2);
    ctx.translate(charge * 4.4 - wind * 2 + run * 3, 0);
    if (!down) glow(ctx, 2, 0, 14 + run * 5, spark, 0.05 + run * 0.14 + charge * 0.08);
    // ---- the stampede: the herd that runs in its shadow
    if (run > 0.05) for (let g = 1; g <= 2; g++) {
      const ox = -g * 7 * run, oy = (g === 1 ? -1 : 1) * g * 2.4 * run, a = run * (0.5 - g * 0.15);
      ctx.beginPath(); ctx.ellipse(ox - 1, oy, Lb, W * 0.9, 0, 0, TAU); tint(ctx, spark, a);
      ctx.beginPath(); ctx.ellipse(ox + Lb * 0.35, oy, 5, W * 1.05, 0, 0, TAU); tint(ctx, spark, a * 0.8);
    }
    // ---- dust kicked up behind
    if (low > 0.2) for (let i = 0; i < 3; i++) glow(ctx, -Lb - 2 - i * 2.8 - low * 3, (i - 1) * 4, 2.8 + i * 0.7, dust, (low - 0.2) * 0.5);
    // ---- the tail: a short rope with a tuft
    const tw = down ? 1.8 : sin(t * 3.6 + id) * 1.4 + walk;
    ctx.beginPath(); ctx.moveTo(-Lb + 0.6, by); ctx.quadraticCurveTo(-Lb - 2, by + tw * 0.4, -Lb - 3.2, by + tw); inked(ctx, hide, 0.9);
    ell(ctx, -Lb - 3.8, by + tw * 1.1, 1.3, 0.9, shag, tw * 0.2);
    // ---- legs: short, thick, black hooves
    for (const s of [-1, 1]) {
      const hx = -Lb * 0.58 - walk * s * 2.8 - charge * 2, hy = s * (W - 0.6 + (down ? 0.9 : 0));
      const fx = Lb * 0.56 + walk * s * 2.8 + charge * 2.6 - wind * 0.8, fy = s * (W + 0.6 + (down ? 0.9 : 0));
      limb(ctx, -Lb * 0.42, s * W * 0.5, hx + 0.8, hy, 2.8, dark); limb(ctx, Lb * 0.4, s * W * 0.55, fx - 0.8, fy, 3.2, shag);
      for (const p of [[hx, hy], [fx, fy]]) { ell(ctx, p[0], p[1], 1.6, 1.4, hoof); L.line(ctx, p[0] + 0.4, p[1], p[0] + 1.8, p[1], T('#000000'), 0.4); }
      if (!down && rnd(q * 1.7 + s * 3.1 + id) > (low > 0.2 ? 0.3 : 0.75)) bolt(ctx, fx + 1, fy, fx + 3.6, fy + s * 2.2, q * 3 + s, hot, 0.5, spark);
    }
    // ---- the body: sleek hindquarters, then the great shaggy hump of the shoulders
    ctx.beginPath(); ctx.ellipse(-3, by, 6.8, W * 0.86, 0, 0, TAU); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(-4.2, by, 4.2, W * 0.38, 0, 0, TAU); tint(ctx, lite, 0.35);
    puff(ctx, 2.6, by, 7.2, W * 1.12, 15, 0.14, shag);
    ctx.beginPath();                                                   // the lie of the shag, combed back
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 6.6 - i * 2, y = by + s * W * (0.4 + (i % 2) * 0.28); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 1.2, y + s * 0.5, x - 2, y + s * 1.2); }
    ink(ctx, dark, 0.55);
    for (const h of BS_HUMP) { ctx.beginPath(); ctx.ellipse(h[0], by + h[1], h[2] * 2.4, h[3] * 0.62, 0, 0, TAU); tint(ctx, lite, 0.18); }
    // the storm caught in its mane
    if (!down) for (let i = 0; i < 4; i++) {
      if (rnd(q * 1.3 + i * 5.1 + id) < (low > 0.2 || run > 0.1 ? 0.15 : 0.55)) continue;
      const a = rnd(q * 2.1 + i * 3.3) * TAU, x0 = 2.6 + cos(a) * 3.4, y0 = by + sin(a) * 3.2, r = 3.6 + low * 1.6;
      glow(ctx, x0, y0, 2.4, spark, 0.3);
      bolt(ctx, x0, y0, x0 + cos(a) * r, y0 + sin(a) * r, q * 5 + i, hot, 0.5, spark);
    }
    // ---- the head: low and massive, a beard, short horns curving up and in
    const hx = Lb + 0.6 + low * 1.6;
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.5 : S.look * 0.4);
    for (const s of [-1, 1]) {                                        // horns: thick at the root, out from the crown and hooked forward, pale at the tips
      const ex = 3.4 + low * 0.8, ey = s * (6.4 - low * 0.4);
      ctx.beginPath(); ctx.moveTo(-0.8, s * 2.2); ctx.quadraticCurveTo(-0.6, s * 7.4, ex, ey); ctx.quadraticCurveTo(1, s * 5.4, 1.2, s * 2); ctx.closePath(); FS(ctx, horn);
      ctx.beginPath(); ctx.moveTo(qx(-0.8, -0.6, ex, 0.75), qx(s * 2.2, s * 7.4, ey, 0.75)); ctx.quadraticCurveTo(qx(-0.8, -0.6, ex, 0.9) + 0.2, qx(s * 2.2, s * 7.4, ey, 0.9), ex, ey); ink(ctx, T(k.hornT), 0.9);
      if (!down) glow(ctx, ex, ey, 0.9 + fk * 0.4 + charge * 1.2, spark, 0.25 + fk * 0.25 + charge * 0.3);
    }
    puff(ctx, -0.8, 0, 3.8, 4.1, 11, 0.16, shag);                     // the shaggy crown
    ell(ctx, 2.2, 0, 2.8, 2.6, shag);                                  // the broad face
    ell(ctx, 4.3, 0, 1.5, 1.9, hide);
    ctx.beginPath(); ctx.moveTo(3.4, -1.6); ctx.quadraticCurveTo(4.4, 0, 3.4, 1.6); faint(ctx, dark, 0.8, 0.6);
    dots(ctx, [5.2, 0.6, 0.3], T('#0c0a08'), true);
    ctx.beginPath(); ctx.moveTo(-0.6, 0); ctx.quadraticCurveTo(1, 0.4, 2.6, 0); faint(ctx, shag, 1.8, 0.85);          // the forelock
    if (!down) {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(1, s * 2.3); ctx.lineTo(2.7, s * 1.8); ink(ctx, shag, 0.6); }
      fireEyes(ctx, 2.2, 1.85, 0.4, spark, 0.3 + fk * 0.3 + low * 0.5);
      const p = (t * 0.5 + id * 0.3) % 1;                            // breath steaming from the nose
      if (p < 0.5) for (const s of [-1, 1]) glow(ctx, 6.4 + p * 5, s * (0.6 + p * 2.6), 1.3 + p * 2.4, dust, (0.5 - p) * 0.5);
    } else shut(ctx, 2, 1.9, 0.55);
    RS(ctx);
    if (down) return;
    // ---- the blow: a crack of thunder at the horns
    if (charge > 0.35 || run > 0.3) {
      const a = Math.max(charge - 0.35, run - 0.3) * 1.4;
      ctx.beginPath(); ctx.arc(hx + 5, by, 8, -0.8, 0.8); ctx.arc(hx + 5, by, 5, 0.8, -0.8, true); ctx.closePath(); tint(ctx, hot, a * 0.6);
      for (let i = 0; i < 3; i++) { const ang = (i - 1) * 0.6; bolt(ctx, hx + 6, by, hx + 6 + cos(ang) * 7, by + sin(ang) * 7, q * 7 + i, hot, 0.6, spark); }
    }
  };

  // ================= the sun wolf =================
  const SW_RAYS = 13;
  CUSTOM.sunwolf = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const lunge = jab(S.atk, 0.3), crouch = down ? 0 : S.wind, cast = down ? 0 : S.cast, flare = smooth(cast);
    const fur = P.cloth, dark = P.clothD, lite = P.clothL, gold = P.trim, ray = T(k.ray), rayD = T(k.rayD), fire = T(k.fire), core = T(k.core), white = T('#ffffff'), mark = T(k.mark);
    const Lb = 10, W = 4.6 + crouch * 0.3, by = walk * 0.4;
    const pulse = down ? 0 : 0.6 + sin(t * 2.4 + id) * 0.22 + flare * 0.5;
    ctx.translate(lunge * 4.6 - crouch * 2, 0);
    if (!down) glow(ctx, 4, 0, 16 + flare * 6, core, 0.1 + flare * 0.16 + lunge * 0.08);
    // ---- the tail: a long streamer of flame
    const tw = down ? 1.6 : sin(t * 2.4 + id) * 2 + walk * 1.4;
    for (let layer = 0; layer < 3; layer++) {                         // a brush of flame tongues, fanned: red outside, gold, then white-hot
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        if (layer === 2 && abs(i) > 1) continue;
        const a = PI + i * 0.2 + tw * 0.06, fl = down ? 0 : sin(t * 8 + i * 1.9 + id) * 1.3, L0 = ((down ? 8 : 12) - abs(i) * 1.6 + fl) * (1 - layer * 0.26), x0 = -Lb + 1.2;
        leaf(ctx, x0, by + i * 0.5, x0 + cos(a) * L0, by + sin(a) * L0 + tw * (0.6 + layer * 0.1), 1.9 - layer * 0.45, -tw * 0.25);
      }
      if (layer === 0) FS(ctx, down ? rayD : fire); else { ctx.fillStyle = layer === 1 ? (down ? rayD : ray) : (down ? ray : core); ctx.fill(); }
    }
    // ---- legs: long, gold, the paws leaving embers
    for (const s of [-1, 1]) {
      const fx = Lb * 0.64 + walk * s * 3.4 + lunge * 3.6 - crouch * 0.6, fy = s * (W + 1.1 + (down ? 0.9 : 0));
      const hx = -Lb * 0.6 - walk * s * 3.4 - lunge * 2.6 + crouch * 0.8, hy = s * (W + 0.8 + (down ? 0.9 : 0));
      limb(ctx, Lb * 0.44, s * W * 0.5, fx - 1.3, fy, 2.5, dark); limb(ctx, -Lb * 0.44, s * W * 0.5, hx + 1.3, hy, 2.7, dark);
      ell(ctx, fx, fy, 2.8, 2, fur); ell(ctx, hx, hy, 2.8, 2, fur);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.4, fy + i * 0.9); ctx.lineTo(fx + 3.6, fy + i * 1.05); ctx.moveTo(hx + 2.4, hy + i * 0.9); ctx.lineTo(hx + 3.4, hy + i * 1.05); } inked(ctx, T(k.claw), 0.45);
      if (!down && (abs(walk) > 0.1 || lunge > 0.2)) for (const p of [[fx, fy], [hx, hy]]) { const ph = (t * 1.3 + p[0] * 0.07 + s * 0.3 + id * 0.2) % 1; glow(ctx, p[0] - 2 - ph * 3, p[1] + s * ph, 1.2 * (1 - ph) + 0.4, fire, (1 - ph) * 0.4); }
    }
    // ---- the body: gold, a band of copper down the back with sun-marks along it
    ell(ctx, 0, by, Lb, W, fur);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-1.6, by, Lb * 0.66, W * 0.4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-1.2, by, Lb * 0.86, W * 0.78, 0, 0, TAU); faint(ctx, lite, 0.6, 0.45);
    ctx.beginPath();                                                    // flame-shaped marks licking up the flanks
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -6 + i * 3, y = by + s * W * 0.9; leaf(ctx, x + 0.6, y, x - 1.2, by + s * W * 0.35, 0.6, s * 0.3); }
    ctx.fillStyle = mark; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, by); ctx.lineTo(-7.6, by); faint(ctx, gold, 0.7, 0.8);
    // ---- the corona: a mane of sun-rays round the neck, flaring out on a cast
    const hx = Lb + 3.2 + lunge * 1 - flare * 0.8, cx = Lb * 0.62;
    const rl = down ? 0.55 : 1 + flare * 0.6 + lunge * 0.15;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < SW_RAYS; i++) {
        const a = PI * 0.28 + i * PI * 1.44 / (SW_RAYS - 1), long = i % 2 === pass, fl = down ? 0 : sin(t * 8 + i * 1.7 + id) * 0.6;
        const r0 = 4, r1 = (long ? 9.4 : 7.4) * rl + fl - pass * 1.8, w = long ? 1.5 : 1.15;
        leaf(ctx, cx + cos(a) * r0, by + sin(a) * r0, cx + cos(a) * r1, by + sin(a) * r1, w - pass * 0.4, 0);
      }
      if (pass === 0) FS(ctx, down ? rayD : ray); else { ctx.fillStyle = down ? ray : core; ctx.fill(); }
    }
    puff(ctx, cx, by, 4.5, 4.8, 14, 0.14, T(k.ruff));                                              // the ruff, a ring of deep gold round the neck
    ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + 0.2; ctx.moveTo(cx + cos(a) * 1.6, by + sin(a) * 1.6); ctx.lineTo(cx + cos(a) * 3.9, by + sin(a) * 4.1); } faint(ctx, rayD, 0.45, 0.7);
    if (!down) glow(ctx, cx, by, 6 + flare * 3, core, 0.16 + pulse * 0.12);
    // ---- the head: a fine wolf's head, white-hot eyes, the sun on its brow; jaws wide for the flare
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.5 : S.look * 0.6); ctx.scale(1.2, 1.2);
    const gape = Math.max(flare, lunge * 0.8), m = 1;
    for (const s of [-1, 1]) { poly(ctx, [-0.6, s * 1.8, -3.8 - flare, s * (4.4 - flare * 0.8), -2.8, s * 1.4], fur); poly(ctx, [-1.2, s * 2.1, -3.2 - flare * 0.8, s * (3.7 - flare * 0.7), -2.5, s * 1.9], T(k.ear), true); }
    ell(ctx, 0, 0, 3.7, 3.4, fur);
    if (gape > 0.15) {
      ctx.beginPath(); ctx.ellipse(1.6 + 5.2 * m, 0, 1 + gape * 0.9, 1 + gape * 1.3, 0, 0, TAU); ctx.fillStyle = T('#7a1a0c'); ctx.fill(); ctx.stroke();
      if (!down) glow(ctx, 1.6 + 5.4 * m, 0, 1.6 + gape * 1.6, core, 0.8 * gape);
    }
    poly(ctx, [1.5, -2.2, 1.6 + 4.6 * m, -1.2 - gape * 0.5, 1.6 + 5.8 * m, 0, 1.6 + 4.6 * m, 1.2 + gape * 0.5, 1.5, 2.2], lite);
    ell(ctx, 1.6 + 5.5 * m, 0, 0.85, 0.75, T('#2a1408'));
    if (gape > 0.15) { ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.6 + 4.2 * m, s * (1.3 + gape * 0.5)); ctx.lineTo(1.6 + 5 * m, s * (2.3 + gape * 0.9)); ctx.lineTo(1.6 + 5.4 * m, s * (0.9 + gape * 0.4)); } ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.6, s * 0.9); ctx.quadraticCurveTo(1, s * 1.6, 3.2, s * 1.3); } ink(ctx, mark, 0.55);     // copper lines down the face
    ctx.beginPath(); ctx.arc(-1, 0, 1.15, 0, TAU); FS(ctx, gold);                                       // the sun-mark on its brow
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.moveTo(-1 + cos(a) * 1.4, sin(a) * 1.4); ctx.lineTo(-1 + cos(a) * 2.1, sin(a) * 2.1); } ink(ctx, gold, 0.45);
    if (!down) { glow(ctx, -1, 0, 1.8, core, 0.5 * pulse); fireEyes(ctx, 1.2, 1.8, 0.58, white, pulse + lunge * 0.5); fireEyes(ctx, 1.2, 1.8, 0.4, core, 0.6); }
    else shut(ctx, 1.2, 1.8, 0.6);
    RS(ctx);
    if (down) return;
    // ---- the strike: a wide arc of flame (it cleaves)
    if (lunge > 0.3) {
      const a = (lunge - 0.3) * 1.4;
      ctx.beginPath(); ctx.arc(hx + 3.4, by, 10, -1.1, 1.1); ctx.arc(hx + 3.4, by, 6.4, 1.1, -1.1, true); ctx.closePath(); tint(ctx, fire, a * 0.55);
      ctx.beginPath(); ctx.arc(hx + 3.4, by, 8.6, -1, 1); faint(ctx, core, 0.8, a);
    }
    // ---- Solar Flare: a cone of fire poured from the jaws
    if (flare > 0.05) {
      const x0 = hx + 8.6, len = 8 + flare * 12, wd = 0.55;
      ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x0 + cos(-wd) * len, by + sin(-wd) * len); ctx.quadraticCurveTo(x0 + len * 1.15, by, x0 + cos(wd) * len, by + sin(wd) * len); ctx.closePath(); tint(ctx, fire, 0.6 * flare); faint(ctx, fire, 0.6, flare * 0.8);
      ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x0 + cos(-wd * 0.55) * len * 0.8, by + sin(-wd * 0.55) * len * 0.8); ctx.quadraticCurveTo(x0 + len * 0.95, by, x0 + cos(wd * 0.55) * len * 0.8, by + sin(wd * 0.55) * len * 0.8); ctx.closePath(); tint(ctx, ray, 0.75 * flare);
      ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x0 + len * 0.55, by - 1.6); ctx.quadraticCurveTo(x0 + len * 0.65, by, x0 + len * 0.55, by + 1.6); ctx.closePath(); tint(ctx, core, 0.8 * flare);
      for (let i = 0; i < 4; i++) { const ph = (t * 1.6 + i / 4) % 1, a = (rnd(i * 3.3 + id) - 0.5) * wd * 1.6; glow(ctx, x0 + cos(a) * len * ph, by + sin(a) * len * ph, 1.4 + ph * 2, core, flare * (1 - ph) * 0.6); }
    }
  };

  // ---------------- the kits ----------------
  Object.assign(KITS, {
    marshotter: { custom: 'marshotter', fit: 0.86, cloth: '#6e4e30', trim: '#e8d6b0', belly: '#e6d2aa', sheen: '#d8e8f0', water: '#9ad0e8', paw: '#3a2818', eye: '#3a2414' },
    laughhyena: { custom: 'laughhyena', fit: 0.86, cloth: '#b89a5a', trim: '#f0e0b0', belly: '#e0d0a0', spot: '#4a3420', mane: '#3e3024', ear: '#8a6448', eye: '#e8c040', glow: '#f0e6c0' },
    blightleopard: { custom: 'blightleopard', fit: 0.9, cloth: '#c89a5a', trim: '#9ae04a', belly: '#f0dcb0', spot: '#2e2014', sore: '#9ae04a', glow: '#8ae03a', nose: '#7a5a4a', eye: '#b8f040' },
    gryphon: { custom: 'gryphon', fit: 0.72, cloth: '#c8a060', trim: '#f0c850', white: '#f4f0e6', wing: '#7a4e2a', covert: '#b88a52', bar: '#3a2414', shade: '#9a8a7a', beak: '#f0b830', beakD: '#8a5a10', claw: '#2a2018', scale: '#e8c040', edge: '#f2e8d4', eye: '#ffb020', glow: '#fff0b8' },
    thunderbison: { custom: 'thunderbison', fit: 0.8, cloth: '#5a4a3a', trim: '#8ac8ff', shag: '#3a2c22', horn: '#4a423a', hornT: '#e8e0d0', hoof: '#18140f', dust: '#a89a84', glow: '#8ac8ff', eye: '#cfe8ff' },
    sunwolf: { custom: 'sunwolf', fit: 0.72, cloth: '#f0b040', trim: '#ffd860', ray: '#ffb020', rayD: '#c87a20', fire: '#ff6a1a', core: '#fff0a0', mark: '#a8501a', claw: '#fff0d0', ear: '#c86a20', ruff: '#e8942a', eye: '#ffffff' },
  });
  // ================= the calling tokens =================
  // A pet stone, a jawbone, a vial of blight, a barred feather, a horn full of thunder, a sun with a bite out of it.
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    // the live context and the brushes: fetched as each token is baked, never at load
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip, bez, ribbon, trace, bolt;
    const use = function () {
      const A = G.ItemArt.lib, B = G.SumArt.lib;
      path = A.path; poly = A.poly; circ = A.circ; oval = A.oval; rr = A.rr; line = A.line; glow = A.glow; star = A.star;
      lin = B.lin; rad = B.rad; at = B.at; clip = B.clip; bez = B.bez; ribbon = B.ribbon; trace = B.trace; bolt = B.bolt;
      X = A.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const mixp = function (a, b, q) { return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
    const loopRing = function (x, y, r, col) { circ(x, y, r, null, INK, 3.6); circ(x, y, r, null, col || '#f0c860', 1.8); };
    const drop = function (x, y, s, col) { path(function () { X.moveTo(x, y - 4 * s); X.bezierCurveTo(x + 2.6 * s, y - 0.6 * s, x + 2.8 * s, y + 2.6 * s, x, y + 2.6 * s); X.bezierCurveTo(x - 2.8 * s, y + 2.6 * s, x - 2.6 * s, y - 0.6 * s, x, y - 4 * s); X.closePath(); }, col, INK, 1.1); circ(x - 0.8 * s, y + 0.6 * s, 0.7 * s, 'rgba(255,255,255,0.85)', null); };

    // the Marsh Otter's stone: the smooth river pebble it keeps, bound round with twisted reed, still wet
    def('c_marshotter', function () {
      glow(32, 34, 24, 'rgba(140,200,230,0.35)');
      at(32, 34, -0.22, function () {
        const stone = function () { X.ellipse(0, 0, 21, 14.5, 0, 0, Math.PI * 2); };
        path(stone, rad(-5, -5, 24, ['#d8e2e6', '#8a9aa4', '#4e5a64', '#2c343c'], -8, -7), null);
        clip(stone, function () {
          // banding in the stone, and the wet shine across its top
          path(function () { X.moveTo(-22, 4); X.bezierCurveTo(-8, -2, 6, 10, 22, 2); }, null, 'rgba(240,236,220,0.45)', 2.2);
          path(function () { X.moveTo(-22, 9); X.bezierCurveTo(-6, 4, 8, 14, 22, 8); }, null, 'rgba(30,40,50,0.25)', 1.6);
          oval(-7, -7, 9, 3.4, 'rgba(255,255,255,0.55)', null, 0, -0.25);
          circ(4, -9, 1.4, 'rgba(255,255,255,0.8)', null);
        });
        path(stone, null, INK, 2.4);
        // the reed twine: two turns about it, crossed, a knot and two loose ends
        const band = function (x0, x1, k) { path(function () { X.moveTo(x0, -14.2); X.bezierCurveTo(x0 + k, -6, x1 - k, 6, x1, 14.2); }, null, INK, 5.4); path(function () { X.moveTo(x0, -14.2); X.bezierCurveTo(x0 + k, -6, x1 - k, 6, x1, 14.2); }, lin(0, -14, 0, 14, ['#c8c070', '#8a8a3a']), '#a8a450', 3.4); };
        band(-4, 6, 3); band(5, -5, -3);
        [-9, -3, 3, 9].forEach(function (y) { const x = y * 0.05; line([x - 1.6, y - 1, x + 1.6, y + 1], 'rgba(60,60,20,0.6)', 0.8); });
        circ(0.6, 0, 3.4, rad(0.6, -0.6, 3.6, ['#e0d890', '#8a8a3a', '#4a4a1a']), INK, 1.4);
        path(function () { X.moveTo(2, 2); X.quadraticCurveTo(8, 8, 6, 17); }, null, INK, 3.4); path(function () { X.moveTo(2, 2); X.quadraticCurveTo(8, 8, 6, 17); }, null, '#b0aa56', 1.6);
        path(function () { X.moveTo(-1, 2.6); X.quadraticCurveTo(-3, 10, -9, 15); }, null, INK, 3.4); path(function () { X.moveTo(-1, 2.6); X.quadraticCurveTo(-3, 10, -9, 15); }, null, '#b0aa56', 1.6);
      });
      drop(47, 49, 1.1, rad(47, 49, 4, ['#e8f8ff', '#7ac4e4'], 46, 48)); drop(16, 53, 0.8, rad(16, 53, 3, ['#e8f8ff', '#7ac4e4'], 15, 52));
      star(51, 15, 2.2, '#e8f6ff');
    });

    // the Laughing Hyena's jaw: a cracked lower jaw, grinning, a red rag knotted at the hinge
    def('c_laughhyena', function () {
      glow(32, 33, 24, 'rgba(240,220,150,0.35)');
      at(32, 34, -0.3, function () {
        const bone = lin(-20, -6, 18, 12, ['#fffaea', '#e8dcb8', '#a8987a']);
        const jaw = function () { X.moveTo(-22, -15); X.quadraticCurveTo(-21, -21, -16.4, -19.6); X.quadraticCurveTo(-14.6, -16, -14.4, -9); X.quadraticCurveTo(-14, -3.6, -11, -3.4); X.lineTo(17, -4.6); X.quadraticCurveTo(23, -4.6, 23, 0.4); X.quadraticCurveTo(22, 8, 12, 8.6); X.lineTo(-10, 9.8); X.quadraticCurveTo(-21, 10.4, -23, 2); X.quadraticCurveTo(-25, -6, -22, -12); X.closePath(); };
        // the teeth first, standing up out of the bone: a great fang at the front, then the bone-crushers
        const tooth = function (x, w, h, lean) { poly([x - w, -3.8, x + lean, -3.8 - h, x + w, -3.8], lin(x, -3.8 - h, x, -3.8, ['#ffffff', '#efe6cc', '#c8b890']), INK, 1.4); };
        tooth(-8, 2.4, 5, -0.3); tooth(-2.6, 2.6, 6, 0); tooth(3, 2.8, 7, 0.3); tooth(8.6, 2.6, 6.4, 0.4); tooth(16, 2.6, 11.5, 1.4);
        path(jaw, bone, null);
        clip(jaw, function () {
          path(function () { X.moveTo(-20, 7); X.quadraticCurveTo(0, 6, 20, 4); }, null, 'rgba(100,80,50,0.4)', 3);
          path(function () { X.moveTo(-18, -1); X.quadraticCurveTo(0, -1.8, 19, -2.4); }, null, 'rgba(255,255,255,0.7)', 1.4);
          [[-4, 3], [6, 2.4]].forEach(function (p) { circ(p[0], p[1], 1, 'rgba(70,50,30,0.6)', null); });
        });
        path(jaw, null, INK, 2.3);
        // the crack
        line([1, 9.6, 2.4, 5, 0.6, 2, 2, -3.6], '#3a2c1c', 1.3);
        // the rag at the hinge
        path(function () { X.moveTo(-23.4, -6); X.lineTo(-15.6, -6.6); X.lineTo(-15, 1); X.lineTo(-23.6, 1.8); X.closePath(); }, lin(-23, -6, -15, 2, ['#e04a3a', '#a01e1c', '#5a0c10']), INK, 1.5);
        path(function () { X.moveTo(-20, 1.4); X.quadraticCurveTo(-21, 9, -18, 15); X.lineTo(-15.6, 13.6); X.quadraticCurveTo(-17.4, 8, -16.4, 1); X.closePath(); }, lin(-20, 2, -16, 14, ['#d43a30', '#7a1414']), INK, 1.4);
        line([-22.6, -2.4, -16, -2.8], 'rgba(255,170,150,0.6)', 0.9);
      });
      // the laugh, ringing off it
      [[50, 14, 0.4], [54, 22, -0.1]].forEach(function (h, i) { at(h[0], h[1], h[2], function () { path(function () { X.arc(0, 0, 3 + i, -1.1, 1.1); }, null, 'rgba(255,250,220,0.85)', 1.6); }); });
      star(12, 50, 2, '#fff8e0');
    });

    // the Blight Leopard's vial: a round flask of glowing green blight, its stopper wrapped in a scrap of spotted hide
    def('c_blightleopard', function () {
      glow(32, 38, 25, 'rgba(150,240,70,0.5)');
      at(32, 34, 0.16, function () {
        const flask = function () { X.moveTo(-4.6, -12); X.lineTo(-4.6, -6.4); X.bezierCurveTo(-18, -3, -18, 21, 0, 21); X.bezierCurveTo(18, 21, 18, -3, 4.6, -6.4); X.lineTo(4.6, -12); X.closePath(); };
        path(flask, 'rgba(210,240,230,0.28)', null);
        // the blight inside, and its bubbles
        clip(flask, function () {
          path(function () { X.moveTo(-18, 3); X.bezierCurveTo(-8, 0.4, 8, 5.4, 18, 2); X.lineTo(18, 24); X.lineTo(-18, 24); X.closePath(); }, rad(0, 12, 16, ['#f0ffb0', '#9ae03a', '#3a8a1a', '#1a4a10'], -2, 10), null);
          path(function () { X.moveTo(-18, 3); X.bezierCurveTo(-8, 0.4, 8, 5.4, 18, 2); }, null, '#e8ffa0', 1.4);
          [[-5, 12, 2], [4, 8, 1.4], [6, 15, 1.1], [-1, 17, 0.9], [-8, 6, 0.8]].forEach(function (b) { circ(b[0], b[1], b[2], 'rgba(240,255,190,0.45)', 'rgba(240,255,200,0.9)', 0.7); });
          // a leopard's rosette floating in it
          path(function () { X.arc(2, 12, 3.6, 0.2, 1.6); }, null, '#24300e', 1.4); path(function () { X.arc(2, 12, 3.6, 2.2, 3.6); }, null, '#24300e', 1.4); path(function () { X.arc(2, 12, 3.6, 4.2, 5.6); }, null, '#24300e', 1.4);
          path(function () { X.moveTo(-11, -2); X.bezierCurveTo(-15, 6, -12, 14, -7, 17); }, null, 'rgba(255,255,255,0.7)', 1.8);
        });
        path(flask, null, INK, 2.3);
        // the stopper, bound in spotted hide and tied off
        rr(-6.6, -14, 13.2, 3, 1.4, lin(0, -14, 0, -11, ['#cfe8dc', '#7a9a8a']), INK, 1.4);
        path(function () { X.moveTo(-6.4, -14); X.quadraticCurveTo(-9, -21, -5, -25.6); X.quadraticCurveTo(0, -23, 5, -25.6); X.quadraticCurveTo(9, -21, 6.4, -14); X.closePath(); }, lin(-6, -25, 6, -14, ['#f0d290', '#c89a5a', '#8a6630']), INK, 1.6);
        [[-3, -21, 1.1], [2.4, -19, 1], [-0.6, -16.6, 0.9], [3.6, -23.4, 0.8]].forEach(function (s) { circ(s[0], s[1], s[2], '#2e2014', null); circ(s[0], s[1], s[2] * 0.45, '#9ae04a', null); });
        line([-7, -15.6, 7, -15.6], INK, 3.2); line([-7, -15.6, 7, -15.6], '#a8885a', 1.4);
        path(function () { X.moveTo(6.6, -15.6); X.quadraticCurveTo(11, -14, 10.6, -9); }, null, INK, 3); path(function () { X.moveTo(6.6, -15.6); X.quadraticCurveTo(11, -14, 10.6, -9); }, null, '#a8885a', 1.3);
      });
      // a bead of blight running down
      drop(17, 51, 0.9, rad(17, 51, 3, ['#f0ffb0', '#8ae03a'], 16, 50));
      star(50, 13, 2, '#eaffc0');
    });

    // the Gryphon's feather: a long barred flight feather, a gold band at its quill and a lion's tuft hung from it
    def('c_gryphon', function () {
      glow(32, 32, 26, 'rgba(255,224,140,0.42)');
      at(32, 32, 0.78, function () {
        const vane = function () { X.moveTo(0, 20); X.bezierCurveTo(-9.5, 12, -10.5, -12, -1.4, -26); X.quadraticCurveTo(1.2, -27.6, 2.6, -25); X.bezierCurveTo(9.4, -12, 7.4, 10, 0.6, 20); X.closePath(); };
        path(vane, lin(-8, 0, 8, 0, ['#5a3618', '#9a6a38', '#c8965a', '#8a5a2a']), null);
        clip(vane, function () {
          // the bars across it, cream and dark brown
          for (let i = 0; i < 6; i++) { const y = 15 - i * 7.2; path(function () { X.moveTo(-12, y + 3.2); X.quadraticCurveTo(0, y - 1.6, 12, y + 3.6); X.lineTo(12, y + 6.2); X.quadraticCurveTo(0, y + 1.2, -12, y + 5.8); X.closePath(); }, 'rgba(240,222,180,0.8)', null); }
          for (let i = 0; i < 6; i++) { const y = 18 - i * 7.2; path(function () { X.moveTo(-12, y); X.quadraticCurveTo(0, y - 4.4, 12, y + 0.4); }, null, 'rgba(40,24,10,0.55)', 1.2); }
          // the barbs, and a nick in the edge
          for (let i = 0; i < 9; i++) { const y = 16 - i * 4.6; line([0.6, y, -8, y + 4.6], 'rgba(40,24,10,0.3)', 0.7); line([0.6, y, 7.6, y + 4.2], 'rgba(40,24,10,0.3)', 0.7); }
          path(function () { X.moveTo(-6.6, -2); X.bezierCurveTo(-8.6, -10, -6.6, -18, -2, -24); }, null, 'rgba(255,255,255,0.5)', 1.4);
        });
        path(vane, null, INK, 2.2);
        // the shaft
        path(function () { X.moveTo(0.6, 27); X.quadraticCurveTo(0.2, 0, 1.2, -25.6); }, null, INK, 3.2);
        path(function () { X.moveTo(0.6, 27); X.quadraticCurveTo(0.2, 0, 1.2, -25.6); }, null, '#f6ecd4', 1.6);
        // the gold band, and the tuft of lion's tail hung from it
        rr(-3.4, 17.6, 7.8, 4.4, 1.4, lin(-3, 0, 4, 0, ['#fff2b4', '#f0bc44', '#a8700e']), INK, 1.4);
        line([-2.4, 19.8, 3.4, 19.8], 'rgba(120,70,8,0.7)', 0.8);
        path(function () { X.moveTo(-3, 21); X.quadraticCurveTo(-8, 22, -10.2, 26); }, null, INK, 3); path(function () { X.moveTo(-3, 21); X.quadraticCurveTo(-8, 22, -10.2, 26); }, null, '#c02a2a', 1.4);
        path(function () { X.moveTo(-10.4, 25); X.quadraticCurveTo(-17, 26, -18.6, 33.4); X.lineTo(-16.4, 32); X.lineTo(-15.4, 35); X.lineTo(-13.4, 32.2); X.lineTo(-11, 34.4); X.quadraticCurveTo(-9, 29, -10.4, 25); X.closePath(); }, lin(-18, 26, -10, 34, ['#d8a860', '#8a5a2a', '#4a2c14']), INK, 1.5);
      });
      star(14, 15, 2.4, '#fff4d0'); star(52, 50, 2, '#fff4d0');
    });

    // the Thunder Bison's horn: a great black horn bound in iron at its root, a bolt of lightning caught along it
    def('c_thunderbison', function () {
      glow(32, 32, 26, 'rgba(140,200,255,0.45)');
      at(32, 33, 0, function () {
        const P = bez([-19, 16], [-20, -6], [4, -16], [21, -20]);
        const rb = ribbon(P, function (t) { return 17 * Math.pow(1 - t, 0.75) + 0.5; }, 40);
        path(rb.shape, lin(-18, 8, 18, -18, ['#5a5048', '#2e2824', '#1a1614', '#c8c0b0']), null);
        clip(rb.shape, function () {
          [8, 13, 18, 23].forEach(function (i) { trace([rb.A[i], mixp(rb.A[i], rb.Z[i], 0.5), rb.Z[i + 1]], 'rgba(120,110,100,0.5)', 1); });   // the ridges of growth
          trace(rb.A.slice(4, 34), 'rgba(255,255,255,0.35)', 1.6);
          trace(rb.Z, 'rgba(0,0,0,0.4)', 4);
          // the lightning that lives in it
          const z = [6, 11, 15, 20, 25, 30, 36].map(function (i, k) { return mixp(rb.A[i], rb.Z[i], k % 2 ? 0.28 : 0.66); });
          trace(z, 'rgba(120,190,255,0.6)', 5.6); trace(z, '#a8dcff', 2.2); trace(z, '#ffffff', 0.9);
        });
        path(rb.shape, null, INK, 2.3);
        // the iron band about its root, riveted
        const cap = function () { X.moveTo(rb.A[0][0], rb.A[0][1]); for (let i = 1; i <= 5; i++) X.lineTo(rb.A[i][0], rb.A[i][1]); for (let i = 5; i >= 0; i--) X.lineTo(rb.Z[i][0], rb.Z[i][1]); X.closePath(); };
        path(cap, lin(rb.A[2][0], rb.A[2][1], rb.Z[2][0], rb.Z[2][1], ['#d8dce6', '#7a808e', '#3a3e48']), INK, 2);
        [0.25, 0.55, 0.85].forEach(function (k) { const p = mixp(rb.A[3], rb.Z[3], k); circ(p[0], p[1], 1.1, '#e8ecf4', INK, 0.7); });
        loopRing(rb.C[0][0] - 3.4, rb.C[0][1] + 3.6, 2.8, '#9aa0ac');
      });
      bolt(51, 47, 0.3, 0.4, '#bfe4ff'); bolt(13, 15, 0.24, -0.3, '#bfe4ff');
      star(50, 14, 2.4, '#e8f6ff');
    });

    // the Sun Wolf's sun: a disc of burning gold with a bite taken out of it, the marks of the teeth on the edge
    def('c_sunwolf', function () {
      glow(32, 32, 29, 'rgba(255,190,60,0.6)');
      at(32, 32, 0, function () {
        const R = 13.4, bx = 13, by = -10, br = 9;          // the bite: a round notch out of the upper right
        const bite = function () { X.moveTo(bx + br, by); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, r = br + (i % 2 ? 1.6 : 0); X.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); } X.closePath(); };
        // the rays, long and short, a notch out of them too
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI * 2 / 16 + 0.1, L = i % 2 ? 24 : 19.5, w = i % 2 ? 3.6 : 3, c = Math.cos(a), s = Math.sin(a);
          if (Math.abs(a - 5.6) < 0.38) continue;
          poly([c * (R - 1) - s * w, s * (R - 1) + c * w, c * L, s * L, c * (R - 1) + s * w, s * (R - 1) - c * w], lin(c * R, s * R, c * L, s * L, i % 2 ? ['#fff4b0', '#ffb428', '#e0601a'] : ['#ffe080', '#f08a20']), INK, 1.4);
        }
        const disc = function () { X.arc(0, 0, R, 0, Math.PI * 2); };
        X.save(); X.beginPath(); X.rect(-40, -40, 80, 80); bite(); X.clip('evenodd');
        path(disc, rad(0, 0, R, ['#ffffff', '#fff2a0', '#ffc43a', '#e07a1a'], -3, -3), INK, 2.4);
        clip(disc, function () {
          // flares on its face, and a ring of fire just within the rim
          [[-5, 4, 3.4], [3, 6, 2.2], [-2, -5, 2]].forEach(function (f) { circ(f[0], f[1], f[2], 'rgba(255,150,40,0.45)', null); });
          circ(0, 0, R - 2.6, null, 'rgba(255,140,30,0.55)', 1.4);
        });
        X.restore();
        // the bitten edge, tooth by tooth
        X.save(); X.beginPath(); disc(); X.clip();
        path(bite, null, INK, 2.2);
        X.restore();
        // a wisp of the fire it bled
        path(function () { X.moveTo(9.2, -4); X.quadraticCurveTo(14, 2, 20.6, 1.4); X.quadraticCurveTo(16, -1.6, 13.4, -4.4); X.closePath(); }, lin(9, -4, 20, 2, ['#fff0a0', '#ff8a2a', '#d0401a']), INK, 1.2);
      });
      star(13, 52, 2.6, '#fffbd8'); star(52, 52, 2, '#fffbd8');
    });

    TOKENS.marshotter = { k: 'c_marshotter' }; TOKENS.laughhyena = { k: 'c_laughhyena' }; TOKENS.blightleopard = { k: 'c_blightleopard' };
    TOKENS.gryphon = { k: 'c_gryphon' }; TOKENS.thunderbison = { k: 'c_thunderbison' }; TOKENS.sunwolf = { k: 'c_sunwolf' };
  }
})(typeof window !== 'undefined' ? window : globalThis);
