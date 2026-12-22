// NO ROAD BACK - the third calling, the supports: their figures on the field and their calling tokens. The firefly swarm,
// the drum frog, the rainbow peacock, the blossom dryad, the silver crane and the Tree of Ages; then the jar of fireflies, the
// frog-hide drum, the eye feather, the blossom sprig, the folded crane and the crowned acorn that call them.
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
  function puff(ctx, x, y, rx, ry, n, d, fill) {
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath(); FS(ctx, fill);
  }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
  function rings(ctx, x, y, r0, span, k, col, w, half) {
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  // a closed, rounded outline through a ring of points
  function loop(ctx, p) {
    const n = p.length; ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath();
  }
  // a five-petalled flower, petals as round lobes, a bright heart
  function flower(ctx, x, y, r, a, petal, heart, open) {
    const o = open == null ? 1 : open;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const q = a + i * TAU / 5, px = x + cos(q) * r * 0.55 * o, py = y + sin(q) * r * 0.55 * o; ctx.moveTo(px + r * 0.5 * o, py); ctx.arc(px, py, r * 0.5 * o, 0, TAU); }
    ctx.strokeStyle = lib.inkOf(petal); ctx.lineWidth = 0.7 * lib.pk(); ctx.stroke(); pen(ctx);      // one outline round the whole flower, then the petals over it
    ctx.fillStyle = petal; ctx.fill();
    ctx.fillStyle = heart; ctx.beginPath(); ctx.arc(x, y, r * 0.26, 0, TAU); ctx.fill();
  }
  // a tapering body along a spine (point 0 at the root)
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
  // a broad feathered wing in three bands, its flight feathers parted at the tips (as js/sumfig5.js draws Garuda's)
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
    if (tip) { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.5, ey - s * 0.15); ctx.lineTo(lerp(ex, wx, 0.2), lerp(ey, wy, 0.2)); } ink(ctx, tip, 1.3); }
    const mx = o.x0 - o.ch * 0.56;
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.8); ctx.quadraticCurveTo(o.x0 + 2.6 - sw * 0.1, s * sp * 0.2, wx - 0.3, wy);
    ctx.quadraticCurveTo(o.x0 + 2 - sw * 0.6, s * sp * 0.62, o.x0 - o.back * 0.5 - sw * 0.8, s * sp * 0.76);
    for (let i = 1; i <= 4; i++) { const q = i / 4, ex = lerp(o.x0 - o.back * 0.5 - sw * 0.8, mx, q) - sin(q * PI) * o.bow * 0.5, ey = lerp(s * sp * 0.76, s * 1.9, q); ctx.quadraticCurveTo(ex + 1.6, ey + s * sp * 0.1, ex, ey); }
    ctx.closePath(); ctx.fillStyle = c1; ctx.fill(); ink(ctx, rib, 0.4);
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.9); ctx.quadraticCurveTo(o.x0 + 2.4 - sw * 0.1, s * sp * 0.2, wx - 0.6, wy - s * 0.3);
    ctx.quadraticCurveTo(o.x0 - sw * 0.4, s * sp * 0.4, o.x0 - o.ch * 0.25, s * 2); ctx.closePath(); ctx.fillStyle = c2; ctx.fill();
  }

  // ================= the firefly swarm =================
  // each fly: its orbit's size, where on it, how fast and which way, its own phase, how fast its lamp blinks, its size
  const FFN = 13, FF = [];
  for (let i = 0; i < FFN; i++) FF.push([2.4 + rnd(i * 1.7 + 0.3) * 6.6, rnd(i * 3.1 + 1) * TAU, (0.8 + rnd(i * 5.3 + 2) * 1) * (i % 3 ? 1 : -1), rnd(i * 7.9 + 3) * TAU, 3 + rnd(i * 2.2 + 4) * 4, 0.9 + rnd(i * 9.4 + 5) * 0.3]);
  function firefly(ctx, x, y, a, s, lit, lamp, dim, body, shield, wing, flap, down) {
    SV(ctx); ctx.translate(x, y); RT(ctx, a); ctx.scale(s, s);
    if (!down) for (const w of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-0.5, w * (1.05 + flap * 0.35), 1.7, 0.62, w * (0.45 + flap * 0.4), 0, TAU); wash(ctx, wing, 0.5); ctx.strokeStyle = wing; ctx.lineWidth = 0.25; ctx.stroke(); pen(ctx); }
    ell(ctx, -1.55, 0, 1.15, 0.92, lit > 0.08 ? lamp : dim);                                  // the lamp
    ell(ctx, 0, 0, 1.3, 0.98, body);                                                          // the wing cases, split down the back
    ctx.beginPath(); ctx.moveTo(0.9, 0); ctx.lineTo(-1.1, 0); faint(ctx, shield, 0.3, 0.6);
    ell(ctx, 1.3, 0, 0.62, 0.78, shield);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(1.95, 0, 0.38, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2.1, -0.2); ctx.quadraticCurveTo(2.7, -0.4, 3.1, -1); ctx.moveTo(2.1, 0.2); ctx.quadraticCurveTo(2.7, 0.4, 3.1, 1); ink(ctx, OUT, 0.25);
    RS(ctx);
  }
  CUSTOM.fireflies = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = down ? 0 : jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, ring = smooth(Math.min(1, cast * 2.2));
    const lamp = T(k.lamp), dim = T(k.dim), hot = T('#fffbe0'), warm = T(k.glow), body = P.cloth, shield = T(k.shield), wing = T(k.wing);
    const one = 0.6 + 0.4 * sin(t * 7 + id);                        // the beat they all keep when they agree
    if (!down) glow(ctx, 0, 0, 12 + ring * 5, warm, 0.1 + ring * 0.18 + wind * 0.08);
    for (let i = 0; i < FFN; i++) {
      const f = FF[i], s = f[5];
      let x, y, a, lit;
      if (down) { x = cos(f[1]) * f[0] * 0.95; y = sin(f[1]) * f[0] * 0.85; a = f[3]; lit = 0; }
      else {
        const ang = f[1] + t * f[2] * 0.9, r = f[0] * (1 - wind * 0.45);
        x = cos(ang) * r * 1.15 + sin(t * 1.3 + i) * 0.6; y = sin(ang) * r * 0.85 + sin(f[3] + t * 2) * 0.7;
        let vx = -sin(ang) * f[2] * 1.15, vy = cos(ang) * f[2] * 0.85;
        if (ring > 0) { const q = i * TAU / FFN + t * 1.3, rx = cos(q) * 9, ry = sin(q) * 8.2; x = lerp(x, rx, ring); y = lerp(y, ry, ring); vx = lerp(vx, -sin(q), ring); vy = lerp(vy, cos(q), ring); }
        if (hit > 0) { x += hit * (3 + (i % 4) * 2.2); y *= 1 - hit * 0.45; vx += hit * 4; }
        a = Math.atan2(vy, vx);
        const blink = Math.pow(Math.max(0, sin(t * f[4] + f[3])), 2);
        lit = lerp(0.3 + 0.7 * blink, one, Math.max(ring, wind * 0.8));
        lit = Math.min(1, lit + hit * 0.6);
      }
      firefly(ctx, x, y, a, s, lit, lamp, dim, body, shield, wing, down ? 0 : sin(t * 46 + i * 2.3), down);
      if (lit > 0.05) { const lx = x - cos(a) * 1.55 * s, ly = y - sin(a) * 1.55 * s; glow(ctx, lx, ly, (2.4 + lit * 2.2) * s, lamp, 0.25 + lit * 0.4); glow(ctx, lx, ly, 0.9 * s, hot, lit); }
    }
    if (down) return;
    // gathered tight before it throws its light
    if (wind > 0.1) glow(ctx, 2, 0, 3 + wind * 3, hot, 0.3 * wind);
    if (atk >= 0 && atk < 0.7) { const x = 10 + atk * 12, a = 1 - atk / 0.7; glow(ctx, x, 0, 3.2, warm, 0.6 * a); glow(ctx, x, 0, 1.3, hot, a); }
    // all of them agree: one ring of light, beating together, warmth going out from it
    if (cast > 0) {
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 8.2, 0, 0, TAU); faint(ctx, lamp, 1.2, ring * (0.3 + one * 0.4));
      ctx.beginPath(); ctx.arc(0, 0, 12 + (1 - cast) * 8, 0, TAU); faint(ctx, hot, 0.8, cast * 0.7);
      glow(ctx, 0, 0, 4 + one * 2, hot, 0.35 * ring);
    }
  };

  // ================= the drum frog =================
  // the outline of the frog, nose to rump down its left side; mirrored
  const FROG = (function () {
    const h = [9, 0, 8.4, -2.9, 6.8, -4.8, 4.6, -5.4, 2.4, -6.4, -1, -7.1, -4.6, -6.6, -7.1, -4.4, -8.1, -1.6];
    const p = h.slice();
    for (let i = h.length - 2; i >= 2; i -= 2) p.push(h[i], -h[i + 1]);
    p.push(-8.1, 0);
    return p;
  })();
  function lacing(ctx, x, y, r0, r1, ry, n, ph) {                     // a drum's cords: a zigzag between its hoop and the frog's hide
    ctx.beginPath();
    for (let i = 0; i <= n * 2; i++) { const a = ph + i * PI / n, r = i % 2 ? r1 : r0, px = x + cos(a) * r, py = y + sin(a) * r * ry; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  }
  CUSTOM.drumfrog = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const boom = down ? 0 : jab(S.atk, 0.28), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const beat = cast > 0 ? Math.pow(abs(sin(cast * PI * 3)), 3) : 0;           // three thumps on the drum on its back
    const green = P.cloth, dark = P.clothD, lite = P.clothL, hide = T(k.hide), hoop = T(k.hoop), lace = T(k.lace), sac = T(k.sac), paint = T(k.paint), belly = T(k.belly), web = T(k.web), white = T('#ffffff');
    const going = S.walk !== 0 || S.bounce !== 0, reach = down ? 0 : going ? S.walk * 0.5 + 0.5 : 0;
    const swell = Math.max(boom, wind * 0.5, beat * 0.8, cast * 0.3);
    ctx.translate(boom * 1.6 - wind * 0.9 + reach * 0.8, 0);
    if (cast > 0) glow(ctx, -1, 0, 12 + beat * 4, T(k.glow), 0.12 + beat * 0.22);
    // ---- the hind legs, folded under, kicked back on a hop; the forelegs
    for (const s of [-1, 1]) {
      const fx = -8.2 - reach * 3.6 + (down ? -1.4 : 0) + wind * 0.8, fy = s * (6.4 + reach * 0.8 + (down ? 2.6 : 0));
      limb(ctx, -4.4, s * 6.4, fx + 1, fy, 2, dark);
      ctx.beginPath(); for (let i = -1; i <= 2; i++) { const a = PI + s * (i * 0.34 - 0.1); ctx.moveTo(fx + 0.6, fy); ctx.lineTo(fx + cos(a) * 3.6, fy + sin(a) * 3.6); } ctx.closePath(); wash(ctx, web, 0.9);
      ctx.beginPath(); for (let i = -1; i <= 2; i++) { const a = PI + s * (i * 0.34 - 0.1); ctx.moveTo(fx + 0.6, fy); ctx.lineTo(fx + cos(a) * 3.6, fy + sin(a) * 3.6); } inked(ctx, dark, 0.55);
      ctx.fillStyle = lite; ctx.beginPath(); for (let i = -1; i <= 2; i++) { const a = PI + s * (i * 0.34 - 0.1); ctx.moveTo(fx + cos(a) * 3.6 + 0.45, fy + sin(a) * 3.6); ctx.arc(fx + cos(a) * 3.6, fy + sin(a) * 3.6, 0.45, 0, TAU); } ctx.fill();
      ell(ctx, -3.6 - reach * 0.6, s * 5.6, 3.6, 2.3, green, s * 0.35);                       // the thigh
      const hx = 6 + reach * 1.8 - wind * 0.5 + (down ? -1.4 : 0), hy = s * (7.2 + (down ? 1.6 : 0));
      limb(ctx, 3.2, s * 4.6, hx, hy, 1.5, dark);
      ctx.beginPath(); for (let i = -1; i <= 2; i++) { const a = s * (i * 0.42 + 0.2); ctx.moveTo(hx, hy); ctx.lineTo(hx + cos(a) * 2, hy + sin(a) * 2); } inked(ctx, dark, 0.5);
      ctx.fillStyle = lite; ctx.beginPath(); for (let i = -1; i <= 2; i++) { const a = s * (i * 0.42 + 0.2); ctx.moveTo(hx + cos(a) * 2 + 0.4, hy + sin(a) * 2); ctx.arc(hx + cos(a) * 2, hy + sin(a) * 2, 0.4, 0, TAU); } ctx.fill();
    }
    if (down) {
      // ---- on its back: the pale belly, and the bigger drum laced across it
      loop(ctx, FROG); FS(ctx, belly);
      ctx.beginPath(); ctx.arc(-0.6, 0, 5.3, 0, TAU); ctx.fillStyle = hide; ctx.fill();
      lacing(ctx, -0.6, 0, 5.3, 6.6, 0.98, 9, 0.2); ink(ctx, lace, 0.6);
      ctx.beginPath(); ctx.arc(-0.6, 0, 5.3, 0, TAU); inked(ctx, hoop, 0.9);
      ctx.beginPath(); ctx.arc(-0.6, 0, 4.1, 0, TAU); faint(ctx, T(k.hideD), 0.5, 0.7);
      ell(ctx, 7, 0, 2, 2.6, sac);
      shut(ctx, 6.4, 3.6, 0.7);
      return;
    }
    // ---- the throat drum: a sac under the chin, swelling out round the jaw
    const sr = 2 + swell * 2.8;
    ell(ctx, 7.6 + swell * 0.9, 0, sr * 0.95, sr * 1.25, sac);
    if (swell > 0.15) { ctx.beginPath(); ctx.ellipse(7.6 + swell * 0.9, 0, sr * 0.78, sr * 1.04, 0, -1.2, 1.2); faint(ctx, white, 0.6, swell); }
    // ---- the body
    loop(ctx, FROG); FS(ctx, green);
    ctx.save(); loop(ctx, FROG); ctx.clip();
    ctx.beginPath(); ctx.ellipse(1, 0, 7, 3.6, 0, 0, TAU); wash(ctx, lite, 0.35);
    ctx.fillStyle = dark; ctx.beginPath(); for (const w of [[-6.2, -3.4, 0.7], [-6.4, 2.8, 0.6], [5.6, -1.6, 0.45], [5.6, 1.6, 0.45], [2.2, -5.6, 0.6], [2.4, 5.4, 0.55], [-3.2, -6, 0.5], [-3, 6.2, 0.6]]) { ctx.moveTo(w[0] + w[2], w[1]); ctx.arc(w[0], w[1], w[2], 0, TAU); } ctx.fill();
    ctx.restore();
    // ---- the drum on its back: a hide head in a wooden hoop, laced down to its flanks
    const dx = -2.1, dr = 3.8 + beat * 0.25;
    lacing(ctx, dx, 0, dr, 6.2, 0.98, 8, 0.3); inked(ctx, lace, 0.55);
    ctx.beginPath(); ctx.arc(dx, 0, dr, 0, TAU); FS(ctx, hide);
    ctx.beginPath(); ctx.arc(dx, 0, dr * 0.74, 0, TAU); faint(ctx, T(k.hideD), 0.5, 0.6);
    ctx.beginPath(); ctx.arc(dx - 1, -1, dr * 0.42, PI * 0.9, PI * 1.6); faint(ctx, white, 0.7, 0.5);
    ctx.beginPath(); ctx.arc(dx, 0, dr, 0, TAU); inked(ctx, hoop, 1);
    ctx.fillStyle = paint; ctx.beginPath(); star4(ctx, dx, 0, 1.5); ctx.fill();                  // a war mark daubed on the head
    if (beat > 0.05) { glow(ctx, dx, 0, dr + 2, T(k.glow), 0.4 * beat); ctx.beginPath(); ctx.arc(dx, 0, dr + 1 + beat * 2, 0, TAU); faint(ctx, white, 0.9, beat); }
    // ---- the head: two great eyes, war paint between them, a wide mouth
    ctx.beginPath(); ctx.moveTo(6.4, -4.6); ctx.quadraticCurveTo(9.6, -2.4, 9.2, 0); ctx.quadraticCurveTo(9.6, 2.4, 6.4, 4.6); faint(ctx, dark, 0.6, 0.9);
    ctx.beginPath(); for (const x of [3.4, 4.6]) { ctx.moveTo(x - 0.6, -2.2); ctx.lineTo(x + 0.6, 0); ctx.lineTo(x - 0.6, 2.2); } inked(ctx, paint, 0.6);
    for (const s of [-1, 1]) {
      ell(ctx, 4.8, s * 3.9, 2.2, 2, lite);
      ell(ctx, 5.1, s * 4, 1.45, 1.35, T(k.eye));
      ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(5.2, s * 4, 0.5, 1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(4.7, s * 4 - 0.5, 0.35, 0, TAU); ctx.fill();
    }
    // ---- the boom: a croak thrown forward, and the beats of its war drum
    if (boom > 0.2) rings(ctx, 9, 0, 2, 9, boom, T(k.glow), 1, 0.9);
    if (cast > 0) rings(ctx, dx, 0, 5, 12, cast, T(k.glow), 1.2, PI);
  };

  // ================= the rainbow peacock =================
  const RAIN = ['#ff5a6a', '#ffa83a', '#ffe84a', '#6ae070', '#4ad0f0', '#6a7aff', '#c070f0'];
  const PFN = 15, PCL = [], PORD = [];
  for (let i = 0; i < PFN; i++) PCL.push(5.5 + ((i * 8) % PFN) / (PFN - 1) * 9.5);
  for (let i = 0; i < PFN; i++) PORD.push(i);
  PORD.sort(function (a, b) { return PCL[b] - PCL[a]; });                          // the closed train: longest laid down first
  CUSTOM.peacock = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const peck = down ? 0 : jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, fan = smooth(Math.min(1, cast * 2.4));
    const blue = P.cloth, dark = P.clothD, lite = P.clothL, train = T(k.train), trainD = T(k.trainD), bronze = T(k.bronze), pupil = T(k.pupil), wingC = T(k.wing), white = T('#ffffff');
    const sway = down ? 0.3 : sin(t * 1.4 + id) * 0.05 + walk * 0.06;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + cast * 0.4;
    ctx.translate(peck * 1.4 - wind * 0.8, 0);
    // ---- the rainbow it throws behind the fan when it calls
    if (fan > 0.05) {
      glow(ctx, -4, 0, 17, T(k.glow), 0.18 * fan);
      for (let j = 0; j < RAIN.length; j++) { ctx.beginPath(); ctx.arc(-3.5, 0, 15.2 + j * 0.7 + (1 - cast) * 2, PI - 1.75, PI + 1.75); faint(ctx, T(RAIN[j]), 0.8, fan * 0.55); }
    }
    // ---- the train: closed, a long trailing sweep; on display, a fan of eyes raised behind it
    const bx = -3.4;
    if (fan > 0.05) { ctx.beginPath(); ctx.moveTo(bx, 0); ctx.arc(bx, 0, 13.2, PI - 1.62 * fan, PI + 1.62 * fan); ctx.closePath(); wash(ctx, trainD, fan * 0.95); ctx.stroke(); }
    const order = fan > 0.4 ? [0, 14, 1, 13, 2, 12, 3, 11, 4, 10, 5, 9, 6, 8, 7] : PORD;                // outermost first when open
    if (fan < 0.95) { ctx.beginPath(); leaf(ctx, bx + 0.5, 0, bx + cos(PI + sway * 1.1) * 16, sin(PI + sway * 1.1) * 16, 3.2, 0); wash(ctx, trainD, 1 - fan); ctx.stroke(); }
    for (const i of order) {
      const q = i / (PFN - 1) - 0.5;
      const ac = PI + q * 0.34 + sway * (1 + abs(q)) + (down ? q * 0.3 : sin(t * 1.7 + i) * 0.02), ao = PI + q * 3.25;
      const a = lerp(ac, ao, fan), len = lerp(PCL[i], 13.5 + (i % 2) * 0.7, fan), wv = lerp(1.25, 1.9, fan);
      const c = cos(a), sn = sin(a), ex = bx + c * len, ey = sn * len;
      ctx.beginPath(); leaf(ctx, bx + c * len * 0.3, sn * len * 0.3, ex + c * 0.8, ey + sn * 0.8, wv, 0); FS(ctx, train);
      ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(ex, ey); faint(ctx, trainD, 0.35, 0.8);
      // the eye at its tip, and a smaller one partway down
      for (const m of [0, 1]) {
        const ll = m ? len * 0.64 : len - 0.6, r = (m ? 0.9 : 1.45) * lerp(1, 1.15, fan);
        if (m && fan > 0.6) continue;
        const x = bx + c * ll, y = sn * ll;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, a, 0, TAU); FS(ctx, bronze);
        ctx.fillStyle = T(RAIN[i % RAIN.length]); ctx.beginPath(); ctx.ellipse(x - c * 0.15, y - sn * 0.15, r * 0.88, r * 0.7, a, 0, TAU); ctx.fill();
        ctx.fillStyle = pupil; ctx.beginPath(); ctx.ellipse(x - c * 0.25, y - sn * 0.25, r * 0.5, r * 0.42, a, 0, TAU); ctx.fill();
        if (!m && !down) { ctx.fillStyle = white; ctx.beginPath(); ctx.arc(x - c * 0.1 - 0.2, y - sn * 0.1 - 0.2, 0.22, 0, TAU); ctx.fill(); }
      }
    }
    // ---- legs and feet, under the body
    for (const s of [-1, 1]) {
      const fx = 1 + (down ? -1 : walk * s * 2.2), fy = s * (down ? 4 : 2.4);
      limb(ctx, 0.6, s * 1, fx, fy, 0.7, T(k.leg));
      ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(fx, fy); ctx.lineTo(fx + 1.4, fy + j * 0.7); } ctx.moveTo(fx, fy); ctx.lineTo(fx - 0.9, fy); ink(ctx, T(k.leg), 0.4);
    }
    // ---- wings folded on the back, barred buff with dark tips; let down a little on display
    for (const s of [-1, 1]) {
      const wo = fan * 1.2 + (down ? 1 : 0);
      ctx.beginPath(); leaf(ctx, 2.4, s * (1.6 + wo * 0.5), -5.4, s * (1.6 + wo), 1.5, -s * 0.6); FS(ctx, wingC);
      ctx.beginPath(); for (const x of [-0.6, -2, -3.4]) { ctx.moveTo(x + 0.4, s * (0.6 + wo * 0.6)); ctx.lineTo(x - 0.3, s * (2.6 + wo * 0.8)); } faint(ctx, T(k.bar), 0.5, 0.9);
      ctx.beginPath(); leaf(ctx, -3.6, s * (1.7 + wo), -6, s * (1.6 + wo), 0.7, 0); ctx.fillStyle = T(k.bar); ctx.fill();
    }
    // ---- the body: deep blue, lit with a sheen of scales
    ell(ctx, 0.4, 0, 4.4, 2.6, blue);
    ctx.beginPath(); for (const x of [2.6, 1.2, -0.2]) for (const y of [-0.9, 0.6]) { ctx.moveTo(x - 0.6, y - 0.5); ctx.quadraticCurveTo(x + 0.4, y, x - 0.6, y + 0.5); } faint(ctx, lite, 0.45, 0.9);
    // ---- the neck and head, its crest of tufted quills; drawn back, then the peck
    const hx = 6.9 + peck * 3.2 - wind * 1.8, hy = down ? 3 : 0, ncx = 5 - wind * 0.4, ncy = wind * 1.4 + (down ? 2 : 0);
    tube(ctx, 3.4, 0, ncx, ncy, hx - 0.6, hy, 1.9, blue);
    ctx.beginPath(); ctx.moveTo(3.6, 0); ctx.quadraticCurveTo(ncx, ncy - 0.5, hx - 0.8, hy - 0.4); faint(ctx, T(k.sheen), 0.5, 0.8);
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.7 : S.look * 0.6);
    const up = 1 + fan * 0.25;
    ctx.beginPath(); for (let j = -2; j <= 2; j++) { ctx.moveTo(-0.3, j * 0.2); ctx.lineTo(-2.6 * up + abs(j) * 0.3, j * 0.9 * up); } ink(ctx, dark, 0.35);
    ctx.fillStyle = T(k.sheen); ctx.beginPath(); for (let j = -2; j <= 2; j++) { const x = -2.6 * up + abs(j) * 0.3, y = j * 0.9 * up; ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); } ctx.fill();
    ell(ctx, 0, 0, 1.9, 1.6, blue);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.6, s * 0.9); ctx.quadraticCurveTo(0.4, s * 1.2, 1, s * 0.6); } faint(ctx, white, 0.45, 0.95);
    poly(ctx, [1.5, -0.6, 3.5, 0, 1.5, 0.6], T(k.beak));
    if (!down) eyes(ctx, 0.8, 0.9, 0.34, T(k.eye), pulse); else shut(ctx, 0.8, 0.9, 0.38);
    RS(ctx);
    if (down) return;
    if (peck > 0.3) { ctx.beginPath(); ctx.arc(hx, 0, 4.5, -0.6, 0.6); faint(ctx, white, 0.8, (peck - 0.3) * 1.3); }
    // ---- the bright call: sparks of every colour going out
    if (cast > 0) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + t * 0.9, r = 8 + (1 - cast) * 10; glow(ctx, cos(a) * r, sin(a) * r, 1.3, T(RAIN[i]), cast); }
  };

  // ================= the blossom dryad =================
  const DPET = [[-2.6, 0.62, 10.4], [2.6, 0.62, 10.4], [-1.6, 0.4, 11.2], [1.6, 0.4, 11.2], [-0.6, 0.15, 11.8], [0.6, 0.15, 11.8]];
  CUSTOM.dryad = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const thrust = down ? 0 : jab(S.atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 2.2));
    const petal = P.cloth, petalD = P.clothD, petalL = P.clothL, skin = T(k.skin), bark = T(k.bark), leafC = T(k.leaf), leafD = T(k.leafD), heart = P.trim, shine = T(k.glow), green = T(k.grow), white = T('#ffffff');
    const sway = down ? 0 : sin(t * 1.5 + id) * 0.06 + walk * 0.08;
    const pulse = down ? 0 : 0.6 + sin(t * 2.1 + id) * 0.2 + cast * 0.4;
    ctx.translate(2.2 + thrust * 1 - wind * 0.5, 0);
    if (!down) glow(ctx, 0, 0, 12 + e * 5, green, 0.1 + e * 0.16);
    // ---- where she has walked: grass and small flowers springing up behind
    if (!down) for (let i = 0; i < 5; i++) {
      const ph = (t * 0.32 + i / 5 + id * 0.13) % 1, x = -6 - ph * 8, y = (i % 2 ? 1 : -1) * (1.6 + rnd(i * 4.1) * 3), a = sin(ph * PI) * 0.7 + 0.1, g = Math.min(1, ph * 4);
      ctx.beginPath(); for (let j = 0; j < 5; j++) { const b = j * TAU / 5 + i; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + cos(b + 0.4) * 0.6 * g, y + sin(b + 0.4) * 0.6 * g, x + cos(b) * 1.3 * g, y + sin(b) * 1.3 * g); } faint(ctx, green, 0.5, a);
      if (i % 2 === 0) { ctx.fillStyle = petalL; const A = lib.alpha(); ctx.globalAlpha = a * A; ctx.beginPath(); ctx.arc(x, y, 0.6 * g, 0, TAU); ctx.fill(); ctx.globalAlpha = A; }
    }
    // ---- the gown: great petals falling back from the waist, spread wide when she blooms
    const spread = 1 + e * 0.45 + (down ? 0.5 : 0);
    for (const p of DPET) {
      const a = PI + p[0] * 0.22 * spread + sway * (1 + abs(p[0]) * 0.3), len = p[2] * 0.85 - e * 0.6, x1 = 0.4 + cos(a) * len, y1 = sin(a) * len;
      ctx.beginPath(); leaf(ctx, 1.2, p[0] * 0.35, x1, y1, 2.6 - p[1] * 0.8, p[0] > 0 ? -0.6 : 0.6); FS(ctx, abs(p[0]) > 2 ? petalD : petal);
      ctx.beginPath(); ctx.moveTo(0.6, p[0] * 0.3); ctx.quadraticCurveTo(lerp(0.6, x1, 0.5), lerp(0, y1, 0.5) + (p[0] > 0 ? -0.4 : 0.4), lerp(0.6, x1, 0.86), lerp(0, y1, 0.86)); faint(ctx, petalL, 0.5, 0.8);
    }
    // a fringe of leaves at the waist
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.5; leaf(ctx, 0.2, i * 0.9, 0.2 + cos(a) * 3.6, i * 0.9 + sin(a) * 3.6 * 0.9, 0.9, 0); } FS(ctx, leafC);
    // ---- the arms: at her sides, one thrown forward, both opened wide to bloom
    const hand = function (s) {
      let hx = 4, hy = s * 5;
      if (down) { hx = -1.4; hy = s * 5.6; }
      else {
        if (s > 0) { hx = lerp(hx, 8.2, thrust) - wind * 4; hy = lerp(hy, 1.4, thrust) + wind * 1.2; }
        hx = lerp(hx, 2.4, e); hy = lerp(hy, s * 9.4, e);
      }
      return [hx, hy];
    };
    for (const s of [-1, 1]) {
      const h = hand(s), sx = 0.8, sy = s * 2.9;
      limb(ctx, sx, sy, h[0], h[1], 1.35, skin);
      { const mx = lerp(sx, h[0], 0.55), my = lerp(sy, h[1], 0.55), b = Math.atan2(h[1] - sy, h[0] - sx) + s * 1.2; ctx.beginPath(); leaf(ctx, mx, my, mx + cos(b) * 1.8, my + sin(b) * 1.8, 0.55, 0); FS(ctx, leafC); }
      ell(ctx, h[0], h[1], 0.95, 0.85, skin);
      if (!down && (e > 0.1 || (s > 0 && thrust > 0.1))) { const a = Math.max(e, thrust); glow(ctx, h[0], h[1], 2 + a * 2, shine, 0.4 * a); flower(ctx, h[0], h[1], 1.6 * a, t * 0.8, petalL, heart, 1); }
    }
    // ---- shoulders and body: pale wood, grained
    ell(ctx, 0.4, 0, 2.6, 3.7, skin);
    ctx.beginPath(); ctx.moveTo(-1.4, -1.6); ctx.quadraticCurveTo(0.4, -1.2, 2, -1.8); ctx.moveTo(-1.6, 1.4); ctx.quadraticCurveTo(0.2, 1, 2, 1.6); faint(ctx, bark, 0.4, 0.7);
    // ---- leafy hair flowing back, the head, a crown of blossoms
    SV(ctx); ctx.translate(1.5, 0); RT(ctx, down ? 0.5 : S.look * 0.5);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.32 + sway * 2, l = 5.4 - abs(i) * 0.6 + (down ? 1 : 0); leaf(ctx, -0.6, i * 0.6, -0.6 + cos(a) * l, sin(a) * l, 1.05, i * 0.2); } FS(ctx, leafD);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { const a = PI + i * 0.4 + sway * 2; leaf(ctx, -0.4, i * 0.5, -0.4 + cos(a) * 4, sin(a) * 4, 0.7, 0); } ctx.fillStyle = leafC; ctx.fill();
    ell(ctx, 0.3, 0, 2.7, 2.5, skin);
    ctx.beginPath(); ctx.ellipse(1, -0.5, 1.2, 0.9, 0, 0, TAU); wash(ctx, white, 0.3);
    if (!down) eyes(ctx, 2.1, 1, 0.36, T(k.eye), pulse); else shut(ctx, 2.1, 1, 0.4);
    for (let i = 0; i < 5; i++) {
      const a = PI * 0.62 + i * PI * 0.76 / 4, r = i === 2 ? 1.6 : 1.3;
      flower(ctx, cos(a) * 2.3, sin(a) * 2.3, r, i * 1.3, i % 2 ? petal : petalL, heart, 1);
    }
    RS(ctx);
    if (down) {
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const x = -6 + rnd(i * 2.7) * 14, y = (rnd(i * 5.1) - 0.5) * 16, a = rnd(i * 8.3) * TAU; leaf(ctx, x, y, x + cos(a) * 1.8, y + sin(a) * 1.8, 0.7, 0); } FS(ctx, petal);
      return;
    }
    // ---- bloom: flowers open in a ring round her, and the green goes out
    if (cast > 0) {
      const r = 9 + (1 - cast) * 6, o = Math.min(1, cast * 2.5);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); faint(ctx, green, 1.2, cast * 0.7);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.4, x = cos(a) * r, y = sin(a) * r; glow(ctx, x, y, 2.4, shine, 0.35 * cast); flower(ctx, x, y, 1.5, a, i % 2 ? petal : petalL, heart, o); }
      for (let i = 0; i < 5; i++) { const ph = (t * 0.8 + i / 5) % 1, a = i * 1.3 + 0.5; glow(ctx, cos(a) * (3 + ph * 8), sin(a) * (3 + ph * 8), 0.9, green, (1 - ph) * cast); }
    }
    if (thrust > 0.3) { const h = hand(1); ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; leaf(ctx, h[0] + 1, h[1], h[0] + 1 + cos(a) * 3.4, h[1] + sin(a) * 3.4, 0.7, 0); } wash(ctx, petalL, (thrust - 0.3) * 1.4); }
  };

  // ================= the silver crane =================
  const CWING = { span: 21, x0: 0.6, back: 5, ch: 8.6, bow: 3.4, n: 9 };
  CUSTOM.silvercrane = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const stab = down ? 0 : jab(S.atk, 0.28), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, dance = smooth(Math.min(1, cast * 1.8));
    const silver = P.cloth, shade = P.clothD, lite = P.clothL, gold = P.trim, black = T(k.black), crown = T(k.crown), sheen = T(k.sheen), shine = T(k.glow), heal = T(k.heal), white = T('#ffffff');
    const fl = down ? -0.3 : sin(t * 3 + id * 1.3) * (1 - dance * 0.6);
    const f = down ? 0.78 : 0.86 + 0.14 * fl - wind * 0.08 + stab * 0.04 + dance * 0.1, sw = down ? 3.4 : (1 - fl) * 1.3 + wind * 2.2 - stab * 1.4 - dance * 6;
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.22 + cast * 0.4;
    ctx.translate(stab * 1.4 - wind * 0.8, 0);
    if (dance > 0) RT(ctx, sin(cast * TAU * 1.5) * 0.22 * dance);
    if (!down) {
      glow(ctx, 0, 0, 15 + dance * 6, shine, 0.1 + dance * 0.14);
      for (let i = 0; i < 4; i++) { const ph = (t * 0.4 + i * 0.25 + id * 0.11) % 1; glow(ctx, -6 - ph * 12, (i & 1 ? 1 : -1) * (5 + ph * 6) + sin(t * 2 + i) * 1.2, 0.9 * (1 - ph) + 0.25, i & 1 ? white : shine, (1 - ph) * 0.7); }
    }
    // ---- the dance: four ribbons of light leaping out, one to each of the hurt
    if (cast > 0) for (let j = 0; j < 4; j++) {
      const a0 = j * TAU / 4 + t * 1.6, r0 = 6, r1 = 11 + (1 - cast) * 9;
      ctx.beginPath();
      for (let m = 0; m <= 8; m++) { const q = m / 8, r = lerp(r0, r1, q), a = a0 + q * 1.6; if (m) ctx.lineTo(cos(a) * r, sin(a) * r); else ctx.moveTo(cos(a) * r, sin(a) * r); }
      faint(ctx, heal, 3, cast * 0.5); faint(ctx, white, 0.8, cast);
      const ae = a0 + 1.6; glow(ctx, cos(ae) * r1, sin(ae) * r1, 2.4, heal, cast * 0.7); glow(ctx, cos(ae) * r1, sin(ae) * r1, 0.9, white, cast);
    }
    // ---- long legs trailed behind in flight
    for (const s of [-1, 1]) {
      const lx = down ? -12 : -17 - sin(t * 1.4 + id) * 0.4, ly = s * (down ? 4.4 : 1.1);
      ctx.beginPath(); ctx.moveTo(-3, s * 0.9); ctx.lineTo(lx, ly); inked(ctx, T(k.leg), 0.7);
      ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(lx, ly); ctx.lineTo(lx - 1.7, ly + j * 0.8); } ink(ctx, T(k.leg), 0.4);
    }
    // ---- the tail: a short white fan
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.2; leaf(ctx, -4, i * 0.4, -4 + cos(a) * 6.4, sin(a) * 6.4, 1.05, 0); } FS(ctx, silver);
    // ---- the wings: silver, a band of moonlit blue, the flight feathers tipped in black, a gilt thread on the leading edge
    for (const s of [-1, 1]) {
      plumeWing(ctx, s, CWING, f, sw, silver, sheen, white, shade, black);
      const sp = CWING.span * f, wx = CWING.x0 + 3.2 - sw * 0.35, wy = s * sp * 0.44, tx = CWING.x0 - CWING.back - sw, ty = s * sp;
      ctx.beginPath(); ctx.moveTo(CWING.x0 + 1.4, s * 2.2); ctx.quadraticCurveTo(CWING.x0 + 3.2 - sw * 0.1, s * sp * 0.2, wx + 0.1, wy); ctx.quadraticCurveTo(CWING.x0 + 3.4 - sw * 0.6, s * sp * 0.82, tx + 0.4, ty - s * 0.2);
      faint(ctx, gold, 0.55, 0.95);
      ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(wx + 0.1, wy, 0.55, 0, TAU); ctx.fill();
    }
    // ---- the body, and the black plumes of the bustle curled over the tail
    ell(ctx, -0.6, 0, 6, 3.3, silver);
    ctx.beginPath(); ctx.ellipse(0.4, -0.5, 3.8, 1.5, 0, 0, TAU); wash(ctx, white, 0.6);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); const a = PI + i * 0.3; leaf(ctx, -3.2, i * 0.5, -3.2 + cos(a) * 6.6, sin(a) * 6.6, 1, i * 0.5); FS(ctx, black); }
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.3; ctx.moveTo(-3.6, i * 0.5); ctx.lineTo(-3.2 + cos(a) * 5.8, sin(a) * 5.8); } faint(ctx, sheen, 0.35, 0.8);
    // ---- the neck, black above white; drawn back in an S, thrown out straight to strike
    const hx = down ? 8.4 : 13 + stab * 4.2 - wind * 3.8, hy = down ? 5 : -wind * 0.8, ncx = down ? 9.6 : 8.6 - wind * 1, ncy = down ? 1 : wind * 3.6;
    tube(ctx, 4.4, 0, ncx, ncy, hx - 0.8, hy, 1.9, black);
    ctx.beginPath(); ctx.moveTo(4.4, 0); ctx.quadraticCurveTo(qx(4.4, ncx, hx - 0.8, 0.25) + 0.3, qx(0, ncy, hy, 0.25), qx(4.4, ncx, hx - 0.8, 0.45), qx(0, ncy, hy, 0.45)); ink(ctx, silver, 1.6);
    ctx.beginPath(); ctx.moveTo(qx(4.4, ncx, hx - 0.8, 0.5), qx(0, ncy, hy, 0.5) - 0.5); ctx.quadraticCurveTo(qx(4.4, ncx, hx - 0.8, 0.75), qx(0, ncy, hy, 0.75) - 0.6, hx - 1.2, hy - 0.5); faint(ctx, white, 0.45, 0.6);
    // ---- the head: white, a cap of red, a long pale bill
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 1.2 : S.look * 0.5 - wind * 0.3);
    poly(ctx, [1.2, -0.55, 6.4, -0.1, 6.6, 0, 6.4, 0.1, 1.2, 0.55], T(k.beak));
    ell(ctx, 0, 0, 1.8, 1.45, silver);
    ctx.fillStyle = black; ctx.beginPath(); ctx.ellipse(0.9, 0, 0.9, 1.15, 0, -PI / 2, PI / 2); ctx.fill();
    if (!down) glow(ctx, -0.2, 0, 1.6 + pulse * 0.6, crown, 0.35);
    ell(ctx, -0.2, 0, 0.95, 0.75, crown);
    if (!down) eyes(ctx, 0.7, 0.95, 0.3, T(k.eye), pulse); else shut(ctx, 0.7, 0.95, 0.35);
    RS(ctx);
    if (down) return;
    if (stab > 0.3) { ctx.beginPath(); ctx.moveTo(hx + 6, hy - 0.2); ctx.lineTo(hx + 10 + stab * 2, hy); ctx.lineTo(hx + 6, hy + 0.2); faint(ctx, white, 0.9, (stab - 0.3) * 1.4); glow(ctx, hx + 7, hy, 2, shine, (stab - 0.3)); }
    if (cast > 0) { ctx.beginPath(); ctx.arc(0, 0, 9 + (1 - cast) * 8, 0, TAU); faint(ctx, shine, 1, cast * 0.7); }
  };

  // ================= the Tree of Ages =================
  const TR = spine(8);
  const TROOT = [[0.75, 10.6, 1], [1.5, 12.8, -1], [2.2, 11.4, 1], [2.8, 13, -1], [-0.75, 10.6, -1], [-1.5, 12.8, 1], [-2.2, 11.4, -1], [-2.8, 13, 1]];
  const TLOBE = [[-6.4, -3.2, 3.5, 0], [-6.4, 3.2, 3.5, 1], [-7.6, 0, 3.2, 2], [-2.4, -6, 3.5, 3], [-2.4, 6, 3.5, 4], [2.6, -4.6, 3.4, 5], [2.6, 4.6, 3.4, 6], [3.6, 0, 3.2, 7], [-2, -1.8, 3.8, 8], [-2, 1.8, 3.8, 9]];
  const TFRUIT = [[-5.6, -5.4], [1.4, 6.6], [3.8, -3], [-7.8, 2.6], [-0.4, 3.6], [-3.2, -0.6], [-1, -4.4]];
  CUSTOM.treeofages = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const slam = down ? 0 : jab(S.atk, 0.36), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, c = smooth(Math.min(1, cast * 2));
    const leafC = P.cloth, leafD = P.clothD, leafL = P.clothL, gold = P.trim, bark = T(k.bark), barkD = T(k.barkD), barkL = T(k.barkL), moss = T(k.moss), sap = T(k.sap), shine = T(k.glow), white = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 1.6 + id) * 0.2 + cast * 0.4;
    const sway = down ? 0 : sin(t * 1.1 + id) * 0.35;
    ctx.translate(slam * 1.6 - wind * 1, 0);
    if (down) { ctx.translate(-1, 1.5); RT(ctx, 0.35); }
    if (cast > 0) {
      glow(ctx, -1, 0, 18 + (1 - cast) * 6, shine, 0.22 * c);
      rings(ctx, -1, 0, 10, 10, cast, gold, 1.3, PI);
    }
    // ---- the roots: great feet that drag and set down by turns; gold running in them when it drinks deep
    for (let i = 0; i < TROOT.length; i++) {
      const r = TROOT[i], st = down ? 0 : walk * r[2] * 0.16, a = r[0] + st, len = r[1] + c * 1.6 - (down ? 2 : 0) + (abs(r[0]) < 1 ? walk * r[2] * 1.2 : 0);
      const sd = r[0] > 0 ? 1 : -1;
      for (let j = 0; j < 8; j++) {
        const q = j / 7, kink = sd * q * q * 0.32 + sin(q * PI * 2.2 + i * 1.7) * 0.13 * q;
        TR.x[j] = -1 + cos(a + kink) * (3 + q * len); TR.y[j] = sin(a + kink) * (3 + q * len);
        TR.w[j] = 2.6 * Math.pow(1 - q, 0.75) + 0.35;
      }
      TR.n = 8;
      // the root ends fray into rootlets
      { const x = TR.x[6], y = TR.y[6], b = Math.atan2(TR.y[7] - TR.y[5], TR.x[7] - TR.x[5]);
        ctx.beginPath(); for (const d of [-0.55, 0.6]) { const e = b + d; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + cos(e) * 1.4, y + sin(e) * 1.4, x + cos(e + d * 0.6) * 2.8, y + sin(e + d * 0.6) * 2.8); } inked(ctx, bark, 0.55); }
      ribbon(ctx, TR, bark);
      ctx.beginPath(); ctx.moveTo(TR.x[0], TR.y[0]); for (let j = 1; j < 7; j++) ctx.lineTo(TR.x[j], TR.y[j]);
      if (c > 0) { faint(ctx, sap, 1.6, c * 0.6); faint(ctx, white, 0.4, c * 0.8); } else faint(ctx, barkL, 0.45, 0.55);
      ctx.fillStyle = barkD; ctx.beginPath(); for (const j of [2, 4]) { ctx.moveTo(TR.x[j] + 0.45, TR.y[j]); ctx.ellipse(TR.x[j], TR.y[j], 0.45, 0.4, 0, 0, TAU); } ctx.fill();      // knots
    }
    // ---- the boughs: arms swung down together to strike, raised high before it
    const arm = function (s) {
      let hx = 8.4, hy = s * 11;
      if (down) { hx = 4; hy = s * 12.4; }
      else { hx = lerp(hx, 15.2, slam) - wind * 5; hy = lerp(hy, s * 5.2, slam) + s * wind * 2; hy += s * sin(t * 1.2 + id + s) * 0.3; }
      return [hx, hy];
    };
    for (const s of [-1, 1]) {
      const h = arm(s), sx = 1.6, sy = s * 5.4, cx = lerp(sx, h[0], 0.5) - s * 0, cy = lerp(sy, h[1], 0.5) + s * 2;
      tube(ctx, sx, sy, cx, cy, h[0], h[1], 2.6, bark);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy - s * 0.3, h[0], h[1]); faint(ctx, barkL, 0.5, 0.6);
      const a = Math.atan2(h[1] - cy, h[0] - cx);
      ctx.beginPath(); for (let j = -1; j <= 1; j++) { const b = a + j * 0.6; ctx.moveTo(h[0], h[1]); ctx.quadraticCurveTo(h[0] + cos(b) * 1.8, h[1] + sin(b) * 1.8, h[0] + cos(b + j * 0.3) * 3.4, h[1] + sin(b + j * 0.3) * 3.4); } inked(ctx, bark, 0.8);
      ctx.beginPath(); for (let j = -1; j <= 1; j += 2) { const b = a + j * 0.9, x = h[0] + cos(b) * 2.2, y = h[1] + sin(b) * 2.2; leaf(ctx, x, y, x + cos(b + j * 0.4) * 2.6, y + sin(b + j * 0.4) * 2.6, 0.9, 0); } FS(ctx, leafC);
    }
    // ---- the face in the bole, under the front of the crown: an old bark face, a beard of moss, knots for eyes
    SV(ctx); ctx.translate(9.4 + slam * 0.6, 0); RT(ctx, down ? 0.3 : S.look * 0.3);
    ctx.beginPath(); for (let i = -3; i <= 3; i++) leaf(ctx, 2, i * 0.9, 5.4 - abs(i) * 0.5, i * 1.3, 0.75, 0); FS(ctx, moss);   // the beard
    ell(ctx, 0, 0, 3.4, 4.4, bark);
    ctx.beginPath(); ctx.ellipse(-0.6, -0.8, 2, 2.4, 0, 0, TAU); wash(ctx, barkL, 0.4);
    ctx.beginPath(); for (const y of [-3.2, -0.4, 0.4, 3.2]) { ctx.moveTo(-2.8, y * 0.85); ctx.quadraticCurveTo(-0.4, y * 1.05, 0.6, y * 0.7); } faint(ctx, barkD, 0.5, 0.8);
    ctx.beginPath(); ctx.moveTo(-0.6, 0); ctx.quadraticCurveTo(1.2, 0.2, 2.6, 0); faint(ctx, barkD, 0.6, 0.9);       // the nose ridge
    if (!down) for (const s of [-1, 1]) { ell(ctx, 0.9, s * 1.8, 1.25, 1.05, barkD); }                              // the hollows of the eyes
    if (!down) { for (const s of [-1, 1]) { glow(ctx, 1.1, s * 1.8, 2 + pulse * 0.8, sap, 0.5); glow(ctx, 1.1, s * 1.8, 0.62, T(k.eye), 1); } }
    else { ctx.beginPath(); ctx.moveTo(0.3, -1.8); ctx.lineTo(1.7, -1.8); ctx.moveTo(0.3, 1.8); ctx.lineTo(1.7, 1.8); ink(ctx, T(k.eye), 0.4); }
    RS(ctx);
    // ---- the crown of leaves, in clumps, a little shaken as it walks
    puff(ctx, -1.6, 0, 9.4 + c * 0.4, 9.2 + c * 0.4, 15, 0.14, leafD);
    for (const L of TLOBE) {
      const ox = sin(t * 1.3 + L[3] * 1.7 + id) * 0.18 + walk * 0.2 + sway * 0.3, x = L[0] + ox, y = L[1];
      puff(ctx, x, y, L[2], L[2] * 0.94, 8, 0.2, leafC);
      ctx.beginPath(); ctx.arc(x - L[2] * 0.25, y - L[2] * 0.25, L[2] * 0.5, 0, TAU); wash(ctx, leafL, 0.55);
      ctx.beginPath(); for (let j = 0; j < 3; j++) { const a = L[3] + j * 2.1, r = L[2] * 0.55; ctx.moveTo(x + cos(a) * r - 0.4, y + sin(a) * r); ctx.lineTo(x + cos(a) * r + 0.4, y + sin(a) * r - 0.3); } faint(ctx, leafD, 0.5, 0.8);
    }
    // golden fruit of the old road, ripe with its sap
    for (let i = 0; i < TFRUIT.length; i++) {
      const x = TFRUIT[i][0], y = TFRUIT[i][1];
      if (!down) glow(ctx, x, y, 1.8 + pulse * 0.8 + c * 1.6, sap, 0.3 + c * 0.4);
      ell(ctx, x, y, 0.85, 0.85, down ? barkL : gold);
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(x - 0.3, y - 0.3, 0.26, 0, TAU); ctx.fill();
    }
    if (down) { ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = -10 + rnd(i * 3.3) * 22, y = (rnd(i * 6.1) - 0.5) * 24, a = rnd(i * 9.7) * TAU; leaf(ctx, x, y, x + cos(a) * 1.8, y + sin(a) * 1.8, 0.7, 0); } FS(ctx, leafD); return; }
    // motes of gold drifting down out of the crown
    for (let i = 0; i < 5; i++) { const ph = (t * 0.3 + i / 5 + id * 0.17) % 1, a = i * 2.4 + id; glow(ctx, -1.6 + cos(a) * (4 + ph * 8), sin(a) * (4 + ph * 8), 0.8 * (1 - ph) + 0.3, i & 1 ? sap : white, (1 - ph) * 0.8); }
    // ---- the strike: the boughs come down with a crash in front
    if (slam > 0.45) { ctx.beginPath(); ctx.arc(14, 0, 6 + (1 - slam) * 6, -1.2, 1.2); faint(ctx, white, 1.2, (slam - 0.45) * 1.6); }
    // ---- sap of life: golden leaves whirled out over everyone
    if (cast > 0) {
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.8, r = 8 + (1 - cast) * 12, x = -1 + cos(a) * r, y = sin(a) * r, b = a + 1.6 + t; leaf(ctx, x - cos(b) * 1.1, y - sin(b) * 1.1, x + cos(b) * 1.1, y + sin(b) * 1.1, 0.7, 0); }
      wash(ctx, gold, Math.min(1, cast * 1.6));
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    fireflies: { custom: 'fireflies', fit: 0.92, cloth: '#3a2c22', trim: '#f0e060', lamp: '#f6e860', dim: '#8a8040', glow: '#ffd860', shield: '#d8683a', wing: '#e8ecf0' },
    drumfrog: { custom: 'drumfrog', fit: 0.86, cloth: '#5a8a3a', trim: '#d84a2a', hide: '#e8d8a8', hideD: '#a89060', hoop: '#8a5a2e', lace: '#d8442a', sac: '#e8dc8a', paint: '#d8442a', belly: '#e4dcb0', web: '#4a6a2e', eye: '#f0b83a', glow: '#ffe08a' },
    peacock: { custom: 'peacock', fit: 0.95, cloth: '#2e7ac0', trim: '#f0c850', train: '#3a8a5a', trainD: '#1e4a3a', bronze: '#c89a3a', pupil: '#1a2060', wing: '#c8a070', bar: '#5a3a24', sheen: '#4ad0d8', beak: '#bcb0a0', leg: '#7a7a80', glow: '#c8f0ff', eye: '#ffe060' },
    dryad: { custom: 'dryad', fit: 1.04, cloth: '#f0a0c0', trim: '#ffd860', skin: '#d8c49a', bark: '#7a5a3a', leaf: '#6aae4a', leafD: '#3e7a34', glow: '#ffd0e4', grow: '#a8f080', eye: '#9aff8a' },
    silvercrane: { custom: 'silvercrane', fit: 0.66, cloth: '#e8eef8', trim: '#f0cc6a', black: '#22252e', crown: '#e0283a', sheen: '#b4c6e6', glow: '#dfe8ff', heal: '#a8f0c8', beak: '#d8d0a8', leg: '#3a3e48', eye: '#ffe8a0' },
    treeofages: { custom: 'treeofages', fit: 0.72, cloth: '#5a8a4a', trim: '#f0c850', bark: '#6a5038', barkD: '#3a2a1c', barkL: '#a08060', moss: '#7aa840', sap: '#ffd860', gem: '#d8283a', glow: '#ffe9a0', eye: '#fff2b0' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) (function () {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip, trace, bez, ribbon;
    function use() {
      const L = G.ItemArt.lib, S = G.SumArt.lib;
      path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star;
      lin = S.lin; rad = S.rad; at = S.at; clip = S.clip; trace = S.trace; bez = S.bez; ribbon = S.ribbon;
      X = L.ctx();
    }
    function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }
    function bloom(x, y, r, a, c0, c1) {                             // a five-petalled blossom
      at(x, y, a, function () {
        for (let i = 0; i < 5; i++) { const q = i * TAU / 5; circ(Math.cos(q) * r * 0.6, Math.sin(q) * r * 0.6, r * 0.55, INK, null); }
        for (let i = 0; i < 5; i++) { const q = i * TAU / 5, px = Math.cos(q) * r * 0.6, py = Math.sin(q) * r * 0.6; circ(px, py, r * 0.55 - 0.8, rad(px, py, r * 0.6, [c0, c1]), null); line([px * 0.3, py * 0.3, px * 0.95, py * 0.95], 'rgba(160,50,90,0.35)', 0.7); }
        circ(0, 0, r * 0.3, '#ffd23a', 'rgba(120,70,8,0.8)', 0.6);
      });
    }

    // the Firefly Swarm's jar: a stoppered glass jar, a dozen small lamps alive in it
    def('c_fireflies', function () {
      glow(32, 36, 27, 'rgba(255,224,90,0.5)');
      const jar = function () { X.moveTo(-8, -15); X.lineTo(8, -15); X.quadraticCurveTo(9.5, -13, 12.5, -10); X.quadraticCurveTo(16, -6, 16, 2); X.lineTo(16, 13); X.quadraticCurveTo(16, 19, 10, 19); X.lineTo(-10, 19); X.quadraticCurveTo(-16, 19, -16, 13); X.lineTo(-16, 2); X.quadraticCurveTo(-16, -6, -12.5, -10); X.quadraticCurveTo(-9.5, -13, -8, -15); X.closePath(); };
      at(32, 36, 0.12, function () {
        path(jar, rad(0, 4, 21, ['#4a5a3a', '#2a3426', '#161c18']), null);
        clip(jar, function () {
          glow(0, 4, 18, 'rgba(255,220,90,0.45)');
          const F = [[-8, 11, 0.5], [4, 12, 2.4], [10, 3, 1.2], [-3, 3, 3.6], [-10, -4, 2], [2, -7, 4.4], [9, 13, 5.2]];
          F.forEach(function (f) { glow(f[0], f[1], 7.5, 'rgba(255,236,110,0.85)'); });
          F.forEach(function (f) {
            at(f[0], f[1], f[2], function () { oval(-0.2, 0, 2.6, 1.5, 'rgba(240,248,255,0.5)', null, 0.7); circ(-1.8, 0, 2.1, '#fffbd0', null); circ(-1.8, 0, 1.1, '#ffffff', null); oval(1, 0, 1.4, 1.05, '#2a1e16', null); circ(2.4, 0, 0.6, '#d8683a', null); });
          });
          path(function () { X.moveTo(-12.5, -6); X.quadraticCurveTo(-14, 4, -12, 15); }, null, 'rgba(255,255,255,0.8)', 2.2);
          path(function () { X.moveTo(11, -4); X.quadraticCurveTo(13, 2, 12.5, 8); }, null, 'rgba(255,255,255,0.4)', 1.4);
        });
        path(jar, null, INK, 2.3);
        // the lip and the cork, tied with string
        rr(-10, -17.5, 20, 4, 2, lin(0, -18, 0, -13, ['#e8f0e8', '#9aa8a0']), INK, 1.8);
        path(function () { X.moveTo(-7.5, -17.5); X.lineTo(-8.5, -26); X.quadraticCurveTo(0, -28.5, 8.5, -26); X.lineTo(7.5, -17.5); X.closePath(); }, lin(-8, 0, 8, 0, ['#e0b078', '#b07a44', '#6a4422']), INK, 1.8);
        [[-5, -23], [1, -25], [4, -21]].forEach(function (p) { circ(p[0], p[1], 0.7, '#6a4422', null); });
        line([-9.6, -16.4, 9.6, -16.4], '#d8c8a0', 1.2);
      });
      star(52, 12, 2.4, '#fff4a0'); star(12, 18, 1.8, '#fff4a0'); circ(50, 24, 1.1, '#ffe870', null);
    });

    // the Drum Frog's drum: a small war drum with a green, spotted frog-hide head, red cords laced down its shell, two sticks
    def('c_drumfrog', function () {
      glow(32, 36, 26, 'rgba(160,220,90,0.32)');
      // the sticks behind
      [[-0.55, 10], [0.62, -12]].forEach(function (q) {
        at(32 + q[1] * 0.2, 28, q[0], function () { rr(-1.6, -25, 3.2, 26, 1.6, lin(-2, 0, 2, 0, ['#e8c890', '#a0703a', '#5a3a1c']), INK, 1.6); circ(0, -25, 3.2, rad(0, -25, 3.4, ['#fff0d0', '#d8b080', '#8a5a2e'], -1, -26), INK, 1.5); });
      });
      at(32, 38, 0, function () {
        const rx = 17, ry = 7, top = -6, bot = 12;
        const shell = function () { X.moveTo(-rx, top); X.lineTo(-rx + 1, bot); X.ellipse(0, bot, rx - 1, ry, 0, PI, 0, true); X.lineTo(rx, top); X.closePath(); };
        path(shell, lin(-rx, 0, rx, 0, ['#5a3218', '#b8783a', '#d8a060', '#8a5228', '#4a2810']), INK, 2.2);
        // the cords, zigzag from rim to rim
        const pts = []; for (let i = 0; i <= 8; i++) { const a = PI - i * PI / 8, top2 = i % 2 === 0; pts.push(Math.cos(a) * (rx - 0.6), (top2 ? top + 1.5 : bot - 1.2) + Math.sin(a) * ry * (top2 ? 1 : 0.95)); }
        line(pts, INK, 3.2); line(pts, '#e04a2a', 1.6);
        path(function () { X.ellipse(0, bot, rx - 1, ry, 0, 0.05 * PI, 0.95 * PI); }, null, '#6a3a1a', 3);
        // the head: frog-green hide, spotted, in a hoop
        oval(0, top, rx + 1.2, ry + 1.4, lin(0, top - ry, 0, top + ry, ['#9a6a3a', '#5a3418']), INK, 2);
        oval(0, top, rx - 0.6, ry - 0.4, rad(-4, top - 2, rx, ['#b8e078', '#6aa040', '#3a6a24']), INK, 1.2);
        [[-8, -1, 1.8], [5, -2.4, 1.4], [9, 1, 1.1], [-2, 2, 1.2], [-12, 0.6, 0.9], [1, -4.2, 0.9]].forEach(function (s) { oval(s[0], top + s[1], s[2] * 1.3, s[2] * 0.8, 'rgba(30,60,20,0.6)', null); });
        path(function () { X.ellipse(0, top, rx - 3, ry - 2.4, 0, 1.1 * PI, 1.6 * PI); }, null, 'rgba(255,255,255,0.55)', 1.3);
      });
      // a beat ringing off it
      path(function () { X.arc(32, 32, 24, -0.95 * PI, -0.7 * PI); }, null, 'rgba(255,240,180,0.7)', 1.5);
      path(function () { X.arc(32, 32, 24, -0.3 * PI, -0.05 * PI); }, null, 'rgba(255,240,180,0.7)', 1.5);
    });

    // the Rainbow Peacock's feather: one long eye-feather, its eye ringed in every colour
    def('c_peacock', function () {
      glow(36, 26, 24, 'rgba(110,200,255,0.4)');
      at(31, 34, 0.72, function () {
        // the barbs: a long fringe either side of the shaft, thinning to the root
        const fringe = function () { X.moveTo(0, 30); X.bezierCurveTo(-4, 22, -11, 8, -10, -6); X.lineTo(10, -6); X.bezierCurveTo(11, 8, 4, 22, 0, 30); X.closePath(); };
        path(fringe, lin(0, 30, 0, -6, ['rgba(30,90,60,0.5)', '#2e8a5a', '#6ab048']), null);
        clip(fringe, function () {
          for (let i = 0; i < 16; i++) { const y = 28 - i * 2.2; line([0, y, -12, y - 4.5], 'rgba(200,230,120,0.6)', 0.7); line([0, y, 12, y - 4.5], 'rgba(200,230,120,0.6)', 0.7); line([0, y + 1, -12, y - 3.5], 'rgba(10,50,30,0.5)', 0.6); line([0, y + 1, 12, y - 3.5], 'rgba(10,50,30,0.5)', 0.6); }
        });
        path(fringe, null, 'rgba(14,40,26,0.9)', 1.2);
        const vane = function () { X.moveTo(0, -27); X.bezierCurveTo(14, -24, 13, -6, 0, -2); X.bezierCurveTo(-13, -6, -14, -24, 0, -27); X.closePath(); };
        path(vane, rad(0, -15, 14, ['#c8e070', '#4aa060', '#1e5a40']), INK, 1.8);
        // the eye
        const rings = [[9.4, 7.6, '#d8a83a'], [7.6, 6.2, '#ff5a6a'], [6.6, 5.4, '#ffd84a'], [5.6, 4.6, '#4ad0a0'], [4.6, 3.8, '#3a9ae8'], [3.2, 2.7, '#7a4ae0']];
        rings.forEach(function (r, i) { oval(0, -14 + i * 0.5, r[0], r[1], r[2], i ? null : INK, i ? 0 : 1.4); });
        oval(0, -11.6, 2.6, 2.6, '#14184a', INK, 1);
        circ(-0.9, -12.6, 0.8, '#ffffff', null);
        line([0, 30, 0, -2], INK, 2.8); line([0, 30, 0, -2], '#f0e8c8', 1.3);
      });
      star(52, 11, 2.4, '#ffffff'); star(14, 50, 2, '#ffe8a0'); circ(55, 30, 1, '#ff8a9a', null); circ(46, 54, 1, '#6ae0f0', null);
    });

    // the Blossom Dryad's sprig: a twig cut from her path, in flower, two leaves on it
    def('c_dryad', function () {
      glow(32, 32, 26, 'rgba(255,170,210,0.42)');
      at(32, 33, -0.65, function () {
        const twig = ribbon(bez([-24, 6], [-10, 3], [4, -1], [24, -5]), function (q) { return 4.2 - q * 2.8; }, 26);
        path(twig.shape, lin(0, -4, 0, 6, ['#b88a5a', '#6a4426', '#3a2414']), INK, 1.8);
        const spur = ribbon(bez([2, -0.5], [6, -6], [8, -10], [12, -15]), function (q) { return 2.4 - q * 1.6; }, 14);
        path(spur.shape, lin(0, -12, 0, 0, ['#a07a4a', '#5a3a1e']), INK, 1.5);
        const lf = function (x, y, a, s, d) { at(x, y, a, function () { path(function () { X.moveTo(0, 0); X.quadraticCurveTo(6 * s, -5 * s, 13 * s, 0); X.quadraticCurveTo(6 * s, 5 * s, 0, 0); X.closePath(); }, lin(0, -4, 0, 4, d ? ['#a8e078', '#4a8a34'] : ['#c8f090', '#6aae4a']), INK, 1.4); line([1, 0, 12 * s, 0], 'rgba(30,70,20,0.6)', 0.8); }); };
        lf(-10, 4.5, 2.2, 0.9, 1); lf(-2, 1.5, -2.1, 0.85, 0); lf(16, -3.5, 0.9, 0.7, 1);
        bloom(-16, 2, 6.2, 0.3, '#ffffff', '#f6a8c8');
        bloom(4, -2, 7.2, 1.1, '#fff4f8', '#f08ab4');
        bloom(13, -14.5, 5.6, 0.7, '#ffffff', '#f6a8c8');
        bloom(22, -3, 4.2, 0.2, '#fff4f8', '#f08ab4');
        oval(-6, -6, 2, 2.8, lin(0, -9, 0, -3, ['#ffd8e6', '#e070a0']), INK, 1.2, -0.4);          // a bud
      });
      star(52, 12, 2.2, '#fff0f6'); star(12, 50, 2, '#e8ffd0'); circ(48, 52, 1, '#ffd0e4', null);
    });

    // the Silver Crane's calling: a crane folded from silver paper, a dot of red on its head
    def('c_silvercrane', function () {
      glow(32, 32, 27, 'rgba(210,225,255,0.45)');
      at(32, 35, 0, function () {
        const pale = '#f6f8fc', mid = '#c4cede', deep = '#8a96aa';
        // the far wing, raised behind
        poly([-1, -1, 10, -23, 7, -3], lin(0, -22, 0, -2, [mid, deep]), INK, 1.6);
        // tail and neck: thin creased points
        poly([-6, 4, -24, -11, -2, 1], lin(-24, -11, -2, 4, [pale, mid]), INK, 1.6);
        poly([5, 4, 21, -15, 3, 0], lin(5, 4, 21, -15, [mid, pale]), INK, 1.6);
        poly([21, -15, 26, -13.5, 20.2, -13.2], pale, INK, 1.3);                                    // the head, folded down
        circ(21.6, -15.2, 1.5, '#e0283a', INK, 0.8);
        // the body: a folded diamond
        poly([-10, 4, 0, -6, 10, 4, 0, 12], lin(-10, -4, 10, 12, [pale, mid, deep]), INK, 1.8);
        line([0, -6, 0, 12], 'rgba(90,100,130,0.6)', 0.9); line([-10, 4, 10, 4], 'rgba(90,100,130,0.35)', 0.8);
        // the near wing, folded down across it
        poly([-2, 1, -19, -18, 4, -1], lin(-19, -18, 2, 1, ['#ffffff', pale, mid]), INK, 1.8);
        line([-2, 1, -15, -14], 'rgba(255,255,255,0.9)', 1);
        line([-20, -10, -6, 3], 'rgba(255,255,255,0.7)', 0.8);
        // a silver shine along its folds
        line([9.6, -20, 7.6, -5], 'rgba(255,255,255,0.75)', 1);
      });
      star(51, 13, 2.6, '#ffffff'); star(12, 50, 2, '#e8f0ff'); circ(50, 50, 1.1, '#ffffff', null); circ(14, 14, 0.9, '#ffffff', null);
    });

    // the Tree of Ages' acorn: one great acorn, its cup a golden crown, an oak leaf behind it
    def('c_treeofages', function () {
      glow(32, 33, 27, 'rgba(255,220,120,0.42)');
      at(29, 24, -0.6, function () {
        path(function () { X.moveTo(0, 0); X.bezierCurveTo(4, -6, 2, -10, 6, -13); X.bezierCurveTo(9, -10, 10, -16, 14, -16); X.bezierCurveTo(13, -11, 18, -11, 20, -9); X.bezierCurveTo(16, -6, 20, -3, 22, 0); X.bezierCurveTo(18, 1, 20, 6, 18, 8); X.bezierCurveTo(14, 6, 12, 10, 8, 9); X.bezierCurveTo(8, 5, 3, 4, 0, 0); X.closePath(); }, lin(0, -14, 20, 8, ['#a8d068', '#5a8a3a', '#2e5a22']), INK, 1.6);
        line([0, 0, 20, -4], 'rgba(30,60,20,0.7)', 1); [[6, -1.2, 7, -8], [11, -2.2, 13, -10], [9, -1.6, 11, 5], [15, -3, 17, 3]].forEach(function (v) { line(v, 'rgba(30,60,20,0.5)', 0.7); });
      });
      at(30, 36, 0.28, function () {
        // the nut
        const nut = function () { X.moveTo(-10.5, -2); X.bezierCurveTo(-11.5, 10, -5, 19, 0, 22); X.bezierCurveTo(5, 19, 11.5, 10, 10.5, -2); X.closePath(); };
        path(nut, lin(-11, 0, 11, 6, ['#e0a860', '#a8682e', '#5a3214']), null);
        clip(nut, function () { path(function () { X.moveTo(-6, 0); X.bezierCurveTo(-8, 8, -5, 14, -1, 19); }, null, 'rgba(255,240,200,0.6)', 2.2); glow(4, 14, 8, 'rgba(255,220,120,0.35)'); });
        path(nut, null, INK, 2.2);
        line([0, 22, 0.6, 25], INK, 2.4);
        // the cup: a ring of gold, set with points and stones like a king's crown
        const cup = function () { X.moveTo(-13, -1); X.quadraticCurveTo(0, 5, 13, -1); X.lineTo(12, -6); X.lineTo(9, -6); X.lineTo(7.4, -12); X.lineTo(4.4, -7); X.lineTo(0, -14.5); X.lineTo(-4.4, -7); X.lineTo(-7.4, -12); X.lineTo(-9, -6); X.lineTo(-12, -6); X.closePath(); };
        path(cup, lin(-13, -14, 13, 4, ['#fff2b4', '#f0bc44', '#a8700e', '#6a4206']), INK, 2.1);
        clip(cup, function () { for (let i = -3; i <= 3; i++) line([i * 3.6 - 1.4, -5.6, i * 3.6 + 1.4, -2.2], 'rgba(120,70,6,0.5)', 0.9); path(function () { X.moveTo(-11.5, -4.4); X.quadraticCurveTo(0, -1.6, 11.5, -4.4); }, null, 'rgba(255,250,210,0.7)', 1.1); });
        circ(0, -2.6, 1.9, rad(0, -2.6, 2, ['#ff9a9a', '#d8283a', '#6a0a14'], -0.6, -3.2), INK, 1);
        circ(-7, -3.6, 1.3, rad(-7, -3.6, 1.4, ['#a8f0c8', '#2a9a5a'], -7.4, -4), INK, 0.8);
        circ(7, -3.6, 1.3, rad(7, -3.6, 1.4, ['#a8d0ff', '#2a5aba'], 6.6, -4), INK, 0.8);
        [[0, -14.5], [-7.4, -12], [7.4, -12]].forEach(function (p) { circ(p[0], p[1], 1.2, '#fff6c8', INK, 0.8); });
        line([-1, -14.5, 0.5, -17, 2.5, -17.6], INK, 2.6); line([-1, -14.5, 0.5, -17, 2.5, -17.6], '#7a5a2e', 1.3);
      });
      star(52, 46, 2.6, '#fff8d0'); star(11, 14, 2, '#fff8d0'); circ(14, 50, 1, '#ffe08a', null);
    });

    Object.assign(TOKENS, {
      fireflies: { k: 'c_fireflies' }, drumfrog: { k: 'c_drumfrog' }, peacock: { k: 'c_peacock' },
      dryad: { k: 'c_dryad' }, silvercrane: { k: 'c_silvercrane' }, treeofages: { k: 'c_treeofages' },
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
