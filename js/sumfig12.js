// NO ROAD BACK - the fourth calling, the strikers: their figures on the field and their calling tokens. The gamecock, the
// river crocodile, the red oni, the sand shark, the yeti and the Nemean lion; then a cockfighter's steel gaff, a ferryman's
// bitten paddle, a lacquered wine gourd, a great tooth on a thong, a frost-rimed pick and a bronze sword bent on a lion's hide.
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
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
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the open path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function fade(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; FS(ctx, col); ctx.globalAlpha = A; }      // fill and ink the open path, see-through
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function fireEyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * Math.min(1, a)); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ink(ctx, OUT, 0.5); }
  // a pair of eyes at (x, +-y): an iris, a pupil (a slit, if asked) and a point of light; shut when it is down
  function iris(ctx, S, x, y, r, col, slit) {
    if (S.down) { shut(ctx, x, y, r); return; }
    const c = S.T(col);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x, -y, r + 0.22, 0, TAU); ctx.moveTo(x + r + 0.22, y); ctx.arc(x, y, r + 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#16100c'; ctx.beginPath();
    if (slit) { ctx.ellipse(x + r * 0.12, -y, r * 0.28, r * 0.84, 0, 0, TAU); ctx.moveTo(x + r * 0.4, y); ctx.ellipse(x + r * 0.12, y, r * 0.28, r * 0.84, 0, 0, TAU); }
    else { ctx.arc(x + r * 0.2, -y, r * 0.52, 0, TAU); ctx.moveTo(x + r * 0.72, y); ctx.arc(x + r * 0.2, y, r * 0.52, 0, TAU); }
    ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + r * 0.05, -y - r * 0.35, r * 0.3, 0, TAU); ctx.moveTo(x + r * 0.35, y - r * 0.35); ctx.arc(x + r * 0.05, y - r * 0.35, r * 0.3, 0, TAU); ctx.fill();
  }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: shag, manes, snow
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a feather, a lock of mane or a flame from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function vein(ctx, x0, y0, x1, y1, bend) {                          // the middle line of a leaf() with the same bend
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1;
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + dx * 0.45 - dy / len * (bend || 0), y0 + dy * 0.45 + dx / len * (bend || 0), x1, y1);
  }
  function thorn(ctx, x, y, a, len, wd) {                             // a spike pointing along a, its base across it
    const c = cos(a), s = sin(a);
    ctx.moveTo(x - s * wd, y + c * wd); ctx.quadraticCurveTo(x + c * len * 0.5 - s * wd * 0.3, y + s * len * 0.5 + c * wd * 0.3, x + c * len, y + s * len); ctx.lineTo(x + s * wd, y - c * wd); ctx.closePath();
  }
  function loop(ctx, p) {                                             // a closed, rounded outline through a ring of points
    const n = p.length; ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath();
  }
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
  function snap(ctx, x, y, r, k, col) {                               // the pale flash of a bite or a blow
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath(); wash(ctx, col || '#ffffff', 0.6 * k);
  }
  function rings(ctx, x, y, r0, span, k, col, w, half) {              // three rings of a crow or a roar, spreading as it fades
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  function rakes(ctx, x, y, r, k, col, n) {                           // claw marks raked across the air in front
    if (k <= 0.05) return;
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.5; ctx.beginPath(); ctx.arc(x - r + o * 0.3, y + o, r, -0.75, 0.75); faint(ctx, col, 0.9 - abs(o) * 0.12, k); }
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
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u && S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }
  // the elbow of a two-part arm from the shoulder (sx, sy) to the hand (hx, hy), bent out to the side (+1 the right of the line)
  let EX = 0, EY = 0;
  function elbow(sx, sy, hx, hy, a, b, side) {
    const dx = hx - sx, dy = hy - sy, D = Math.sqrt(dx * dx + dy * dy) || 0.001, ux = dx / D, uy = dy / D, d = Math.min(a + b - 0.001, Math.max(abs(a - b) + 0.001, D));
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    EX = sx + ux * x - uy * h * side; EY = sy + uy * x + ux * h * side;
  }

  // ================= the gamecock =================
  // a fighting rooster: a red back, a cape of gold hackles, a black sickle tail glossed green; it leaps and strikes with both spurs
  const GC_FAN = [0.14, 0.4, 0.68], GC_LEN = [8.4, 7.4, 6.2];
  const GCW = [];
  // a wing from its shoulder (sx, sy) on side s: f 0 folded along the flank .. 1 flung out to the side
  function gcWing(ctx, s, f, sx, sy, cov, bar, sheen, prim, rib) {
    const th = s * lerp(PI - 0.1, PI / 2 + 0.3, f), c = cos(th), sn = sin(th), nx = s * sn, ny = -s * c;
    const L = 8.2 * (1 + f * 0.34), K = 1 + f * 1.25;
    const X = function (u, v) { return sx + u * c + v * nx; }, Y = function (u, v) { return sy + u * sn + v * ny; };
    const W = GCW;
    W.length = 0; W.push(X(-0.2, -0.9 * K), Y(-0.2, -0.9 * K), X(1.2, 1.4 * K), Y(1.2, 1.4 * K), X(3.8, 2 * K), Y(3.8, 2 * K), X(6.6, 1.4 * K), Y(6.6, 1.4 * K), X(L + 0.4, 0.2), Y(L + 0.4, 0.2), X(L * 0.74, -1.2 * K), Y(L * 0.74, -1.2 * K), X(L * 0.44, -1.45 * K), Y(L * 0.44, -1.45 * K), X(L * 0.14, -1.3 * K), Y(L * 0.14, -1.3 * K));
    loop(ctx, W); FS(ctx, prim);
    ctx.beginPath(); for (const v of [-0.8, -0.05, 0.75]) { ctx.moveTo(X(L * 0.62, v * K), Y(L * 0.62, v * K)); ctx.lineTo(X(L * 0.96, v * K * 0.3), Y(L * 0.96, v * K * 0.3)); } ink(ctx, rib, 0.4);
    // the red shoulder of it
    W.length = 0; W.push(X(-0.2, -0.9 * K), Y(-0.2, -0.9 * K), X(1.2, 1.4 * K), Y(1.2, 1.4 * K), X(3.8, 2 * K), Y(3.8, 2 * K), X(L * 0.6, 1.5 * K), Y(L * 0.6, 1.5 * K), X(L * 0.58, -1.3 * K), Y(L * 0.58, -1.3 * K), X(L * 0.14, -1.3 * K), Y(L * 0.14, -1.3 * K));
    loop(ctx, W); FS(ctx, cov);
    // the bar across it, black glossed green
    ctx.beginPath(); ctx.moveTo(X(L * 0.5, -1.2 * K), Y(L * 0.5, -1.2 * K)); ctx.quadraticCurveTo(X(L * 0.6, 0.2), Y(L * 0.6, 0.2), X(L * 0.56, 1.6 * K), Y(L * 0.56, 1.6 * K));
    inked(ctx, bar, 0.95); faint(ctx, sheen, 0.3, 0.4);
  }
  CUSTOM.gamecock = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const kick = jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, crow = smooth(clamp01(cast * 2.4));
    const red = P.cloth, redD = P.clothD, redL = P.clothL, gold = T(k.hackle), goldD = T(k.hackleD), saddle = T(k.saddle), tail = T(k.tail), tailL = T(k.tailL), sheen = T(k.sheen), prim = T(k.prim), rib = T(k.rib);
    const comb = T(k.comb), shank = T(k.leg), spur = T(k.spur), beak = T(k.beak), dawn = T(k.glow), white = T('#ffffff');
    const beat = down ? 0 : sin(t * 24 + id) * kick + sin(t * 15 + id) * crow * 0.5;      // the wings beat on the leap and on the crow
    const spread = down ? 0.28 : clamp01(Math.max(kick * 0.8, wind * 0.3, crow * 0.5) + beat * 0.22);
    const ruff = down ? 0 : Math.max(wind, kick * 0.7, crow * 0.75);                       // the hackles stood up in a shield
    const hx = 6.2 - kick * 2.4 - wind * 0.9 + crow * 1.3, hy = down ? 0.7 : 0;
    ctx.translate(kick * 1.4 - wind * 1, 0);
    if (kick > 0) ctx.scale(1 + kick * 0.08, 1 + kick * 0.08);
    // ---- the dawn it calls up: a warm light and its rays
    if (crow > 0.02) {
      glow(ctx, hx + 2, 0, 11 + crow * 5, dawn, 0.24 * crow);
      ctx.beginPath(); for (let i = -3; i <= 3; i++) { const a = i * 0.34, r1 = 12 + (1 - cast) * 6 + (i & 1) * 2.5; ctx.moveTo(hx + 1 + cos(a) * 4.5, sin(a) * 4.5); ctx.lineTo(hx + 1 + cos(a) * r1, sin(a) * r1); } faint(ctx, dawn, 1.2, crow * 0.5);
    }
    // ---- the tail: the two long sickles arched out, then the coverts over them, the outer first
    const sway = down ? 0.45 : sin(t * 1.7 + id) * 0.08 + walk * 0.07, fan = 1 + kick * 0.45 + crow * 0.3 + wind * 0.15 + (down ? 0.35 : 0), sh = 1 - kick * 0.24;
    for (const s of [-1, 1]) {
      const a = PI - s * 0.26 * fan + sway, L = 13.4 * sh, x0 = -3.4, y0 = s * 0.6, x1 = x0 + cos(a) * L, y1 = y0 + sin(a) * L, b = -s * (3.6 + kick);
      ctx.beginPath(); leaf(ctx, x0, y0, x1, y1, 1.65, b); FS(ctx, tail);
      ctx.beginPath(); vein(ctx, x0 - 0.6, y0, x1, y1, b - s * 0.7); faint(ctx, sheen, 0.6, 0.5);
    }
    for (let i = 2; i >= 0; i--) for (const s of [-1, 1]) {
      const a = PI - s * GC_FAN[i] * fan + sway, L = GC_LEN[i] * sh, x0 = -3.6, y0 = s * 0.45, x1 = x0 + cos(a) * L, y1 = y0 + sin(a) * L, b = -s * (0.9 + i * 0.4);
      ctx.beginPath(); leaf(ctx, x0, y0, x1, y1, 1.5 - i * 0.1, b); FS(ctx, i ? tail : tailL);
      ctx.beginPath(); vein(ctx, x0 - 0.4, y0, x1 * 0.94 + x0 * 0.06, y1 * 0.94 + y0 * 0.06, b * 0.6); faint(ctx, sheen, 0.4, 0.45);
    }
    // ---- legs: yellow shanks, three toes forward and one back, a long spur behind; both thrown forward on the leap
    const feet = function () {
      for (const s of [-1, 1]) {
        let fx = 1.5 + walk * s * 2.2 - wind * 0.4, fy = s * 2.6, fa = s * 0.12;
        if (down) { fx = s > 0 ? 0.8 : -1.3; fy = 5.3 + (s > 0 ? 0 : 0.5); fa = 1.25; }
        else if (kick > 0) { fx = lerp(fx, 8.6, kick); fy = lerp(fy, s * 1.6, kick); fa = s * 0.12 * (1 - kick); }
        const c = cos(fa), sn = sin(fa);
        limb(ctx, 0.4, down ? 1.4 : s * 1.4, fx - c * 0.3, fy - sn * 0.3, 0.95, shank);
        ctx.beginPath(); thorn(ctx, fx - c * 0.7, fy - sn * 0.7, fa + (down ? 2.3 : -s * lerp(2.1, 0.75, kick)), 1.6 + kick * 0.4, 0.36); FS(ctx, spur);
        const cu = down ? 0.55 : 1;
        ctx.beginPath();
        for (let n = -1; n <= 1; n++) { const a = fa + n * 0.48; ctx.moveTo(fx, fy); ctx.lineTo(fx + cos(a) * 1.8 * cu, fy + sin(a) * 1.8 * cu); }
        ctx.moveTo(fx, fy); ctx.lineTo(fx - c * 0.9 * cu, fy - sn * 0.9 * cu);
        inked(ctx, shank, 0.5);
      }
    };
    const late = kick > 0.35;
    if (!late) feet();
    // ---- the body and the wings folded along it
    ell(ctx, -0.5, 0, 5.6, 4, red);
    ctx.beginPath(); ctx.ellipse(-1.2, 0, 3.4, 1.6, 0, 0, TAU); wash(ctx, redL, 0.3);
    for (const s of [-1, 1]) gcWing(ctx, s, spread, 2.2, s * 2.4, redD, tail, sheen, prim, rib);
    // ---- the saddle hackles: long and orange, lying back over the root of the tail
    for (const i of [-2, 2, -1, 1, 0]) { ctx.beginPath(); leaf(ctx, -0.8 - abs(i) * 0.2, i * 0.75, -6.6 + abs(i) * 0.55, i * 1.4 + sway * 3, 0.95, -i * 0.2); FS(ctx, saddle); }
    ctx.beginPath(); for (let i = -2; i <= 2; i++) vein(ctx, -1.6 - abs(i) * 0.2, i * 0.8, -6 + abs(i) * 0.55, i * 1.35 + sway * 3, -i * 0.1); faint(ctx, goldD, 0.3, 0.8);
    // ---- the cape of the neck: gold hackles lying back over the shoulders, the outer ones first
    const nx0 = hx - 2, sp = lerp(1.7, 2.9, ruff), dn = down ? 0.3 : 0;
    for (let pass = 0; pass < 2; pass++) {
      const n = pass ? 6 : 8, span = sp - pass * 0.4, L0 = (pass ? 3.4 : 4.6) * (1 + ruff * 0.35);
      for (let m = 0; m < n; m++) {
        const j = m & 1 ? n - 1 - (m >> 1) : (m >> 1), q = j / (n - 1) - 0.5, a = PI + q * span + dn, L = L0 * (1 - abs(q) * 0.25);
        ctx.beginPath(); leaf(ctx, nx0 + cos(a) * 0.5, hy + sin(a) * 0.5, nx0 + cos(a) * L, hy + sin(a) * L * 1.1, pass ? 1.15 : 1.4, q * 0.6); FS(ctx, pass ? gold : goldD);
      }
    }
    // ---- the head: wattles, the bare red face, a short hooked beak, the comb along the crown
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.8 : S.look * 0.6); { const u = 1.25 + crow * 0.08; ctx.scale(u, u); }
    const wob = down ? 0.2 : sin(t * 5 + id) * 0.12 + walk * 0.2;
    ell(ctx, 1.5, -0.8 + wob, 0.72, 0.62, comb); ell(ctx, 1.5, 0.8 + wob, 0.72, 0.62, comb);
    ell(ctx, 0, 0, 1.95, 1.75, gold);
    ell(ctx, 0.8, -1, 0.85, 0.55, comb); ell(ctx, 0.8, 1, 0.85, 0.55, comb);
    const gape = Math.max(crow, kick * 0.3);
    if (gape > 0.12) {
      ctx.beginPath(); ctx.moveTo(1.3, 0); ctx.lineTo(3.5, -0.7 - gape * 0.6); ctx.lineTo(3.5, 0.7 + gape * 0.6); ctx.closePath(); ctx.fillStyle = T('#4a1414'); ctx.fill();
      for (const s of [-1, 1]) poly(ctx, [1.25, s * 0.72, 3.5, s * (0.15 + gape * 0.85), 1.6, s * 0.06], beak);
    } else {
      poly(ctx, [1.25, -0.74, 3.55, 0.04, 1.25, 0.74], beak);
      ctx.beginPath(); ctx.moveTo(1.7, 0); ctx.lineTo(3.2, 0.04); ink(ctx, T('#7a5418'), 0.3);
    }
    iris(ctx, S, 0.82, 1.02, 0.36, k.eye);
    for (let i = 4; i >= 0; i--) ell(ctx, 1.25 - i * 0.62, 0, 0.64 - i * 0.04, 0.5 - i * 0.03, comb);
    RS(ctx);
    if (late) feet();
    if (down) return;
    // ---- the spurs' strike, and the crow
    if (kick > 0.4) for (const s of [-1, 1]) snap(ctx, 10.6, s * 1.6, 2.4, (kick - 0.4) * 1.6);
    if (crow > 0.02) rings(ctx, hx + 3.4, hy, 2.6, 11, cast, white, 1.2, 0.95);
  };

  // ================= the river crocodile =================
  const CR = spine(13), CB = spine(13), CR_W = [2.5, 3.3, 3.9, 4.15, 4.05, 3.65, 3.0, 2.4, 1.85, 1.4, 1.02, 0.7, 0.42];
  const CR_ROWS = [-0.64, -0.22, 0.22, 0.64], CR_NUCH = [-0.32, 0.32];
  const CR_DOTS = [3.6, -0.5, 4.6, 0.6, 5.6, -0.45, 6.5, 0.4, 7.3, -0.3, 4.1, 0.1, 6, 0.05];
  function crJaw(ctx, L, w) {                                         // a crocodile's head from above: the broad skull, the long snout, the bulb at its end
    ctx.beginPath(); ctx.moveTo(-1.6, -2.3 * w);
    ctx.bezierCurveTo(0.4, -2.95 * w, 2, -2.3 * w, 3.2, -1.7 * w);
    ctx.quadraticCurveTo(L * 0.62, -1.12 * w, L - 1.5, -1.02 * w);
    ctx.quadraticCurveTo(L - 0.2, -1.42 * w, L, -0.55 * w);
    ctx.quadraticCurveTo(L + 0.36, 0, L, 0.55 * w);
    ctx.quadraticCurveTo(L - 0.2, 1.42 * w, L - 1.5, 1.02 * w);
    ctx.quadraticCurveTo(L * 0.62, 1.12 * w, 3.2, 1.7 * w);
    ctx.bezierCurveTo(2, 2.3 * w, 0.4, 2.95 * w, -1.6, 2.3 * w);
    ctx.closePath();
  }
  function crHW(x, L) { return x < 3.2 ? 1.7 : x < L * 0.62 ? lerp(1.7, 1.14, (x - 3.2) / (L * 0.62 - 3.2)) : lerp(1.14, 1.04, (x - L * 0.62) / (L - 1.5 - L * 0.62)); }
  function crTeeth(ctx, L, x0, x1, n, out, w) {                       // teeth along both edges of a jaw: standing out over the edge (out > 0) or in from it
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, i / (n - 1)), o = out * (i % 3 === 1 ? 1.3 : i & 1 ? 0.75 : 1);
      for (const s of [-1, 1]) { const h = crHW(x + (s > 0 ? 0.3 : 0), L) * w; ctx.moveTo(x - 0.24, s * h); ctx.lineTo(x + 0.04, s * (h + o)); ctx.lineTo(x + 0.3, s * h); }
    }
  }
  CUSTOM.crocodile = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, lunge = jab(atk, 0.22), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, scute = T(k.scute), belly = T(k.belly), mouth = T(k.mouth), mouthD = T(k.mouthD), tooth = T(k.tooth), claw = T(k.claw), water = T(k.water), white = T('#ffffff');
    // the death roll: once over along its length while the jaws hold
    const roll = cast > 0 ? smooth(1 - cast) * TAU : 0, rc = cos(roll), rs = sin(roll), tuck = cast > 0 ? sin(roll * 0.5) : 0;
    const gape = down ? 0.22 : cast > 0 ? 0 : Math.max(wind * 0.95, atk >= 0 && atk < 0.18 ? (1 - atk / 0.18) * 0.95 : 0, atk < 0 ? 0.07 + 0.06 * sin(t * 0.7 + id) : 0);
    const ph = down ? 1 : GAMP > 0 ? GSTEP * 0.5 : t * 1.1 + id, amp = down ? 1.3 : 0.3 + GAMP * 1.1 + tuck * 1.2;
    const reach = lunge * 3.6 - wind * 1.4;
    CR.n = 13;
    for (let i = 0; i < 13; i++) {
      const m = i / 12, tl = Math.max(0, (i - 5) / 7);
      CR.x[i] = 5 - i * 2.05 + reach * (1 - m) * (1 - m) * 0.7;
      CR.y[i] = sin(ph - i * 0.55) * amp * (0.12 + tl * 1.5) + (down ? sin(i * 0.7 + 0.4) * 1.5 * m : 0);
      CR.w[i] = CR_W[i];
    }
    // ---- the water it drags round with it as it rolls
    if (cast > 0) {
      const a0 = roll * 1.2;
      glow(ctx, -2, 0, 15, water, 0.2 * cast);
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.ellipse(-2, 0, 13 + j * 2.6, 8.5 + j * 2, 0, a0 + j * 2.1, a0 + j * 2.1 + 1.7); faint(ctx, j === 1 ? white : water, 1.6 - j * 0.3, cast * 0.8); }
    }
    // ---- legs: short and splayed, the elbows out, the feet clawed
    for (let j = 0; j < 2; j++) {
      const i = j ? 5 : 1; dirAt(CR, i);
      const x = CR.x[i], y = CR.y[i], w = CR.w[i], rx = -FY, ry = FX;
      for (const s of [-1, 1]) {
        const st = down ? 0 : GAMP > 0 ? sin(GSTEP + (j ? PI : 0) + (s > 0 ? PI : 0)) * GAMP : 0;
        const fwd = (j ? -0.9 : 1.5) + st * 2.4 + (j ? 0 : lunge * 1.4 - wind * 0.5), out = (w + (j ? 3.4 : 3.1) + (down ? 1.1 : 0)) * (1 - tuck * 0.45);
        const eo = (w + 1.5) * (1 - tuck * 0.3), ex = x + rx * s * eo + FX * fwd * 0.15, ey = y + ry * s * eo + FY * fwd * 0.15;
        const fx = x + rx * s * out + FX * fwd, fy = y + ry * s * out + FY * fwd;
        limb(ctx, x + rx * s * w * 0.5, y + ry * s * w * 0.5, ex, ey, j ? 1.9 : 1.7, hide);
        limb(ctx, ex, ey, fx, fy, j ? 1.3 : 1.15, hide);
        // the foot: long toes splayed out from a small pad, each ending in a dark claw
        const fa = Math.atan2(FY, FX) + s * (j ? 0.6 : 0.4), nt = j ? 4 : 5;
        ctx.beginPath(); for (let n = 0; n < nt; n++) { const a = fa + (n - (nt - 1) / 2) * 0.42; thorn(ctx, fx + cos(a) * 0.3, fy + sin(a) * 0.3, a, 1.9 - abs(n - (nt - 1) / 2) * 0.2, 0.34); } FS(ctx, hide);
        ctx.beginPath(); for (let n = 0; n < nt; n++) { const a = fa + (n - (nt - 1) / 2) * 0.42, l = 2.2 - abs(n - (nt - 1) / 2) * 0.2; ctx.moveTo(fx + cos(a) * (l - 0.55), fy + sin(a) * (l - 0.55)); ctx.lineTo(fx + cos(a) * l, fy + sin(a) * l); } ink(ctx, claw, 0.32);
        ell(ctx, fx, fy, 0.75, 0.7, hide);
      }
    }
    // ---- the body
    ribbon(ctx, CR, hide);
    // the pale belly, turned up as it rolls
    if (rc < 0.35) {
      const off = -rs * 0.5, wk = Math.min((0.35 - rc) / 1.35 * 0.95, 1 - abs(off));
      for (let i = 0; i < 13; i++) { dirAt(CR, i); CB.x[i] = CR.x[i] - FY * off * CR.w[i]; CB.y[i] = CR.y[i] + FX * off * CR.w[i]; CB.w[i] = CR.w[i]; }
      CB.n = 13; ribbon(ctx, CB, belly, true, wk);
      ctx.beginPath(); for (let i = 1; i < 11; i++) { dirAt(CB, i); const w = CB.w[i] * wk * 0.9; ctx.moveTo(CB.x[i] - FY * w, CB.y[i] + FX * w); ctx.lineTo(CB.x[i] + FY * w, CB.y[i] - FX * w); } faint(ctx, lib.inkOf(belly), 0.35, 0.7);
    }
    // the armour of its back: rows of raised scutes, two crests down the tail that run into one
    if (rc > -0.25) {
      const off = rs * 0.5, sq = Math.max(0.15, rc), al = clamp01((rc + 0.25) / 0.5);
      ctx.beginPath();
      for (let h = 0; h < 11; h++) {
        const i = h >> 1, f = (h & 1) * 0.5; dirAt(CR, i);
        const x = lerp(CR.x[i], CR.x[i + 1], f), y = lerp(CR.y[i], CR.y[i + 1], f), w = lerp(CR.w[i], CR.w[i + 1], f), rx = -FY, ry = FX, ang = Math.atan2(FY, FX);
        for (const o of (h < 2 ? CR_NUCH : CR_ROWS)) {
          const d = (o * sq + off) * w, px = x + rx * d, py = y + ry * d, rr = h < 2 ? 0.95 : 0.7;
          ctx.moveTo(px + FX * rr, py + FY * rr); ctx.ellipse(px, py, rr, (h < 2 ? 0.7 : 0.48) * sq + 0.1, ang, 0, TAU);
        }
      }
      for (let i = 6; i < 12; i++) {
        dirAt(CR, i); const w = CR.w[i], rx = -FY, ry = FX;
        for (const o of (i < 9 ? [-0.42, 0.42] : [0])) { const d = (o * sq + off) * w, px = CR.x[i] + rx * d, py = CR.y[i] + ry * d; thorn(ctx, px + FX * 0.7, py + FY * 0.7, Math.atan2(-FY, -FX), 1.6 - (i - 6) * 0.12, 0.45); }
      }
      fade(ctx, scute, al); faint(ctx, lite, 0.3, al * 0.5);
    }
    // ---- the head
    dirAt(CR, 0);
    const L = 9.4, hroll = cast > 0 ? rs * 0.25 : 0;
    SV(ctx); ctx.translate(CR.x[0] + FX * 0.9, CR.y[0] + FY * 0.9); RT(ctx, Math.atan2(FY, FX) + (down ? 0.3 : S.look * 0.45) + hroll);
    if (gape > 0.08) {
      // the lower jaw, the mouth inside it and its teeth
      crJaw(ctx, L, 1.06); FS(ctx, hide);
      ctx.beginPath(); ctx.moveTo(0.4, -1.75); ctx.quadraticCurveTo(L * 0.6, -0.95, L - 0.7, -0.42); ctx.quadraticCurveTo(L - 0.25, 0, L - 0.7, 0.42); ctx.quadraticCurveTo(L * 0.6, 0.95, 0.4, 1.75); ctx.closePath(); ctx.fillStyle = mouth; ctx.fill();
      ell(ctx, 1.4, 0, 1.6, 1.1, mouthD);
      crTeeth(ctx, L, 2.4, L - 0.9, 9, -0.55, 0.82); ctx.fillStyle = tooth; ctx.fill(); ctx.strokeStyle = lib.inkOf(tooth); ctx.lineWidth = 0.25 * lib.pk(); ctx.stroke(); pen(ctx);
      SV(ctx); ctx.translate(-1.6, 0); ctx.scale(1 - gape * 0.42, 1); ctx.translate(1.6, 0);      // the upper jaw tipped up: shorter from above
    }
    crJaw(ctx, L, 1); FS(ctx, hide);
    crTeeth(ctx, L, 3, L - 0.9, 9, 0.42, 1); ctx.fillStyle = tooth; ctx.fill(); ctx.strokeStyle = lib.inkOf(tooth); ctx.lineWidth = 0.25 * lib.pk(); ctx.stroke(); pen(ctx);
    // the bony table of the skull, the knobbled snout, the nostrils on their bulb
    ctx.beginPath(); ctx.moveTo(-1.5, -1.2); ctx.lineTo(0.9, -1.0); ctx.lineTo(0.9, 1.0); ctx.lineTo(-1.5, 1.2); ctx.closePath(); wash(ctx, scute, 0.55);
    ctx.beginPath(); for (let i = 0; i < CR_DOTS.length; i += 2) { ctx.moveTo(CR_DOTS[i] + 0.22, CR_DOTS[i + 1]); ctx.arc(CR_DOTS[i], CR_DOTS[i + 1], 0.22, 0, TAU); } wash(ctx, dark, 0.8);
    ctx.beginPath(); ctx.moveTo(3.2, -1.55); ctx.quadraticCurveTo(L * 0.62, -0.98, L - 1.5, -0.9); ctx.moveTo(3.2, 1.55); ctx.quadraticCurveTo(L * 0.62, 0.98, L - 1.5, 0.9); faint(ctx, lite, 0.35, 0.6);
    ell(ctx, L - 0.75, 0, 0.66, 0.6, hide);
    ctx.fillStyle = T('#141a10'); ctx.beginPath(); ctx.ellipse(L - 0.6, -0.24, 0.16, 0.12, 0, 0, TAU); ctx.ellipse(L - 0.6, 0.24, 0.16, 0.12, 0, 0, TAU); ctx.fill();
    if (gape > 0.08) RS(ctx);
    // the eyes, high on their knobs at the back of the skull
    const ex0 = gape > 0.08 ? -1.6 + 1.9 * (1 - gape * 0.42) : 0.3;
    for (const s of [-1, 1]) ell(ctx, ex0, s * 1.55, 1, 0.82, hide);
    if (cast > 0 && rc < 0.35) { crJaw(ctx, L, 1); wash(ctx, belly, (0.35 - rc) / 1.35 * 0.85); }
    else iris(ctx, S, ex0 + 0.15, 1.55, 0.42, k.eye, true);
    if (!down && atk >= 0.12 && atk < 0.55) snap(ctx, L + 1.4, 0, 2.8, 1 - (atk - 0.12) / 0.43);
    RS(ctx);
    if (down) return;
    // ---- spray thrown off the roll
    if (cast > 0) { ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = roll * 1.3 + i * TAU / 9, r = 9 + rnd(i * 3.3) * 5 + (1 - cast) * 4, x = -2 + cos(a) * r * 1.3, y = sin(a) * r * 0.8; ctx.moveTo(x + 0.5, y); ctx.arc(x, y, 0.5, 0, TAU); } wash(ctx, white, cast * 0.85); }
  };

  // ================= the red oni =================
  // the iron club: its grip at (x, y), pointing a, len long; a ring at its butt, a cord-bound grip, a studded iron head
  function kanabo(ctx, x, y, a, len, iron, ironL, stud, wrap) {
    const c = cos(a), s = sin(a), nx = -s, ny = c, k = Math.min(1, len / 12);
    ctx.beginPath(); ctx.arc(x - c * 2.1, y - s * 2.1, 0.75, 0, TAU); ink(ctx, OUT, 0.9); ctx.beginPath(); ctx.arc(x - c * 2.1, y - s * 2.1, 0.75, 0, TAU); ink(ctx, ironL, 0.45);
    limb(ctx, x - c * 1.5, y - s * 1.5, x + c * 2.4 * k, y + s * 2.4 * k, 1.15, wrap);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const m = -1.2 + i * 0.95 * k; ctx.moveTo(x + c * m + nx * 0.55, y + s * m + ny * 0.55); ctx.lineTo(x + c * (m + 0.5) - nx * 0.55, y + s * (m + 0.5) - ny * 0.55); } ink(ctx, OUT, 0.3);
    const b0 = 2.4 * k, w0 = 0.85, w1 = 1.75, bx = x + c * b0, by = y + s * b0, ex = x + c * len, ey = y + s * len;
    ctx.beginPath(); ctx.moveTo(bx + nx * w0, by + ny * w0); ctx.lineTo(ex + nx * w1, ey + ny * w1);
    ctx.quadraticCurveTo(ex + c * 1.5, ey + s * 1.5, ex - nx * w1, ey - ny * w1); ctx.lineTo(bx - nx * w0, by - ny * w0); ctx.closePath(); FS(ctx, iron);
    ctx.beginPath(); ctx.moveTo(bx + nx * w0 * 0.35, by + ny * w0 * 0.35); ctx.lineTo(ex + nx * w1 * 0.4 + c * 0.6, ey + ny * w1 * 0.4 + s * 0.6); faint(ctx, ironL, 0.5, 0.8);
    ctx.beginPath(); ctx.moveTo(bx - nx * w0 * 0.4, by - ny * w0 * 0.4); ctx.lineTo(ex - nx * w1 * 0.45, ey - ny * w1 * 0.45); faint(ctx, OUT, 0.4, 0.45);
    ctx.beginPath(); ctx.moveTo(bx + nx * 1.1, by + ny * 1.1); ctx.lineTo(bx - nx * 1.1, by - ny * 1.1); inked(ctx, ironL, 0.7);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const d = lerp(b0 + 0.9, len - 0.5, (i + 0.6) / 6.4), w = lerp(w0, w1, (d - b0) / Math.max(0.1, len - b0)) * 0.62;
      for (const o of [-1, 0, 1]) { if (o === 0 && i % 2) continue; const px = x + c * d + nx * w * o, py = y + s * d + ny * w * o; ctx.moveTo(px + 0.34, py); ctx.arc(px, py, 0.34, 0, TAU); }
    }
    ctx.fillStyle = stud; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 0.25 * lib.pk(); ctx.stroke(); pen(ctx);
  }
  CUSTOM.oni = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const a = S.atk, wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const red = P.cloth, redD = P.clothD, redL = P.clothL, hair = T(k.hair), hairL = T(k.hairL), horn = T(k.horn), tiger = T(k.tiger), stripe = T(k.stripe), iron = T(k.iron), ironL = T(k.ironL), stud = T(k.stud), wrap = T(k.wrap), tusk = T(k.tusk), gold = T(k.gold), dust = T(k.dust), white = T('#ffffff');
    // the club: where its grip is, the way it points, how long it looks (shorter when it is raised high)
    let gx = 3.2 + walk * 0.3, gy = 4.4, ga = PI - 0.34, gl = 12.6, sweep = 0, two = 0, smash = 0, ring = 0;
    gx = lerp(gx, 0, wind); gy = lerp(gy, 7.2, wind); ga = lerp(ga, PI * 0.7, wind);
    if (a >= 0) {
      if (a < 0.3) { const e = easeOut(a / 0.3); gx = lerp(0, 6.6, e); gy = lerp(7.2, 1.2, e); ga = lerp(PI * 0.7, -0.7, e); sweep = e; }
      else { const e = smooth((a - 0.3) / 0.7); gx = lerp(6.6, 3.2, e); gy = lerp(1.2, 4.4, e); ga = lerp(-0.7, PI - 0.34, e); sweep = 1 - e; }
    }
    if (cast > 0) {                                                   // Iron Club: up over the head in both hands, then down in front like a falling tree
      const p = 1 - cast; two = 1;
      if (p < 0.2) { const e = smooth(p / 0.2); gx = lerp(gx, 1.4, e); gy = lerp(gy, 0.6, e); ga = lerp(ga, PI, e); gl = lerp(gl, 12.6 * cos(0.95), e); }
      else {
        const q = smooth(clamp01((p - 0.2) / 0.12)), cp = cos(lerp(0.95, PI, q));
        gx = lerp(1.4, 6.6, q); gy = lerp(0.6, 0.5, q); ga = cp > 0 ? PI : 0.04; gl = 12.6 * Math.max(0.16, abs(cp)); smash = q; ring = clamp01((p - 0.22) / 0.6);
      }
    }
    if (down) { gx = 2; gy = 8.6; ga = 0.45; gl = 12.6; }
    const lean = sweep * 0.9 + smash * 1.4 - wind * 0.6;
    ctx.translate(lean * 0.6, 0);
    const cex = gx + cos(ga) * gl, cey = gy + sin(ga) * gl;          // the club's end
    // ---- the ground split where Iron Club came down
    if (ring > 0) {
      const rr = 3 + ring * 11, al = 1 - ring;
      glow(ctx, cex, cey, rr + 3, dust, 0.4 * al);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + 0.4, l = 2.6 + ring * 4 + rnd(i * 3.1) * 2; ctx.moveTo(cex, cey); ctx.lineTo(cex + cos(q + 0.2) * l * 0.5, cey + sin(q + 0.2) * l * 0.5); ctx.lineTo(cex + cos(q) * l, cey + sin(q) * l); } faint(ctx, T('#2a1a10'), 0.8, Math.min(1, al * 2));
      ctx.beginPath(); ctx.arc(cex, cey, rr, 0, TAU); faint(ctx, white, 1.8 * al + 0.3, al * 0.8);
      ctx.beginPath(); ctx.arc(cex, cey, rr * 0.7, 0, TAU); faint(ctx, dust, 2.4, al * 0.6);
    }
    // ---- big bare feet
    for (const s of [-1, 1]) {
      const fx = down ? -0.4 + s * 0.6 : 1.4 + walk * s * 3 - smash * 0.6, fy = s * (3.7 + (down ? 1.2 : 0));
      ell(ctx, fx, fy, 2.4, 1.7, red);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(fx + 2.5, fy + i * 0.62); ctx.arc(fx + 2.2, fy + i * 0.62, 0.34, 0, TAU); } wash(ctx, T(k.nail), 0.9);
    }
    // ---- the tiger skin wrapped round its hips, seen behind its back, and the tiger's tail hung from it
    const tw = down ? 1.4 : sin(t * 2 + id) * 0.8 + walk * 0.9;
    tube(ctx, -4.8, 0.8, -7.8, 1.8 + tw * 0.4, -9.8, 3.6 + tw, 1.5, tiger);
    ctx.beginPath(); for (const m of [0.3, 0.5, 0.7]) { const x = qx(-4.8, -7.8, -9.8, m), y = qx(0.8, 1.8 + tw * 0.4, 3.6 + tw, m); ctx.moveTo(x - 0.6, y - 0.6); ctx.lineTo(x + 0.4, y + 0.6); } ink(ctx, stripe, 0.55);
    ell(ctx, -10, 3.8 + tw, 0.9, 0.8, stripe);
    ctx.beginPath(); ctx.ellipse(-2.4, 0, 3.8, 5.7, 0, 0, TAU); FS(ctx, tiger);
    ctx.beginPath();
    for (let i = 0; i < 9; i++) { const an = PI - 1.25 + i * 2.5 / 8, ex = -2.4 + cos(an) * 3.6, ey = sin(an) * 5.5, ix = -2.4 + cos(an) * 2.3, iy = sin(an) * 3.7; ctx.moveTo(ex, ey); ctx.quadraticCurveTo((ex + ix) / 2 + sin(an) * 0.5, (ey + iy) / 2 - cos(an) * 0.5, ix, iy); }
    ink(ctx, stripe, 0.75);
    // ---- the torso: broad, red, hard with muscle
    ell(ctx, 0.2, 0, 4.4, 6.2, red);
    ctx.beginPath();
    for (const s of [-1, 1]) { ctx.moveTo(3, s * 4.6); ctx.quadraticCurveTo(3.9, s * 1.8, 2.4, s * 0.3); ctx.moveTo(-0.8, s * 4.3); ctx.quadraticCurveTo(-2.6, s * 2.6, -1.2, s * 0.9); }
    ctx.moveTo(-0.6, 0); ctx.lineTo(-3.6, 0); ink(ctx, redD, 0.5);
    ctx.beginPath(); ctx.ellipse(0.8, 0, 2.6, 4.2, 0, 0, TAU); wash(ctx, redL, 0.22);
    for (const s of [-1, 1]) ell(ctx, 0.6, s * 5.4, 2.4, 2.2, red);
    // ---- the club, then the arms that hold it
    const hx = 4.3 + lean * 0.5, ha = down ? 0.5 : S.look * 0.5 + sweep * 0.12;
    if (a >= 0 && a < 0.6 && sweep > 0.05) {
      const R = Math.sqrt((cex - 0.6) * (cex - 0.6) + (cey - 4.4) * (cey - 4.4)), a0 = Math.atan2(cey - 4.4, cex - 0.6), al = 1 - a / 0.6;
      ctx.beginPath(); ctx.arc(0.6, 4.4, R, a0, a0 + 1.5); faint(ctx, white, 3.4, 0.35 * al); faint(ctx, ironL, 0.9, 0.7 * al);
    }
    kanabo(ctx, gx, gy, ga, gl, iron, ironL, stud, wrap);
    elbow(0.6, 5.4, gx, gy, 4.2, 4, 1);
    limb(ctx, 0.6, 5.4, EX, EY, 2.6, red); limb(ctx, EX, EY, gx, gy, 2.3, red);
    ctx.beginPath(); ctx.moveTo(lerp(0.6, EX, 0.55) + 0.9, lerp(5.4, EY, 0.55) - 0.6); ctx.lineTo(lerp(0.6, EX, 0.55) - 0.9, lerp(5.4, EY, 0.55) + 0.6); inked(ctx, gold, 0.8);
    ell(ctx, gx, gy, 1.55, 1.45, redD);
    let lx = 4.6 - sweep * 2.6 + wind * 0.3, ly = -4.4 - sweep * 2.4;
    if (two) { lx = gx - cos(ga) * 1.5; ly = gy - sin(ga) * 1.5; }
    if (down) { lx = 2; ly = -9.6; }
    elbow(0.6, -5.4, lx, ly, 4.2, 4, -1);
    limb(ctx, 0.6, -5.4, EX, EY, 2.6, red); limb(ctx, EX, EY, lx, ly, 2.3, red);
    ctx.beginPath(); ctx.moveTo(lerp(0.6, EX, 0.55) + 0.9, lerp(-5.4, EY, 0.55) + 0.6); ctx.lineTo(lerp(0.6, EX, 0.55) - 0.9, lerp(-5.4, EY, 0.55) - 0.6); inked(ctx, gold, 0.8);
    ell(ctx, lx, ly, 1.55, 1.45, redD);
    // ---- the head: gold rings in its ears, a wild shock of black hair, a scowl, tusks, and two great horns
    SV(ctx); ctx.translate(hx, 0); RT(ctx, ha); ctx.scale(1.32, 1.32);
    for (const s of [-1, 1]) { poly(ctx, [0.2, s * 2.1, -0.8, s * 3.2, -1.2, s * 1.9], red); ctx.beginPath(); ctx.arc(-0.8, s * 2.9, 0.5, 0, TAU); inked(ctx, gold, 0.32); }
    ell(ctx, 0.3, 0, 2.5, 2.35, red);
    ctx.beginPath(); ctx.moveTo(0.1, -2.1);
    for (let i = 0; i <= 10; i++) { const an = -PI * 0.5 - i * PI / 10, r1 = 2 + (i & 1 ? 0.1 : 0.7) + (down ? 0 : sin(t * 3 + i + id) * 0.1); ctx.quadraticCurveTo(-0.8 + cos(an + 0.16) * 1.8, sin(an + 0.16) * 1.8, -0.8 + cos(an) * r1, sin(an) * r1); }
    ctx.quadraticCurveTo(-0.2, 1.6, 0.1, 2.1); ctx.quadraticCurveTo(1, 0, 0.1, -2.1); ctx.closePath(); FS(ctx, hair);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(0.4, i * 0.7); ctx.quadraticCurveTo(-0.8, i * 0.9, -2.5, i * 1.1); } faint(ctx, hairL, 0.35, 0.8);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.75, s * 1.65); ctx.quadraticCurveTo(1.05, s * 1.1, 1.25, s * 0.35); } inked(ctx, redD, 0.5);
    if (!down) fireEyes(ctx, 1.55, 0.95, 0.4, T(k.eye), 0.8 + sweep + smash); else shut(ctx, 1.55, 0.95, 0.42);
    ell(ctx, 2.25, 0, 0.55, 0.75, redL);
    ctx.beginPath(); ctx.moveTo(2.65, -1.4); ctx.quadraticCurveTo(3, 0, 2.65, 1.4); ink(ctx, OUT, 0.5);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(2.5, s * 0.85); ctx.quadraticCurveTo(3.2, s * 0.95, 3.6, s * 1.5); ctx.lineTo(2.7, s * 1.35); ctx.closePath(); FS(ctx, tusk); }
    // the horns, out of the hair at the brow, sweeping out to the sides
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(0.05, s * 1.3); ctx.quadraticCurveTo(0.2, s * 3.1, 2.1, s * 4); ctx.quadraticCurveTo(1.3, s * 2.5, 1.15, s * 0.8); ctx.closePath(); FS(ctx, horn);
      ctx.beginPath(); for (const m of [0.36, 0.62]) { const x = qx(0.05, 0.2, 2.1, m), y = qx(s * 1.3, s * 3.1, s * 4, m), ix = qx(1.15, 1.3, 2.1, m), iy = qx(s * 0.8, s * 2.5, s * 4, m); ctx.moveTo(x, y); ctx.lineTo(lerp(x, ix, 0.85), lerp(y, iy, 0.85)); } ink(ctx, lib.inkOf(horn), 0.25);
    }
    RS(ctx);
    if (down) return;
    // ---- the blow landing, and the stars knocked out of it
    if (ring > 0) { const al = 1 - ring; ctx.beginPath(); for (let i = 0; i < 4; i++) { const q = i * TAU / 4 + ring * 2, r = 3.2 + ring * 5; star4(ctx, cex + cos(q) * r, cey + sin(q) * r, 1.1 * al + 0.3); } wash(ctx, T('#fff4c0'), al); glow(ctx, cex, cey, 3 + ring * 3, T('#fff4c0'), 0.5 * al); }
    if (a > 0.2 && a < 0.5) snap(ctx, cex + cos(ga) * 0.5, cey + sin(ga) * 0.5, 3, 1 - (a - 0.2) / 0.3);
  };

  // ================= the sand shark =================
  // a shark that swims through the dunes as through water: a sand-pale back, a tall dark fin, a bow wave of sand thrown off its snout
  const SK = spine(12), SK_W = [1.05, 2.3, 3.05, 3.5, 3.65, 3.5, 3.1, 2.55, 1.95, 1.4, 0.92, 0.56];
  const SK_MOTT = [2, -0.35, 0.5, 3, 0.4, 0.45, 4, -0.1, 0.55, 5, 0.42, 0.4, 6, -0.4, 0.42, 7, 0.15, 0.38, 8, -0.2, 0.3, 9, 0.3, 0.26];
  const SKB = [];
  CUSTOM.sandshark = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, bite = jab(atk, 0.22), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    // the Breach: up out of the dune, jaws wide, the sand thrown off it all round
    const p = cast > 0 ? 1 - cast : 0, rise = cast > 0 ? sin(Math.min(1, p * 1.25) * PI) : 0, burst = cast > 0 ? clamp01(p * 1.3) : 0;
    const gape = down ? 0.12 : Math.max(bite * 0.9, wind * 0.6, rise);
    const back = P.cloth, dark = P.clothD, lite = P.clothL, mott = T(k.mottle), sand = T(k.sand), sandD = T(k.sandD), sandL = T(k.sandL), mouth = T(k.mouth), tooth = T(k.tooth), eye = T(k.eye), fin = T(k.fin), scar = T(k.scar), blood = T(k.blood), white = T('#ffffff');
    const ph = down ? 1.2 : GAMP > 0 ? GSTEP * 0.55 : t * 1.5 + id, amp = down ? 0.8 : 0.45 + GAMP * 1.2 + wind * 0.4;
    const reach = bite * 3.4 - wind * 1.8 + rise * 1.6;
    SK.n = 12;
    for (let i = 0; i < 12; i++) {
      const m = i / 11;
      SK.x[i] = 10.2 + reach * (1 - m) * (1 - m) - i * 2.1;
      SK.y[i] = sin(ph - i * 0.5) * amp * m * m * 2.2 + (down ? sin(i * 0.6 + 0.3) * 1.3 * m : 0);
      SK.w[i] = SK_W[i];
    }
    SK.x[0] -= gape * 2.4; SK.x[1] -= gape * 0.9;                    // the snout tipped up to bite: shorter from above
    const surge = down ? 0 : clamp01(0.45 + GAMP * 0.7 + bite * 0.5 + wind * 0.3) * (1 - rise * 0.8);     // how hard it ploughs the sand
    if (!down) glow(ctx, 1, 0, 16, sand, 0.2);
    // ---- the dune burst open round it
    if (burst > 0) {
      const R = 6 + burst * 15, al = 1 - burst;
      glow(ctx, 2, 0, R + 4, sand, 0.4 * al);
      ctx.beginPath(); ctx.arc(2, 0, R, 0, TAU); faint(ctx, sandD, 2.6 * al + 0.5, 0.85 * al);
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + 0.3, r = R * (0.78 + rnd(i * 2.3) * 0.34), x = 2 + cos(q) * r, y = sin(q) * r, z = 0.8 + rnd(i * 5.1) * 0.9; ctx.moveTo(x + z, y); ctx.ellipse(x, y, z, z * 0.72, q, 0, TAU); }
      fade(ctx, sand, Math.min(1, al * 1.6));
    }
    if (rise > 0) { const u = 1 + rise * 0.12; ctx.scale(u, u); }
    // ---- the furrow it ploughs, and the wake spreading behind it
    { const A = lib.alpha(); ctx.globalAlpha = A * (down ? 0.35 : 0.4 * (1 - rise * 0.5)); ribbon(ctx, SK, sandD, true, 1.45); ctx.globalAlpha = A; }
    if (!down) {
      dirAt(SK, 8);
      ctx.beginPath();
      for (const s of [-1, 1]) { const x = SK.x[8] - FY * s * SK.w[8] * 1.3, y = SK.y[8] + FX * s * SK.w[8] * 1.3; ctx.moveTo(x, y); ctx.quadraticCurveTo(x - FX * 6 - FY * s * 1.4, y - FY * 6 + FX * s * 1.4, x - FX * 11 - FY * s * 4.6, y - FY * 11 + FX * s * 4.6); }
      faint(ctx, sandL, 1.3, 0.3 + surge * 0.45);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const q = (t * 0.9 + i / 8 + id * 0.21) % 1, s = i & 1 ? 1 : -1, x = SK.x[8] - FX * q * 11 - FY * s * (SK.w[8] * 1.3 + q * q * 4.6), y = SK.y[8] - FY * q * 11 + FX * s * (SK.w[8] * 1.3 + q * q * 4.6), r = 0.45 * (1 - q) + 0.12; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      wash(ctx, sandL, 0.5 + surge * 0.4);
    }
    // ---- the pectoral fins, swept back, half under the sand
    dirAt(SK, 3);
    for (const s of [-1, 1]) {
      const x = SK.x[3], y = SK.y[3], rx = -FY * s, ry = FX * s, w = SK.w[3], f = (1 + rise * 0.3) * (down ? 0.8 : 1);
      const tx = x + rx * (w + 5 * f) - FX * 4.4, ty = y + ry * (w + 5 * f) - FY * 4.4;
      ctx.beginPath(); ctx.moveTo(x + rx * w * 0.6 + FX * 1.6, y + ry * w * 0.6 + FY * 1.6);
      ctx.quadraticCurveTo(x + rx * (w + 3) + FX * 0.6, y + ry * (w + 3) + FY * 0.6, tx, ty);
      ctx.quadraticCurveTo(x + rx * (w + 1.2) - FX * 1.8, y + ry * (w + 1.2) - FY * 1.8, x + rx * w * 0.6 - FX * 1.6, y + ry * w * 0.6 - FY * 1.6);
      ctx.closePath(); FS(ctx, back);
    }
    // ---- the bow wave: sand heaped up either side of the snout and thrown aside, widening back along the flanks
    if (surge > 0.05) for (const s of [-1, 1]) {
      const W = SKB; W.length = 0;
      for (let i = 0; i <= 5; i++) { dirAt(SK, i); const o = SK.w[i] + (0.3 + i * 0.42) * surge, b = i * 0.25 * surge; W.push(SK.x[i] - FY * s * o - FX * b, SK.y[i] + FX * s * o - FY * b); }
      for (let i = 5; i >= 0; i--) { dirAt(SK, i); const o = SK.w[i] * 0.75; W.push(SK.x[i] - FY * s * o, SK.y[i] + FX * s * o); }
      loop(ctx, W); fade(ctx, sand, 0.9);
      ctx.beginPath(); for (let i = 0; i <= 5; i++) { const x = W[i * 2], y = W[i * 2 + 1]; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } faint(ctx, sandL, 0.7, 0.8);
      // the sand it throws
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const q = (t * 1.6 + i / 6 + id * 0.37 + (s > 0 ? 0.5 : 0)) % 1, j = 1 + (i % 4); dirAt(SK, j); const o = SK.w[j] + (0.3 + j * 0.42) * surge + q * 3.2 * surge, x = SK.x[j] - FY * s * o - FX * q * 2.4, y = SK.y[j] + FX * s * o - FY * q * 2.4, r = 0.5 * (1 - q) + 0.15; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      wash(ctx, sandL, 0.95);
    }
    // ---- the jaws, when it opens them: in front of the snout that tips up out of the way
    dirAt(SK, 0);
    const ma = Math.atan2(FY, FX), mx = SK.x[0] + FX * (0.3 + gape * 0.9), my = SK.y[0] + FY * (0.3 + gape * 0.9);
    if (gape > 0.1) {
      const rxm = 1.1 + gape * 1.2, rym = 1.5 + gape * 1.5;
      SV(ctx); ctx.translate(mx, my); RT(ctx, ma);
      ctx.beginPath(); ctx.ellipse(0, 0, rxm, rym, 0, 0, TAU); ctx.fillStyle = mouth; ctx.fill(); ctx.strokeStyle = lib.inkOf(back); ctx.lineWidth = 0.6 * lib.pk(); ctx.stroke(); pen(ctx);
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const q = -1.25 + i * 2.5 / 8, cx = cos(q) * rxm, cy = sin(q) * rym, ix = -cos(q), iy = -sin(q), l = 0.55 + gape * 0.25; ctx.moveTo(cx - iy * 0.26, cy + ix * 0.26); ctx.lineTo(cx + ix * l, cy + iy * l); ctx.lineTo(cx + iy * 0.26, cy - ix * 0.26); }
      ctx.fillStyle = tooth; ctx.fill();
      if (bite > 0.2) glow(ctx, rxm * 0.6, 0, 2.2, blood, 0.35 * bite);
      RS(ctx);
    }
    // ---- the tail: a crescent, the upper lobe longer
    dirAt(SK, 11);
    { const x = SK.x[11], y = SK.y[11], rx = -FY, ry = FX, bx = -FX, by = -FY;
      ctx.beginPath(); ctx.moveTo(x + rx * 0.6, y + ry * 0.6);
      ctx.quadraticCurveTo(x + bx * 2.4 + rx * 2.4, y + by * 2.4 + ry * 2.4, x + bx * 5.8 + rx * 5, y + by * 5.8 + ry * 5);
      ctx.quadraticCurveTo(x + bx * 3.4 + rx * 1.6, y + by * 3.4 + ry * 1.6, x + bx * 2.6, y + by * 2.6);
      ctx.quadraticCurveTo(x + bx * 3.4 - rx * 1.2, y + by * 3.4 - ry * 1.2, x + bx * 4.2 - rx * 3.2, y + by * 4.2 - ry * 3.2);
      ctx.quadraticCurveTo(x + bx * 1.6 - rx * 1.8, y + by * 1.6 - ry * 1.8, x - rx * 0.6, y - ry * 0.6);
      ctx.closePath(); FS(ctx, back); }
    // ---- the body: sand-coloured, darker down the spine, blotched, scarred
    ribbon(ctx, SK, back);
    { const A = lib.alpha(); ctx.globalAlpha = A * 0.45; ribbon(ctx, SK, dark, true, 0.42); ctx.globalAlpha = A; }
    ctx.beginPath();
    for (let i = 0; i < SK_MOTT.length; i += 3) { const j = SK_MOTT[i]; dirAt(SK, j); const w = SK.w[j], x = SK.x[j] - FY * SK_MOTT[i + 1] * w, y = SK.y[j] + FX * SK_MOTT[i + 1] * w, r = SK_MOTT[i + 2]; ctx.moveTo(x + r * 1.4, y); ctx.ellipse(x, y, r * 1.4, r, Math.atan2(FY, FX), 0, TAU); }
    wash(ctx, mott, 0.7);
    dirAt(SK, 6);
    ctx.beginPath();
    for (let j = 0; j < 3; j++) { const o = (0.05 + j * 0.22) * SK.w[6], x = SK.x[6] - FY * o + FX * (1.4 - j * 0.6), y = SK.y[6] + FX * o + FY * (1.4 - j * 0.6); ctx.moveTo(x - FY * 0.9, y + FX * 0.9); ctx.quadraticCurveTo(x + FX * 0.6, y + FY * 0.6, x + FY * 1.1, y - FX * 1.1); }
    faint(ctx, scar, 0.4, 0.85);
    // the gill slits
    dirAt(SK, 2);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = SK.x[2] + FX * (1.2 - i * 0.65) - FY * s * SK.w[2] * 0.5, y = SK.y[2] + FY * (1.2 - i * 0.65) + FX * s * SK.w[2] * 0.5; ctx.moveTo(x - FY * s * 0.5, y + FX * s * 0.5); ctx.quadraticCurveTo(x - FX * 0.3, y - FY * 0.3, x + FY * s * 0.5, y - FX * s * 0.5); } ink(ctx, dark, 0.35);
    // ---- the fins that stand out of the dune: a small one near the tail, and the tall one
    dirAt(SK, 8);
    ctx.beginPath(); thorn(ctx, SK.x[8] + FX * 0.8, SK.y[8] + FY * 0.8, Math.atan2(-FY, -FX), 2.4, 0.62); FS(ctx, fin);
    dirAt(SK, 4);
    { const x = SK.x[4], y = SK.y[4], rx = -FY, ry = FX, H = (down ? 0.6 : 1) * (1 + rise * 0.15);
      // its base along the spine; standing up out of the sand it is seen leaning, its tip thrown back and out to the left
      const fx = x + FX * 3, fy = y + FY * 3, bx = x - FX * 2.6, by = y - FY * 2.6, ax = x - FX * 5.8 * H - rx * 3.6 * H, ay = y - FY * 5.8 * H - ry * 3.6 * H;
      ctx.beginPath(); ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(x - FX * 0.4 - rx * 2.9 * H, y - FY * 0.4 - ry * 2.9 * H, ax, ay);
      ctx.quadraticCurveTo(x - FX * 3.6 - rx * 1.3 * H, y - FY * 3.6 - ry * 1.3 * H, bx, by);
      ctx.closePath(); FS(ctx, fin);
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(x - FX * 0.4 - rx * 2.9 * H, y - FY * 0.4 - ry * 2.9 * H, ax, ay); ctx.quadraticCurveTo(x - FX * 1.2 - rx * 1.6 * H, y - FY * 1.2 - ry * 1.6 * H, fx, fy); ctx.closePath(); wash(ctx, lite, 0.45);
      ctx.beginPath(); ctx.moveTo(fx - rx * 0.2, fy - ry * 0.2); ctx.quadraticCurveTo(x - FX * 0.4 - rx * 2.8 * H, y - FY * 0.4 - ry * 2.8 * H, ax, ay); faint(ctx, white, 0.35, 0.75);
      // sand streaming off it where it cuts the dune
      if (!down) { const live = GAMP > 0.1 || bite > 0.1 || rise > 0.1; ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = (t * (live ? 1.9 : 0.8) + i / 7 + id * 0.13) % 1, s = i & 1 ? 1 : -1, px = fx - FX * q * 5.6 + rx * s * (0.6 + q * 3), py = fy - FY * q * 5.6 + ry * s * (0.6 + q * 3), r = 0.45 * (1 - q) + 0.12; ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); } wash(ctx, sandL, live ? 0.95 : 0.6); } }
    // ---- the head: small black eyes, the nostrils, the teeth showing when it opens
    dirAt(SK, 1);
    { const w = SK.w[1] * 0.68, x = SK.x[1] + FX * 0.4, y = SK.y[1] + FY * 0.4;
      for (const s of [-1, 1]) {
        const ex = x - FY * s * w, ey = y + FX * s * w;
        if (down) { ctx.beginPath(); ctx.moveTo(ex - FX * 0.4, ey - FY * 0.4); ctx.lineTo(ex + FX * 0.4, ey + FY * 0.4); ink(ctx, OUT, 0.45); }
        else { ctx.beginPath(); ctx.arc(ex, ey, 0.42, 0, TAU); ctx.fillStyle = eye; ctx.fill(); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(ex + FX * 0.12 - 0.1, ey + FY * 0.12 - 0.12, 0.13, 0, TAU); ctx.fill(); }
      }
      ctx.fillStyle = T('#3a2e1e'); ctx.beginPath(); for (const s of [-1, 1]) { const nx = SK.x[0] + FX * 0.2 - FY * s * 0.5, ny = SK.y[0] + FY * 0.2 + FX * s * 0.5; ctx.moveTo(nx + 0.2, ny); ctx.ellipse(nx, ny, 0.2, 0.1, Math.atan2(FY, FX) + s * 0.5, 0, TAU); } ctx.fill(); }
    if (gape > 0.1) {
      dirAt(SK, 0);
      ctx.beginPath(); for (let i = -3; i <= 3; i++) { const q = i * 0.36, cx = SK.x[0] + FX * 0.9 * cos(q) - FY * sin(q) * 1.1, cy = SK.y[0] + FY * 0.9 * cos(q) + FX * sin(q) * 1.1; ctx.moveTo(cx - FY * 0.25, cy + FX * 0.25); ctx.lineTo(cx + FX * 0.6, cy + FY * 0.6); ctx.lineTo(cx + FY * 0.25, cy - FX * 0.25); }
      ctx.fillStyle = tooth; ctx.fill(); ctx.strokeStyle = lib.inkOf(tooth); ctx.lineWidth = 0.22 * lib.pk(); ctx.stroke(); pen(ctx);
    }
    if (down) return;
    // ---- the bite: a flash at the jaws; the sand pouring off it as it breaches
    if (bite > 0.4) snap(ctx, mx + 2.2, my, 2.8, (bite - 0.4) * 1.6);
    if (rise > 0.05) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = (i / 10 + t * 0.7) % 1, s = i & 1 ? 1 : -1, j = 2 + (i >> 1) * 2; dirAt(SK, j); const w = SK.w[j], x = SK.x[j] - FY * s * w * (0.6 + q * 0.9), y = SK.y[j] + FX * s * w * (0.6 + q * 0.9); ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4 * (1 - q) + 0.15, 0, TAU); } wash(ctx, sand, rise); }
  };

  // ================= the yeti =================
  // a huge shaggy white ape of the high snows: a blue-grey face under a heavy brow, long massive arms, fists that knuckle the ground
  const YT_FROST = [-3.6, -3.2, 1.4, 2.4, 2.1, 1.2, -1.2, 4.4, 1, 3.6, -4.6, 1.1, -5.2, 2.6, 0.9, 0.6, 0.6, 1.3];
  CUSTOM.yeti = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = S.atk, wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const fur = P.cloth, shade = T(k.shade), skin = T(k.skin), skinD = T(k.skinD), skinL = T(k.skinL), nail = T(k.nail), ice = T(k.ice), frost = T(k.frost), eye = T(k.eye), white = T('#ffffff');
    // the blow: both fists hauled up, then brought down together in front (it cleaves)
    let up = wind, slam = 0;
    if (atk >= 0) { if (atk < 0.24) { const e = easeOut(atk / 0.24); up = 1 - e; slam = e; } else slam = 1 - smooth((atk - 0.24) / 0.76); }
    // the Avalanche: reared up with both arms high; then both fists down at its sides, and the snow flung out all round
    const p = cast > 0 ? 1 - cast : 0;
    const rear = cast > 0 ? (p < 0.16 ? smooth(p / 0.16) : 1 - smooth(clamp01((p - 0.16) / 0.1))) : 0;
    const pound = cast > 0 && p >= 0.2 ? 1 - smooth(clamp01((p - 0.34) / 0.66)) : 0;
    const quake = cast > 0 ? clamp01((p - 0.2) / 0.8) : 0;
    const by = walk * 0.4, grow = 1 + rear * 0.06;
    ctx.translate(slam * 1.4 - up * 0.8 - rear * 0.6, 0);
    if (grow !== 1) ctx.scale(grow, grow);
    // ---- the Avalanche: a ring of snow rushing out, shards of ice in it
    if (quake > 0) {
      const R = 9 + quake * 15, al = 1 - quake;
      glow(ctx, 1, 0, R + 5, frost, 0.3 * al);
      ctx.beginPath(); ctx.arc(1, 0, R, 0, TAU); faint(ctx, white, 3.4 * al + 0.5, 0.8 * al); faint(ctx, ice, 1, 0.9 * al);
      ctx.beginPath();
      for (let i = 0; i < 14; i++) { const q = i * TAU / 14 + 0.25, r = R * (0.7 + rnd(i * 3.7) * 0.45), x = 1 + cos(q) * r, y = sin(q) * r, l = 1.4 + rnd(i * 1.3) * 1.2; ctx.moveTo(x + cos(q) * l, y + sin(q) * l); ctx.lineTo(x - sin(q) * 0.5, y + cos(q) * 0.5); ctx.lineTo(x - cos(q) * l * 0.6, y - sin(q) * l * 0.6); ctx.lineTo(x + sin(q) * 0.5, y - cos(q) * 0.5); ctx.closePath(); }
      fade(ctx, ice, Math.min(1, al * 1.6));
      for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + 0.6, r = R * 0.92; glow(ctx, 1 + cos(q) * r, sin(q) * r, 2.6 + quake * 3, white, 0.5 * al); }
    }
    // ---- the feet, broad and grey, behind
    for (const s of [-1, 1]) {
      const fx = -4.8 - walk * s * 2.4 + rear * 0.6, fy = s * (4.4 + (down ? 1.2 : 0));
      ell(ctx, fx, fy, 2.7, 1.9, skin);
      ctx.beginPath(); for (let i = 0; i < 4; i++) { const yy = fy + (-1.1 + i * 0.73); ctx.moveTo(fx + 2.75, yy); ctx.ellipse(fx + 2.3, yy, 0.45, 0.36, 0, 0, TAU); } ctx.fillStyle = skin; ctx.fill(); ink(ctx, skinD, 0.3);
      puff(ctx, fx - 1.6, fy, 1.7, 2.1, 7, 0.25, fur);
    }
    // ---- the arms: long, massive, shaggy; the hands knuckle-down on the ground ahead (under the bulk of it, unless raised)
    const arms = function () {
      for (const s of [-1, 1]) {
        let hx = 7.6 + walk * s * 2.4, hy = s * 6.4, hz = 1;               // hz: how high the hand is held (larger, nearer the eye)
        hx = lerp(hx, 4, up); hy = lerp(hy, s * 3.6, up); hz += up * 0.3;
        hx = lerp(hx, 10.8, slam); hy = lerp(hy, s * 2.5, slam);
        if (cast > 0) { hx = lerp(hx, 3, rear); hy = lerp(hy, s * 4.4, rear); hz += rear * 0.4; hx = lerp(hx, 6, pound); hy = lerp(hy, s * 9.4, pound); }
        if (down) { hx = 0.8 + s * 0.4; hy = s * 10.6; hz = 1; }
        elbow(1.6, s * 5, hx, hy, 5, 5, s);
        const ex = EX, ey = EY;
        limb(ctx, 1.6, s * 5, ex, ey, 4.8, fur);
        limb(ctx, ex, ey, hx, hy, 3.6 + hz * 0.3, fur);
        // shag hanging from the forearm, an icicle in it
        const ax = hx - ex, ay = hy - ey, al = Math.sqrt(ax * ax + ay * ay) || 1, ux = ax / al, uy = ay / al, ox = -uy * s, oy = ux * s;
        for (let i = 1; i <= 3; i++) { const m = i / 4, x = lerp(ex, hx, m), y = lerp(ey, hy, m); ctx.beginPath(); leaf(ctx, x - ux * 0.8, y - uy * 0.8, x + ox * 2.6 - ux * 1.6, y + oy * 2.6 - uy * 1.6, 0.85, 0); FS(ctx, fur); }
        ctx.beginPath(); { const x = lerp(ex, hx, 0.55) + ox * 1.8, y = lerp(ey, hy, 0.55) + oy * 1.8; thorn(ctx, x, y, Math.atan2(oy, ox) - ux * 0.3, 1.7, 0.36); } FS(ctx, ice);
        // the hand
        SV(ctx); ctx.translate(hx, hy); RT(ctx, Math.atan2(uy, ux)); ctx.scale(hz, hz);
        ell(ctx, 0, 0, 2.2, 1.95, skin);
        for (let i = 0; i < 4; i++) ell(ctx, 1.75, -1.15 + i * 0.77, 0.62, 0.45, skin);
        ctx.beginPath(); for (let i = 0; i < 4; i++) { const yy = -1.15 + i * 0.77; ctx.moveTo(2.3, yy - 0.22); ctx.lineTo(2.62, yy); ctx.lineTo(2.3, yy + 0.22); } ctx.fillStyle = nail; ctx.fill();
        ell(ctx, 0.3, -s * 1.85, 0.72, 0.5, skin);
        RS(ctx);
        puff(ctx, hx - ux * 1.9, hy - uy * 1.9, 1.8, 1.8, 8, 0.28, fur);
      }
    };
    const lift = up > 0.3 || rear > 0.3;
    if (!lift) arms();
    // ---- the shaggy bulk of it, humped at the shoulders
    puff(ctx, -0.8, by, 6.8, 7.5, 16, 0.12, fur);
    ctx.beginPath(); ctx.ellipse(-2.4, by, 4.4, 5.6, 0, 0, TAU); wash(ctx, shade, 0.3);
    ctx.beginPath(); ctx.ellipse(0.6, by - 0.8, 3.6, 3.6, 0, 0, TAU); wash(ctx, white, 0.25);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 2.6 - i * 1.6, y = by + s * (1.2 + (i % 3) * 1.9); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 1.1, y + s * 0.3, x - 2, y + s * 1); } ink(ctx, shade, 0.5);
    ctx.beginPath(); ctx.moveTo(1.6, by); ctx.lineTo(-5.6, by); faint(ctx, shade, 0.8, 0.5);
    if (!down) for (let i = 0; i < YT_FROST.length; i += 3) { const tw = 0.5 + 0.5 * sin(t * 3 + i * 1.7 + id); if (tw > 0.3) { ctx.beginPath(); star4(ctx, YT_FROST[i], by + YT_FROST[i + 1], YT_FROST[i + 2] * tw); wash(ctx, frost, 0.9); } }
    ctx.beginPath(); for (const s of [-1, 1]) { thorn(ctx, 0.6, by + s * 6.6, s * 1.9, 2, 0.5); thorn(ctx, -1.6, by + s * 6.9, s * 2.3, 1.5, 0.4); } FS(ctx, ice);
    if (lift) arms();
    // ---- the head, low between the shoulders: a hood of shag, the blue-grey face under a peak of it
    const hx0 = 6 - up * 1.3 + slam * 1.3 - rear * 1.4, roarK = Math.max(slam, rear * 0.8, pound * 0.6, up * 0.4);
    SV(ctx); ctx.translate(hx0, by * 0.5); RT(ctx, down ? 0.45 : S.look * 0.4); { const u = 1.18 + rear * 0.08; ctx.scale(u, u); }
    puff(ctx, -0.9, 0, 3.1, 3.5, 11, 0.15, fur);
    ctx.beginPath(); ctx.moveTo(-0.3, -2.2); ctx.bezierCurveTo(1.3, -2.8, 3.1, -2.1, 3.4, -0.7); ctx.quadraticCurveTo(3.6, 0, 3.4, 0.7); ctx.bezierCurveTo(3.1, 2.1, 1.3, 2.8, -0.3, 2.2); ctx.quadraticCurveTo(0.9, 1.1, 0.5, 0); ctx.quadraticCurveTo(0.9, -1.1, -0.3, -2.2); ctx.closePath(); FS(ctx, skin);
    ctx.beginPath(); ctx.ellipse(1.4, 0, 0.85, 1.8, 0, 0, TAU); wash(ctx, skinL, 0.35);
    if (roarK > 0.15 && !down) {
      ctx.beginPath(); ctx.ellipse(2.85, 0, 0.42 + roarK * 0.45, 0.9 + roarK * 0.35, 0, 0, TAU); ctx.fillStyle = T(k.mouth); ctx.fill(); ctx.stroke();
      ctx.fillStyle = T(k.fang); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.55, s * (0.6 + roarK * 0.2)); ctx.lineTo(3.2 + roarK * 0.3, s * (0.42 + roarK * 0.1)); ctx.lineTo(2.65, s * (0.26 + roarK * 0.1)); } ctx.fill();
    } else { ctx.beginPath(); ctx.moveTo(3, -0.8); ctx.quadraticCurveTo(3.3, 0, 3, 0.8); ink(ctx, skinD, 0.45); }
    ell(ctx, 2.4, 0, 0.5, 0.72, skinD);
    ctx.fillStyle = T('#1a1e26'); ctx.beginPath(); ctx.ellipse(2.62, -0.26, 0.14, 0.11, 0, 0, TAU); ctx.ellipse(2.62, 0.26, 0.14, 0.11, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1.65, -0.92, 0.5, 0.42, 0.3, 0, TAU); ctx.ellipse(1.65, 0.92, 0.5, 0.42, -0.3, 0, TAU); ctx.fillStyle = skinD; ctx.fill();
    if (!down) fireEyes(ctx, 1.72, 0.9, 0.24, eye, 0.7 + roarK * 0.6); else shut(ctx, 1.65, 0.92, 0.38);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.05, s * 1.6); ctx.quadraticCurveTo(1.1, s * 1, 1.3, s * 0.4); } faint(ctx, skinD, 0.4, 0.8);
    RS(ctx);
    if (down) return;
    // ---- its breath, cold; the blow landing in a burst of snow
    for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3 + id * 0.2) % 1; glow(ctx, hx0 + 3.6 + ph * 4, by * 0.5 + sin(i * 2.1 + t) * ph * 1.6, 1.2 + ph * 2, white, (1 - ph) * 0.3); }
    if (slam > 0.3) {
      const al = (slam - 0.3) * 1.4;
      ctx.beginPath(); ctx.arc(hx0 + 1, 0, 11.5, -1.05, 1.05); ctx.arc(hx0 + 1, 0, 7.6, 1.05, -1.05, true); ctx.closePath(); wash(ctx, white, al * 0.4);
      for (let i = 0; i < 5; i++) { const q = (i - 2) * 0.5; glow(ctx, 12 + cos(q) * 2.6, sin(q) * 3.4, 2 + al * 1.6, white, 0.5 * al); }
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = (i - 2.5) * 0.45, r = 3.4 + (1 - slam) * 5, x = 12 + cos(q) * r, y = sin(q) * r; ctx.moveTo(x + cos(q) * 0.9, y + sin(q) * 0.9); ctx.lineTo(x - sin(q) * 0.4, y + cos(q) * 0.4); ctx.lineTo(x - cos(q) * 0.6, y - sin(q) * 0.6); ctx.lineTo(x + sin(q) * 0.4, y - cos(q) * 0.4); ctx.closePath(); } fade(ctx, ice, al);
    }
  };

  // ================= the Nemean lion =================
  // a colossal lion whose golden hide shines like beaten metal (arrows glance off it), its enormous mane swept back from the face
  CUSTOM.nemeanlion = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const swipe = jab(S.atk, 0.26), crouch = down ? 0 : S.wind, cast = down ? 0 : S.cast, roar = smooth(clamp01(cast * 2.2));
    const gold = P.cloth, bronze = P.clothD, lite = P.clothL, sheen = T(k.sheen), maneD = T(k.maneD), mane = T(k.mane), maneL = T(k.maneL), maneH = T(k.maneH), claw = T(k.claw), shine = T(k.glow), tuftC = T(k.tuft), white = T('#ffffff');
    const Lb = 10, W = 5.6 + crouch * 0.3, by = walk * 0.35;
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.2 + roar * 0.5;
    ctx.translate(swipe * 3 - crouch * 1.8 - roar * 0.6, 0);
    if (!down) glow(ctx, 1, 0, 17 + roar * 6, shine, 0.1 + roar * 0.14);
    // ---- the tail: long, a dark tuft at its end
    const tw = down ? 1.8 : sin(t * 1.9 + id) * 1.8 + walk * 1.2, tx = -Lb - 9.6, ty = tw * 1.6 + 0.8;
    ctx.beginPath(); ctx.moveTo(-Lb + 1.2, by); ctx.bezierCurveTo(-Lb - 3.4, by - 1.4 + tw * 0.2, -Lb - 6.4, ty - tw * 1.3, tx, ty); inked(ctx, gold, 1.4);
    puff(ctx, tx - 0.9, ty + 0.2, 1.9, 1.5, 7, 0.32, tuftC);
    // ---- legs: thick with muscle, great paws, pale claws; the right forepaw raked out across the front on the strike
    for (const s of [-1, 1]) {
      let fx = Lb * 0.64 + walk * s * 3.2 - crouch * 0.6, fy = s * (W + 1.3 + (down ? 0.9 : 0));
      const hx = -Lb * 0.6 - walk * s * 3.2 + crouch * 0.6 - swipe * 1.2, hy = s * (W + 1.1 + (down ? 0.9 : 0));
      if (s > 0) { fx += swipe * 6; fy -= swipe * 3; }
      limb(ctx, -Lb * 0.42, by + s * W * 0.45, hx + 0.8, hy, 4.2, gold);
      limb(ctx, Lb * 0.4, by + s * W * 0.45, fx - 0.9, fy, 3.7, gold);
      for (let j = 0; j < 2; j++) {
        const px = j ? hx : fx, py = j ? hy : fy, o = !j && s > 0 ? swipe : 0;
        ell(ctx, px, py, 3, 2.4, gold);
        ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(px + 1.5, py + i * 0.8); ctx.lineTo(px + 2.6, py + i * 0.9); } faint(ctx, bronze, 0.45, 0.9);
        ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(px + 2.7, py + i * (0.95 + o * 0.4)); ctx.lineTo(px + 3.8 + o * 1.4, py + i * (1.1 + o * 0.6)); } inked(ctx, claw, 0.45);
      }
    }
    // ---- the body: gold, and shining as if beaten out of the metal
    ell(ctx, 0, by, Lb, W, gold);
    ctx.beginPath(); ctx.ellipse(3.6, by, 3.8, W * 0.82, 0, 0, TAU); wash(ctx, lite, 0.28);
    ctx.beginPath(); ctx.ellipse(-5.6, by, 3.8, W * 0.86, 0, 0, TAU); wash(ctx, lite, 0.22);
    ctx.beginPath(); ctx.moveTo(Lb * 0.66, by); ctx.lineTo(-Lb * 0.84, by); faint(ctx, sheen, 2, 0.55); faint(ctx, white, 0.55, 0.85);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(4.4, by + s * W * 0.9); ctx.quadraticCurveTo(2.4, by + s * W * 0.4, 3.2, by + s * 0.6); ctx.moveTo(-4.6, by + s * W * 0.92); ctx.quadraticCurveTo(-7.4, by + s * W * 0.5, -6.6, by + s * 0.8); } faint(ctx, bronze, 0.6, 0.7);
    if (!down) for (let i = 0; i < 3; i++) { const q = (t * 0.3 + i / 3 + id * 0.17) % 1, x = lerp(Lb * 0.5, -Lb * 0.8, q), y = by + sin(q * 9 + i * 2) * W * 0.45, r = (0.8 + 0.6 * sin(q * PI)) * sin(q * PI); ctx.beginPath(); star4(ctx, x, y, r * 1.8); wash(ctx, white, 0.9); glow(ctx, x, y, r * 1.6, sheen, 0.4); }
    // ---- the mane: long locks round its edge swept back from the face, then the mass of it in two layers, the lighter round the face; flaring on the roar
    const hx = Lb + 2.2 + swipe * 0.9 - roar * 0.4 - crouch * 0.6, cx = hx - 1.8;
    const ml = down ? 0.78 : 1 + roar * 0.3 + crouch * 0.1;
    for (let m = 0; m < 15; m++) {
      const j = 7 + (m & 1 ? -1 : 1) * Math.ceil(m / 2), an = lerp(0.9, TAU - 0.9, j / 14), ca = cos(an), sa = sin(an), bk = (1 - ca) / 2;
      const fl = down ? 0 : sin(t * 3 + j * 1.9 + id) * 0.3 * (1 + roar);
      let dx = ca - 0.8, dy = sa * 1.15; const dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;
      const x0 = cx + ca * 3.2, y0 = by + sa * 3.6, L = (6.6 * (0.75 + bk * 0.45) + fl) * ml;
      ctx.beginPath(); leaf(ctx, x0, y0, x0 + dx * L, y0 + dy * L, 2.3, (sa > 0 ? -1 : 1) * 1.3); FS(ctx, maneD);
    }
    puff(ctx, cx - 1.6 * ml, by, 6 * ml, 7.4 * ml, 17, 0.13, mane);
    puff(ctx, cx - 0.7 * ml, by, 4.4 * ml, 5.7 * ml, 14, 0.15, maneL);
    ctx.beginPath();
    for (let i = 0; i < 12; i++) { const an = lerp(1.05, TAU - 1.05, i / 11), r1 = 3, r2 = 5.4 * ml; ctx.moveTo(cx + cos(an) * r1, by + sin(an) * r1 * 1.15); ctx.quadraticCurveTo(cx + cos(an + 0.22) * (r1 + r2) / 2 - 0.5, by + sin(an + 0.22) * (r1 + r2) / 2 * 1.2, cx + cos(an) * r2 - 0.8, by + sin(an) * r2 * 1.25); }
    faint(ctx, maneD, 0.45, 0.6);
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const an = lerp(1.25, TAU - 1.25, i / 9), r1 = 2.6, r2 = 4.2 * ml; ctx.moveTo(cx + cos(an) * r1, by + sin(an) * r1 * 1.15); ctx.lineTo(cx + cos(an) * r2 - 0.5, by + sin(an) * r2 * 1.25); }
    faint(ctx, mane, 0.4, 0.55);
    // ---- the head: broad, a pale muzzle, a frown of a brow over golden eyes; the jaws wide for the roar
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.45 : S.look * 0.5); ctx.scale(1.25, 1.25);
    const gape = Math.max(roar, swipe * 0.45);
    for (const s of [-1, 1]) { ell(ctx, -1.6, s * 2.85, 1.2, 1.05, gold); ell(ctx, -1.5, s * 2.85, 0.6, 0.52, bronze); }
    ell(ctx, 0, 0, 3.4, 3.2, gold);
    if (gape > 0.15) {
      ctx.beginPath(); ctx.ellipse(4.5 + gape * 0.5, 0, 0.9 + gape, 1.1 + gape * 1.3, 0, 0, TAU); ctx.fillStyle = T(k.mouth); ctx.fill(); ctx.stroke();
      ctx.fillStyle = white; ctx.beginPath();
      for (const s of [-1, 1]) { ctx.moveTo(3.9 + gape * 0.5, s * (0.95 + gape * 0.9)); ctx.lineTo(4.9 + gape, s * (0.5 + gape * 0.5)); ctx.lineTo(3.8 + gape * 0.5, s * (0.35 + gape * 0.5)); ctx.moveTo(5.2 + gape * 1.3, s * (0.8 + gape * 0.8)); ctx.lineTo(4.6 + gape * 0.9, s * (0.45 + gape * 0.4)); ctx.lineTo(5.5 + gape * 1.3, s * (0.35 + gape * 0.4)); }
      ctx.fill(); ctx.stroke();
    }
    ell(ctx, 2.8, 0, 2.05, 2.25, lite);
    poly(ctx, [4.1, -1, 5.05, -0.62, 5.3, 0, 5.05, 0.62, 4.1, 1, 3.7, 0], T(k.nose));
    ctx.beginPath(); ctx.moveTo(5.15, 0); ctx.lineTo(5.7, 0); ink(ctx, T(k.nose), 0.35);
    ctx.beginPath(); for (const s of [-1, 1]) for (const d of [[3.3, 1.1], [3.9, 1.45], [3.3, 1.75]]) { ctx.moveTo(d[0] + 0.15, s * d[1]); ctx.arc(d[0], s * d[1], 0.15, 0, TAU); } ctx.fillStyle = bronze; ctx.fill();
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.4, s * 0.5); ctx.quadraticCurveTo(0.4, s * 0.9, 0.6, s * 1.9); } faint(ctx, bronze, 0.5, 0.8);
    if (!down) { glow(ctx, 1.4, -1.6, 1.2, shine, 0.4 * pulse); glow(ctx, 1.4, 1.6, 1.2, shine, 0.4 * pulse); }
    iris(ctx, S, 1.45, 1.6, 0.5, k.eye);
    // the heavy brow hooding the back of each eye, a frown down toward the nose
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.95, s * 2.2); ctx.quadraticCurveTo(1.2, s * 1.6, 1.55, s * 1.05); ctx.lineTo(0.7, s * 0.9); ctx.lineTo(0.55, s * 2.25); ctx.closePath(); ctx.fillStyle = gold; ctx.fill(); }
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.85, s * 2.35); ctx.quadraticCurveTo(1.2, s * 1.6, 1.6, s * 0.98); } faint(ctx, T(k.brow), 0.5, 0.95);
    RS(ctx);
    if (down) return;
    // ---- the rake of the claws, and the roar
    if (swipe > 0.3) { const al = (swipe - 0.3) * 1.4; rakes(ctx, Lb + 9, 2.2, 7, al, white, 3); ctx.beginPath(); ctx.arc(hx + 2, by, 10.5, -1, 1.1); ctx.arc(hx + 2, by, 7, 1.1, -1, true); ctx.closePath(); wash(ctx, shine, al * 0.4); }
    if (roar > 0.02) { rings(ctx, hx + 5, by, 5, 16, cast, shine, 1.6, 1.1); glow(ctx, hx + 6, by, 6 + roar * 4, shine, 0.25 * roar); }
    for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4 + id * 0.11) % 1, an = i * 1.7 + id, r = 9 + q * 5, x = 2 + cos(an) * r, y = sin(an) * r * 0.8 - q * 2; ctx.beginPath(); star4(ctx, x, y, 0.9 * sin(q * PI)); wash(ctx, T('#fff2c0'), sin(q * PI)); }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    gamecock: { custom: 'gamecock', fit: 1, cloth: '#c8402a', trim: '#f0b040', hackle: '#f0a838', hackleD: '#c8701e', saddle: '#e8862a', tail: '#1c2a26', tailL: '#2a3e36', sheen: '#58c89a', prim: '#2e2420', rib: '#141010', comb: '#e4281c', leg: '#e8b84a', spur: '#f0e6cc', beak: '#ecc860', eye: '#ff9a1a', glow: '#ffd27a' },
    crocodile: { custom: 'crocodile', fit: 0.68, cloth: '#4a6a3a', trim: '#d8d040', scute: '#2c4022', belly: '#d8d0a0', mouth: '#e8b8a4', mouthD: '#b87868', tooth: '#f6f0dc', eye: '#d8d040', claw: '#2a2418', water: '#bfe4ee' },
    oni: { custom: 'oni', fit: 0.86, cloth: '#c83a2a', trim: '#f0c050', hair: '#1e1a24', hairL: '#4a4458', horn: '#f0e2b4', tiger: '#e8962a', stripe: '#1e140e', iron: '#45454e', ironL: '#a4a6b2', stud: '#d0d4dc', wrap: '#6a1e16', tusk: '#f8f0dc', gold: '#e8b840', eye: '#ffd84a', nail: '#2a1612', dust: '#b8a684' },
    sandshark: { custom: 'sandshark', fit: 0.72, cloth: '#c8b080', trim: '#f0e4c8', mottle: '#8a7450', sand: '#dcc48e', sandD: '#a68c5a', sandL: '#f4e6bc', mouth: '#5e1a1a', tooth: '#fffaf0', eye: '#120e0c', fin: '#7e6444', scar: '#f4ead0', blood: '#d0402a' },
    yeti: { custom: 'yeti', fit: 0.88, cloth: '#e8eef0', trim: '#9ae8ff', shade: '#a8b8cc', skin: '#6e86a0', skinD: '#46566a', skinL: '#a6bccc', nail: '#262c36', eye: '#9ae8ff', ice: '#bfe8fa', frost: '#dff4ff', mouth: '#2a1e2e', fang: '#f6f2e6' },
    nemeanlion: { custom: 'nemeanlion', fit: 0.72, cloth: '#e0a840', trim: '#fff0b0', sheen: '#fff6d8', maneD: '#7a3e10', mane: '#b86c1c', maneL: '#e09a30', maneH: '#f6c858', claw: '#fff4dc', glow: '#ffd060', tuft: '#7a4214', nose: '#4a2a18', brow: '#5a300c', mouth: '#6a1a10', eye: '#ffe070' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    // the live context and the brushes: fetched as each token is baked, never at load
    let X = null, path, tpoly, circ, oval, rr, tline, tglow, star, lin, rad, at, clip;
    const use = function () {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; tpoly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; tline = L.line; tglow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip;
      X = L.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const cord = function (f, col, w) { path(f, null, INK, w + 2); path(f, null, col, w); };
    const drop = function (x, y, s, col) { path(function () { X.moveTo(x, y - 4 * s); X.bezierCurveTo(x + 2.6 * s, y - 0.6 * s, x + 2.8 * s, y + 2.6 * s, x, y + 2.6 * s); X.bezierCurveTo(x - 2.8 * s, y + 2.6 * s, x - 2.6 * s, y - 0.6 * s, x, y - 4 * s); X.closePath(); }, col, INK, 1.1); circ(x - 0.8 * s, y + 0.6 * s, 0.7 * s, 'rgba(255,255,255,0.85)', null); };

    // the Gamecock's gaff: a steel spur curved like a claw on its red-bound leather socket, a black sickle feather and a gold hackle behind
    def('c_gamecock', function () {
      tglow(32, 33, 26, 'rgba(255,170,80,0.35)');
      const sk = function () { X.moveTo(13, 56); X.bezierCurveTo(1, 36, 10, 10, 48, 5); X.bezierCurveTo(20, 15, 11, 34, 19, 55); X.closePath(); };
      path(sk, lin(8, 52, 48, 6, ['#2a3a34', '#142420', '#1e4a3a', '#0e1614']), null);
      clip(sk, function () {
        for (let i = 0; i < 9; i++) { const q = 0.12 + i * 0.095, u = 1 - q, x = u * u * u * 15.6 + 3 * u * u * q * 6 + 3 * u * q * q * 14 + q * q * q * 48, y = u * u * u * 55 + 3 * u * u * q * 34 + 3 * u * q * q * 12 + q * q * q * 5; tline([x, y, x - 4.6 + q * 2, y - 2.4 - q * 1.6], 'rgba(120,230,170,0.3)', 0.9); }
        path(function () { X.moveTo(15.6, 55); X.bezierCurveTo(6, 34, 14, 12, 48, 5); }, null, 'rgba(90,210,150,0.55)', 1.6);
        path(function () { X.moveTo(16.6, 55); X.bezierCurveTo(7.6, 34, 15.4, 12.6, 48, 5); }, null, '#6a8a7a', 0.9);
      });
      path(sk, null, INK, 1.8);
      at(44, 47, -1.15, function () {
        const hk = function () { X.moveTo(-13, 0); X.bezierCurveTo(-5, -3.4, 7, -3, 15, 0); X.bezierCurveTo(7, 3, -5, 3.4, -13, 0); X.closePath(); };
        path(hk, lin(-13, 0, 15, 0, ['#c8601e', '#f0a83a', '#ffd870']), null);
        clip(hk, function () { tline([-13, 0, 13, 0], 'rgba(60,24,8,0.7)', 1.3); for (let i = 0; i < 5; i++) { const x = -9 + i * 4.4; tline([x, 0, x + 3, -3], 'rgba(120,50,10,0.35)', 0.7); tline([x, 0, x + 3, 3], 'rgba(120,50,10,0.35)', 0.7); } });
        path(hk, null, INK, 1.5);
      });
      at(30, 36, -0.62, function () {
        // the blade, curved up to its point like a claw
        const blade = function () { X.moveTo(-2, -3.2); X.bezierCurveTo(8, -4, 16, -8.4, 23, -17.4); X.bezierCurveTo(17, -5, 9, 1.4, -2, 3.2); X.closePath(); };
        path(blade, lin(0, -10, 6, 4, ['#ffffff', '#d4dae4', '#7a8494', '#3e4450']), INK, 1.9);
        path(function () { X.moveTo(0, -1.8); X.bezierCurveTo(9, -2.6, 15, -6.6, 21, -15); }, null, 'rgba(255,255,255,0.85)', 0.9);
        // the leather socket, wound with red thread
        const sock = function () { X.moveTo(-17, -5); X.lineTo(-1.6, -4.2); X.quadraticCurveTo(1, 0, -1.6, 4.2); X.lineTo(-17, 5); X.quadraticCurveTo(-19.4, 0, -17, -5); X.closePath(); };
        path(sock, lin(0, -5, 0, 5, ['#d8a070', '#9a6034', '#5a3418']), INK, 1.8);
        clip(sock, function () { for (let i = 0; i < 5; i++) { const x = -14.4 + i * 2.5; tline([x, -5.4, x + 1.5, 5.4], INK, 2.4); tline([x, -5.4, x + 1.5, 5.4], '#e0402a', 1.3); } });
        path(sock, null, INK, 1.8);
        // the steel collar where the blade goes in
        rr(-3, -4.8, 3, 9.6, 1, lin(0, -5, 0, 5, ['#ffffff', '#a8b0bc', '#5a6270']), INK, 1.3);
      });
      star(52, 14, 2, '#fff0c8'); star(11, 22, 1.6, '#fff0c8');
    });

    // the River Crocodile's paddle: a ferryman's paddle with a bite torn out of its blade, a tooth still in the wood
    def('c_crocodile', function () {
      tglow(32, 34, 25, 'rgba(130,200,150,0.35)');
      at(30, 31, 0.8, function () {
        const shaft = function () { X.moveTo(-27, -1.8); X.lineTo(3, -2.3); X.lineTo(3, 2.3); X.lineTo(-27, 1.8); X.closePath(); };
        path(shaft, lin(0, -2.3, 0, 2.3, ['#ecc890', '#b07c4a', '#6e4626']), INK, 1.8);
        rr(-30.6, -5.2, 4.2, 10.4, 1.8, lin(-31, -5, -27, 5, ['#e8c088', '#9a6a3a', '#5a3a1e']), INK, 1.6);
        for (let i = 0; i < 4; i++) { const x = -15 + i * 1.7; tline([x, -2.5, x + 1, 2.5], INK, 2.6); tline([x, -2.5, x + 1, 2.5], '#d8c08a', 1.2); }
        const blade = function () { X.moveTo(1, -2.6); X.bezierCurveTo(6, -8.6, 22, -9.6, 27.4, -5.2); X.quadraticCurveTo(30.6, 0, 27.4, 5.2); X.bezierCurveTo(22, 9.6, 6, 8.6, 1, 2.6); X.closePath(); };
        const bx = 18.6, by = -10.4, br = 7.6;
        const bite = function () { for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, r = br + (i % 2 ? 1.7 : 0), x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r; if (i) X.lineTo(x, y); else X.moveTo(x, y); } X.closePath(); };
        X.save(); X.beginPath(); X.rect(-60, -60, 120, 120); bite(); X.clip('evenodd');
        path(blade, lin(0, -9, 0, 9, ['#f0d098', '#c0905c', '#84583a']), null);
        clip(blade, function () {
          [-4.6, -1.6, 1.4, 4.4].forEach(function (y, i) { path(function () { X.moveTo(2, y * 0.5); X.bezierCurveTo(10, y + (i % 2 ? 1 : -1), 18, y, 31, y * 1.1); }, null, 'rgba(90,54,24,0.4)', 0.9); });
          path(function () { X.moveTo(21, -12); X.quadraticCurveTo(25, 0, 21, 12); X.lineTo(34, 12); X.lineTo(34, -12); X.closePath(); }, 'rgba(40,70,60,0.35)', null);
          path(function () { X.moveTo(4, 5.6); X.bezierCurveTo(10, 8, 18, 8.4, 24, 6.6); }, null, 'rgba(60,30,10,0.4)', 1.4);
          path(bite, null, '#f6deb0', 3.4);
          [0.9, 1.25, 1.6, 1.95, 2.3].forEach(function (a) { circ(bx + Math.cos(a) * (br + 3), by + Math.sin(a) * (br + 3), 0.75, 'rgba(50,28,12,0.75)', null); });
        });
        path(blade, null, INK, 2.2);
        X.restore();
        X.save(); X.beginPath(); blade(); X.clip(); path(bite, null, INK, 2.2); X.restore();
        // the tooth left in the wood
        path(function () { X.moveTo(12.2, -3.4); X.quadraticCurveTo(14.4, -1.6, 13.6, 2.6); X.quadraticCurveTo(12.2, -0.2, 10, -1.4); X.closePath(); }, lin(10, -3, 14, 3, ['#ffffff', '#efe6c8', '#b8a880']), INK, 1.3);
        path(function () { X.moveTo(9.4, -2.2); X.lineTo(12.8, -4.2); }, null, 'rgba(40,20,8,0.7)', 1.2);
        // river weed hung over the shaft, still wet
        path(function () { X.moveTo(-6, -7); X.quadraticCurveTo(-2, -2, -4, 2); X.quadraticCurveTo(-6, 6, -2, 10.4); X.quadraticCurveTo(-3.4, 5, -1.6, 2); X.quadraticCurveTo(0.4, -3, -4, -7.6); X.closePath(); }, lin(-6, -7, -2, 10, ['#9ac860', '#4a7a2e', '#2a4a1a']), INK, 1.2);
      });
      drop(48, 52, 0.95, rad(48, 52, 4, ['#e8f8ff', '#7ac4e4'], 47, 51)); drop(54, 44, 0.7, rad(54, 44, 3, ['#e8f8ff', '#7ac4e4'], 53, 43));
      star(12, 50, 1.9, '#e8fff0');
    });

    // the Red Oni's gourd: a wine gourd lacquered red, a strip of tiger skin knotted round its waist
    def('c_oni', function () {
      tglow(32, 34, 25, 'rgba(255,120,90,0.32)');
      at(32, 34, 0.18, function () {
        const gourd = function () {
          X.moveTo(-2.6, -20);
          X.bezierCurveTo(-3.2, -16.6, -8.8, -16.4, -8.8, -10.6);
          X.bezierCurveTo(-8.8, -6.2, -4.6, -5.6, -4.6, -2.8);
          X.bezierCurveTo(-4.6, 0.4, -13.8, 1.4, -13.8, 10.4);
          X.bezierCurveTo(-13.8, 18.4, -7, 22.4, 0, 22.4);
          X.bezierCurveTo(7, 22.4, 13.8, 18.4, 13.8, 10.4);
          X.bezierCurveTo(13.8, 1.4, 4.6, 0.4, 4.6, -2.8);
          X.bezierCurveTo(4.6, -5.6, 8.8, -6.2, 8.8, -10.6);
          X.bezierCurveTo(8.8, -16.4, 3.2, -16.6, 2.6, -20);
          X.closePath();
        };
        path(gourd, rad(-3, 4, 26, ['#ff8a6a', '#e0442c', '#a8241a', '#580c08'], -7, -6), null);
        clip(gourd, function () {
          oval(-6.6, 7, 3, 6.4, 'rgba(255,230,210,0.45)', null, 0, 0.35);
          oval(-4.4, -12.6, 1.6, 3.2, 'rgba(255,230,210,0.5)', null, 0, 0.3);
          path(function () { X.moveTo(-7, -15.2); X.quadraticCurveTo(0, -13.2, 7, -15.2); }, null, '#f0c050', 1.5);
          path(function () { X.moveTo(-13.6, 14.4); X.quadraticCurveTo(0, 18.6, 13.6, 14.4); }, null, '#f0c050', 1.4);
          path(function () { X.moveTo(9, 4); X.bezierCurveTo(14, 10, 12, 18, 4, 21); }, null, 'rgba(40,0,0,0.35)', 3);
        });
        path(gourd, null, INK, 2.3);
        // the stopper
        path(function () { X.moveTo(-2.9, -19.6); X.lineTo(-3.3, -24.4); X.quadraticCurveTo(0, -26.2, 3.3, -24.4); X.lineTo(2.9, -19.6); X.closePath(); }, lin(-3, -25, 3, -19, ['#f0d8a8', '#c09a62', '#7a5a34']), INK, 1.6);
        // the tiger skin knotted at its waist, the ends hung down
        const band = function () { X.moveTo(-5.4, -4.8); X.quadraticCurveTo(0, -2.8, 5.4, -4.8); X.lineTo(5.6, -0.4); X.quadraticCurveTo(0, 1.6, -5.6, -0.4); X.closePath(); };
        path(band, lin(0, -5, 0, 1, ['#ffc060', '#e8902a', '#a85a14']), null);
        clip(band, function () { [-3.6, -0.8, 2, 4.6].forEach(function (x) { path(function () { X.moveTo(x, -5); X.quadraticCurveTo(x - 1.2, -2.6, x + 0.4, 1); }, null, '#1e140e', 1.3); }); });
        path(band, null, INK, 1.6);
        const end = function (x0, y0, x1, y1, bend) { return function () { X.moveTo(x0 - 1.4, y0); X.quadraticCurveTo(x1 * 0.5 + x0 * 0.5 + bend - 1, (y0 + y1) / 2, x1 - 1.1, y1); X.lineTo(x1 + 1.1, y1 + 0.6); X.quadraticCurveTo(x1 * 0.5 + x0 * 0.5 + bend + 1, (y0 + y1) / 2, x0 + 1.4, y0); X.closePath(); }; };
        [[6.4, -2, 9.6, 9.6, 1.6], [7.2, -2, 13.4, 6.6, -0.4]].forEach(function (e) {
          const f = end(e[0], e[1], e[2], e[3], e[4]);
          path(f, lin(e[0], e[1], e[2], e[3], ['#ffc060', '#e8902a', '#a85a14']), null);
          clip(f, function () { [0.35, 0.65].forEach(function (m) { const x = e[0] + (e[2] - e[0]) * m, y = e[1] + (e[3] - e[1]) * m; tline([x - 1.8, y + 0.4, x + 1.8, y - 0.6], '#1e140e', 1.1); }); });
          path(f, null, INK, 1.3);
        });
        circ(6.8, -2.4, 2.3, rad(6.4, -3, 2.6, ['#ffd070', '#e8902a', '#8a4a10']), INK, 1.4);
        tline([5.6, -3.6, 7.6, -1.4], '#1e140e', 1);
      });
      drop(39.6, 9, 0.75, rad(39.6, 9, 3, ['#fffaf0', '#f0e0c0'], 39, 8.4));
      star(12, 16, 2, '#ffe0d0'); star(52, 52, 1.7, '#ffe0d0');
    });

    // the Sand Shark's tooth: one great serrated tooth hung point-down on a knotted thong, sand still running off it into a little heap
    def('c_sandshark', function () {
      tglow(32, 32, 27, 'rgba(240,200,120,0.42)');
      // the root, darker, two lobes and a notch, a hole bored through it
      const root = function () { X.moveTo(16, 19); X.quadraticCurveTo(14, 13, 17, 9); X.quadraticCurveTo(23, 6.4, 29, 9); X.quadraticCurveTo(32, 11.6, 35, 9); X.quadraticCurveTo(41, 6.4, 47, 9); X.quadraticCurveTo(50, 13, 48, 19); X.quadraticCurveTo(32, 16.6, 16, 19); X.closePath(); };
      path(root, lin(0, 7, 0, 20, ['#c09a6a', '#86603a', '#4e3420']), INK, 1.8);
      circ(32, 14.2, 1.9, '#2a1a0e', INK, 1);
      // the crown: broad, bone-pale, hooked a little, its edges sawn
      const crown = function () { X.moveTo(16.4, 18.6); X.bezierCurveTo(17.6, 28, 23, 39, 28.4, 50.6); X.quadraticCurveTo(29.6, 52.4, 30.8, 50.6); X.bezierCurveTo(36.4, 39, 45, 28, 47.6, 18.6); X.quadraticCurveTo(32, 16, 16.4, 18.6); X.closePath(); };
      path(crown, lin(16, 20, 46, 44, ['#ffffff', '#f6eedc', '#dccaa6', '#a8946e']), null);
      clip(crown, function () {
        path(function () { X.moveTo(15, 18.2); X.quadraticCurveTo(32, 15.6, 49, 18.2); X.lineTo(49, 22.4); X.quadraticCurveTo(32, 19.8, 15, 22.4); X.closePath(); }, 'rgba(80,60,40,0.55)', null);
        path(function () { X.moveTo(19.6, 23); X.bezierCurveTo(20.8, 30, 24.2, 38, 28, 46); }, null, 'rgba(255,255,255,0.9)', 2);
        [-6, 0, 6].forEach(function (x) { tline([32 + x, 23, 30 + x * 0.15, 46], 'rgba(140,110,70,0.25)', 1); });
      });
      path(crown, null, INK, 2.1);
      [[16.4, 18.6, 17.6, 28, 23, 39, 28.4, 50.6, -1], [47.6, 18.6, 45, 28, 36.4, 39, 30.8, 50.6, 1]].forEach(function (e) {
        const pts = [];
        for (let i = 1; i < 12; i++) { const q = i / 12, u = 1 - q, x = u * u * u * e[0] + 3 * u * u * q * e[2] + 3 * u * q * q * e[4] + q * q * q * e[6], y = u * u * u * e[1] + 3 * u * u * q * e[3] + 3 * u * q * q * e[5] + q * q * q * e[7]; pts.push(x, y, x + e[8] * 1.1, y + 0.8); }
        tline(pts, '#5a4028', 1);
      });
      // the thong: a loop through the hole, knotted, its two ends running up out of the tile
      cord(function () { X.moveTo(30, 10.6); X.quadraticCurveTo(29.4, 16, 32, 16.2); X.quadraticCurveTo(34.6, 16, 34, 10.6); }, '#a8784a', 1.6);
      cord(function () { X.moveTo(3, 0); X.bezierCurveTo(10, 5, 20, 9.6, 30.6, 9.6); }, '#a8784a', 1.8);
      cord(function () { X.moveTo(61, 0); X.bezierCurveTo(54, 5, 44, 9.6, 33.4, 9.6); }, '#a8784a', 1.8);
      circ(32, 9.8, 2.1, '#c08a56', INK, 1.2);
      // sand running off it, heaped under its point
      [[46.2, 26, 1], [48.4, 31, 0.85], [49.6, 36, 0.7], [50.6, 41, 0.6], [29.8, 53.8, 0.85], [30.1, 56.2, 0.7]].forEach(function (g) { circ(g[0], g[1], g[2], '#f2deac', 'rgba(90,60,30,0.75)', 0.6); });
      path(function () { X.moveTo(18, 62.4); X.quadraticCurveTo(30, 54, 42, 62.4); X.closePath(); }, lin(18, 56, 42, 62, ['#f8e8bc', '#c8ac74']), INK, 1.5);
      path(function () { X.moveTo(24, 60.4); X.quadraticCurveTo(30, 57.4, 36, 60); }, null, 'rgba(120,90,50,0.5)', 0.9);
      star(10, 44, 2.2, '#fff4d8');
    });

    // the Yeti's pick: an iron climbing pick rimed with frost, icicles under it, a tuft of white fur caught on its point
    def('c_yeti', function () {
      tglow(32, 32, 27, 'rgba(160,220,255,0.45)');
      at(30, 34, 0.55, function () {
        const haft = function () { X.moveTo(-1.9, -14); X.lineTo(1.9, -14); X.lineTo(2.5, 26); X.lineTo(-1.3, 26); X.closePath(); };
        path(haft, lin(-2, 0, 2.5, 0, ['#c89868', '#8a5e36', '#4e3218']), INK, 1.8);
        // the wrapped grip and the loop at its foot
        rr(-2.2, 14, 5.4, 9, 1.6, lin(-2, 0, 3, 0, ['#9a6a44', '#5a3a22']), INK, 1.4);
        for (let i = 0; i < 4; i++) tline([-1.8, 15.4 + i * 2.1, 2.8, 16.6 + i * 2.1], 'rgba(30,18,8,0.6)', 0.8);
        cord(function () { X.moveTo(0.4, 23); X.bezierCurveTo(-7, 26, -8, 32, -3, 33); }, '#7a5236', 1.2);
        // the head: a long hooked spike one way, a broad blade the other, a collar where the haft goes through
        const head = function () { X.moveTo(-2.6, -19.6); X.lineTo(-13.6, -19.2); X.quadraticCurveTo(-15, -16.6, -13.4, -13.6); X.lineTo(-2.6, -14.8); X.lineTo(2.6, -14.8); X.quadraticCurveTo(12, -14, 21.4, -7.6); X.quadraticCurveTo(13, -16.4, 2.6, -19.6); X.closePath(); };
        path(head, lin(0, -20, 0, -12, ['#e6eef6', '#8e98a8', '#4a5260']), INK, 2);
        rr(-3.4, -21.6, 6.8, 8.6, 1.4, lin(-3, -21, 3, -13, ['#c0c8d4', '#6a7280', '#3a404c']), INK, 1.5);
        // frost along its top, icicles under it
        path(function () { X.moveTo(-13.6, -19.6); X.lineTo(-3, -20); X.moveTo(3, -20); X.quadraticCurveTo(13, -16.6, 21.2, -8.2); }, null, 'rgba(255,255,255,0.9)', 1.8);
        [[6, -14.6, 3.6], [10, -13.6, 5.4], [14, -12.2, 3.2], [-6, -14.6, 3.8], [-10.6, -14.2, 2.6]].forEach(function (c) { tpoly([c[0] - 1.1, c[1], c[0], c[1] + c[2], c[0] + 1.1, c[1]], lin(c[0], c[1], c[0], c[1] + c[2], ['#ffffff', '#bfe8fa', '#7ac0e8']), INK, 0.9); });
        // the white fur caught on the point
        at(20.6, -7.4, 0.5, function () {
          const tuft = function () { X.moveTo(-2, -1.6); X.quadraticCurveTo(2, -4.2, 4.6, -1.6); X.quadraticCurveTo(7.6, -0.4, 9.6, 2.6); X.quadraticCurveTo(6.6, 1.6, 6.4, 3.4); X.quadraticCurveTo(8.4, 5.6, 8.2, 8.2); X.quadraticCurveTo(5.4, 5, 3.4, 5.4); X.quadraticCurveTo(3.4, 7.6, 1.6, 9); X.quadraticCurveTo(0.6, 5.2, -1.6, 3.6); X.quadraticCurveTo(-4, 1.6, -2, -1.6); X.closePath(); };
          path(tuft, lin(-2, -3, 8, 8, ['#ffffff', '#e8eef4', '#a8b8cc']), INK, 1.3);
          clip(tuft, function () { [[0.6, 0, 6.4, 3.6], [0.4, 1.6, 3.6, 6], [2, -1, 8, 1.6]].forEach(function (l) { tline(l, 'rgba(110,130,160,0.55)', 0.7); }); });
        }, 1.25);
      });
      [[50, 16, 1.6], [14, 46, 1.3], [44, 54, 1.1]].forEach(function (s) { star(s[0], s[1], s[2] * 1.6, '#e8f8ff'); });
    });

    // the Nemean Lion's sword: a bronze sword whose blade folded over against the hide, a lock of golden mane wound round its grip
    def('c_nemeanlion', function () {
      tglow(32, 32, 28, 'rgba(255,200,90,0.45)');
      const BRONZE = function (y0, y1) { return lin(0, y0, 0, y1, ['#fff0c0', '#f0c060', '#b07a24', '#6a420e']); };
      at(30, 37, -0.8, function () {
        // the folded part of the blade, bent back down at the crease
        at(14.6, 0, 1.6, function () {
          const a2 = function () { X.moveTo(-0.6, -4.2); X.bezierCurveTo(4, -4.6, 9, -3, 14.4, 0.4); X.bezierCurveTo(9, 2.6, 4, 4, -0.2, 4.2); X.closePath(); };
          path(a2, BRONZE(-4, 4), null);
          clip(a2, function () { tline([0, 0, 14, 0.4], 'rgba(120,70,10,0.55)', 1); tline([2, -2.4, 5, 1.8, 8.4, -1], 'rgba(90,50,10,0.55)', 0.9); });
          path(a2, null, INK, 2);
        });
        // the straight length of it, broadening toward the crease
        const a1 = function () { X.moveTo(-6, -2.8); X.bezierCurveTo(1, -3.4, 8, -4.6, 14.4, -4.4); X.quadraticCurveTo(16.6, 0, 15, 4.4); X.bezierCurveTo(8, 4.6, 1, 3.4, -6, 2.8); X.closePath(); };
        path(a1, BRONZE(-4.6, 4.6), null);
        clip(a1, function () { tline([-6, 0, 15, 0], 'rgba(120,70,10,0.55)', 1.1); tline([-5, -1, 13, -1.6], 'rgba(255,250,220,0.75)', 0.9); tline([10.6, -4.6, 12.4, -0.6, 11.2, 4.6], 'rgba(90,50,10,0.5)', 0.8); });
        path(a1, null, INK, 2);
        // the crease, bright where the bronze gave way
        tline([14.4, -4.4, 15.8, 0, 15, 4.4], '#fff8e0', 1.3); star(15.6, -0.4, 3.4, '#ffffff');
        // the hilt: a bar of a guard, a bound grip, a round pommel
        rr(-8.4, -7, 3, 14, 1.2, BRONZE(-7, 7), INK, 1.6);
        rr(-18.4, -2.3, 10.4, 4.6, 1.5, lin(0, -2, 0, 2, ['#7a4a2a', '#4a2a14']), INK, 1.5);
        circ(-20.6, 0, 3.3, rad(-21.4, -1, 3.6, ['#fff0c0', '#e0a840', '#7a4a10']), INK, 1.6);
        // the lock of mane wound round the grip, its end loose
        const lock = function () { X.moveTo(-16.8, -3.4); X.bezierCurveTo(-13.6, 2.4, -12.4, 7, -15.6, 13); X.quadraticCurveTo(-11.4, 9.6, -10, 14.4); X.quadraticCurveTo(-9, 8, -12, 2.8); X.quadraticCurveTo(-11.8, -1.6, -14, -3.6); X.closePath(); };
        path(lock, lin(-17, -3, -10, 14, ['#fff0b0', '#f0b848', '#b06a18']), INK, 1.4);
        tline([-15.4, -2.4, -11.6, 3.6], '#8a5212', 0.9);
        tline([-17.6, -2.8, -13, 2.8], INK, 2.8); tline([-17.6, -2.8, -13, 2.8], '#f6c860', 1.4);
      });
      star(14, 50, 2.2, '#fff2c8'); star(50, 50, 1.6, '#fff2c8');
    });

    TOKENS.gamecock = { k: 'c_gamecock' }; TOKENS.crocodile = { k: 'c_crocodile' }; TOKENS.oni = { k: 'c_oni' };
    TOKENS.sandshark = { k: 'c_sandshark' }; TOKENS.yeti = { k: 'c_yeti' }; TOKENS.nemeanlion = { k: 'c_nemeanlion' };
  }
})(typeof window !== 'undefined' ? window : globalThis);
