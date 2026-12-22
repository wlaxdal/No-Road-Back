// NO ROAD BACK - the fourth calling, the supports: their figures on the field and their calling tokens. The bumblebee, the
// spring nymph, the spirit bear, the jewel hummingbird, the pegasus and the fenghuang; then the piece of honeycomb, the
// scallop of spring water, the paw-print talisman, the racing pocket watch, the winged horseshoe and the jade disc with its
// plume that call them.
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, limb = lib.limb, poly = lib.poly, glow = lib.glow, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function wash(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = Math.max(0, Math.min(1, a)) * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }      // a see-through fill
  function edge(ctx, col) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = 0.6 * lib.pk(); ctx.stroke(); pen(ctx); }                   // a form's own outline again
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function puffPath(ctx, x, y, rx, ry, n, d) {                         // a scalloped edge: fur, foam
    ctx.beginPath(); ctx.moveTo(x + rx, y);
    for (let i = 1; i <= n; i++) { const a = i * TAU / n, m = a - PI / n; ctx.quadraticCurveTo(x + cos(m) * rx * (1 + d), y + sin(m) * ry * (1 + d), x + cos(a) * rx, y + sin(a) * ry); }
    ctx.closePath();
  }
  function puff(ctx, x, y, rx, ry, n, d, fill) { puffPath(ctx, x, y, rx, ry, n, d); FS(ctx, fill); }
  function leaf(ctx, x0, y0, x1, y1, w, bend) {                       // the path of a feather or a petal from root to tip
    const dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, mx = x0 + dx * 0.45 + nx * (bend || 0), my = y0 + dy * 0.45 + ny * (bend || 0);
    ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); ctx.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0);
  }
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
  function rings(ctx, x, y, r0, span, k, col, w, half) {              // three rings going out, spreading as they fade
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  function hexPath(ctx, x, y, r, a) { for (let i = 0; i < 6; i++) { const q = a + i * PI / 3, px = x + cos(q) * r, py = y + sin(q) * r; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.closePath(); }
  function flake(ctx, x, y, r) { for (let i = 0; i < 3; i++) { const a = i * PI / 3 + 0.3; ctx.moveTo(x + cos(a) * r, y + sin(a) * r); ctx.lineTo(x - cos(a) * r, y - sin(a) * r); } }
  function dropPath(ctx, x, y, r, a, k) {                              // a drop: round at (x, y), drawn out to a point toward a
    const L = r * (k || 1.9);
    ctx.beginPath(); ctx.arc(x, y, r, a + 1.15, a - 1.15 + TAU);
    ctx.quadraticCurveTo(x + cos(a - 0.5) * r * 1.3, y + sin(a - 0.5) * r * 1.3, x + cos(a) * L, y + sin(a) * L);
    ctx.quadraticCurveTo(x + cos(a + 0.5) * r * 1.3, y + sin(a + 0.5) * r * 1.3, x + cos(a + 1.15) * r, y + sin(a + 1.15) * r);
    ctx.closePath();
  }
  // a closed, rounded outline through a ring of points; sym: the same from one half (nose to tail down the left side), mirrored
  function loop(ctx, p) {
    const n = p.length; ctx.beginPath(); ctx.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2);
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); }
    ctx.closePath();
  }
  const LP = [];
  function sym(ctx, h) {
    LP.length = 0; const n = h.length;
    for (let i = 0; i < n; i += 2) LP.push(h[i], h[i + 1]);
    for (let i = n - 2; i >= 0; i -= 2) if (h[i + 1] !== 0) LP.push(h[i], -h[i + 1]);
    loop(ctx, LP);
  }
  // a tapering body along a spine (point 0 at the front): one closed path with rounded ends
  function spine(n) { return { n: 0, x: new Float64Array(n), y: new Float64Array(n), w: new Float64Array(n) }; }
  const EX = new Float64Array(64), EY = new Float64Array(64);
  let FX = 1, FY = 0;                                                 // the way a spine points at one of its points; its right is (-FY, FX)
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
  // lines running along a spine at a share of its width (-1 one edge, 1 the other)
  function along(ctx, q, from, to, o) {
    for (let i = from; i <= to; i++) { dirAt(q, i); const w = q.w[i] * o, x = q.x[i] - FY * w, y = q.y[i] + FX * w; if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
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
    if (tip) { const tl = o.tl || 0.18; ctx.beginPath(); for (let i = 0; i < n; i++) { const q = i / n, ex = lerp(tx, rx, q) - sin(q * PI) * o.bow, ey = lerp(ty, ry, q); ctx.moveTo(ex + 0.5, ey - s * 0.15); ctx.lineTo(lerp(ex, wx, tl), lerp(ey, wy, tl)); } ink(ctx, tip, o.tw || 1.2); }
    const mx = o.x0 - o.ch * 0.56;
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.8); ctx.quadraticCurveTo(o.x0 + 2.6 - sw * 0.1, s * sp * 0.2, wx - 0.3, wy);
    ctx.quadraticCurveTo(o.x0 + 2 - sw * 0.6, s * sp * 0.62, o.x0 - o.back * 0.5 - sw * 0.8, s * sp * 0.76);
    for (let i = 1; i <= 4; i++) { const q = i / 4, ex = lerp(o.x0 - o.back * 0.5 - sw * 0.8, mx, q) - sin(q * PI) * o.bow * 0.5, ey = lerp(s * sp * 0.76, s * 1.9, q); ctx.quadraticCurveTo(ex + 1.6, ey + s * sp * 0.1, ex, ey); }
    ctx.closePath(); ctx.fillStyle = c1; ctx.fill(); ink(ctx, rib, 0.4);
    ctx.beginPath(); ctx.moveTo(o.x0 + 1, s * 1.9); ctx.quadraticCurveTo(o.x0 + 2.4 - sw * 0.1, s * sp * 0.2, wx - 0.6, wy - s * 0.3);
    ctx.quadraticCurveTo(o.x0 - sw * 0.4, s * sp * 0.4, o.x0 - o.ch * 0.25, s * 2); ctx.closePath(); ctx.fillStyle = c2; ctx.fill();
  }
  // where a plumeWing's tip and the middle of its leading edge lie
  function wingTip(o, s, f, sw) { return [o.x0 - o.back - sw, s * o.span * f]; }
  // an insect's wing as a path: root at the origin, out along +x
  function gauze(ctx, len, wid) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.45, -wid, len, -wid * 0.25); ctx.quadraticCurveTo(len * 1.05, wid * 0.7, len * 0.7, wid * 0.8); ctx.quadraticCurveTo(len * 0.3, wid * 0.75, 0, 0); ctx.closePath(); }

  // ================= the bumblebee =================
  const BBAND = [[0.8, -0.7, 0], [-1.9, -2.9, 0], [-2.9, -9, 1]];       // the black bands across its abdomen, then its pale tail
  function honeyDrop(ctx, x, y, r, a, col, lite, white) {             // a bead of honey, glossy, the light through it
    dropPath(ctx, x, y, r, a, 1.75); FS(ctx, col);
    ctx.beginPath(); ctx.arc(x + r * 0.2, y + r * 0.2, r * 0.56, 0, TAU); wash(ctx, lite, 0.6);
    ctx.beginPath(); ctx.arc(x - r * 0.08, y - r * 0.08, r * 0.62, PI * 1.02, PI * 1.55); faint(ctx, white, r * 0.26, 0.9);
  }
  CUSTOM.bumblebee = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, hit = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, lift = smooth(Math.min(1, cast * 2.2));
    const gold = P.cloth, goldD = P.clothD, black = T(k.black), eye = T(k.eye), wingC = T(k.wing), vein = T(k.vein), legC = T(k.leg), pollen = T(k.pollen), honey = T(k.honey), honeyL = T(k.honeyL), shine = T(k.glow), white = T('#ffffff');
    const bob = down ? 0 : sin(t * 4.4 + id), jig = down ? 0 : sin(t * 11.3 + id * 1.9) * 0.15;
    if (down) { ctx.translate(-0.6, 0.6); RT(ctx, 0.45); }
    else ctx.translate(hit * 1.5 - wind * 1 + jig, bob * 0.3);
    if (!down) glow(ctx, 0.5, 0, 10 + lift * 5, shine, 0.07 + lift * 0.15);
    // ---- the salve: cells of honeycomb turning round it, brimming with light
    if (cast > 0) {
      const R = 8.8 + (1 - cast) * 5, o = Math.min(1, cast * 2);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.6; hexPath(ctx, 0.5 + cos(a) * R, sin(a) * R, 1.55, a); }
      wash(ctx, honey, 0.5 * o); faint(ctx, honeyL, 0.5, o);
      ctx.beginPath(); ctx.arc(0.5, 0, R + 2.2, 0, TAU); faint(ctx, shine, 0.6, cast * 0.5);
    }
    // ---- six short legs; the hind pair carry their baskets of pollen
    ctx.beginPath();
    for (const s of [-1, 1]) {
      if (down) {
        ctx.moveTo(0.6, s * 2.2); ctx.quadraticCurveTo(1.6, s * 3.8, 0.6, s * 4);
        ctx.moveTo(-1.2, s * 2.6); ctx.quadraticCurveTo(-1.6, s * 4.6, -2.8, s * 4.4);
        ctx.moveTo(2.4, s * 2.2); ctx.quadraticCurveTo(3.8, s * 3.4, 3.2, s * 3.9);
      } else {
        const w = sin(t * 6 + id + s) * 0.3;
        ctx.moveTo(0.4, s * 2.2); ctx.lineTo(1.3, s * (4.2 + w)); ctx.lineTo(0.5, s * (5.3 + w));
        ctx.moveTo(-1.2, s * 2.6); ctx.lineTo(-2.7, s * (5.3 - w)); ctx.lineTo(-4.8, s * (6 - w));
      }
    }
    ink(ctx, legC, 0.5);
    if (!down) for (const s of [-1, 1]) ell(ctx, -3, s * 5.5, 1.2, 0.85, pollen, s * 0.4);
    // ---- the abdomen: round, furred, banded black over gold, the tail dark
    const ax = -3.3 - wind * 0.4, arx = 5.1 - wind * 0.5, ary = 4.6;
    puff(ctx, ax, 0, arx, ary, 22, 0.07, gold);
    ctx.save(); puffPath(ctx, ax, 0, arx, ary, 22, 0.07); ctx.clip();
    for (const b of BBAND) { ctx.beginPath(); ctx.moveTo(ax + b[0], -ary - 1); ctx.quadraticCurveTo(ax + b[0] - 2, 0, ax + b[0], ary + 1); ctx.lineTo(ax + b[1], ary + 1); ctx.quadraticCurveTo(ax + b[1] - 2, 0, ax + b[1], -ary - 1); ctx.closePath(); FS(ctx, b[2] ? T(k.tail) : black); }
    ctx.beginPath(); ctx.ellipse(ax + 0.8, -1.7, 3, 1.3, -0.12, 0, TAU); wash(ctx, white, 0.2);
    ctx.restore();
    puffPath(ctx, ax, 0, arx, ary, 22, 0.07); edge(ctx, gold);
    ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i * TAU / 28 + 0.11, c = cos(a), s = sin(a); ctx.moveTo(ax + c * arx * 0.84, s * ary * 0.84); ctx.lineTo(ax + c * (arx + 0.45), s * (ary + 0.45)); } faint(ctx, goldD, 0.3, 0.5);
    // ---- four small wings, beating too fast to see: each with its blur
    const fl = down ? 0 : sin(t * 52 + id * 2);
    for (const s of [-1, 1]) for (let w = 1; w >= 0; w--) {
      const wl = w ? 4.4 : 6.2, a = (w ? 2.35 : 1.85) + (down ? (w ? 0.45 : 0.7) : fl * 0.16 - wind * 0.25 + hit * 0.15 - lift * 0.5);
      SV(ctx); ctx.translate(1.1 - w * 1.1, s * 1.8); ctx.scale(1, s); RT(ctx, a);
      if (!down) { ctx.rotate(-fl * 0.4 - 0.1); gauze(ctx, wl, 1.9); wash(ctx, wingC, 0.2); ctx.rotate(fl * 0.4 + 0.1); }
      gauze(ctx, wl, 1.9); wash(ctx, wingC, down ? 0.45 : 0.55); faint(ctx, vein, 0.45, 0.9);
      ctx.beginPath(); ctx.moveTo(0.5, -0.1); ctx.lineTo(wl * 0.9, -0.3); ctx.moveTo(wl * 0.4, -0.1); ctx.lineTo(wl * 0.75, 0.9); faint(ctx, vein, 0.3, 0.8);
      RS(ctx);
    }
    // ---- the thorax: a gold ruff over a black saddle
    puff(ctx, 1, 0, 3.2, 3.5, 15, 0.1, gold);
    ell(ctx, 0.3, 0, 1.2, 1.55, black);
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, c = cos(a), s = sin(a); ctx.moveTo(1 + c * 2.5, s * 2.75); ctx.lineTo(1 + c * 3.35, s * 3.65); } faint(ctx, goldD, 0.3, 0.5);
    // ---- the head: black and shining, two great eyes, elbowed feelers
    SV(ctx); ctx.translate(4.2, 0); RT(ctx, down ? 0.35 : S.look * 0.45);
    ctx.beginPath();
    for (const s of [-1, 1]) { const w = down ? 0.9 : sin(t * 5 + id + s * 1.3) * 0.3, d = down ? 1 : 0; ctx.moveTo(1.1, s * 0.7); ctx.lineTo(2 - d * 0.8, s * (2.1 + d * 0.6)); ctx.lineTo(3.4 - d * 1.6, s * (2.5 + w)); }
    ink(ctx, black, 0.36);
    ctx.fillStyle = black; ctx.beginPath(); for (const s of [-1, 1]) { const w = down ? 0.9 : sin(t * 5 + id + s * 1.3) * 0.3, d = down ? 1 : 0, x = 3.4 - d * 1.6, y = s * (2.5 + w); ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); } ctx.fill();
    ell(ctx, 0, 0, 1.8, 2.1, black);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0.35, s * 1.3, 0.95, 0.72, s * 0.35, 0, TAU); ctx.fillStyle = eye; ctx.fill(); ink(ctx, OUT, 0.3); }
    if (!down) { ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.56, s * 1.12); ctx.arc(0.28, s * 1.12, 0.28, 0, TAU); ctx.moveTo(0.82, s * 1.62); ctx.arc(0.7, s * 1.62, 0.12, 0, TAU); } ctx.fill(); }
    else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.35, s * 1.35); ctx.quadraticCurveTo(0.35, s * 1.8, 1.05, s * 1.35); } ink(ctx, goldD, 0.35); }
    RS(ctx);
    // ---- the drop of honey it carries before it in its forelegs: thrown, and gathered again
    const dx = 8.2 - wind * 1.3 + hit * 0.5 - lift * 0.4;
    if (down) {                                                         // spilt beside it
      loop(ctx, [9.8, 1.4, 8.8, 3, 6.8, 2.8, 5.8, 1.6, 6.6, 0.2, 8.4, 0]); FS(ctx, honey);
      ctx.beginPath(); ctx.ellipse(7.6, 1, 1, 0.4, 0.2, 0, TAU); wash(ctx, white, 0.6);
      return;
    }
    const have = atk < 0 ? 1 : atk < 0.1 ? 1 - atk / 0.1 : atk < 0.55 ? 0 : smooth((atk - 0.55) / 0.45);
    const dr = 1.7 * (1 + lift * 0.45 + wind * 0.12) * have;
    if (dr > 0.15) { if (lift > 0 || wind > 0) glow(ctx, dx, 0, 3 + lift * 3 + wind, shine, 0.3 + lift * 0.4); honeyDrop(ctx, dx, 0, dr, PI, honey, honeyL, white); }
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.6, s * 2.2); ctx.lineTo(4.6, s * 2.9); ctx.lineTo(dx - 0.3 - dr * 0.3, s * Math.max(0.8, dr * 0.85)); } ink(ctx, legC, 0.38);
    // the bead flung at the foe (or the friend)
    if (atk >= 0.04 && atk < 0.8) {
      const q = (atk - 0.04) / 0.76, x = dx + 1 + q * 15;
      glow(ctx, x, 0, 2.6, shine, 0.5 * (1 - q));
      ctx.beginPath(); ctx.moveTo(x - 4.5, 0); ctx.lineTo(x, 0); faint(ctx, honeyL, 1.2, 0.6 * (1 - q));
      honeyDrop(ctx, x, 0, 1.45, PI, honey, honeyL, white);
    }
    if (lift > 0.1) for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i / 4) % 1, a = i * 1.7 + 0.6; glow(ctx, dx + cos(a) * (2 + q * 4), sin(a) * (2 + q * 4), 0.7, honeyL, (1 - q) * lift); }
  };

  // ================= the spring nymph =================
  // her body above the water seen from above: from her neck over her left shoulder and down her side to her waist
  const NBACK = [1.9, 0, 1.6, -1.9, 0.9, -3.3, -0.1, -3.85, -1.2, -3.5, -2.2, -2.8, -2.9, -2.25, -3.3, -1.1, -3.4, 0];
  const NARM = spine(5);
  function scallop(ctx, x, y, r, a, shellC, shellD, pool, white, full) {   // a scallop shell, its hinge toward -x, cupping water
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    poly(ctx, [-r * 1.15, -r * 0.62, -r * 0.55, -r * 0.24, -r * 0.55, r * 0.24, -r * 1.15, r * 0.62], shellD);      // the ears by its hinge
    const n = 7, h = -r * 0.85;
    ctx.beginPath(); ctx.moveTo(h, 0);
    for (let i = 0; i <= n; i++) {
      const q = -0.98 + i * 1.96 / n, px = h + cos(q) * r * 1.9, py = sin(q) * r * 1.9;
      if (i === 0) ctx.lineTo(px, py); else { const m = q - 0.98 / n, mx = h + cos(m) * r * 2.12, my = sin(m) * r * 2.12; ctx.quadraticCurveTo(mx, my, px, py); }
    }
    ctx.closePath(); FS(ctx, shellC);
    ctx.beginPath(); for (let i = 1; i < n; i++) { const q = -0.98 + i * 1.96 / n; ctx.moveTo(h + cos(q) * r * 0.5, sin(q) * r * 0.5); ctx.lineTo(h + cos(q) * r * 1.8, sin(q) * r * 1.8); } faint(ctx, shellD, 0.3, 0.8);
    if (full > 0) {
      ctx.beginPath(); ctx.ellipse(r * 0.2, 0, r * 0.62 * full, r * 0.95 * full, 0, 0, TAU); FS(ctx, pool);
      ctx.beginPath(); ctx.ellipse(r * 0.08, -r * 0.3, r * 0.3 * full, r * 0.2 * full, -0.3, 0, TAU); wash(ctx, white, 0.85);
    }
    RS(ctx);
  }
  CUSTOM.nymph = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = down ? -1 : S.atk, fling = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 2.2));
    const water = P.cloth, waterL = P.clothL, foam = P.trim, deep = T(k.deep), skin = T(k.skin), body = T(k.body), hair = T(k.hair), hairD = T(k.hairD), hairL = T(k.hairL), shellC = T(k.shell), shellD = T(k.shellD), pool = T(k.pool), shine = T(k.glow), white = T('#ffffff');
    const ph = t * 2.4 + id, sway = down ? 0 : sin(t * 1.3 + id) * 0.06 + walk * 0.1;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.2 + cast * 0.4;
    const spin = t * 1.5 + id;
    if (down) ctx.translate(0.2, 0.3);
    else ctx.translate(-0.2 + fling * 1.1 - wind * 0.7, 0);
    if (!down) glow(ctx, -1, 0, 13 + e * 5, shine, 0.1 + e * 0.16);
    // ---- the wake: rings left on the ground behind her
    if (!down) for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3 + id * 0.13) % 1, x = -9.2 - q * 6, y = sin(i * 2.3 + id) * 1.6; ctx.beginPath(); ctx.ellipse(x, y, 1 + q * 3, 0.8 + q * 2.4, 0, 0, TAU); faint(ctx, foam, 0.5, (1 - q) * 0.55); }
    // ---- her spring: she rises from the middle of a pool that turns about her (and spreads flat when she falls)
    const pr = down ? 7.8 : 6.3 + e * 0.7 + sin(t * 2.2 + id) * 0.15, pry = pr * (down ? 0.75 : 0.92), pcx = -2;
    puff(ctx, pcx, 0, pr, pry, 26, 0.05, water);
    ctx.beginPath(); ctx.ellipse(pcx, 0, pr * 0.78, pry * 0.78, 0, 0, TAU); wash(ctx, deep, 0.35);
    ctx.beginPath(); ctx.ellipse(pcx - pr * 0.1, -pry * 0.35, pr * 0.55, pry * 0.32, -0.2, 0, TAU); wash(ctx, waterL, 0.35);
    if (!down) {                                                        // the swirl: arms of light turning round its rim
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const a0 = spin + i * TAU / 4; for (let j = 0; j <= 8; j++) { const q = j / 8, a = a0 + q * 1.6, r = 0.7 + q * 0.24, x = pcx + cos(a) * pr * r, y = sin(a) * pry * r; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }
      faint(ctx, white, 0.45, 0.55);
    } else { ctx.beginPath(); ctx.ellipse(pcx, 0, pr * 0.5, pry * 0.42, 0, 0, TAU); faint(ctx, foam, 0.4, 0.5); }
    ctx.fillStyle = foam; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + spin * 0.4, r = 0.3 + (i % 3) * 0.08, x = pcx + cos(a) * pr * 1.01, y = sin(a) * pry * 1.01; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
    if (down) { ctx.translate(-0.6, 0); RT(ctx, 0.45); }
    // ---- under the water: her hips glimpsed, and the ends of her hair afloat where they spill in
    const hs = down ? 0.4 : sin(ph * 0.7) * 0.18 + sway * 2.5, fw = down ? 2.6 : 2.1, fx = down ? -5.6 : -5.1;
    ctx.beginPath(); ctx.ellipse(-4, 0, 1.3, 2.7, 0, 0, TAU); wash(ctx, skin, 0.2);
    ctx.beginPath(); ctx.moveTo(-2.9, -1.4 + hs * 0.6);
    ctx.quadraticCurveTo(-3.8, -fw * 1.05 + hs, fx + 0.5, -fw + hs * 1.5);
    for (let i = 0; i < 4; i++) { const y0 = -fw + i * fw / 2 + hs * 1.5, y1 = y0 + fw / 2; ctx.quadraticCurveTo(fx - 0.5 + (down ? 0 : sin(ph + i * 1.9) * 0.25), (y0 + y1) / 2, fx + 0.5 + (i === 0 || i === 2 ? -0.25 : 0), y1); }
    ctx.quadraticCurveTo(-3.8, fw * 1.05 + hs, -2.9, 1.4 + hs * 0.6); ctx.closePath(); wash(ctx, hairD, 0.34);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { const y = i * fw * 0.5; ctx.moveTo(-3.2, y * 0.6 + hs * 0.6); ctx.quadraticCurveTo(-4.1, y + hs + sin(ph + i) * 0.3, fx + 0.1, y * 1.05 + hs * 1.5); } faint(ctx, hairL, 0.3, 0.4);
    // ---- her arms: reaching forward, both hands holding the shell; one flings its water, both lift it to pour
    const hold = function (s) {
      if (down) return s > 0 ? [1.6, 7.2] : [6.2, -3];
      let hx = 6.4 - wind * 1.2 + e * 1.2, hy = s * 2.6 * (1 + e * 0.25);
      if (s > 0) { hx += fling * 2.6; hy = lerp(hy, 1.2, fling); }
      return [hx, hy];
    };
    for (const s of [-1, 1]) {
      const h = hold(s), x0 = 0.5, y0 = s * 3.5, dx = h[0] - x0, dy = h[1] - y0, d = Math.sqrt(dx * dx + dy * dy) || 1;
      let nx = -dy / d, ny = dx / d; if (ny * s < 0) { nx = -nx; ny = -ny; }
      const cx = (x0 + h[0]) / 2 + nx * 0.3, cy = (y0 + h[1]) / 2 + ny * 0.3;
      for (let i = 0; i < 5; i++) { const u = i / 4, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; NARM.x[i] = a * h[0] + b * cx + c * x0; NARM.y[i] = a * h[1] + b * cy + c * y0; NARM.w[i] = lerp(0.5, 0.66, u); }
      NARM.n = 5; ribbon(ctx, NARM, skin);
    }
    // ---- her bare shoulders and back, and her hair falling down it, above the water; she rises from it at her waist
    const rw = down ? 0 : 0.12 * sin(t * 3 + id), wx = -2.9, wy = hs * 0.4, wrx = 0.9 + rw, wry = 2.95 + rw;
    SV(ctx); ctx.beginPath(); ctx.rect(wx, -14, 28, 28); ctx.ellipse(wx, wy, wrx, wry, 0, 0, TAU); ctx.clip();
    sym(ctx, NBACK); FS(ctx, body);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0, s * 3, 1.1, 0.65, 0, 0, TAU); wash(ctx, white, s < 0 ? 0.45 : 0.22); }
    ctx.beginPath(); ctx.moveTo(0.2, -2.1);
    ctx.quadraticCurveTo(-1, -1.45 + hs * 0.2, -1.9, -1.4 + hs * 0.4);
    ctx.quadraticCurveTo(-2.7, -1.35 + hs * 0.7, -3.1, -1.2 + hs);
    for (let i = 0; i < 3; i++) { const y0 = -1.2 + i * 0.8 + hs, y1 = y0 + 0.8; ctx.quadraticCurveTo(-3.65 - (i === 1 ? 0.2 : 0) + (down ? 0 : sin(ph * 1.3 + i * 1.7) * 0.1), (y0 + y1) / 2, -3.1, y1); }
    ctx.quadraticCurveTo(-2.7, 1.35 + hs * 0.7, -1.9, 1.4 + hs * 0.4);
    ctx.quadraticCurveTo(-1, 1.45 + hs * 0.2, 0.2, 2.1);
    ctx.closePath(); FS(ctx, hairD);
    ctx.beginPath(); ctx.moveTo(-1.6, 0.05); ctx.quadraticCurveTo(-2.4, hs * 0.6, -3.15, hs); faint(ctx, hairL, 0.3, 0.6);
    RS(ctx);
    // the water about her waist, foaming where she breaks it
    ctx.beginPath(); ctx.ellipse(wx, wy, wrx, wry, 0, PI * 0.5, PI * 1.5); faint(ctx, foam, 0.55, down ? 0.4 : 0.6);
    ctx.fillStyle = foam; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = PI * 0.5 + (i + 0.5) * PI / 5 + sin(spin * 0.5 + i) * 0.12, x = wx + cos(a) * (wrx + 0.05), y = wy + sin(a) * (wry + 0.05), r = 0.22 + (i % 2) * 0.08; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill();
    // ---- her head: her face and eyes to the front, the crown of her hair parted down the middle, a water-lily by her ear
    ctx.beginPath(); ctx.ellipse(1.35, 0, 3.15, 3, 0, 0, TAU); wash(ctx, deep, 0.14);
    SV(ctx); ctx.translate(1.8, 0); RT(ctx, down ? 0.6 : S.look * 0.5);
    ell(ctx, 0, 0, 2.75, 2.65, skin);
    ctx.beginPath(); ctx.ellipse(1.25, -0.9, 0.85, 0.62, 0, 0, TAU); wash(ctx, white, 0.4);
    { const a0 = 2.2, c = cos(a0) * 2.78, sn = sin(a0) * 2.68;
      ctx.beginPath(); ctx.ellipse(0, 0, 2.78, 2.68, 0, a0, TAU - a0); ctx.quadraticCurveTo(c + 0.75, -1.5, c + 0.5, 0); ctx.quadraticCurveTo(c + 0.75, 1.5, c, sn); ctx.closePath(); FS(ctx, hair); }
    ctx.beginPath(); ctx.ellipse(-1.85, -1, 0.55, 0.4, -0.5, 0, TAU); wash(ctx, white, 0.25);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-1.25, s * 0.38); ctx.quadraticCurveTo(-1.85, s * 1.1, -2.5, s * 0.92); } faint(ctx, hairL, 0.3, 0.75);
    ctx.beginPath(); ctx.moveTo(-1.2, 0); ctx.quadraticCurveTo(-1.95, 0.05, -2.7, 0); faint(ctx, white, 0.4, 0.7);
    if (!down) for (const s of [-1, 1]) { glow(ctx, 1.75, s * 0.95, 0.62, T(k.eye), 0.3 * pulse); ell(ctx, 1.75, s * 0.95, 0.34, 0.32, T(k.eye)); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(1.85, s * 0.95 - 0.1, 0.11, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(1.4, -0.95); ctx.lineTo(2.1, -0.95); ctx.moveTo(1.4, 0.95); ctx.lineTo(2.1, 0.95); ink(ctx, deep, 0.38); }
    { const lx = -1.6, ly = -1.95, lily = T(k.lily);                         // the lily: five pointed petals and a gold heart
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.4; leaf(ctx, lx, ly, lx + cos(a) * 1.55, ly + sin(a) * 1.55, 0.6, 0); } ctx.fillStyle = lily; ctx.fill(); faint(ctx, deep, 0.25, 0.8);
      ctx.fillStyle = T(k.lilyH); ctx.beginPath(); ctx.arc(lx, ly, 0.4, 0, TAU); ctx.fill(); }
    RS(ctx);
    // ---- the shell of water in her hands
    const h0 = hold(-1), h1 = hold(1), sx = (h0[0] + h1[0]) / 2 + 0.45, sy = (h0[1] + h1[1]) / 2;
    if (down) scallop(ctx, 6.8, 3.2, 1.5, 2.5, shellC, shellD, pool, white, 0);
    else {
      const full = atk >= 0.06 && atk < 0.62 ? 0.4 : 1, sr = 1.65 * (1 + e * 0.25);
      if (e > 0.05 || wind > 0.05) glow(ctx, sx + 0.6, sy, 2.6 + e * 2.6 + wind, shine, 0.45 * Math.max(e, wind));
      scallop(ctx, sx, sy, sr, fling * 0.6, shellC, shellD, pool, white, full);
    }
    for (const s of [-1, 1]) { const h = hold(s); ell(ctx, h[0], h[1], 0.92, 0.84, skin); }
    if (down) return;
    // ---- the flick: a gout of spring water thrown from the shell
    if (atk >= 0.06 && atk < 0.8) {
      const q = (atk - 0.06) / 0.74, x = sx + 2.4 + q * 14, y = sy * (1 - q);
      glow(ctx, x, y, 2.6, shine, 0.5 * (1 - q));
      dropPath(ctx, x, y, 1.25, PI, 2.1); FS(ctx, pool);
      ctx.beginPath(); ctx.arc(x - 0.3, y - 0.4, 0.42, 0, TAU); wash(ctx, white, 0.9);
      ctx.fillStyle = foam; ctx.beginPath(); for (let i = 0; i < 3; i++) { const b = (i - 1) * 0.6, d = 2.6 + i * 0.7; ctx.moveTo(x - d + 0.3, y + b * d * 0.5); ctx.arc(x - d, y + b * d * 0.5, 0.3, 0, TAU); } ctx.fill();
    }
    // ---- the spring rising: rings on the water, and drops thrown up all round; bright points where it washes clean
    if (cast > 0) {
      const r = 9 + (1 - cast) * 7, o = Math.min(1, cast * 2.4);
      ctx.beginPath(); ctx.arc(-1, 0, r, 0, TAU); faint(ctx, foam, 1, cast * 0.7);
      ctx.beginPath(); ctx.arc(-1, 0, r * 0.68, 0, TAU); faint(ctx, water, 0.7, cast * 0.5);
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.5, x = -1 + cos(a) * r, y = sin(a) * r; dropPath(ctx, x, y, 0.65, a + PI, 2); wash(ctx, pool, o); }
      for (let i = 0; i < 4; i++) { const a = i * 1.9 + t * 0.7, rr = 4.5 + (i % 2) * 3; ctx.beginPath(); star4(ctx, -1 + cos(a) * rr, sin(a) * rr, 0.9 + e * 0.5); wash(ctx, white, o * (0.5 + 0.5 * sin(t * 6 + i))); }
    }
  };

  // ================= the spirit bear =================
  const BEAR = [7.8, 0, 7.4, -3.7, 5.6, -6, 2.4, -6.4, -0.8, -5.7, -3.8, -5.6, -6.6, -5, -8.5, -3.2, -9.2, 0];   // its body from above, nose to tail
  // the runes in its fur: x, y, size, which (0 the rune of warding, 2 an arrow, 3 a torch)
  const BRUNE = [[-0.8, 0, 2.3, 0], [4.1, 0, 0.9, 2], [-5.4, 0, 0.9, 3]];
  function runePath(ctx, x, y, s, which) {                            // up the rune is toward the head (+x)
    if (which === 0) { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x + s * 0.05, y); ctx.lineTo(x + s * 0.95, y - s * 0.8); ctx.moveTo(x + s * 0.05, y); ctx.lineTo(x + s * 0.95, y + s * 0.8); }
    else if (which === 2) { ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x + s * 0.15, y - s * 0.65); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.15, y + s * 0.65); }
    else { ctx.moveTo(x + s * 0.7, y - s * 0.75); ctx.lineTo(x - s * 0.6, y); ctx.lineTo(x + s * 0.7, y + s * 0.75); }
  }
  // the outline of sym(h) with its edge broken into tufts of fur
  const FP = [];
  function furPath(ctx, h, d, per) {
    LP.length = 0; const n = h.length;
    for (let i = 0; i < n; i += 2) LP.push(h[i], h[i + 1]);
    for (let i = n - 2; i >= 0; i -= 2) if (h[i + 1] !== 0) LP.push(h[i], -h[i + 1]);
    FP.length = 0; const m = LP.length;
    for (let i = 0; i < m; i += 2) {
      const j = (i + 2) % m, l = (i + 4) % m;
      const ax = (LP[i] + LP[j]) / 2, ay = (LP[i + 1] + LP[j + 1]) / 2, bx = (LP[j] + LP[l]) / 2, by = (LP[j + 1] + LP[l + 1]) / 2;
      for (let q = 0; q < per; q++) { const u = q / per; FP.push(qx(ax, LP[j], bx, u), qx(ay, LP[j + 1], by, u)); }
    }
    const N = FP.length / 2;
    ctx.beginPath(); ctx.moveTo(FP[0], FP[1]);
    for (let i = 0; i < N; i++) {
      const a = i * 2, b = ((i + 1) % N) * 2, dx = FP[b] - FP[a], dy = FP[b + 1] - FP[a + 1], L = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.quadraticCurveTo((FP[a] + FP[b]) / 2 - dy / L * d, (FP[a + 1] + FP[b + 1]) / 2 + dx / L * d, FP[b], FP[b + 1]);
    }
    ctx.closePath();
  }
  function bearPaw(ctx, x, y, coat, claw) {
    ell(ctx, x, y, 2.1, 1.8, coat);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const yy = y + (i - 1.5) * 0.74; ctx.moveTo(x + 1.75, yy); ctx.lineTo(x + 2.45, yy + (i - 1.5) * 0.1); } ink(ctx, claw, 0.3);
  }
  CUSTOM.spiritbear = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = down ? -1 : S.atk, swipe = jab(atk, 0.32), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, ward = smooth(Math.min(1, cast * 2.2));
    const coat = P.cloth, shade = P.clothD, runeC = P.trim, shine = T(k.glow), claw = T(k.claw), nose = T(k.nose), muzzle = T(k.muzzle), ear = T(k.ear), white = T('#ffffff');
    const amp = down ? 0 : Math.min(1, Math.sqrt(walk * walk + S.bounce * S.bounce)), ph = S.step || 0;
    const by = down ? 0 : sin(ph - 0.6) * amp * 0.6, yaw = down ? 0 : sin(ph + 0.9) * amp * 0.05;
    const pulse = down ? 0 : 0.55 + sin(t * 1.4 + id) * 0.2 + cast * 0.45 + wind * 0.35 + swipe * 0.3;
    if (down) { ctx.translate(-2.2, 0.8); RT(ctx, 0.35); }
    else ctx.translate(-1.6 + swipe * 1.6 - wind * 1.2, 0);
    // ---- the quiet it carries: a cold light round it, and snow that drifts rather than falls
    if (!down) {
      glow(ctx, 1, 0, 15 + ward * 4, shine, 0.12 + ward * 0.12);
      for (let i = 0; i < 6; i++) { const q = (t * 0.22 + i / 6 + id * 0.13) % 1, a = i * 2.4 + id, r = 8.5 + q * 6.5; ctx.beginPath(); flake(ctx, 1 + cos(a) * r - q * 3, sin(a) * r, 0.55 + 0.25 * sin(q * PI)); faint(ctx, white, 0.3, sin(q * PI) * 0.8); }
    }
    // ---- four great legs at an amble, mostly under it: the paws show
    const paw = function (s, e) {
      const w = ph + (s > 0 ? 0 : PI) - (e < 0 ? 0.7 : 0), d = down ? e * 1.2 : sin(w) * amp * 2.4;
      let px = (e > 0 ? 6.4 : -6.6) + d, py = s * (e > 0 ? 5.7 : 5.1) + (down ? s : 0);
      if (s > 0 && e > 0 && !down) { px += swipe * 5.4 - wind * 2.2; py -= swipe * 1.6 - wind * 0.4; }
      return [px, py];
    };
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      if (s > 0 && e > 0 && ward > 0.05) continue;                    // raised to ward: drawn below, over the rest
      const p = paw(s, e);
      limb(ctx, e > 0 ? 4 : -4.6, s * 2.6 + by, p[0] - e * 0.4, p[1] - s * 0.4, 3.3, coat);
      bearPaw(ctx, p[0], p[1], coat, claw);
    }
    // ---- the stub of a tail; the body, heavy, its fur in tufts, the hump of its shoulders; runes in its fur
    ell(ctx, -9.3, by, 1.3, 1.15, coat);
    SV(ctx); ctx.translate(0, by); if (yaw) RT(ctx, yaw);
    furPath(ctx, BEAR, 0.3, 3); FS(ctx, coat);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 5.2 - i * 2.4, y = s * (4.2 + (i % 2) * 0.4 - abs(i - 2.5) * 0.2); ctx.moveTo(x + 0.6, y - s * 0.7); ctx.quadraticCurveTo(x - 0.4, y + s * 0.2, x - 1, y + s * 1.2); } faint(ctx, shade, 0.5, 0.5);
    ctx.beginPath(); ctx.moveTo(-6.4, 0); ctx.quadraticCurveTo(-3, -1.4, 0.2, -0.9); ctx.moveTo(-6.2, 1.4); ctx.quadraticCurveTo(-3.2, 0.6, -0.2, 1.4); faint(ctx, shade, 0.4, 0.35);
    ctx.beginPath(); ctx.ellipse(2, -1.4, 3.8, 2.6, 0, 0, TAU); wash(ctx, white, 0.4);
    ctx.beginPath(); ctx.ellipse(-3.8, -1.4, 3.6, 2.2, 0, 0, TAU); wash(ctx, white, 0.25);
    if (!down) { glow(ctx, BRUNE[0][0], 0, 3.4, runeC, 0.16 + pulse * 0.22); for (let i = 1; i < BRUNE.length; i++) glow(ctx, BRUNE[i][0], 0, 1.4, runeC, 0.1 + pulse * 0.16); }
    ctx.beginPath(); for (const r of BRUNE) runePath(ctx, r[0], r[1], r[2], r[3]); faint(ctx, runeC, 0.5, down ? 0.3 : 0.5 + pulse * 0.5);
    RS(ctx);
    // ---- the head: broad and round, small round ears, a calm half-shut gaze, a rune on its brow
    SV(ctx); ctx.translate(7.2, by * 0.6 + yaw * 8); RT(ctx, down ? 0.55 : S.look * 0.45 - wind * 0.1);
    const hx = 1.8 + swipe * 0.9 - wind * 0.9;
    for (const s of [-1, 1]) { ell(ctx, hx - 1.7, s * 3, 1.35, 1.3, coat); ell(ctx, hx - 1.6, s * 2.95, 0.65, 0.62, ear); }
    puff(ctx, hx, 0, 3.8, 3.6, 16, 0.05, coat);
    ctx.beginPath(); ctx.ellipse(hx - 0.6, -1, 2.2, 1.5, 0, 0, TAU); wash(ctx, white, 0.35);
    ell(ctx, hx + 3, 0, 2.1, 1.75, muzzle);
    ctx.beginPath(); ctx.ellipse(hx + 4.55, 0, 0.8, 1.1, 0, 0, TAU); ctx.fillStyle = nose; ctx.fill(); ink(ctx, OUT, 0.3);
    ctx.fillStyle = white; ctx.beginPath(); ctx.arc(hx + 4.35, -0.42, 0.25, 0, TAU); ctx.fill();
    if (!down) glow(ctx, hx - 1.1, 0, 1.8, runeC, 0.25 + pulse * 0.3);
    ctx.beginPath(); runePath(ctx, hx - 1.1, 0, 0.9, 0); faint(ctx, runeC, 0.4, down ? 0.3 : 0.5 + pulse * 0.4);
    if (!down) for (const s of [-1, 1]) {
      glow(ctx, hx + 1.4, s * 1.6, 1.1, T(k.eye), 0.3 + pulse * 0.2);
      ctx.fillStyle = T(k.eyeD); ctx.beginPath(); ctx.ellipse(hx + 1.4, s * 1.6, 0.44, 0.3, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + 1.35, s * 1.6, 0.58, 0.44, 0, PI * 0.9, PI * 2.1); ink(ctx, T(k.lid), 0.32);
    }
    else shut(ctx, hx + 1.4, 1.6, 0.5);
    RS(ctx);
    if (down) return;
    // ---- the swipe: the right forepaw raked across in front, claw marks of pale light after it
    if (swipe > 0.05 && ward <= 0.05) {
      const p = paw(1, 1);
      bearPaw(ctx, p[0], p[1], coat, claw);
      if (swipe > 0.25) { const a = (swipe - 0.25) * 1.3; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(10 + i * 0.4, i * 1.3 - 3, 9.6, 0.35, 1.15); faint(ctx, i ? shine : white, 0.9 - abs(i) * 0.2, a); } }
    }
    if (wind > 0.1) glow(ctx, 4.4, 5.4, 2.6 + wind * 1.4, shine, 0.3 * wind);
    // ---- the ward: the paw lifted before it, palm out, and the rune of warding hung in the air beyond it
    if (ward > 0.05) {
      const px = lerp(6.4, 8.6, ward), py = lerp(5.7, 5.6, ward), sc = 1 + ward * 0.45, wx = px + 6.6 * ward, wy = py - 3.4 * ward;
      SV(ctx); ctx.translate(px, py); ctx.scale(sc, sc); RT(ctx, -0.35 * ward);
      bearPaw(ctx, 0, 0, coat, claw);
      ctx.fillStyle = T(k.pad); ctx.beginPath(); ctx.ellipse(-0.25, 0, 0.95, 1.1, 0, 0, TAU); for (let i = 0; i < 4; i++) { const yy = (i - 1.5) * 0.76; ctx.moveTo(1.45, yy); ctx.arc(1.1, yy, 0.34, 0, TAU); } ctx.fill();
      RS(ctx);
      glow(ctx, wx, wy, 4 + ward * 3, shine, 0.4 * ward);
      ctx.beginPath(); ctx.arc(wx, wy, 3.4 * ward + 0.6, 0, TAU); faint(ctx, runeC, 0.85, ward);
      ctx.beginPath(); ctx.arc(wx, wy, 2.6 * ward + 0.4, 0, TAU); faint(ctx, white, 0.4, ward * 0.8);
      ctx.beginPath(); runePath(ctx, wx, wy, 1.8 * ward, 0); faint(ctx, white, 0.65, ward);
      ctx.beginPath(); ctx.arc(1, 0, 9 + (1 - cast) * 8, 0, TAU); faint(ctx, runeC, 0.8, cast * 0.5);
    }
  };

  // ================= the jewel hummingbird =================
  function hwing(ctx) { ctx.beginPath(); ctx.moveTo(0, -0.6); ctx.quadraticCurveTo(4.6, -1.7, 9.6, -0.3); ctx.quadraticCurveTo(7.6, 0.5, 6.2, 1.05); ctx.quadraticCurveTo(3, 1.5, 0, 0.75); ctx.closePath(); }
  CUSTOM.hummingbird = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, stab = jab(atk, 0.24), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, hour = smooth(Math.min(1, cast * 2));
    const green = P.cloth, greenL = P.clothL, gold = P.trim, ruby = T(k.ruby), rubyL = T(k.rubyL), sheen = T(k.sheen), violet = T(k.violet), bronze = T(k.bronze), beakC = T(k.beak), wingC = T(k.wing), blur = T(k.blur), vein = T(k.vein), trail = T(k.trail), shine = T(k.glow), white = T('#ffffff');
    const beat = down ? 0 : Math.pow(Math.max(0, sin(t * 17 + id)), 8);         // its heart, a thousand times a minute
    const jx = down ? 0 : sin(t * 13 + id) * 0.22 + sin(t * 7.1 + id * 2) * 0.15, jy = down ? 0 : sin(t * 9.3 + id * 1.3) * 0.3;
    if (down) { ctx.translate(-0.4, 0.5); RT(ctx, 0.6); }
    else ctx.translate(stab * 3.2 - wind * 1.6 + jx, jy);
    if (!down) glow(ctx, 0, 0, 10 + hour * 5, shine, 0.08 + hour * 0.12);
    // ---- the quickened hour: a dial of light round it, its hand racing
    if (cast > 0) {
      const R = 10.4 + (1 - cast) * 4, o = Math.min(1, cast * 1.8);
      glow(ctx, 0, 0, R * 0.9, shine, 0.14 * o);
      ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); faint(ctx, gold, 1.1, o * 0.85);
      ctx.beginPath(); ctx.arc(0, 0, R - 1.5, 0, TAU); faint(ctx, gold, 0.35, o * 0.6);
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.2, r0 = R - (i % 3 ? 0.9 : 1.9); ctx.moveTo(cos(a) * r0, sin(a) * r0); ctx.lineTo(cos(a) * (R - 0.2), sin(a) * (R - 0.2)); } faint(ctx, gold, 0.55, o);
      const h = t * 7 + id;
      ctx.beginPath(); ctx.arc(0, 0, R - 0.75, h - 1.7, h); faint(ctx, white, 1.3, o * 0.75);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cos(h) * (R - 1), sin(h) * (R - 1)); faint(ctx, gold, 0.7, o);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cos(h * 0.1 + 2) * (R - 4.4), sin(h * 0.1 + 2) * (R - 4.4)); faint(ctx, gold, 1.2, o);
    }
    // ---- trails of light where it has been
    if (!down) {
      const len = 9 + (S.u && S.u.moving ? 6 : 0) + stab * 5 + hour * 3;
      for (const s of [-1, 0, 1]) for (let pass = 0; pass < 3; pass++) {
        const m = [1, 0.66, 0.33][pass];
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) { const q = i / 10 * m, x = -3.2 - q * len, y = s * (1.4 + q * 2.8) + sin(t * 3 - q * 3 + s * 1.7 + id) * q * 0.9; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        faint(ctx, s ? trail : gold, [1.3, 0.85, 0.45][pass], [0.12, 0.22, 0.45][pass]);
      }
    }
    // ---- the tail: a little fan, bronze, its feathers tipped violet and white
    const fan = down ? 0.15 : 0.32 + wind * 0.55 + hour * 0.4 + stab * 0.15;
    for (let i = -2; i <= 2; i++) {
      const a = PI + i * fan * 0.45, len = 5.6 - abs(i) * 0.5, x0 = -3.2, y0 = i * 0.25;
      ctx.beginPath(); leaf(ctx, x0, y0, x0 + cos(a) * len, y0 + sin(a) * len, 0.8, 0); FS(ctx, bronze);
      ctx.beginPath(); leaf(ctx, x0 + cos(a) * len * 0.68, y0 + sin(a) * len * 0.68, x0 + cos(a) * (len + 0.2), y0 + sin(a) * (len + 0.2), 0.56, 0); ctx.fillStyle = abs(i) === 2 ? white : violet; ctx.fill();
    }
    // ---- the wings: a soft blur over the sweep they beat through, a ghost of where they just were, the wing itself
    const fl = down ? 0 : sin(t * 80 + id * 3);
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(1.2, s * 1.3); ctx.scale(1, s);
      if (!down) {
        ctx.beginPath(); ctx.ellipse(-0.3, 4.8, 3.6 + hour * 0.6, 5.1 + hour * 0.5, -0.18, 0, TAU); wash(ctx, blur, 0.16 + hour * 0.08);
        ctx.beginPath(); ctx.ellipse(-0.2, 4.6, 2.3, 4.1, -0.18, 0, TAU); wash(ctx, blur, 0.12);
        SV(ctx); RT(ctx, 1.72 - fl * 0.5); ctx.scale(0.9, 1.15); hwing(ctx); wash(ctx, wingC, 0.2); RS(ctx);
      }
      RT(ctx, down ? 2.75 : 1.72 + fl * 0.5); ctx.scale(0.9, 1.15);
      hwing(ctx); wash(ctx, wingC, down ? 0.9 : 0.6); faint(ctx, lib.inkOf(wingC), 0.45, down ? 0.9 : 0.6);
      ctx.beginPath(); for (let i = 1; i < 5; i++) { const x = i * 1.9; ctx.moveTo(x - 0.7, 0.75); ctx.lineTo(x + 1.1, -0.5); } faint(ctx, vein, 0.3, 0.8);
      ctx.beginPath(); ctx.moveTo(0.3, -0.45); ctx.quadraticCurveTo(4.6, -1.45, 9.2, -0.3); faint(ctx, white, 0.35, 0.5);
      RS(ctx);
    }
    // ---- the body, green as a cut emerald, a sheen sliding over it as it turns
    ctx.beginPath(); ctx.moveTo(3.3, 0); ctx.bezierCurveTo(3.3, -2.7, -0.4, -2.8, -2.4, -1.55); ctx.quadraticCurveTo(-3.7, -0.8, -3.9, 0); ctx.quadraticCurveTo(-3.7, 0.8, -2.4, 1.55); ctx.bezierCurveTo(-0.4, 2.8, 3.3, 2.7, 3.3, 0); ctx.closePath(); FS(ctx, green);
    const sh = down ? 0 : sin(t * 2.3 + id) * 0.8;
    ctx.beginPath(); ctx.ellipse(-0.5 + sh, -0.6, 2.5, 1, 0, 0, TAU); wash(ctx, sheen, 0.4);
    ctx.beginPath(); ctx.ellipse(-1.4 - sh * 0.5, 0.75, 1.9, 0.7, 0, 0, TAU); wash(ctx, violet, 0.22);
    ctx.beginPath(); for (const x of [0.8, -0.6, -2]) for (const y of [-1.1, 0, 1.1]) { const xx = x + (y === 0 ? 0.7 : 0); ctx.moveTo(xx - 0.6, y - 0.5); ctx.quadraticCurveTo(xx + 0.3, y, xx - 0.6, y + 0.5); } faint(ctx, greenL, 0.35, 0.7);
    // ---- the ruby gorget, its corners flared out either side of the throat, flashing with every beat of its heart
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, 3.6, s * 0.4, 0.7, s * 3.1, 1.15, s * 0.45); FS(ctx, ruby); }
    ctx.beginPath(); for (const s of [-1, 1]) leaf(ctx, 3.3, s * 0.7, 1.4, s * 2.5, 0.55, s * 0.25); wash(ctx, rubyL, 0.35 + beat * 0.6);
    if (!down) for (const s of [-1, 1]) glow(ctx, 2, s * 2, 1 + beat * 1, rubyL, 0.3 + beat * 0.55);
    // ---- the head and its needle of a beak
    SV(ctx); ctx.translate(2.9, 0); RT(ctx, down ? 0.4 : S.look * 0.5 - wind * 0.15);
    poly(ctx, [1.4, -0.4, 9.8, -0.07, 10.1, 0, 9.8, 0.07, 1.4, 0.4], beakC);
    ell(ctx, 0, 0, 2, 1.65, green);
    ctx.beginPath(); ctx.ellipse(-0.2, -0.45, 1.1, 0.65, 0, 0, TAU); wash(ctx, sheen, 0.45);
    ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.3, s * 1.25); ctx.arc(-0.52, s * 1.25, 0.22, 0, TAU); } ctx.fill();
    if (!down) {
      ctx.fillStyle = T(k.eye); ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.02, s * 1.05); ctx.arc(0.62, s * 1.05, 0.4, 0, TAU); } ctx.fill();
      ctx.fillStyle = white; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.85, s * 0.92); ctx.arc(0.72, s * 0.92, 0.13, 0, TAU); } ctx.fill();
    } else { ctx.beginPath(); ctx.moveTo(0.2, -1.05); ctx.lineTo(1, -1.05); ctx.moveTo(0.2, 1.05); ctx.lineTo(1, 1.05); ink(ctx, OUT, 0.35); }
    RS(ctx);
    if (down) return;
    // ---- the strike: a dart forward, the needle leaving a line of light
    if (stab > 0.3) { const a = (stab - 0.3) * 1.4; ctx.beginPath(); ctx.moveTo(13.2, -0.15); ctx.lineTo(17 + stab * 2, 0); ctx.lineTo(13.2, 0.15); faint(ctx, white, 0.9, a); glow(ctx, 13.5, 0, 2, shine, a); ctx.beginPath(); star4(ctx, 13.5, 0, 1.4 * a + 0.3); wash(ctx, white, a); }
    if (wind > 0.1) glow(ctx, 13, 0, 1.2 + wind, shine, 0.4 * wind);
  };

  // ================= the pegasus =================
  const PWING = { span: 21, x0: 2.4, back: 5.4, ch: 9.4, bow: 3.8, n: 9, tl: 0.12, tw: 0.7 };
  const PT = spine(9);
  const PHEAD = [5.5, 0, 5.3, -1, 4.3, -1.45, 2.3, -1.7, 0.7, -2.2, -0.8, -2.05, -1.7, -1.1, -1.8, 0];      // its head from above, nose to poll
  function hoofLeg(ctx, x0, y0, kx, ky, fx, fy, w, col, hoof) { limb(ctx, x0, y0, kx, ky, w, col); limb(ctx, kx, ky, fx, fy, w * 0.72, col); ell(ctx, fx, fy, w * 0.62, w * 0.52, hoof); }
  CUSTOM.pegasus = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, kick = jab(atk, 0.32), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, spread = smooth(Math.min(1, cast * 2));
    const coat = P.cloth, gold = P.trim, mane = T(k.mane), maneL = T(k.maneL), maneD = T(k.maneD), plume = T(k.wing), plumeD = T(k.wingD), covert = T(k.covert), hoof = T(k.hoof), muzzle = T(k.muzzle), shine = T(k.glow), holy = T(k.holy), petal = T(k.petal), white = T('#ffffff');
    const fl = down ? -0.3 : sin(t * 2.8 + id * 1.3) * (1 - spread * 0.75);
    const f = down ? 0.84 : 0.86 + 0.14 * fl - wind * 0.06 + kick * 0.04 + spread * 0.16, sw = down ? 3.8 : (1 - fl) * 1.4 + wind * 3.2 - kick * 1.6 - spread * 7.4;
    const pulse = down ? 0 : 0.6 + sin(t * 1.9 + id) * 0.2 + cast * 0.4;
    const Lb = 8.4, W = 3.8, go = S.u && S.u.moving ? 1 : 0, gal = down ? 0 : sin(t * 7 + id) * (go ? 1 : 0.25);
    ctx.translate(-1 + kick * 2.2 - wind * 1.6, 0);
    if (!down) glow(ctx, 1, 0, 15 + spread * 6, shine, 0.1 + spread * 0.16);
    // ---- radiant wings: the light it throws, feathers of it going out over its friends
    if (cast > 0) {
      const r = 10 + (1 - cast) * 10, o = Math.min(1, cast * 2);
      ctx.beginPath(); ctx.arc(1, 0, r, 0, TAU); faint(ctx, holy, 1.3, cast * 0.8);
      ctx.beginPath(); ctx.arc(1, 0, r * 0.7, 0, TAU); faint(ctx, white, 0.6, cast * 0.6);
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 0.5, r0 = r - 1.6, r1 = r + 2.2; leaf(ctx, 1 + cos(a) * r0, sin(a) * r0, 1 + cos(a) * r1, sin(a) * r1, 0.75, 0); } wash(ctx, holy, o * 0.9);
    }
    // ---- hind legs drawn up under it, the hooves trailing beside the root of the tail
    for (const s of [-1, 1]) {
      const g = gal * s;
      let kx = -Lb + 0.6 - g * 0.5, ky = s * (W * 0.7 + 0.5), fx = -Lb - 1.8 - g * 1.2, fy = s * (W * 0.4 + 0.4);
      if (down) { kx = -Lb * 0.5 - 1.6; ky = s * (W + 1.2); fx = -Lb * 0.5 + 1; fy = s * (W + 2); }
      hoofLeg(ctx, -Lb * 0.5, s * W * 0.5, kx, ky, fx, fy, 1.8, coat, hoof);
    }
    // ---- the tail: long, white, streaming behind it
    for (let j = 0; j < 9; j++) { const q = j / 8, wv = down ? q * q * 2.4 : sin(t * 3.4 + id - q * 3.4) * q * 2.4 + gal * q * 0.8; PT.x[j] = -Lb + 0.9 - q * 11.5; PT.y[j] = wv; PT.w[j] = 0.9 + sin(q * PI * 0.85) * 1.7 - q * 0.5; }
    PT.n = 9; ribbon(ctx, PT, mane);
    ctx.beginPath(); along(ctx, PT, 1, 8, -0.45); along(ctx, PT, 1, 8, 0.05); along(ctx, PT, 2, 8, 0.45); faint(ctx, maneD, 0.4, 0.8);
    // ---- forelegs: folded under the chest with the knees out at its sides, or struck out ahead
    for (const s of [-1, 1]) {
      const g = gal * s;
      let kx = Lb * 0.5 + 1.9 + g * 0.8, ky = s * (W + 0.4), fx = Lb * 0.5 - 0.4 + g * 1.4, fy = s * (W + 1.1);
      if (down) { kx = Lb * 0.5 + 1.6; ky = s * (W + 1.2); fx = Lb * 0.5 - 1.2; fy = s * (W + 2.2); }
      else { kx = lerp(kx, Lb + 2.4, kick) + wind * 1.4; ky = lerp(ky, s * 2.8, kick); fx = lerp(fx, Lb + 6, kick) + wind * 0.6; fy = lerp(fy, s * 2.2, kick); }
      hoofLeg(ctx, Lb * 0.45, s * W * 0.5, kx, ky, fx, fy, 1.6, coat, hoof);
    }
    // ---- the great wings: white, blue in their shadows, the long feathers edged with gold
    for (const s of [-1, 1]) {
      plumeWing(ctx, s, PWING, f, sw, plume, covert, white, plumeD, null);
      if (!down && (spread > 0.05 || pulse > 0.7)) { const tp = wingTip(PWING, s, f, sw); glow(ctx, tp[0], tp[1], 3 + spread * 3, shine, 0.2 + spread * 0.4); }
    }
    // ---- the body: white as cloud, a little shadow in the coat
    ell(ctx, 0, 0, Lb, W, coat);
    ctx.beginPath(); ctx.ellipse(-0.4, -W * 0.3, Lb * 0.68, W * 0.32, 0, 0, TAU); wash(ctx, white, 0.7);
    // ---- the neck, its mane falling to the left and rippling back
    SV(ctx); ctx.translate(Lb * 0.6, 0); RT(ctx, down ? 0.75 : S.look * 0.45 - wind * 0.12);
    const hx = 6.8 + kick * 1.2 - wind * 1.6 - (down ? 1 : 0);
    ctx.beginPath(); ctx.moveTo(-2.2, -2.3); ctx.quadraticCurveTo(hx * 0.45, -1.95, hx - 0.8, -1.55); ctx.lineTo(hx - 0.8, 1.55); ctx.quadraticCurveTo(hx * 0.45, 1.95, -2.2, 2.3); ctx.closePath(); FS(ctx, coat);
    ctx.beginPath(); ctx.ellipse(hx * 0.4, -0.7, hx * 0.42, 0.6, 0, 0, TAU); wash(ctx, white, 0.6);
    const ML = 5, mx0 = -2.6, mx1 = hx - 1.3, MW = [];                // the mane: lying along its crest, its locks flicking back off the left of its neck
    for (let j = 0; j < ML; j++) MW.push(down ? 0.4 : sin(t * 5 + id - j * 0.9) * 0.45 + gal * 0.2);
    ctx.beginPath(); ctx.moveTo(mx1, -0.1); ctx.lineTo(mx0, -0.2);
    for (let j = 0; j < ML; j++) { const x0 = lerp(mx0, mx1, j / ML), x1 = lerp(mx0, mx1, (j + 1) / ML), d = 1 - j / ML * 0.35; ctx.quadraticCurveTo(x0 - 0.6, -2.1 * d, x0 - 1.7, -(3.1 + MW[j]) * d); ctx.quadraticCurveTo(x0 + 0.6, -2.5 * d, x1, -1.6 * d); }
    ctx.closePath(); FS(ctx, mane);
    ctx.beginPath(); for (let j = 0; j < ML; j++) { const x0 = lerp(mx0, mx1, j / ML), d = 1 - j / ML * 0.35; ctx.moveTo(x0 + 1.2, -0.5); ctx.quadraticCurveTo(x0 - 0.2, -1.4 * d, x0 - 1.3, -(2.4 + MW[j]) * d); } faint(ctx, maneD, 0.3, 0.75);
    // ---- the head: long, narrowing to a soft nose; ears pricked, a forelock, a faint light on its brow
    ctx.translate(hx, 0); ctx.scale(1.12, 1.12);
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, -0.9, s * 0.95, -3.1, s * 1.75, 0.62, s * 0.2); FS(ctx, coat); ctx.beginPath(); leaf(ctx, -1.15, s * 1, -2.7, s * 1.58, 0.26, s * 0.1); ctx.fillStyle = T(k.earIn); ctx.fill(); }
    sym(ctx, PHEAD); FS(ctx, coat);
    ctx.beginPath(); ctx.ellipse(-0.2, -0.7, 2, 0.9, 0, 0, TAU); wash(ctx, white, 0.6);
    ctx.beginPath(); ctx.ellipse(4.3, 0, 1.3, 1.15, 0, 0, TAU); wash(ctx, muzzle, 0.95);
    ctx.fillStyle = T('#8a8aa0'); ctx.beginPath(); ctx.ellipse(5.05, -0.55, 0.32, 0.2, 0.3, 0, TAU); ctx.ellipse(5.05, 0.55, 0.32, 0.2, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); leaf(ctx, -1.6, 0, 1.3, 0.25, 0.55, -0.2); FS(ctx, mane);
    if (!down) {
      glow(ctx, 0.4, 0, 1.6 + pulse * 0.8, holy, 0.3 + cast * 0.3);
      for (const s of [-1, 1]) { ctx.fillStyle = T(k.eyeD); ctx.beginPath(); ctx.ellipse(0.8, s * 1.85, 0.5, 0.32, s * 0.25, 0, TAU); ctx.fill(); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(0.95, s * 1.78, 0.13, 0, TAU); ctx.fill(); }
    } else shut(ctx, 0.8, 1.85, 0.45);
    RS(ctx);
    if (down) return;
    // ---- petals off its wings, as if it had just come up out of a meadow
    for (let i = 0; i < 4; i++) { const ph = (t * 0.4 + i * 0.25 + id * 0.17) % 1, s = i & 1 ? 1 : -1, x = -2 - ph * 12, y = s * (7 + ph * 6) + sin(t * 2 + i) * 1.4, a = t * 2 + i; ctx.beginPath(); leaf(ctx, x - cos(a) * 0.7, y - sin(a) * 0.7, x + cos(a) * 0.7, y + sin(a) * 0.7, 0.45, 0); wash(ctx, i & 2 ? petal : holy, (1 - ph) * 0.85); }
    // ---- the forehooves strike: a flash of gold where they land
    if (kick > 0.3) { const a = (kick - 0.3) * 1.4, x = Lb + 7; for (const s of [-1, 1]) glow(ctx, x, s * 2.2, 2.2, holy, a * 0.7); ctx.beginPath(); ctx.arc(x - 3, 0, 6, -0.9, 0.9); faint(ctx, holy, 1.2, a); ctx.beginPath(); ctx.arc(x - 2, 0, 5, -0.7, 0.7); faint(ctx, white, 0.6, a); }
    // ---- smiting sparks thrown out with the light
    if (cast > 0) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5, r = 13 + (1 - cast) * 8; ctx.beginPath(); star4(ctx, 1 + cos(a) * r, sin(a) * r, 1.2 + cast); wash(ctx, i & 1 ? white : holy, Math.min(1, cast * 2)); }
  };

  // ================= the fenghuang =================
  const FWING = { span: 21.5, x0: 0.6, back: 4.2, ch: 9, bow: 3.8, n: 9, tl: 0.1, tw: 0.6 };
  const FT = spine(12);
  // its five long plumes: which way, how long, which colour (0 jade, 1 gold, 2 crimson)
  const FTAIL = [[-2, 19, 0], [2, 19, 0], [-1, 23, 1], [1, 23, 1], [0, 26.5, 2]];
  CUSTOM.fenghuang = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = down ? -1 : S.atk, peck = jab(atk, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, grace = smooth(Math.min(1, cast * 2));
    const rose = P.cloth, roseD = P.clothD, gold = P.trim, crimson = T(k.crimson), jade = T(k.jade), jadeL = T(k.jadeL), goldD = T(k.goldD), cream = T(k.cream), beakC = T(k.beak), shine = T(k.glow), song = T(k.song), white = T('#ffffff');
    const COL = [jade, gold, crimson], COLL = [jadeL, cream, T(k.roseL)];
    const fl = down ? -0.25 : sin(t * 2.6 + id * 1.3) * (1 - grace * 0.75);
    const f = down ? 0.9 : 0.86 + 0.14 * fl - wind * 0.08 + peck * 0.05 + grace * 0.12, sw = down ? 2.6 : (1 - fl) * 1.3 + wind * 2.4 - peck * 1.4 - grace * 6.8;
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.22 + cast * 0.4;
    const ph = t * 2.2 + id;
    ctx.translate(peck * 1.8 - wind * 1.1, 0);
    if (!down) {
      glow(ctx, -1, 0, 16 + grace * 6, shine, 0.1 + grace * 0.14);
      for (let i = 0; i < 5; i++) { const q = (t * 0.3 + i / 5 + id * 0.17) % 1, a = i * 2.5 + id, r = 6 + q * 10, x = -2 + cos(a) * r, y = sin(a) * r, b = t * 1.5 + i; ctx.beginPath(); leaf(ctx, x - cos(b) * 0.8, y - sin(b) * 0.8, x + cos(b) * 0.8, y + sin(b) * 0.8, 0.5, 0); wash(ctx, i & 1 ? T(k.petal) : gold, sin(q * PI) * 0.8); }
    }
    // ---- the song of harmony, and the grace feather: rings going out, a wreath of small feathers turning in them
    if (cast > 0) {
      rings(ctx, 2, 0, 9, 12, cast, song, 1.2, PI);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.7, r0 = 10 + (1 - cast) * 6, r1 = r0 + 3; leaf(ctx, cos(a) * r0, sin(a) * r0, cos(a + 0.25) * r1, sin(a + 0.25) * r1, 0.8, 0.3); } wash(ctx, gold, cast * 0.9);
    }
    // ---- the long plumes: ribbons that flow in waves behind it, each ending in a curled eye
    for (const p of FTAIL) {
      const sd = p[0], len = p[1] * (down ? 0.82 : 1) * (1 + grace * 0.04), c = COL[p[2]], cl = COLL[p[2]], a0 = PI + sd * (0.15 + grace * 0.12 + wind * 0.05) + (down ? sd * 0.18 : 0);
      for (let j = 0; j < 12; j++) {
        const q = j / 11, wv = down ? sin(q * 3 + sd) * q * 1.6 : sin(ph - q * 4.4 + sd * 0.7) * q * 3.4 + sin(t * 0.9 + id) * q * 1.2;
        FT.x[j] = -3.6 + cos(a0) * len * q - sin(a0) * wv; FT.y[j] = sin(a0) * len * q + cos(a0) * wv;
        FT.w[j] = q < 0.35 ? 0.35 + q * 0.6 : 0.56 + sin((q - 0.35) / 0.65 * PI * 0.9) * 0.95;
      }
      FT.n = 12;
      ribbon(ctx, FT, c);
      ribbon(ctx, FT, cl, true, 0.3);
      ctx.beginPath(); along(ctx, FT, 4, 10, -0.65); along(ctx, FT, 4, 10, 0.65); faint(ctx, roseD, 0.3, 0.5);
      // the eye at its end: rings of gold, crimson and jade
      dirAt(FT, 11); const ex = FT.x[11] - FX * 0.6, ey = FT.y[11] - FY * 0.6, ea = Math.atan2(FY, FX);
      if (!down) glow(ctx, ex, ey, 2.2 + pulse * 0.6, shine, 0.22 + grace * 0.3);
      ell(ctx, ex, ey, 1.75, 1.3, gold, ea);
      ctx.fillStyle = crimson; ctx.beginPath(); ctx.ellipse(ex - FX * 0.15, ey - FY * 0.15, 1.15, 0.85, ea, 0, TAU); ctx.fill();
      ctx.fillStyle = jade; ctx.beginPath(); ctx.ellipse(ex - FX * 0.25, ey - FY * 0.25, 0.6, 0.45, ea, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + FX * 1.6 - FY * 0.9, ey + FY * 1.6 + FX * 0.9, 0.9, ea + 0.6, ea + 3.6); faint(ctx, c, 0.5, 0.9);      // the curl
    }
    // a fan of short gold coverts over the root of the plumes
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.3; leaf(ctx, -3.4, i * 0.5, -3.4 + cos(a) * (7.2 - abs(i) * 0.7), sin(a) * (7.2 - abs(i) * 0.7), 1.2, 0); } FS(ctx, gold);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.3; ctx.moveTo(-3.6, i * 0.5); ctx.lineTo(-3.4 + cos(a) * (6.6 - abs(i) * 0.7), sin(a) * (6.6 - abs(i) * 0.7)); } faint(ctx, goldD, 0.35, 0.8);
    // ---- wings: crimson flight feathers tipped with gold, a band of jade, a gold leading edge
    for (const s of [-1, 1]) plumeWing(ctx, s, FWING, f, sw, crimson, jade, gold, roseD, gold);
    // ---- the body: rose-crimson, the breast scaled in gold
    ell(ctx, -0.6, 0, 6, 3.8, rose);
    ctx.beginPath(); for (const x of [-3.4, -1.4, 0.6, 2.4]) for (const y of [-1.6, 0, 1.6]) { const xx = x + (y === 0 ? 1 : 0); if (xx > 3.4) continue; ctx.moveTo(xx - 0.9, y - 0.75); ctx.quadraticCurveTo(xx + 0.5, y, xx - 0.9, y + 0.75); } faint(ctx, gold, 0.4, 0.75);
    // ---- the neck: long and proud, drawn back in an S before it strikes; a collar of jade
    const hx = down ? 8 : 9.4 + peck * 3 - wind * 3, hy = down ? 4.6 : -wind * 0.6, ncx = down ? 9 : 7.6 - wind * 0.8, ncy = down ? 1 : wind * 3;
    tube(ctx, 3.6, 0, ncx, ncy, hx - 0.8, hy, 2.3, rose);
    ctx.beginPath(); for (const m of [0.3, 0.55, 0.8]) { const x = qx(3.6, ncx, hx - 0.8, m), y = qx(0, ncy, hy, m); ctx.moveTo(x - 0.5, y - 0.7); ctx.quadraticCurveTo(x + 0.4, y, x - 0.5, y + 0.7); } ink(ctx, gold, 0.4);
    ctx.beginPath(); ctx.arc(3.5, 0, 2.6, -1.1, 1.1); inked(ctx, jade, 0.9);
    // ---- the head: gold, a crimson mask, a cape of barred gold at its nape, a crest of three plumes
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 1 : S.look * 0.5 - wind * 0.25); ctx.scale(1.18, 1.18);
    const lift = 1 + grace * 0.3 + wind * 0.2;
    ctx.beginPath(); for (let i = -2; i <= 2; i++) leaf(ctx, -0.6, i * 0.5, -4 - abs(i) * 0.2, i * 1.5, 0.95, 0); FS(ctx, gold);
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { ctx.moveTo(-2.6 - abs(i) * 0.15, i * 1); ctx.lineTo(-3.6 - abs(i) * 0.2, i * 1.35); } ink(ctx, roseD, 0.45);
    for (let i = -1; i <= 1; i++) {
      const a = PI + i * 0.42 * lift, len = (i ? 5.4 : 6.6) * lift, ex = cos(a) * len - 0.4, ey = sin(a) * len + (down ? 0 : sin(t * 3 + i + id) * 0.25);
      ctx.beginPath(); leaf(ctx, -0.4, i * 0.3, ex, ey, 1.05, i * 0.3); FS(ctx, gold);
      ctx.beginPath(); ctx.ellipse(ex + 0.2, ey, 1, 0.72, a, 0, TAU); FS(ctx, crimson); ctx.fillStyle = jade; ctx.beginPath(); ctx.arc(ex + 0.2, ey, 0.34, 0, TAU); ctx.fill();
    }
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(2.2, s * 1.05, 0.55, 0.9, s * 0.3, 0, TAU); FS(ctx, T(k.wattle)); }
    const open = Math.max(peck * 0.8, cast * 0.5);
    for (const s of [-1, 1]) poly(ctx, [1.2, s * 0.25, 2, s * (1.05 + open * 0.3), 4.6, s * (0.25 + open * 0.9), 4.2, s * open * 0.4], beakC);
    ell(ctx, 0, 0, 2.3, 2, gold);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0.95, s * 0.95, 0.85, 0.55, s * 0.3, 0, TAU); ctx.fillStyle = crimson; ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(-0.6, 0, 0.9, 0.55, 0, 0, TAU); wash(ctx, jade, 0.9);
    if (!down) eyes(ctx, 1, 0.95, 0.34, T(k.eye), pulse); else shut(ctx, 1, 0.95, 0.4);
    RS(ctx);
    if (down) return;
    // ---- the strike: a cry of light from its open beak
    if (peck > 0.25) { const a = (peck - 0.25) * 1.3, x = hx + 5.4; glow(ctx, x, hy, 2.6 + peck * 1.6, shine, a * 0.7); rings(ctx, x - 2, hy, 2.4, 6, peck, white, 0.9, 0.85); }
    if (wind > 0.1) glow(ctx, hx + 4.6, hy, 1.5 + wind * 1.2, shine, 0.45 * wind);
    // ---- the grace feather, rising before it in a glow of its own
    if (grace > 0.05) {
      const fx = hx + 3 + grace * 2, fy = hy - 2 - grace * 2.4, a = -0.9 + sin(t * 2) * 0.15;
      glow(ctx, fx, fy, 3 + grace * 2, shine, 0.45 * grace);
      ctx.beginPath(); leaf(ctx, fx - cos(a) * 2.6, fy - sin(a) * 2.6, fx + cos(a) * 2.6, fy + sin(a) * 2.6, 1.15, 0.3); wash(ctx, cream, grace); faint(ctx, gold, 0.4, grace);
      ctx.beginPath(); ctx.moveTo(fx - cos(a) * 3.2, fy - sin(a) * 3.2); ctx.lineTo(fx + cos(a) * 2.3, fy + sin(a) * 2.3); faint(ctx, goldD, 0.35, grace);
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    bumblebee: { custom: 'bumblebee', fit: 0.92, cloth: '#f2b82a', trim: '#ffd860', black: '#2a2220', tail: '#f4ead8', eye: '#2e2440', wing: '#eef6ff', vein: '#9aaabe', leg: '#2a2220', pollen: '#f08a1e', honey: '#f0a018', honeyL: '#ffe07a', glow: '#ffd860' },
    nymph: { custom: 'nymph', fit: 1.06, ghostly: 0.9, cloth: '#3aa8b0', trim: '#e8fffb', deep: '#1e6e80', skin: '#f6e2d0', body: '#ecccb4', hair: '#2e6cb8', hairD: '#2a5fa6', hairL: '#a8d0ff', shell: '#f6dccf', shellD: '#c88a80', pool: '#8ae8ee', glow: '#a8fff0', eye: '#1fb6d8', lily: '#fbf6ff', lilyH: '#ffd860' },
    spiritbear: { custom: 'spiritbear', fit: 0.78, cloth: '#e4eef8', trim: '#6ab8ff', glow: '#b8deff', claw: '#4a5468', nose: '#3a4458', muzzle: '#d2dce8', ear: '#b4c2d6', pad: '#5a6a84', eye: '#8ad4ff', eyeD: '#1e2c44', lid: '#8a9ab0' },
    hummingbird: { custom: 'hummingbird', fit: 0.95, cloth: '#2ec890', trim: '#ffd25a', ruby: '#e8204a', rubyL: '#ff8aa8', sheen: '#5ae8ff', violet: '#8a5aff', bronze: '#3a6a4a', beak: '#262028', wing: '#7a8aa4', blur: '#dce6f2', vein: '#3e4c62', trail: '#7affd0', glow: '#bfffe6', eye: '#1a1418' },
    pegasus: { custom: 'pegasus', fit: 0.68, cloth: '#f4f4fc', trim: '#f2cc66', mane: '#fffaf0', maneL: '#eef0fa', maneD: '#b4bad6', wing: '#fbfbff', wingD: '#a8b2d0', covert: '#e6eafa', hoof: '#e8c05a', muzzle: '#e0dcea', glow: '#fff2c4', holy: '#ffe39a', petal: '#ffd0e4', earIn: '#e6d2dc', eyeD: '#2a3048' },
    fenghuang: { custom: 'fenghuang', fit: 0.62, cloth: '#dc3a5a', trim: '#ffd060', crimson: '#c8202e', roseL: '#ff8aa0', jade: '#22b08a', jadeL: '#8af0c8', goldD: '#c8861a', cream: '#fff4dc', beak: '#f0c050', wattle: '#e02a3a', glow: '#ffd8a0', song: '#ffe6f0', petal: '#ffb0c8', eye: '#fff2b0' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) (function () {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    // the live context and the brushes: fetched as each token is baked, never at load
    let X = null, path, poly, circ, oval, rr, line, glow, star, lin, rad, at, clip, bez, ribbon, trace;
    function use() {
      const L = G.ItemArt.lib, S = G.SumArt.lib;
      path = L.path; poly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; line = L.line; glow = L.glow; star = L.star;
      lin = S.lin; rad = S.rad; at = S.at; clip = S.clip; bez = S.bez; ribbon = S.ribbon; trace = S.trace;
      X = L.ctx();
    }
    function def(kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; }
    const GOLD = function (x0, y0, x1, y1) { return lin(x0, y0, x1, y1, ['#fff2b4', '#f0bc44', '#a8700e', '#6a4206']); };
    function hex(x, y, r) { return function () { for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (i) X.lineTo(px, py); else X.moveTo(px, py); } X.closePath(); }; }
    function bead(x, y, r, a, fill) {                                   // a drop, round below, drawn to a point toward a
      const L = r * 1.9, c = Math.cos(a), s = Math.sin(a);
      path(function () { X.arc(x, y, r, a + 1.15, a - 1.15 + TAU); X.quadraticCurveTo(x + Math.cos(a - 0.5) * r * 1.3, y + Math.sin(a - 0.5) * r * 1.3, x + c * L, y + s * L); X.quadraticCurveTo(x + Math.cos(a + 0.5) * r * 1.3, y + Math.sin(a + 0.5) * r * 1.3, x + Math.cos(a + 1.15) * r, y + Math.sin(a + 1.15) * r); X.closePath(); }, fill, INK, 1.3);
      circ(x - r * 0.35, y - r * 0.1, r * 0.3, 'rgba(255,255,255,0.85)', null);
    }

    // the Bumblebee's comb: a broken piece of honeycomb, its cells brimming, a drop of honey running off it
    def('c_bumblebee', function () {
      glow(32, 33, 26, 'rgba(255,196,60,0.45)');
      const R = 6.6, W = R * Math.sqrt(3);
      const cells = [[0, 0, 1], [1, 0, 2], [-1, 0, 1], [0.5, -1, 0], [-0.5, -1, 1], [0.5, 1, 1], [-0.5, 1, 1], [1.5, -1, 2]];   // column (in widths), row, and what it holds
      at(30, 30, 0.08, function () {
        cells.forEach(function (c) { path(hex(c[0] * W, c[1] * R * 1.5, R + 0.5), null, INK, 3.6); });
        cells.forEach(function (c) { const x = c[0] * W, y = c[1] * R * 1.5; path(hex(x, y, R + 0.5), lin(x - R, y - R, x + R, y + R, ['#f6d27a', '#d89a2a', '#9a5e14']), null); });
        cells.forEach(function (c) {
          const x = c[0] * W, y = c[1] * R * 1.5, r = R - 1.4;
          if (c[2] === 2) { path(hex(x, y, r), rad(x - 1.5, y - 1.5, r * 1.3, ['#fff6d0', '#f4dc8e', '#d0a448']), 'rgba(120,70,10,0.6)', 0.8); line([x - 2.6, y - 0.6, x - 0.4, y - 2], 'rgba(255,255,240,0.7)', 0.9); }
          else if (c[2] === 0) path(hex(x, y, r), rad(x + 1, y + 1, r * 1.2, ['#7a420e', '#3a1e06']), 'rgba(60,30,6,0.8)', 0.8);
          else { path(hex(x, y, r), rad(x - 1, y - 1.5, r * 1.4, ['#ffe9a0', '#f8b830', '#c86a0a']), 'rgba(110,50,4,0.7)', 0.8); oval(x - 1.4, y - 1.7, 1.9, 1, 'rgba(255,255,240,0.85)', null, 0, -0.5); }
        });
      });
      // honey welling over its lower edge and running down in a drop
      path(function () { X.moveTo(28, 44.5); X.quadraticCurveTo(29, 47, 28.6, 50.5); X.quadraticCurveTo(29.6, 52.4, 30.8, 50.6); X.quadraticCurveTo(30.6, 47, 33, 44.2); X.closePath(); }, lin(28, 44, 32, 52, ['#ffd860', '#f0a018', '#b86a08']), INK, 1.3);
      bead(29.7, 55.2, 3, -PI / 2, rad(29, 54.4, 3.4, ['#fff0b0', '#f8b020', '#b86006'], 28.6, 54));
      star(51, 15, 2.4, '#fff4c0'); star(12, 46, 1.9, '#fff4c0'); circ(50, 50, 1.1, '#ffd860', null);
    });

    // the Spring Nymph's shell: a scallop full of spring water, a drop falling into it
    def('c_nymph', function () {
      glow(32, 34, 26, 'rgba(110,230,210,0.45)');
      at(32, 31, -0.08, function () {
        const n = 9, R = 23, hy = 16, A0 = -PI + 0.38, A1 = -0.38;
        poly([-8.5, 17.5, -3.5, 11, 3.5, 11, 8.5, 17.5, 4.5, 20.5, -4.5, 20.5], lin(0, 11, 0, 20, ['#ffe8dc', '#c88a80']), INK, 1.6);      // the ears by its hinge
        const fan = function () {
          X.moveTo(0, hy);
          for (let i = 0; i <= n; i++) {
            const a = A0 + i * (A1 - A0) / n, px = Math.cos(a) * R, py = hy + Math.sin(a) * R;
            if (i === 0) X.lineTo(px, py); else { const m = a - (A1 - A0) / n / 2; X.quadraticCurveTo(Math.cos(m) * R * 1.1, hy + Math.sin(m) * R * 1.1, px, py); }
          }
          X.closePath();
        };
        path(fan, lin(-18, -6, 18, 16, ['#fff6ee', '#f6c8b8', '#d8908a', '#a85a5e']), null);
        clip(fan, function () {
          for (let i = 1; i < n; i++) { const a = A0 + i * (A1 - A0) / n; line([0, hy, Math.cos(a) * R * 1.1, hy + Math.sin(a) * R * 1.1], 'rgba(150,70,70,0.45)', 1.5); line([1.2, hy, Math.cos(a + 0.05) * R * 1.1, hy + Math.sin(a + 0.05) * R * 1.1], 'rgba(255,255,255,0.45)', 0.8); }
        });
        path(fan, null, INK, 2.2);
        // the water it holds, brimming
        const pool = function () { X.ellipse(0, 3.2, 12.4, 5, 0, 0, TAU); };
        path(pool, lin(0, -2, 0, 8, ['#e4fffa', '#6ad8d8', '#2a8aa8']), INK, 1.6);
        clip(pool, function () {
          [2.8, 5.6, 8.4].forEach(function (r, i) { path(function () { X.ellipse(1, 2.8, r, r * 0.4, 0, 0, TAU); }, null, 'rgba(255,255,255,' + (0.7 - i * 0.18) + ')', 1); });
          path(function () { X.ellipse(-5.5, 0.6, 4, 1.2, -0.1, 0, TAU); }, 'rgba(255,255,255,0.45)', null);
        });
        bead(1, -15, 2.4, -PI / 2, rad(0.4, -15.5, 3, ['#ffffff', '#9af0f0', '#3aa8c0'], 0, -16));
        circ(-7.4, -1.4, 1, '#e8fffb', INK, 0.8); circ(8.6, -2, 0.8, '#e8fffb', INK, 0.7);
      }, 1.08);
      star(53, 12, 2.4, '#e8fffb'); star(11, 17, 1.8, '#e8fffb'); circ(52, 53, 1.1, '#bff8f0', null);
    });

    // the Spirit Bear's talisman: a disc of snow-white stone, a bear's paw cut into it and filled with blue light
    def('c_spiritbear', function () {
      glow(32, 35, 26, 'rgba(140,200,255,0.45)');
      path(function () { X.moveTo(24.5, 4); X.quadraticCurveTo(26, 13, 30.4, 15.5); X.moveTo(39.5, 4); X.quadraticCurveTo(38, 13, 33.6, 15.5); }, null, INK, 3.6);
      path(function () { X.moveTo(24.5, 4); X.quadraticCurveTo(26, 13, 30.4, 15.5); X.moveTo(39.5, 4); X.quadraticCurveTo(38, 13, 33.6, 15.5); }, null, '#8a6040', 1.8);
      at(32, 36, 0.06, function () {
        circ(0, -19.6, 3.4, null, INK, 3.6); circ(0, -19.6, 3.4, null, '#c8d4e4', 1.8);      // the ring it hangs by
        circ(0, 0, 19, rad(-6, -8, 26, ['#ffffff', '#e2ecf8', '#aabcd4', '#6a7e98']), INK, 2.2);
        circ(0, 0, 15.6, null, 'rgba(100,130,170,0.6)', 1.1);
        for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3, c = Math.cos(a), s = Math.sin(a), r0 = 16.4, r1 = 18; line([c * r0, s * r0, c * r1, s * r1], 'rgba(60,130,230,0.85)', 1); if (i % 2) line([c * 17.2 - s * 0.9, s * 17.2 + c * 0.9, c * 17.2 + s * 0.9, s * 17.2 - c * 0.9], 'rgba(60,130,230,0.85)', 0.9); }
        // the paw: a broad pad and five toes, cut deep and full of light
        glow(0, 1, 15, 'rgba(120,190,255,0.55)');
        const blue = function (x, y, r) { return rad(x, y, r, ['#f4fbff', '#8acaff', '#2a6ad8']); };
        path(function () { X.moveTo(-8.6, 4.4); X.bezierCurveTo(-9.6, 12.4, 9.6, 12.4, 8.6, 4.4); X.bezierCurveTo(7.4, -0.8, -7.4, -0.8, -8.6, 4.4); X.closePath(); }, blue(0, 5, 10), '#163470', 1.6);
        [[-9.6, -3.4, -0.75], [-5, -8.2, -0.35], [0, -9.8, 0], [5, -8.2, 0.35], [9.6, -3.4, 0.75]].forEach(function (p) {
          oval(p[0], p[1], 2.3, 2.9, blue(p[0], p[1], 3), '#163470', 1.3, p[2]);
          const c = Math.sin(p[2]), s = -Math.cos(p[2]);
          line([p[0] + c * 3, p[1] + s * 3, p[0] + c * 4.6, p[1] + s * 4.6], '#2a6ad8', 1.3);
        });
        path(function () { X.arc(0, 0, 17.6, 1.05 * PI, 1.45 * PI); }, null, 'rgba(255,255,255,0.7)', 1.4);
      });
      star(52, 14, 2.4, '#e8f4ff'); star(11, 50, 1.9, '#e8f4ff'); circ(54, 50, 1, '#bfe0ff', null);
    });

    // the Jewel Hummingbird's watch: a little gold pocket watch, its hand racing, a ruby in its crown, an emerald feather in its chain
    def('c_hummingbird', function () {
      glow(32, 34, 26, 'rgba(90,240,190,0.42)');
      // the chain, looping off to the right
      const ch = bez([33, 12], [44, 4], [56, 12], [53, 26]);
      for (let i = 0; i <= 9; i++) { const p = ch(i / 9); circ(p[0], p[1], 1.5, null, INK, 2.2); circ(p[0], p[1], 1.5, null, '#f0c860', 1); }
      // the feather caught in it
      at(52, 30, 0.35, function () {
        const vane = function () { X.moveTo(0, -11); X.bezierCurveTo(5, -7, 4.6, 5, 0.6, 10); X.lineTo(-0.6, 10); X.bezierCurveTo(-4.6, 5, -5, -7, 0, -11); X.closePath(); };
        path(vane, lin(-4, -10, 4, 10, ['#9affd8', '#2ec890', '#1a7a8a', '#5a3ad0']), INK, 1.5);
        clip(vane, function () { for (let i = 0; i < 7; i++) { const y = -7 + i * 2.6; line([0, y + 1.6, -5, y - 1], 'rgba(255,255,255,0.35)', 0.7); line([0, y + 1.6, 5, y - 1], 'rgba(0,40,40,0.3)', 0.7); } });
        line([0, -10, 0, 13], INK, 1.8); line([0, -10, 0, 13], '#f0f4e0', 0.8);
      });
      at(28, 37, -0.12, function () {
        circ(0, -21.5, 3.6, null, INK, 3.6); circ(0, -21.5, 3.6, null, '#f0c860', 1.8);     // the bow
        rr(-2.8, -19.2, 5.6, 4.8, 1.3, GOLD(-3, -19, 3, -14), INK, 1.4);                 // the crown
        circ(0, -15.6, 2, rad(-0.6, -16.2, 2.4, ['#ffb0c0', '#e8204a', '#6a0a1e']), INK, 1);
        circ(0, 0, 16.5, GOLD(-14, -14, 14, 14), INK, 2.2);
        circ(0, 0, 13.4, rad(-3, -4, 16, ['#fffdf2', '#f4ead0', '#cfc0a0']), INK, 1.4);
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12, c = Math.cos(a), s = Math.sin(a), r0 = i % 3 ? 10.8 : 9.6; line([c * r0, s * r0, c * 12.2, s * 12.2], '#3a2a1a', i % 3 ? 0.9 : 1.6); }
        // the hands: the hour hand, and the minute hand racing, a blur of light behind it
        path(function () { X.moveTo(0, 0); X.arc(0, 0, 11, -0.4 * PI, 0.15 * PI); X.closePath(); }, 'rgba(90,240,190,0.35)', null);
        line([0, 0, -4.6, -5.6], '#2a1e14', 2.2);
        line([0, 0, Math.cos(0.15 * PI) * 10.4, Math.sin(0.15 * PI) * 10.4], '#c8102e', 1.6);
        circ(0, 0, 1.7, '#f0c860', INK, 1);
        path(function () { X.arc(0, 0, 11.6, 1.05 * PI, 1.4 * PI); }, null, 'rgba(255,255,255,0.8)', 1.4);
      });
      star(12, 14, 2.2, '#e8fff4'); star(13, 52, 1.8, '#ffd0dc'); circ(44, 56, 1, '#9affd8', null);
    });

    // the Pegasus's shoe: a horseshoe of gold, a white wing spread from either heel
    def('c_pegasus', function () {
      glow(32, 34, 27, 'rgba(255,240,190,0.55)');
      at(32, 36, 0, function () {
        // the wings
        [-1, 1].forEach(function (s) {
          at(s * 9.5, -1, 0, function () {
            X.scale(s, 1);
            const wing = function () { X.moveTo(0, 4); X.bezierCurveTo(4, -6, 12, -14, 22, -19); X.bezierCurveTo(20, -14, 20, -12, 18.5, -9.5); X.quadraticCurveTo(19.5, -7.5, 17, -5); X.quadraticCurveTo(17.5, -2.5, 14.5, -0.5); X.quadraticCurveTo(14, 2, 10.5, 3); X.quadraticCurveTo(8, 6.5, 3, 7.5); X.closePath(); };
            path(wing, lin(0, 6, 18, -16, ['#c8d0e4', '#f4f6fc', '#ffffff']), null);
            clip(wing, function () { [[3, 5, 18.5, -9.5], [3, 5, 17, -5], [2, 6, 14.5, -0.5], [1, 6.5, 10.5, 3]].forEach(function (v) { line(v, 'rgba(110,120,160,0.55)', 1); }); path(function () { X.moveTo(1, 3); X.bezierCurveTo(5, -6, 12, -13, 21, -18); }, null, 'rgba(240,200,110,0.8)', 1.4); });
            path(wing, null, INK, 1.8);
          });
        });
        // the shoe: a U of gold, open to the sky, its nail holes in a groove
        const U = ribbon(function (q) { const a = -0.12 * PI + q * 1.24 * PI; return [Math.cos(a) * 11.5, 1 + Math.sin(a) * 12.5]; }, function (q) { return 7.6 - Math.abs(q - 0.5) * 2.4; }, 30);
        path(U.shape, GOLD(-12, -6, 12, 14), INK, 2.2);
        trace(U.C.slice(3, 28), 'rgba(110,60,6,0.55)', 1.2);
        [4, 8, 12, 18, 22, 26].forEach(function (i) { const p = U.C[i]; oval(p[0], p[1], 1, 0.8, '#3a2206', null); });
        trace(U.A.slice(2, 29), 'rgba(255,250,210,0.75)', 1.1);
      });
      star(32, 9, 2.6, '#fff8d8'); star(11, 50, 1.9, '#fff8d8'); circ(53, 51, 1.1, '#ffe8a0', null);
    });

    // the Fenghuang's jade: a disc of jade with its heart open, a plume of crimson and gold through it, a red silk tassel
    def('c_fenghuang', function () {
      glow(32, 32, 27, 'rgba(255,140,120,0.45)');
      // the plume behind, sweeping up and over, its eye at the tip
      const P = bez([16, 52], [12, 30], [26, 8], [50, 9]);
      const fv = ribbon(P, function (q) { return q < 0.2 ? 1.6 + q * 10 : 3.6 + Math.sin((q - 0.2) / 0.8 * PI * 0.9) * 4.8; }, 32);
      path(fv.shape, lin(16, 52, 50, 9, ['#22b08a', '#8adf9a', '#ffd060', '#f07a3a', '#c8202e']), INK, 1.6);
      clip(fv.shape, function () { for (let i = 4; i < 31; i += 2) { const p = fv.C[i], a = fv.A[i + 1], z = fv.Z[i + 1]; line([p[0], p[1], a[0], a[1]], 'rgba(255,255,255,0.35)', 0.7); line([p[0], p[1], z[0], z[1]], 'rgba(90,10,20,0.3)', 0.7); } });
      trace(fv.C, 'rgba(255,248,220,0.9)', 0.9);
      oval(48.5, 9.5, 4.4, 3.4, rad(48, 9, 4.6, ['#fff6c8', '#ffd060', '#c8861a']), INK, 1.4, -0.1);
      oval(48.8, 9.6, 2.6, 2, '#c8202e', null, 0, -0.1); oval(49, 9.6, 1.2, 0.95, '#22b08a', null, 0, -0.1);
      // the disc
      at(30, 31, 0, function () {
        const bi = function () { X.arc(0, 0, 14.5, 0, TAU); X.moveTo(5.4, 0); X.arc(0, 0, 5.4, 0, TAU, true); };
        path(bi, rad(-5, -6, 20, ['#c8ffe4', '#5ad8a8', '#1e9a74', '#0c5a44']), null);
        X.save(); X.beginPath(); bi(); X.clip('evenodd');
        for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4, x = Math.cos(a) * 10, y = Math.sin(a) * 10; path(function () { X.arc(x, y, 2.6, a + 0.5, a + 0.5 + 1.7 * PI); }, null, 'rgba(10,70,50,0.6)', 1.1); path(function () { X.arc(x, y, 1.2, a + 2, a + 2 + 1.5 * PI); }, null, 'rgba(10,70,50,0.6)', 0.9); }
        path(function () { X.arc(-1, -1, 12.6, 1.05 * PI, 1.5 * PI); }, null, 'rgba(255,255,255,0.65)', 1.6);
        X.restore();
        path(bi, null, INK, 2);
        // the red cord through its heart, knotted beneath, and the tassel
        line([0, -5.2, 0, -16], INK, 3.2); line([0, -5.2, 0, -16], '#d8283a', 1.6);
        line([0, 5.2, 0, 17.5], INK, 3.2); line([0, 5.2, 0, 17.5], '#d8283a', 1.6);
      });
      path(function () { X.moveTo(26.6, 47.5); X.lineTo(33.4, 47.5); X.lineTo(34.8, 60); X.lineTo(25.2, 60); X.closePath(); }, lin(26, 48, 34, 60, ['#ff6a5a', '#d8283a', '#8a0a1a']), INK, 1.4);
      [27.4, 29, 30.6, 32.2].forEach(function (x) { line([x + 0.4, 50, x - 0.2 + (x - 30) * 0.12, 59.4], 'rgba(90,0,10,0.5)', 0.7); });
      rr(26.2, 46, 7.6, 3.2, 1.2, GOLD(26, 46, 34, 49), INK, 1.1);
      star(52, 26, 2.2, '#fff0d8'); star(12, 14, 2, '#fff0d8'); circ(50, 52, 1.1, '#ffd060', null);
    });

    Object.assign(TOKENS, {
      bumblebee: { k: 'c_bumblebee' }, nymph: { k: 'c_nymph' }, spiritbear: { k: 'c_spiritbear' },
      hummingbird: { k: 'c_hummingbird' }, pegasus: { k: 'c_pegasus' }, fenghuang: { k: 'c_fenghuang' },
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
