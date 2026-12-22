// NO ROAD BACK - the fourth calling, the marksmen: the echo bat, the pistol shrimp, the dragonfly, the black swan, the
// cyclops and the star centaur, their figures on the field (same space as js/figures.js: body radius 10, facing +x, +y on
// the right) and then their calling tokens (as js/sumart3.js draws them, on the 64-unit tile): a tuning fork whose tines
// are a bat's great ears, the shrimp's cocked claw and the bubble it fired, a pair of shed wings in a copper clasp, a black
// feather honed to a blade, a stone with one great eye cut in it, and an arrow tipped with a star.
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
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * Math.min(1, a)); glow(ctx, x, s * y, r, col, 1); } }
  function shut(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x - r, -y); ctx.lineTo(x + r, -y); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke(); }
  function puff(ctx, x, y, rx, ry, n, d, fill) {                     // a scalloped edge: fur, a ruff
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
  function star4(ctx, x, y, r) { const q = r * 0.3; ctx.moveTo(x + r, y); ctx.lineTo(x + q, y + q); ctx.lineTo(x, y + r); ctx.lineTo(x - q, y + q); ctx.lineTo(x - r, y); ctx.lineTo(x - q, y - q); ctx.lineTo(x, y - r); ctx.lineTo(x + q, y - q); ctx.closePath(); }
  function rings(ctx, x, y, r0, span, k, col, w, half) {              // three rings of a cry, spreading as it fades
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, -half, half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  // round dots from a list of x, y, r: one path, one fill (dx: shifted along x)
  function dots(ctx, a, col, dx) {
    const o = dx || 0; ctx.beginPath();
    for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + o + a[i + 2], a[i + 1]); ctx.arc(a[i] + o, a[i + 1], a[i + 2], 0, TAU); }
    ctx.fillStyle = col; ctx.fill();
  }
  // a closed, rounded outline through a ring of points; and the same from one half (front to back along the left side), mirrored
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
  function bands(ctx, q, from, to, col, lw, wk) {                    // lines across a spine's body, one at each point
    ctx.beginPath();
    for (let i = from; i <= to; i++) { dirAt(q, i); const w = q.w[i] * (wk || 0.9); ctx.moveTo(q.x[i] - FY * w, q.y[i] + FX * w); ctx.lineTo(q.x[i] + FY * w, q.y[i] - FX * w); }
    ink(ctx, col, lw);
  }
  // a broad feathered wing in three bands, its flight feathers parted at the tips (as js/sumfig5.js draws them)
  let WTX = 0, WTY = 0, WWX = 0, WWY = 0;                              // where the last wing's tip and wrist fell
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
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u && S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }

  // ================= the echo bat =================
  // a leathery wing from the shoulder (s: -1 left, 1 right): the arm out to the wrist, three long fingers fanned from it,
  // the skin scalloped between their tips and back to the ankle; fold (0..1) gathers it in
  function batWing(ctx, s, L, sw, fold, memb, bone, lite, claw) {
    const wx = 3.2 - sw * 0.5 - fold * 2.4, wy = s * L * (0.42 - fold * 0.08);
    const ax = 1 - sw * 1.1 - fold * 3.6, ay = s * L * (1 - fold * 0.42);
    const bx = -3.6 - sw * 1 - fold * 2.2, by = s * L * (0.8 - fold * 0.3);
    const cx = -6.4 - sw * 0.6 - fold * 0.8, cy = s * L * (0.5 - fold * 0.16);
    const kx = -5.4, ky = s * 2.6, k1 = 0.34;
    ctx.beginPath(); ctx.moveTo(1.2, s * 1.5);
    ctx.quadraticCurveTo(2.8 - sw * 0.2, s * L * 0.2, wx, wy);
    ctx.lineTo(ax, ay);
    let px = ax, py = ay;
    for (let i = 0; i < 3; i++) {
      const qx = i === 0 ? bx : i === 1 ? cx : kx, qy = i === 0 ? by : i === 1 ? cy : ky, mx = (px + qx) / 2, my = (py + qy) / 2;
      ctx.quadraticCurveTo(mx + (wx - mx) * k1, my + (wy - my) * k1, qx, qy); px = qx; py = qy;
    }
    ctx.lineTo(-3.4, s * 1.4); ctx.closePath(); FS(ctx, memb);
    // the light through the thin skin between the long fingers
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(lerp(wx, ax, 0.82), lerp(wy, ay, 0.82)); ctx.lineTo(lerp(wx, bx, 0.78), lerp(wy, by, 0.78)); ctx.closePath(); wash(ctx, lite, 0.22);
    // the fingers, the arm, the thumb's hook at the wrist
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(ax, ay); ctx.moveTo(wx, wy); ctx.lineTo(bx, by); ctx.moveTo(wx, wy); ctx.lineTo(cx, cy); inked(ctx, bone, 0.42);
    limb(ctx, 1.4, s * 1.7, wx, wy, 1.05, lite);
    ctx.beginPath(); ctx.moveTo(wx + 0.3, wy); ctx.quadraticCurveTo(wx + 1.2, wy - s * 0.1, wx + 1.2, wy + s * 0.5); ink(ctx, claw, 0.4);
  }
  CUSTOM.echobat = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, cry = jab(atk, 0.2), wind = S.wind, cast = down ? 0 : S.cast, ping = smooth(Math.min(1, cast * 1.6));
    const fur = P.cloth, furD = P.clothD, furL = P.clothL, memb = T(k.memb), bone = T(k.bone), earC = T(k.ear), earD = T(k.earD), nose = T(k.nose), ring = T(k.ring), claw = T(k.claw);
    const going = S.walk !== 0 || S.bounce !== 0;
    const fl = down ? 0 : sin(t * (going ? 11 : 8.4) + id * 1.3);
    const L = 13.4 * (0.86 + 0.14 * fl + ping * 0.08 - wind * 0.08), sw = (1 - fl) * 1.2 + wind * 2.4 - cry * 1.6 - ping * 1.8;
    const open = down ? 0 : Math.max(cry, wind * 0.55, ping);
    const hx = 3.6 + cry * 0.7 - wind * 0.8;
    ctx.translate(cry * 1.3 - wind * 0.9, 0);
    // ---- the skin between the legs, out to the tail's tip; the hind feet hooked at its corners
    const tw = down ? 0.9 : sin(t * 2.6 + id) * 0.5;
    ctx.beginPath(); ctx.moveTo(-3.4, -1.5); ctx.lineTo(-5.6, -2.8);
    ctx.quadraticCurveTo(-6.6, -1 + tw * 0.4, -9.2, tw); ctx.quadraticCurveTo(-6.6, 1 + tw * 0.4, -5.6, 2.8); ctx.lineTo(-3.4, 1.5); ctx.closePath(); FS(ctx, memb);
    ctx.beginPath(); ctx.moveTo(-4.2, 0); ctx.quadraticCurveTo(-6.6, tw * 0.5, -9, tw); ink(ctx, bone, 0.4);
    for (const s of [-1, 1]) {
      limb(ctx, -3.4, s * 1.5, -5.6, s * 2.8, 0.75, furD);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-5.7, s * 2.8 + i * 0.3); ctx.quadraticCurveTo(-6.3, s * 2.9 + i * 0.38, -6.4, s * 2.6 + i * 0.38); } ink(ctx, bone, 0.26);
    }
    // ---- the wings: beating fast, flung wide to cry out, one crumpled when it falls
    for (const s of [-1, 1]) batWing(ctx, s, down ? 12.4 : L, down ? (s < 0 ? 1.4 : -0.6) : sw, down ? (s < 0 ? 0.7 : 0.25) : 0, memb, bone, furL, claw);
    // ---- the body: a small furred barrel, a pale ruff at the shoulders
    ell(ctx, -1, 0, 4.4, 3.1, fur);
    ctx.beginPath(); ctx.ellipse(-1.8, 0, 2.6, 1.5, 0, 0, TAU); wash(ctx, furD, 0.55);
    ctx.beginPath(); for (const x of [-4, -2.6, -1.2, 0.2]) for (const s of [-1, 1]) { ctx.moveTo(x + 0.6, s * 1.9); ctx.lineTo(x - 0.5, s * 2.5); } ink(ctx, furL, 0.4);
    puff(ctx, 1.4, 0, 1.5, 2.4, 9, 0.16, fur);
    ctx.beginPath(); ctx.ellipse(1.6, 0, 0.9, 1.7, 0, 0, TAU); wash(ctx, furL, 0.35);
    // ---- the head: ears far too big for it, pricked forward to listen, flung wide to cry out
    SV(ctx); ctx.translate(hx, 0); RT(ctx, down ? 0.5 : S.look * 0.6);
    const spread = down ? -1.2 : ping * 1.8 + cry * 0.7 - wind * 0.5, perk = down ? -1.8 : wind * 1.5 - ping * 0.7;
    for (const s of [-1, 1]) {
      const rx = -0.7, ry = s * 0.8, tx = 4.6 + perk, ty = s * (6.6 + spread), dx = tx - rx, dy = ty - ry, dl = Math.sqrt(dx * dx + dy * dy), nx = -dy / dl, ny = dx / dl;
      if (!down && (ping > 0 || wind > 0.3)) glow(ctx, lerp(rx, tx, 0.6), lerp(ry, ty, 0.6), 3.4, ring, 0.3 * Math.max(ping, wind * 0.6));
      ctx.beginPath(); leaf(ctx, rx, ry, tx, ty, 2.7, -s * 0.6); FS(ctx, fur);
      ctx.beginPath(); leaf(ctx, rx + 0.5, ry + s * 0.4, lerp(rx, tx, 0.88), lerp(ry, ty, 0.88), 1.7, -s * 0.5); ctx.fillStyle = earC; ctx.fill();
      ctx.beginPath(); for (const m of [0.3, 0.44, 0.58, 0.72]) { const x = lerp(rx, tx, m), y = lerp(ry, ty, m), w = 1 - m * 0.55; ctx.moveTo(x - nx * w, y - ny * w); ctx.lineTo(x + nx * w, y + ny * w); } ink(ctx, earD, 0.3);
      ctx.beginPath(); leaf(ctx, rx + 0.7, ry + s * 0.5, lerp(rx, tx, 0.32) - 0.2, lerp(ry, ty, 0.32) - s * 0.2, 0.5, 0); ctx.fillStyle = furL; ctx.fill();      // the little flap inside it
    }
    ell(ctx, 0, 0, 2.5, 2.3, fur);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-0.6, i * 0.7); ctx.quadraticCurveTo(-1.6, i * 0.9, -2.3, i * 1.1); } ink(ctx, furD, 0.5);
    ell(ctx, 1.9, 0, 1.35, 1.3, furL);
    if (open > 0.12) {                                                // the mouth wide on the cry: a dark gape, two small fangs
      ctx.beginPath(); ctx.ellipse(3, 0, 0.45 + open * 0.45, 0.4 + open * 0.55, 0, 0, TAU); ctx.fillStyle = T('#2a0c1a'); ctx.fill(); ink(ctx, OUT, 0.35);
      ctx.fillStyle = T('#fff8ee'); ctx.beginPath(); for (const s of [-1, 1]) { const y = s * (0.2 + open * 0.3); ctx.moveTo(2.8, y - 0.2); ctx.lineTo(3.5, y); ctx.lineTo(2.8, y + 0.2); ctx.closePath(); } ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(2.3, -0.55); ctx.quadraticCurveTo(3.1, -0.4, 3.6 - open * 0.4, 0); ctx.quadraticCurveTo(3.1, 0.4, 2.3, 0.55); ctx.closePath(); FS(ctx, nose);      // the leaf of its nose
    ctx.fillStyle = T('#2a1420'); ctx.beginPath(); ctx.arc(2.45, -0.24, 0.14, 0, TAU); ctx.arc(2.45, 0.24, 0.14, 0, TAU); ctx.fill();
    if (!down) eyes(ctx, 1, 1.05, 0.3, T(k.eye), 0.5 + ping); else shut(ctx, 1, 1.05, 0.35);
    RS(ctx);
    if (down) return;
    // ---- it never stops listening: a faint ring sent out ahead now and then
    const mx = hx + 3.6, ph = (t * 0.7 + id * 0.31) % 1;
    if (atk < 0 && cast <= 0 && wind < 0.1 && ph < 0.5) { const q = ph / 0.5; ctx.beginPath(); ctx.arc(mx, 0, 1.5 + q * 7, -0.55, 0.55); faint(ctx, ring, 0.5, (1 - q) * 0.45); }
    // ---- the wind-up: a breath drawn in, rings gathering to its mouth; the cry: rings thrown out ahead
    if (wind > 0.1) for (let j = 0; j < 2; j++) { const q = (t * 2.2 + j * 0.5) % 1; ctx.beginPath(); ctx.arc(mx, 0, 4.4 - q * 3, -0.8, 0.8); faint(ctx, ring, 0.6, wind * q * 0.75); }
    if (atk >= 0) rings(ctx, mx, 0, 1.5, 15, 1 - atk, ring, 1.1, 0.75);
    // ---- the cast: it cries out all round, ring on ring
    if (cast > 0) {
      for (let j = 0; j < 3; j++) { const q = clamp01((1 - cast) * 1.3 - j * 0.2 + 0.05); if (q <= 0) continue; hoop(ctx, mx - 2, 0, 3 + q * 20, ring, 1.1 * (1 - q * 0.5), (1 - q) * 0.85); }
      glow(ctx, mx - 1, 0, 6, ring, ping * 0.35);
    }
  };

  // ================= the pistol shrimp =================
  const PS = spine(8), PSW = [2.15, 2.2, 2.05, 1.85, 1.6, 1.35, 1.1, 0.88];
  const PS_SPOT = [4.8, -1.4, 0.26, 3, 1.6, 0.25, 1.2, -1.1, 0.23, 4, 0.5, 0.21, 1.8, 1, 0.2];
  CUSTOM.pistolshrimp = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, wind = S.wind, cast = down ? 0 : S.cast, boom = smooth(Math.min(1, cast * 1.5));
    const shell = P.cloth, shellD = P.clothD, shellL = P.clothL, pale = T(k.pale), tipC = T(k.tip), bub = T(k.bubble), leg = T(k.leg), hot = T('#ffffff');
    const kick = jab(atk, 0.1);                                       // the claw's kick as it snaps
    let cock;                                                          // the claw's finger: cocked back to aim, slammed shut to fire
    if (down) cock = 1.1;
    else if (atk >= 0) cock = atk < 0.07 ? lerp(1.35, 0, atk / 0.07) : smooth(clamp01((atk - 0.35) / 0.65)) * 0.3;
    else if (cast > 0) cock = (1 - cast) * 0.3;
    else cock = 0.3 + wind * 1.05 + sin(t * 1.7 + id) * 0.04;
    ctx.translate(-kick * 1.3 - boom * 0.9 + wind * 0.4, -0.8);
    // ---- the feelers: two long whips sweeping out ahead, two short forked ones between them
    for (const s of [-1, 1]) {
      const w1 = down ? 1.6 : sin(t * 1.9 + id + s) * 1.1 + GAMP * sin(GSTEP * 0.5 + s) * 0.6, w2 = down ? 0.5 : sin(t * 2.6 + id * 1.7 + s * 2) * 0.6;
      ctx.beginPath(); ctx.moveTo(7, s * 1.1); ctx.bezierCurveTo(11.4, s * (1.4 + w2), 15.4, s * (3.2 + w1 * 0.5), down ? 13.4 : 17.8, s * (8 + w1));
      inked(ctx, shellL, 0.3);
      ctx.beginPath(); ctx.moveTo(7.4, s * 0.5); ctx.quadraticCurveTo(9.8, s * (0.6 + w2 * 0.4), 11.4, s * (1.4 + w2)); ctx.moveTo(9.4, s * (0.7 + w2 * 0.2)); ctx.quadraticCurveTo(10.8, s * (1.6 + w2 * 0.5), 11.2, s * (2.6 + w2));
      inked(ctx, shellL, 0.22);
      ctx.beginPath(); leaf(ctx, 6.6, s * 1.5, 9.4, s * 2.3, 0.6, 0); FS(ctx, shell);      // the plate at the feeler's root
    }
    // ---- three pairs of thin legs, stepping in turns
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const st = down ? 0 : GAMP > 0 ? sin(GSTEP + i * 2.1 + (s > 0 ? PI : 0)) * GAMP : sin(t * 1.2 + i * 2 + id) * 0.08;
      const bx = 2.8 - i * 1.6, kx = bx - 0.2 + st * 0.9, ky = down ? 3 : 3.9, fx = bx - (down ? 0.6 : 1.8) + st * 1.6, fy = down ? 3.8 : 5.2 - abs(st) * 0.3;
      ctx.beginPath(); ctx.moveTo(bx, s * 2); ctx.lineTo(kx, s * ky); ctx.lineTo(fx, s * fy); inked(ctx, leg, 0.42);
    }
    // ---- the small claw, slender, picking at the ground
    const pk = down ? 0 : sin(t * 2.2 + id) * 0.4;
    limb(ctx, 4.6, -2, 6.8, -3.4, 0.9, shell); limb(ctx, 6.8, -3.4, 8.4, -3.1 + pk * 0.3, 0.8, shell);
    SV(ctx); ctx.translate(8.4, -3.1 + pk * 0.3); RT(ctx, 0.08 + pk * 0.1);
    ell(ctx, 0.9, 0, 1.5, 0.75, shell);
    ctx.beginPath(); ctx.moveTo(2.2, -0.35); ctx.quadraticCurveTo(3.3, -0.6, 4, -0.15); ctx.moveTo(2.2, 0.35); ctx.quadraticCurveTo(3.2, 0.5 + abs(pk), 3.8, 0.35 + abs(pk)); inked(ctx, shellL, 0.38);
    RS(ctx);
    // ---- the tail: plated, bent under it, the fan at its end; curled up tight when it falls
    const sway = down ? 0 : sin(t * 1.6 + id) * 0.25 + GAMP * sin(GSTEP * 0.5) * 0.2;
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      if (down) { const a = u * 2.6; PS.x[i] = -0.8 - sin(a) * 3.6; PS.y[i] = (1 - cos(a)) * 3.2; }
      else { PS.x[i] = -0.8 - u * 8.2; PS.y[i] = sway * u * u * 3; }
      PS.w[i] = PSW[i];
    }
    PS.n = 8;
    dirAt(PS, 7);
    SV(ctx); ctx.translate(PS.x[7], PS.y[7]); RT(ctx, Math.atan2(FY, FX));
    for (const s of [-1, 1]) { ctx.beginPath(); leaf(ctx, 0.2, s * 0.3, -3.1, s * 2.7, 1, s * 0.2); FS(ctx, shell); ctx.beginPath(); leaf(ctx, 0.2, s * 0.2, -3.5, s * 1.4, 0.85, 0); FS(ctx, shellL); }
    ctx.beginPath(); leaf(ctx, 0.6, 0, -3.8, 0, 0.9, 0); FS(ctx, shell);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-2.4, s * 2.4); ctx.lineTo(-2.9, s * 2.7); ctx.moveTo(-3, s * 1.2); ctx.lineTo(-3.4, s * 1.4); } ctx.moveTo(-3.2, 0); ctx.lineTo(-3.7, 0); faint(ctx, tipC, 0.6, 0.9);
    RS(ctx);
    ribbon(ctx, PS, shell);
    ribbon(ctx, PS, shellL, true, 0.4);
    bands(ctx, PS, 1, 6, shellD, 0.5, 0.95);
    // ---- the shell over its head: a short spike before the eyes, hoods over them, freckled
    ell(ctx, 2.8, 0, 4.2, 2.7, shell);
    ctx.beginPath(); ctx.ellipse(2.4, -0.3, 3, 1.2, 0, 0, TAU); wash(ctx, pale, 0.4);
    ctx.beginPath(); ctx.moveTo(1.4, -2.3); ctx.quadraticCurveTo(2.4, 0, 1.4, 2.3); ink(ctx, shellD, 0.5);
    dots(ctx, PS_SPOT, shellD);
    poly(ctx, [6.5, -0.6, 8.2, 0, 6.5, 0.6], shellL);
    for (const s of [-1, 1]) ell(ctx, 6.3, s * 1.15, 1.1, 0.9, shell);
    if (!down) { ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(6.95, -1.2, 0.42, 0, TAU); ctx.arc(6.95, 1.2, 0.42, 0, TAU); ctx.fill(); ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(7.05, -1.35, 0.13, 0, TAU); ctx.arc(7.05, 1.05, 0.13, 0, TAU); ctx.fill(); }
    else shut(ctx, 6.8, 1.2, 0.4);
    // ---- the great claw, held out before it: bigger than its head, its finger cocked back like a hammer
    const reach = down ? -1.4 : wind * 0.8 + boom * 1.2 - kick * 0.7, cx0 = 10.8 + reach, cy0 = 3.9 + (down ? 1.8 : 0);
    limb(ctx, 4.6, 2, 6.8, 4.3, 1.6, shell); limb(ctx, 6.8, 4.3, cx0 - 3.6, cy0 + 0.2, 1.5, shell);
    SV(ctx); ctx.translate(cx0, cy0); RT(ctx, down ? 0.6 : -0.06 + sin(t * 1.3 + id) * 0.03);
    SV(ctx); ctx.translate(3.6, 1.9); RT(ctx, -0.25 + cock);
    ctx.beginPath(); ctx.moveTo(-0.6, -1.1); ctx.quadraticCurveTo(2.9, -1.8, 5.3, -1.1); ctx.quadraticCurveTo(6.1, -0.4, 5.2, 0.3); ctx.quadraticCurveTo(2.6, 1.2, -0.4, 1.1); ctx.closePath(); FS(ctx, shellL);
    ctx.beginPath(); ctx.ellipse(4.7, -0.35, 1.05, 0.62, 0, 0, TAU); wash(ctx, tipC, 0.85);
    ctx.beginPath(); ctx.moveTo(1.2, 1.1); ctx.lineTo(1.7, 1.9); ctx.lineTo(2.4, 1); ctx.fillStyle = shellD; ctx.fill();         // the plunger it drives home
    RS(ctx);
    ell(ctx, 0, 0, 4.8, 3.05, shell);
    ctx.beginPath(); ctx.ellipse(-0.5, -0.8, 3.2, 1.2, 0, 0, TAU); wash(ctx, pale, 0.45);
    dots(ctx, [-2.2, 1, 0.32, 0.5, 1.5, 0.28, 2.3, -0.2, 0.25, -3.1, -0.5, 0.24, -0.9, -0.1, 0.2], shellD);
    ctx.beginPath(); ctx.moveTo(3.8, -2.1); ctx.quadraticCurveTo(6.5, -1.7, 7.6, -0.5); ctx.quadraticCurveTo(6.3, 0.4, 4, 0.5); ctx.closePath(); FS(ctx, shell);
    ctx.beginPath(); ctx.ellipse(6.7, -0.75, 0.85, 0.45, 0.3, 0, TAU); wash(ctx, tipC, 0.85);
    RS(ctx);
    if (down) return;
    const mx = cx0 + 8.2, my = cy0 - 0.4;                              // the mouth of the claw
    // ---- a bubble now and then, drifting off it
    for (let i = 0; i < 2; i++) { const ph = (t * 0.5 + i * 0.5 + id * 0.13) % 1; ctx.beginPath(); ctx.arc(mx - 1.5 - ph * 5, my + 1.4 + ph * 2.4, 0.25 + ph * 0.35, 0, TAU); faint(ctx, bub, 0.25, (1 - ph) * 0.8); }
    if (wind > 0.4) glow(ctx, cx0 + 3.6, cy0 + 1.9, 1.8, bub, (wind - 0.4) * 0.6);
    // ---- the snap: a white flash, the bubble it blows, and the crack that runs out from it
    if (atk >= 0 && atk < 0.6) {
      const q = atk / 0.6;
      if (atk < 0.25) { const f = 1 - atk / 0.25; glow(ctx, mx, my, 2 + f * 3, hot, f * 0.9); ctx.beginPath(); star4(ctx, mx, my, 1.4 + f * 2.4); wash(ctx, hot, f); }
      if (q < 0.65) { const br = 0.8 + sin(Math.min(1, q * 1.5) * PI) * 1.8, bx = mx + 1.4 + q * 3; ctx.beginPath(); ctx.arc(bx, my, br, 0, TAU); wash(ctx, bub, 0.35); faint(ctx, hot, 0.4, 0.9); ctx.beginPath(); ctx.arc(bx - br * 0.35, my - br * 0.35, br * 0.3, 0, TAU); wash(ctx, hot, 0.8); }
      for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(mx, my, 2.5 + q * 14 + j * 3, -0.75, 0.75); faint(ctx, bub, 1.1 - j * 0.35, (1 - q) * (0.85 - j * 0.3)); }
    }
    // ---- the cast: one great snap, the light of it, rings and a burst of bubbles
    if (cast > 0) {
      const q = 1 - cast;
      glow(ctx, mx, my, 4 + q * 6, T(k.glow), cast * 0.8); glow(ctx, mx, my, 2.4, hot, cast);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, r0 = 1.6 + q * 3, r1 = r0 + 2 + cast * 2.6; ctx.moveTo(mx + cos(a) * r0, my + sin(a) * r0); ctx.lineTo(mx + cos(a) * r1, my + sin(a) * r1); } faint(ctx, hot, 0.5, cast);
      hoop(ctx, mx, my, 3 + q * 16, bub, 1.2, cast * 0.8); hoop(ctx, mx, my, 2 + q * 10, hot, 0.6, cast * 0.6);
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, r = 3 + q * (6 + i * 2); ctx.beginPath(); ctx.arc(mx + cos(a) * r, my + sin(a) * r, 0.5 + (i % 3) * 0.25, 0, TAU); faint(ctx, bub, 0.35, cast); }
    }
  };

  // ================= the dragonfly =================
  const DF = spine(12), DFW = [1.25, 1.1, 0.82, 0.7, 0.66, 0.64, 0.64, 0.66, 0.7, 0.74, 0.62, 0.4];
  const DF_WING = [[3.4, 0.8, 12.6, 2.3, 0, PI / 2 - 0.16], [1.8, 0.9, 11.8, 2.9, 0.35, PI / 2 + 0.3]];     // root x, y, length, width, broadness at the root, angle
  const DTX = new Float64Array(4), DTY = new Float64Array(4);         // where its four wings' tips are
  function dfWing(ctx, len, wid, base) {                              // a wing along +x from its root: long, narrow, round at the tip
    ctx.beginPath(); ctx.moveTo(0, -wid * 0.25);
    ctx.quadraticCurveTo(len * 0.5, -wid * 0.62, len * 0.92, -wid * 0.5);
    ctx.quadraticCurveTo(len * 1.04, -wid * 0.32, len * 0.98, wid * 0.08);
    ctx.quadraticCurveTo(len * 0.88, wid * 0.55, len * 0.6, wid * 0.6);
    ctx.bezierCurveTo(len * 0.36, wid * 0.62, len * 0.16, wid * (0.6 + base), 0, wid * 0.35);
    ctx.closePath();
  }
  function dfVeins(ctx, len, wid, base, vein, stig) {
    ctx.save(); dfWing(ctx, len, wid, base); ctx.clip();
    ctx.beginPath();
    ctx.moveTo(0.3, -wid * 0.22); ctx.quadraticCurveTo(len * 0.5, -wid * 0.5, len * 0.92, -wid * 0.42);
    ctx.moveTo(0.3, 0); ctx.quadraticCurveTo(len * 0.5, -wid * 0.12, len * 0.96, -wid * 0.06);
    ctx.moveTo(0.3, wid * 0.2); ctx.quadraticCurveTo(len * 0.42, wid * (0.3 + base * 0.4), len * 0.8, wid * 0.36);
    faint(ctx, vein, 0.32, 0.85);
    ctx.beginPath(); for (let i = 1; i < 10; i++) { const x = len * i / 10.5; ctx.moveTo(x + 0.2, -wid * 0.7); ctx.lineTo(x - 0.3, wid * 0.9); } faint(ctx, vein, 0.16, 0.75);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(len * 0.8, -wid * 0.55); ctx.lineTo(len * 0.88, -wid * 0.51); ctx.lineTo(len * 0.88, -wid * 0.3); ctx.lineTo(len * 0.8, -wid * 0.34); ctx.closePath(); ctx.fillStyle = stig; ctx.fill();
  }
  CUSTOM.dragonfly = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, dart = jab(atk, 0.2), wind = S.wind, cast = down ? 0 : S.cast, zap = smooth(Math.min(1, cast * 1.5));
    const body = P.cloth, seg = T(k.seg), pale = T(k.pale), eyeC = T(k.eye), glass = T(k.glass), vein = T(k.vein), stig = T(k.stigma), spark = T(k.spark), haze = T(k.glow), leg = T(k.leg), hot = T('#ffffff');
    const q = Math.floor(t * 12 + id * 3);                             // the crackle's moment: sparks jump from one to the next
    ctx.translate(2.4 + dart * 2 - wind * 0.6, 0);
    if (!down) glow(ctx, 0, 0, 13 + zap * 4, haze, 0.06 + wind * 0.08 + zap * 0.14);
    // ---- four glassy wings, a blur where they beat, a dark spot near each tip
    for (const s of [-1, 1]) for (let j = 1; j >= 0; j--) {
      const o = DF_WING[j], fl = down ? 0 : sin(t * 34 + id + j * 2), len = o[2] * (1 - wind * 0.1 + zap * 0.04);
      const a = o[5] + (down ? (s > 0 ? [0.5, -0.25][j] : [-0.35, 0.55][j]) : fl * 0.08 - wind * 0.12 * (j ? -1 : 1) + dart * 0.1);
      SV(ctx); ctx.translate(o[0], s * o[1]); ctx.scale(1, s); RT(ctx, a);
      if (!down) { ctx.rotate(-fl * 0.22); dfWing(ctx, len, o[3], o[4]); wash(ctx, glass, 0.14); ctx.rotate(fl * 0.22); }
      dfWing(ctx, len, o[3], o[4]); wash(ctx, glass, 0.36); faint(ctx, OUT, 0.42, 0.9);
      dfVeins(ctx, len, o[3], o[4], vein, stig);
      RS(ctx);
      const i = (s > 0 ? 2 : 0) + j; DTX[i] = o[0] + cos(a) * len * 0.96; DTY[i] = s * (o[1] + sin(a) * len * 0.96);
    }
    // ---- legs held forward under it like a basket
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(4, s * 1.2); ctx.lineTo(5.6, s * 2.4); ctx.lineTo(7.4, s * 2.2); ctx.moveTo(3.2, s * 1.4); ctx.lineTo(4.4, s * 2.9); ctx.lineTo(6.4, s * 3); } inked(ctx, leg, 0.32);
    // ---- the long body, ringed at every joint, pale marks paired along it, two small claspers at its end
    const sway = down ? 0 : sin(t * 1.7 + id) * 0.4;
    for (let i = 0; i < 12; i++) { const u = i / 11; DF.x[i] = 0.6 - u * 15.2; DF.y[i] = down ? (u > 0.4 ? (u - 0.4) * (u - 0.4) * 14 : 0) : sway * u * u * 2.4; DF.w[i] = DFW[i]; }
    DF.n = 12;
    ctx.beginPath(); for (const s of [-1, 1]) { dirAt(DF, 11); const x = DF.x[11], y = DF.y[11]; ctx.moveTo(x, y); ctx.lineTo(x - FX * 1.6 - FY * s * 0.7, y - FY * 1.6 + FX * s * 0.7); } inked(ctx, seg, 0.32);
    ribbon(ctx, DF, body);
    bands(ctx, DF, 2, 10, seg, 0.55, 0.98);
    ctx.fillStyle = pale; ctx.beginPath();
    for (let i = 3; i < 10; i++) { dirAt(DF, i); const x = (DF.x[i] + DF.x[i + 1]) / 2, y = (DF.y[i] + DF.y[i + 1]) / 2, w = DF.w[i] * 0.42; for (const s of [-1, 1]) { ctx.moveTo(x - FY * w * s + 0.22, y + FX * w * s); ctx.arc(x - FY * w * s, y + FX * w * s, 0.22, 0, TAU); } }
    ctx.fill();
    // ---- the thorax: stout, striped
    ell(ctx, 2.6, 0, 2.7, 2.05, body);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1, s * 0.4); ctx.lineTo(3.8, s * 1.7); ctx.moveTo(0.3, s * 1.2); ctx.lineTo(2.4, s * 2); } ink(ctx, seg, 0.55);
    ctx.beginPath(); ctx.ellipse(2.9, -0.6, 1.4, 0.55, -0.2, 0, TAU); wash(ctx, hot, 0.22);
    // ---- the head: two great eyes that meet over it
    SV(ctx); ctx.translate(5.3 + dart * 0.4, 0); RT(ctx, down ? 0.4 : S.look * 0.5);
    ell(ctx, 1.7, 0, 0.9, 1.25, pale);
    for (const s of [-1, 1]) ell(ctx, 0.5, s * 1.2, 1.5, 1.45, eyeC);
    ctx.beginPath(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = -0.4 + i * 0.75, y = s * (0.55 + j * 0.62); ctx.moveTo(x + 0.17, y); ctx.arc(x, y, 0.17, 0, TAU); }
    wash(ctx, T('#0c2a48'), 0.3);
    if (!down) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.3, s * 0.4); ctx.arc(0.6, s * 1.15, 0.95, -0.9, 0.2); } faint(ctx, hot, 0.4, 0.8); glow(ctx, 1.9, 0, 1.4 + zap * 1.6 + wind * 1.2, haze, 0.3 + wind * 0.3 + zap * 0.4); }
    RS(ctx);
    if (down) return;
    // ---- static: a spark now and then off a wing's tip; on the wind-up they leap from wing to wing
    if (rnd(q * 0.71) < 0.32) { const i = Math.floor(rnd(q * 1.3) * 4), a = rnd(q * 2.9) * TAU; bolt(ctx, DTX[i], DTY[i], DTX[i] + cos(a) * 2.4, DTY[i] + sin(a) * 2.4, q, spark, 0.35, haze); }
    if (wind > 0.25) for (const s of [0, 2]) if (rnd(q * 0.37 + s) < wind) bolt(ctx, DTX[s], DTY[s], DTX[s + 1], DTY[s + 1], q + s, hot, 0.4, haze);
    // ---- the shot: a dart of lightning from between its eyes
    if (atk >= 0 && atk < 0.6) {
      const a = 1 - atk / 0.6, x = 9 + atk * 24;
      glow(ctx, 7.6, 0, 2.6, haze, 0.6 * a);
      bolt(ctx, 7.6, 0, x, (rnd(q) - 0.5) * 2, q, hot, 0.6, haze);
      glow(ctx, x, 0, 2.2, spark, 0.7 * a);
    }
    // ---- the cast: a bolt off each of its four wings at once, all flying forward
    if (cast > 0) {
      for (let i = 0; i < 4; i++) { const ex = 12 + (1 - cast) * 14 + (i & 1) * 2, ey = DTY[i] * 0.35; bolt(ctx, DTX[i], DTY[i], ex, ey, q + i * 5, hot, 0.55, haze); glow(ctx, ex, ey, 1.8, spark, cast * 0.8); }
      glow(ctx, 2, 0, 9, haze, cast * 0.3);
    }
  };

  // ================= the black swan =================
  const SWAN_W = { span: 20.5, x0: 0.2, back: 4.4, ch: 9.4, bow: 2.6, n: 9 };
  const SN = spine(8);
  function blade(ctx, x, y, a, len, fill, edge) {                    // a black feather thrown edge-first
    SV(ctx); ctx.translate(x, y); RT(ctx, a);
    ctx.beginPath(); leaf(ctx, -len, 0, len, 0, len * 0.32, len * 0.12); FS(ctx, fill);
    ctx.beginPath(); ctx.moveTo(-len * 0.7, -len * 0.2); ctx.quadraticCurveTo(len * 0.2, -len * 0.42, len, 0); faint(ctx, edge, 0.4, 0.95);
    RS(ctx);
  }
  CUSTOM.blackswan = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, lash = jab(atk, 0.24), wind = S.wind, cast = down ? 0 : S.cast, omen = smooth(Math.min(1, cast * 1.5));
    const black = P.cloth, blackD = P.clothD, blackL = P.clothL, white = T(k.white), sheen = T(k.sheen), beak = T(k.beak), band = T(k.band), blood = T(k.omen), haze = T(k.glow), steel = T(k.steel), hot = T('#ffffff');
    const fl = down ? -0.3 : sin(t * 3 + id * 1.3) * (1 - omen * 0.7);
    const f = 0.86 + 0.14 * fl - wind * 0.12 + lash * 0.05 + omen * 0.12, sw = (1 - fl) * 1.2 + wind * 3 - lash * 2.2 - omen * 3.4;
    const A = lib.alpha();
    ctx.translate(lash * 1.2 - wind * 1, 0);
    if (!down && cast > 0) glow(ctx, 0, 0, 18, blood, omen * 0.22);
    // ---- the tail: short and pointed, black
    ctx.beginPath(); for (let i = -2; i <= 2; i++) { const a = PI + i * 0.16 + (down ? 0 : sin(t * 1.3 + id) * 0.04), len = 5.4 - abs(i) * 0.5; leaf(ctx, -4.6, i * 0.5, -4.6 + cos(a) * len, sin(a) * len, 1.1, 0); } FS(ctx, black);
    // ---- wings: white flight feathers (the black swan's secret, seen only when it flies), the rest glossed black
    for (const s of [-1, 1]) {
      const sk = down && s > 0;
      plumeWing(ctx, s, SWAN_W, down ? (sk ? 0.62 : 0.8) : f, down ? (sk ? 4 : 1.6) : sw, white, black, blackD, T(k.rib), null);
      ctx.beginPath(); ctx.moveTo(SWAN_W.x0 + 0.6, s * 2.2); ctx.quadraticCurveTo(SWAN_W.x0 + 1.8, s * SWAN_W.span * f * 0.2, WWX - 0.8, WWY * 0.96); faint(ctx, sheen, 0.7, 0.55);
      if (!down && wind > 0.2) { ctx.beginPath(); ctx.moveTo(SWAN_W.x0 + 1.4, s * 2); ctx.quadraticCurveTo(SWAN_W.x0 + 3, s * SWAN_W.span * f * 0.2, WWX, WWY); faint(ctx, steel, 0.5, (wind - 0.2) * 0.9); }
    }
    // ---- the body: glossy black, its back ruffled with the curled feathers black swans wear
    ell(ctx, -0.6, 0, 5.8, 3.5, black);
    ctx.beginPath(); ctx.ellipse(-0.4, -1.2, 3.8, 0.9, 0, 0, TAU); wash(ctx, sheen, 0.3);
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i >> 2 ? 1 : 0, x = -4.8 + r * 1.3 + (i & 1) * 0.1, y = ((i & 3) - 1.5) * (1.1 - r * 0.15) + r * 0.3; ctx.moveTo(x + cos(PI * 0.62) * 0.62, y + sin(PI * 0.62) * 0.62); ctx.arc(x, y, 0.62, PI * 0.62, PI * 1.38); } faint(ctx, blackL, 0.38, 0.7);
    // ---- the neck: long and black, drawn back into an S before it strikes, laid along the ground when it falls
    const hx = down ? 8.6 : 13.2 + lash * 2.2 - wind * 3.4 - omen * 0.8, bend = down ? 5 : S.look * 1.6;
    for (let i = 0; i < 8; i++) {
      const u = i / 7, m = 1 - u;
      SN.x[i] = lerp(hx, 3.4, u); SN.y[i] = bend * m * m + (down ? 0 : wind * 1.8 * sin(u * TAU) * (1 - u * 0.4));
      SN.w[i] = lerp(1.05, 1.95, u);
    }
    SN.n = 8;
    ribbon(ctx, SN, black);
    ctx.beginPath(); ctx.moveTo(SN.x[6], SN.y[6] - SN.w[6] * 0.45); for (let i = 5; i >= 1; i--) ctx.lineTo(SN.x[i], SN.y[i] - SN.w[i] * 0.45); faint(ctx, sheen, 0.45, 0.6);
    // ---- the head: a red bill with a white band near its tip, a red eye
    dirAt(SN, 0);
    SV(ctx); ctx.translate(SN.x[0], SN.y[0]); RT(ctx, Math.atan2(FY, FX) + (down ? 0.3 : 0));
    ell(ctx, 0, 0, 1.75, 1.35, black);
    poly(ctx, [0.9, -0.72, 3.4, -0.5, 4.5, 0, 3.4, 0.5, 0.9, 0.72], beak);
    ctx.beginPath(); ctx.moveTo(3, -0.56); ctx.lineTo(3.5, -0.48); ctx.lineTo(3.5, 0.48); ctx.lineTo(3, 0.56); ctx.closePath(); ctx.fillStyle = band; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4.1, -0.22); ctx.lineTo(4.5, 0); ctx.lineTo(4.1, 0.22); ctx.fillStyle = blackD; ctx.fill();
    if (!down) {
      if (omen > 0) glow(ctx, 0.3, 0, 2.6, haze, omen * 0.7);
      ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(0.3, -0.9, 0.36, 0, TAU); ctx.arc(0.3, 0.9, 0.36, 0, TAU); ctx.fill();
      ctx.fillStyle = '#140808'; ctx.beginPath(); ctx.arc(0.36, -0.9, 0.16, 0, TAU); ctx.arc(0.36, 0.9, 0.16, 0, TAU); ctx.fill();
    } else shut(ctx, 0.3, 0.9, 0.36);
    RS(ctx);
    if (down) return;
    // ---- the shot: a feather from each wing, thrown edge-first and flying together
    if (atk >= 0.06 && atk < 0.78) {
      const u = (atk - 0.06) / 0.72;
      for (const s of [-1, 1]) { const x0 = 1, y0 = s * 8, x1 = 28, y1 = s * 1, x = lerp(x0, x1, u), y = lerp(y0, y1, easeOut(u)); blade(ctx, x, y, Math.atan2(y1 - y0, x1 - x0) * (1 - u * 0.6), 3.2, black, steel); }
      if (u < 0.5) { ctx.beginPath(); ctx.arc(SN.x[0] + 2, SN.y[0], 5, -0.7, 0.7); faint(ctx, steel, 0.6, (0.5 - u) * 1.4); }
    }
    // ---- the cast: wings wide, black feathers wheeling round it, a red ring and its eye burning
    if (cast > 0) {
      ctx.globalAlpha = A * Math.min(1, cast * 1.4);
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 1.6, r = 12 + (1 - cast) * 6; blade(ctx, cos(a) * r, sin(a) * r, a + PI / 2, 1.5, black, blood); }
      ctx.globalAlpha = A;
      hoop(ctx, 0, 0, 8 + (1 - cast) * 12, blood, 1.1, cast * 0.8);
      hoop(ctx, 0, 0, 6 + (1 - cast) * 8, haze, 0.5, cast * 0.6);
    }
  };

  // ================= the cyclops =================
  const CY_ROCK = [3.8, 3.3, 3.9, 3.4, 3.6, 4, 3.4, 3.8, 3.3];
  function rock(ctx, x, y, sc, rot, stone, dark, moss) {
    SV(ctx); ctx.translate(x, y); RT(ctx, rot); ctx.scale(sc, sc);
    ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = CY_ROCK[i]; if (i) ctx.lineTo(cos(a) * r, sin(a) * r); else ctx.moveTo(r, 0); } ctx.closePath(); FS(ctx, stone);
    ctx.beginPath(); ctx.moveTo(-1.8, -2); ctx.lineTo(-0.2, -0.4); ctx.lineTo(-0.6, 1.6); ctx.moveTo(-0.2, -0.4); ctx.lineTo(1.8, -1); ink(ctx, dark, 0.5 / sc);
    if (moss) { ctx.beginPath(); ctx.arc(1.4, 1.6, 0.9, 0, TAU); ctx.arc(-1.9, 1.2, 0.6, 0, TAU); wash(ctx, moss, 0.8); }
    RS(ctx);
  }
  // the hide slung across its back and over its left shoulder, ragged with fur at the edge
  const PELT = [1.6, 2.6, 0.6, -1.4, 0.6, -4.2, -0.6, -6.6, -2, -7.8, -3, -7.2, -3.9, -7.9, -4.8, -6.6, -5.9, -6.4, -5.9, -5, -6.9, -4.1, -6.4, -2.9, -7.1, -1.7, -6.3, -0.5, -6.8, 0.8, -5.8, 1.7, -5.7, 3.1, -4.5, 3.4, -3.3, 4.4, -2.2, 3.6, -0.8, 4.1, 0.4, 3.2];
  const PELT_FUR = [-1.6, -6, -3.4, -6.2, -4.8, -4.8, -5.2, -2.8, -5.2, -0.6, -4.4, 1.6, -2.8, 2.8, -1.2, 2.6, -2.2, -3.8, -3.6, -2.4, -3.4, 0.2, -1.6, -1.4, -0.6, 0.8, -0.8, -3.6];
  const PL = [];
  CUSTOM.cyclops = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = S.atk, wind = S.wind, cast = down ? 0 : S.cast, heave = smooth(Math.min(1, cast * 1.6));
    const skin = P.cloth, skinD = P.clothD, skinL = P.clothL, pelt = T(k.pelt), peltL = T(k.peltL), peltD = T(k.peltD), stone = T(k.stone), stoneD = T(k.stoneD), moss = T(k.moss), bone = T(k.bone), dust = T(k.dust), fire = T(k.glow), hot = T('#ffffff');
    // the throw: the stone taken in both hands back over the head, then hurled
    const e = atk < 0 ? 0 : atk < 0.32 ? easeOut(atk / 0.32) : 1 - smooth((atk - 0.32) / 0.68);
    let rx, ry, lx, ly;
    if (down) { rx = -1.5; ry = 10.6; lx = 2.5; ly = -10.2; }
    else if (atk >= 0) { rx = lerp(-2.4, 10.4, e); ry = lerp(4.8, 4.4, e); lx = rx; ly = -ry; }
    else if (cast > 0) { rx = lerp(5.2, 9.8, heave); ry = lerp(9.2, 7.4, heave); lx = rx; ly = -ry; }
    else { rx = lerp(5.2 + walk * 1.2, -2.4, wind); ry = lerp(9.2, 4.8, wind); lx = lerp(3.4 - walk * 2.4, -2.4, wind); ly = -lerp(9.2, 4.8, wind); }
    const lunge = down ? 0 : atk >= 0 ? e * 2.2 : -wind * 1.2 + heave * 1.4;
    const pulse = down ? 0 : 0.5 + sin(t * 2 + id) * 0.15 + wind * 0.3 + heave * 0.5;
    ctx.translate(lunge, 0);
    // ---- great bare feet, stepping
    for (const s of [-1, 1]) {
      const fx = down ? -5.8 + s * 0.8 : walk * s * 3.4 - lunge * 0.4, fy = s * (down ? 4.6 : 3.7);
      ell(ctx, fx + 0.4, fy, 2.6, 1.75, skin);
      ctx.fillStyle = skinD; ctx.beginPath(); for (let i = -1; i <= 1; i++) { const x = fx + 2.8, y = fy + i * 0.7; ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, TAU); } ctx.fill();
    }
    // ---- the broad bare back, and the shaggy hide slung across it
    ell(ctx, -0.6, 0, 5, 7.2, skin);
    ctx.beginPath(); ctx.moveTo(-0.2, 3.6); ctx.quadraticCurveTo(-2.6, 3, -3.4, 1.2); ink(ctx, skinD, 0.5);
    const hs = down ? 0 : sin(t * 1.4 + id) * 0.18 + walk * 0.22;
    PL.length = 0; for (let i = 0; i < PELT.length; i += 2) { const x = PELT[i]; PL.push(x, PELT[i + 1] + (x < -3 ? hs * (-3 - x) * 0.35 : 0)); }
    loop(ctx, PL); FS(ctx, pelt);
    ctx.beginPath(); ctx.ellipse(-2.8, -2.4, 2.6, 3.4, 0.5, 0, TAU); wash(ctx, peltL, 0.3);
    ctx.beginPath(); for (let i = 0; i < PELT_FUR.length; i += 2) { const x = PELT_FUR[i], y = PELT_FUR[i + 1]; ctx.moveTo(x + 0.6, y - 0.2); ctx.quadraticCurveTo(x - 0.2, y + 0.1, x - 0.9, y + 0.5); } ink(ctx, peltD, 0.45);
    ell(ctx, 0.9, 3.2, 1.2, 0.5, bone, 0.5);                           // the bone pin it is fastened with
    // ---- the arms: a stone in its fist at its side, or both hands over its head, or both flung out
    for (const s of [-1, 1]) {
      const hx = s > 0 ? rx : lx, hy = s > 0 ? ry : ly, sx = 0.4, sy = s * 6.1, ex = (sx + hx) / 2 - 1.4, ey = (sy + hy) / 2 + s * 1.7;
      limb(ctx, sx, sy, ex, ey, 2.7, skin); limb(ctx, ex, ey, hx, hy, 2.4, skin);
      const cx = lerp(ex, hx, 0.62), cy = lerp(ey, hy, 0.62), dl = Math.sqrt((hx - ex) * (hx - ex) + (hy - ey) * (hy - ey)) || 1, nx = -(hy - ey) / dl * 1.25, ny = (hx - ex) / dl * 1.25;
      ctx.beginPath(); ctx.moveTo(cx - nx, cy - ny); ctx.lineTo(cx + nx, cy + ny); inked(ctx, peltD, 1.1);                   // a band of hide at the wrist
      ell(ctx, hx, hy, 1.85, 1.75, skin);
    }
    // ---- the shoulders: the right bare, the left under the hide
    ell(ctx, 0.4, 6.1, 3, 2.6, skin); ctx.beginPath(); ctx.arc(0.4, 6.1, 1.8, -2.2, -0.9); faint(ctx, skinL, 0.6, 0.8);
    ctx.beginPath(); ctx.ellipse(0.3, -6.1, 3.2, 2.85, 0, 0, TAU); FS(ctx, pelt);
    ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.5, x = 0.3 + cos(a) * 2.2, y = -6.1 + sin(a) * 1.9; ctx.moveTo(x + 0.5, y); ctx.quadraticCurveTo(x - 0.2, y + 0.2, x - 0.8, y + 0.6); } ink(ctx, peltD, 0.45);
    // ---- the head: bald, heavy-browed, one great eye
    SV(ctx); ctx.translate(4.3 + e * 0.8 - wind * 0.6 + heave * 0.6, 0); RT(ctx, down ? 0.5 : S.look * 0.5); ctx.scale(1.15, 1.15);
    for (const s of [-1, 1]) ell(ctx, -0.4, s * 2.95, 0.85, 1.2, skin);
    ell(ctx, 0, 0, 3.05, 2.95, skin);
    ctx.beginPath(); ctx.ellipse(-0.9, -0.9, 1.5, 0.95, -0.4, 0, TAU); wash(ctx, hot, 0.16);
    ctx.beginPath(); ctx.moveTo(-2.4, 0.8); ctx.lineTo(-1, 2.1); ink(ctx, T('#6a3a2a'), 0.35);                                  // an old scar
    ctx.beginPath(); ctx.arc(1.9, 0, 2.05, PI * 0.56, PI * 1.44); ctx.arc(1.9, 0, 1.5, PI * 1.44, PI * 0.56, true); ctx.closePath(); FS(ctx, skinD);   // the brow, one heavy ridge
    ell(ctx, 3.35, 0, 0.5, 0.66, skinL);                                                                                    // the broad nose
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.05, s * 1.05); ctx.lineTo(3.7, s * 1.2); ctx.lineTo(3.15, s * 1.45); } ctx.fillStyle = T(k.tooth); ctx.fill(); ink(ctx, OUT, 0.25);
    if (!down) {
      if (pulse > 0.55) glow(ctx, 2, 0, 2 + pulse * 1.4, fire, (pulse - 0.5) * 0.9);
      const lk = S.look * 0.45;
      ctx.beginPath(); ctx.ellipse(1.95, 0, 1.1, 1.55, 0, 0, TAU); ctx.fillStyle = T(k.white); ctx.fill(); ink(ctx, OUT, 0.35);
      ctx.save(); ctx.beginPath(); ctx.ellipse(1.95, 0, 1.1, 1.55, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = T(k.eye); ctx.beginPath(); ctx.arc(2.2, lk, 0.88, 0, TAU); ctx.fill();
      ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(2.3, lk, 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = hot; ctx.beginPath(); ctx.arc(2.02, lk - 0.36, 0.19, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1.95, 0, 1.1, 1.55, 0, PI * 0.55, PI * 1.45); ctx.lineTo(1.2, 0); ctx.closePath(); wash(ctx, skinD, 0.45);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.ellipse(1.95, 0, 1.05, 1.5, 0, 0, TAU); ctx.fillStyle = skin; ctx.fill(); ink(ctx, OUT, 0.35);
      ctx.beginPath(); ctx.moveTo(2.3, -1.3); ctx.quadraticCurveTo(2.85, 0, 2.3, 1.3); ink(ctx, OUT, 0.45);
      ctx.beginPath(); for (let i = -2; i <= 2; i++) { const y = i * 0.48; ctx.moveTo(2.62 - abs(i) * 0.1, y); ctx.lineTo(3.02 - abs(i) * 0.1, y * 1.15); } ink(ctx, OUT, 0.25);
    }
    RS(ctx);
    // ---- the stone: in its fist, hoisted overhead, then hurled (the next is in hand as soon as the throw is done)
    if (down) { rock(ctx, 7.4, 9.6, 0.95, 0.6, stone, stoneD, moss); return; }
    if (atk < 0 && cast <= 0) {
      const sx = lerp(rx + 0.7, -2.2, wind), sy = lerp(ry + 1.2, 0, wind);
      rock(ctx, sx, sy, 0.92 + wind * 0.28, id + wind * 0.5, stone, stoneD, moss);
    } else if (atk >= 0) {
      if (atk < 0.22) rock(ctx, rx + 0.8, 0, 1.2, id, stone, stoneD, moss);
      else {
        const u = (atk - 0.22) / 0.78, x = lerp(9, 34, u), sc = 1.2 + sin(u * PI) * 0.55;
        ctx.beginPath(); ctx.moveTo(x - 4 * sc, -0.6); ctx.lineTo(x - 8 * sc, -0.6); ctx.moveTo(x - 4 * sc, 0.8); ctx.lineTo(x - 7 * sc, 0.8); faint(ctx, dust, 0.6, (1 - u) * 0.8);
        rock(ctx, x, 0, sc, id + u * 4, stone, stoneD, moss);
      }
      if (atk < 0.5) for (let i = 0; i < 3; i++) glow(ctx, rx + 1 + i, (i - 1) * 3, 2.4, dust, (0.5 - atk) * 0.5);
    }
    // ---- the cast: five stones flung out over a wide fan, dust shaken from its hands
    if (cast > 0) {
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.32, r = 9 + (1 - cast) * 20, x = 2 + cos(a) * r, y = sin(a) * r, sc = 0.7 + sin(cast * PI) * 0.35;
        ctx.beginPath(); ctx.moveTo(x - cos(a) * 3.4, y - sin(a) * 3.4); ctx.lineTo(x - cos(a) * 6.6, y - sin(a) * 6.6); faint(ctx, dust, 0.7, cast * 0.8);
        rock(ctx, x, y, sc, i * 1.7 + cast * 3, stone, stoneD, i % 2 ? moss : null);
      }
      for (const s of [-1, 1]) glow(ctx, rx + 1, s * ry, 3.4, dust, 0.4 * cast);
    }
  };

  // ================= the star centaur =================
  const HORSE = [6, 0, 5.5, -2.5, 3.6, -3.9, 0, -4.4, -4, -4.2, -7.6, -4.6, -10.2, -3.9, -11.5, -2, -11.7, 0];   // its back from above, chest to rump, along the left side
  const SC_STARS = [-9.6, 2.2, 0.2, -8.2, 3.3, 0.17, -6.9, 1.6, 0.2, -10.6, 0.9, 0.16, 4.4, 2.2, 0.17, 1.2, 3.6, 0.15, 4.6, -2.6, 0.16, -2.6, 3.7, 0.16, -2.2, -3.8, 0.15, -6.6, -3.6, 0.15];
  const SC_CON = [-10.6, -1.6, -9.4, -3, -7.9, -2.4, -6.5, -3.4, -8.3, -0.9, -7, -0.2];        // a constellation on its haunch: a drawn bow
  const SC_LINK = [0, 1, 1, 2, 2, 3, 2, 4, 4, 5];
  function starBow(ctx, T, pull, quiv, tip, wood, lite, string, gem, haze, a) {
    const flex = 1 + pull * 0.45, bx = -2.2 * flex;
    ctx.beginPath(); ctx.moveTo(bx, -tip); ctx.quadraticCurveTo(3.4, 0, bx, tip); inked(ctx, wood, 0.95);
    ctx.beginPath(); ctx.moveTo(bx + 0.35, -tip + 0.6); ctx.quadraticCurveTo(3.65, 0, bx + 0.35, tip - 0.6); faint(ctx, lite, 0.35, 0.9);
    ctx.beginPath(); ctx.moveTo(0.5, -1.3); ctx.quadraticCurveTo(0.8, 0, 0.5, 1.3); inked(ctx, T('#2a2a5a'), 0.9);
    const nx = bx - pull * 6.4 + quiv;
    ctx.beginPath(); ctx.moveTo(bx, -tip); ctx.lineTo(nx, 0); ctx.lineTo(bx, tip); faint(ctx, string, 0.35, 0.9);
    for (const s of [-1, 1]) { if (a > 0) glow(ctx, bx - 0.2, s * tip, 1.5, haze, a); ctx.beginPath(); star4(ctx, bx - 0.3, s * (tip + 0.3), 0.95); ctx.fillStyle = gem; ctx.fill(); }
    return nx;
  }
  CUSTOM.starcentaur = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const atk = S.atk, wind = S.wind, cast = down ? 0 : S.cast, fall = smooth(Math.min(1, cast * 1.5));
    const coat = P.cloth, coatD = P.clothD, coatL = P.clothL, gold = P.trim, starC = T(k.star), con = T(k.con), skin = T(k.skin), hair = T(k.hair), mantle = T(k.mantle), mantleL = T(k.mantleL), haze = T(k.glow), hoof = T(k.hoof), hot = T('#ffffff');
    const aim = !down && (S.ready || atk >= 0 || cast > 0);
    const pull = down ? 0 : atk >= 0 ? Math.max(0, 1 - atk * 7) : cast > 0 ? fall : aim ? wind : 0;
    const quiv = atk >= 0 ? sin(atk * 46) * 1.5 * (1 - atk) : 0;
    const W = 4.4, by = down ? 0 : walk * 0.3;
    const pulse = down ? 0 : 0.6 + sin(t * 1.8 + id) * 0.2 + fall * 0.4;
    ctx.translate(2.2 + (atk >= 0 ? -sin(Math.min(1, atk * 2.2) * PI) * 0.6 : -wind * 0.3), 0);
    if (!down) glow(ctx, -2, 0, 15 + fall * 5, haze, 0.07 + fall * 0.14);
    // ---- four legs, silver-shod, a glint of starlight at each fetlock
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const hx = e > 0 ? 3 : -8.2, d = down ? -e * 1.4 : walk * s * e * 3.4;
      const fx = hx + e * 1.5 + d, fy = s * (W + (down ? 3 : 2.3));
      limb(ctx, hx, by + s * W * 0.6, fx, fy, 1.75, coatD);
      ell(ctx, fx + e * 0.35, fy, 1.25, 0.95, hoof);
      if (!down) { ctx.beginPath(); star4(ctx, lerp(hx, fx, 0.74), lerp(by + s * W * 0.6, fy, 0.74), 0.6); wash(ctx, starC, 0.9); }
    }
    // ---- the tail: long hair the colour of the night, stars caught in it
    const sway = down ? 1.8 : sin(t * 2.2 + id) * 1.2 + walk * 0.8;
    for (const j of [0, 2, 1]) {
      const o = (j - 1) * 1.1, ph = t * 2.6 + id + j * 1.3, ex = -17.8 + abs(o) * 0.8, ey = o * 1.6 + sway + (down ? 0 : sin(ph + 1) * 0.6);
      ctx.beginPath(); ctx.moveTo(-10.6, o * 0.3 + by); ctx.bezierCurveTo(-13, o * 0.35 + sway * 0.3, -15.2, o * 0.9 + sway * 0.75 + (down ? 0 : sin(ph) * 0.4), ex, ey);
      inked(ctx, j === 1 ? mantleL : mantle, j === 1 ? 2.2 : 1.8);
    }
    ctx.beginPath(); ctx.moveTo(-11, by - 0.2); ctx.bezierCurveTo(-13, sway * 0.3 - 0.3, -15, sway * 0.75 - 0.2, -16.8, sway - 0.1); faint(ctx, T('#7a8ac8'), 0.3, 0.9);
    if (!down) for (let i = 0; i < 3; i++) { const u = 0.4 + i * 0.25, tw = 0.5 + 0.5 * sin(t * 3 + i * 2.1 + id); ctx.beginPath(); star4(ctx, lerp(-11, -17, u), sway * u * u + (i - 1) * 1.7 * u, 0.45 + tw * 0.3); ctx.fillStyle = starC; ctx.fill(); }
    // ---- the horse's body: deep blue, flecked with stars, a constellation on its haunch
    SV(ctx); ctx.translate(0, by);
    sym(ctx, HORSE); FS(ctx, coat);
    ctx.beginPath(); ctx.ellipse(-3, -1.3, 7.6, 2, -0.02, 0, TAU); wash(ctx, coatL, 0.35);
    ctx.beginPath(); ctx.ellipse(-3, 3, 8, 1.3, 0, 0, TAU); wash(ctx, coatD, 0.4);
    ctx.beginPath(); ctx.moveTo(-8.4, 0); ctx.quadraticCurveTo(-10.4, -0.1, -11.4, 0.1); ink(ctx, coatD, 0.45);                  // the cleft of the croup
    dots(ctx, SC_STARS, starC);
    ctx.beginPath(); for (let i = 0; i < SC_LINK.length; i += 2) { const a = SC_LINK[i] * 2, b = SC_LINK[i + 1] * 2; ctx.moveTo(SC_CON[a], SC_CON[a + 1]); ctx.lineTo(SC_CON[b], SC_CON[b + 1]); }
    faint(ctx, con, 0.3, down ? 0.3 : 0.55 + fall * 0.45);
    ctx.beginPath(); for (let i = 0; i < SC_CON.length; i += 2) star4(ctx, SC_CON[i], SC_CON[i + 1], i === 4 ? 0.8 : 0.55); ctx.fillStyle = starC; ctx.fill();
    if (fall > 0) for (let i = 0; i < SC_CON.length; i += 2) glow(ctx, SC_CON[i], SC_CON[i + 1], 0.9, hot, fall * 0.55);
    // the quiver slung on its right flank, arrows of light in it
    SV(ctx); ctx.translate(-8.6, 2.9); RT(ctx, -0.16);
    ctx.beginPath(); ctx.moveTo(-2.4, -0.75); ctx.lineTo(2.2, -0.95); ctx.quadraticCurveTo(2.7, 0, 2.2, 0.95); ctx.lineTo(-2.4, 0.75); ctx.quadraticCurveTo(-2.9, 0, -2.4, -0.75); ctx.closePath(); FS(ctx, T(k.quiver));
    ctx.beginPath(); ctx.moveTo(-1.2, -0.8); ctx.lineTo(-1.2, 0.8); ctx.moveTo(1.2, -0.92); ctx.lineTo(1.2, 0.92); ink(ctx, gold, 0.4);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(2.4, i * 0.45); ctx.lineTo(3.6, i * 0.55); inked(ctx, T(k.fletch), 0.42); }
    RS(ctx);
    // the mantle of night sky hung from its shoulders and spread down its back, edged in gold
    const mw = down ? 0.4 : sin(t * 2 + id) * 0.3 + walk * 0.4;
    ctx.beginPath(); ctx.moveTo(3.4, -3.3);
    ctx.quadraticCurveTo(-0.2, -3.9, -3.4, -3.5 - mw * 0.4);
    ctx.quadraticCurveTo(-6.6, -0.2 + mw * 0.5, -3.4, 3.5 + mw * 0.4);
    ctx.quadraticCurveTo(-0.2, 3.9, 3.4, 3.3); ctx.closePath(); FS(ctx, mantle);
    ctx.beginPath(); ctx.ellipse(-0.6, -1.5, 3.2, 1.2, 0, 0, TAU); wash(ctx, mantleL, 0.5);
    ctx.beginPath(); ctx.moveTo(-3.3, -3.4 - mw * 0.4); ctx.quadraticCurveTo(-6.4, -0.2 + mw * 0.5, -3.3, 3.4 + mw * 0.4); inked(ctx, gold, 0.55);
    dots(ctx, [0.6, -2.4, 0.2, -1.6, 2.1, 0.18, -2.6, -1.4, 0.17, 1.2, 2.5, 0.17, -3.4, 0.6, 0.16, -0.6, 0.2, 0.15, -2.2, -2.6, 0.14], starC);
    RS(ctx);
    // ---- the archer: pale and starlit, the bow of gold in the left hand, the right at the string
    const lhx = aim ? 9.2 : 5.8 - walk * 1.2, lhy = aim ? -0.5 : -5.7;
    const rhx = aim ? lhx - 2.2 - pull * 6.9 - (atk >= 0 ? (1 - atk) * 5.5 : 0) : 3.8 + walk * 1.4, rhy = aim ? lhy + 0.9 : 5.5;
    const HX = [down ? 6.2 : lhx, down ? 5.6 : rhx], HY = [down ? -5.9 : lhy, down ? 5.9 : rhy];
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1, hx = HX[j], hy = HY[j], sx = 3.5, sy = s * 3, ex = (sx + hx) / 2 - 0.6, ey = (sy + hy) / 2 + s * 1.3;
      limb(ctx, sx, sy, ex, ey, 1.4, skin); limb(ctx, ex, ey, hx, hy, 1.2, skin);
      const cx = lerp(ex, hx, 0.55), cy = lerp(ey, hy, 0.55), dl = Math.sqrt((hx - ex) * (hx - ex) + (hy - ey) * (hy - ey)) || 1, nx = -(hy - ey) / dl * 0.72, ny = (hx - ex) / dl * 0.72;
      ctx.beginPath(); ctx.moveTo(cx - nx, cy - ny); ctx.lineTo(cx + nx, cy + ny); inked(ctx, gold, 0.5);                      // a gold bracer
    }
    ell(ctx, 3.3, 0, 2.2, 3.3, T(k.plate));
    ctx.beginPath(); ctx.ellipse(2.9, -1.1, 1.3, 1.5, 0, 0, TAU); wash(ctx, hot, 0.25);
    ctx.beginPath(); ctx.moveTo(4.6, -2.7); ctx.lineTo(2.2, 2.9); inked(ctx, T(k.quiver), 0.7);                                 // a strap across the chest
    for (const s of [-1, 1]) {                                                                                                 // pauldrons of gold, a star on each
      ctx.beginPath(); ctx.ellipse(3.3, s * 3, 1.55, 1.35, 0, 0, TAU); FS(ctx, gold);
      ctx.beginPath(); ctx.arc(3.3, s * 3, 0.95, s > 0 ? 3.6 : 1.9, s > 0 ? 4.6 : 2.9); faint(ctx, hot, 0.35, 0.7);
      ctx.beginPath(); star4(ctx, 3.5, s * 3.1, 0.55); ctx.fillStyle = T(k.quiver); ctx.fill();
    }
    // the bow and, nocked, an arrow of light
    SV(ctx); ctx.translate(down ? 6.6 : lhx, down ? -7 : lhy); if (down) RT(ctx, 0.9); else if (!aim) RT(ctx, -1.1);
    const nx = starBow(ctx, T, pull, quiv, 7.4, T(k.bow), T(k.bowL), T('#f4f8ff'), starC, haze, down ? 0 : 0.3 + pulse * 0.25);
    if (aim && atk < 0 && (pull > 0.12 || cast > 0)) {
      ctx.beginPath(); ctx.moveTo(nx, 0); ctx.lineTo(nx + 12.2, 0); inked(ctx, gold, 0.5);
      ctx.beginPath(); ctx.moveTo(nx + 0.4, -1); ctx.lineTo(nx + 2.2, 0); ctx.lineTo(nx + 0.4, 1); ink(ctx, T(k.fletch), 0.5);
      glow(ctx, nx + 13.2, 0, 2 + pull * 1.5 + fall * 2.5, haze, 0.7);
      ctx.beginPath(); star4(ctx, nx + 13.2, 0, 1.2 + fall * 1.2); ctx.fillStyle = hot; ctx.fill();
    }
    RS(ctx);
    for (let j = 0; j < 2; j++) ell(ctx, HX[j], HY[j], 0.9, 0.85, skin);
    // ---- the head: long white hair streaming back over the mantle, a gold circlet with a star at the brow
    SV(ctx); ctx.translate(down ? 4.6 : 3.9, 0); RT(ctx, down ? 0.5 : S.look * 0.5);
    const hsw = down ? 0.6 : sin(t * 2.1 + id) * 0.4 + walk * 0.3;
    ctx.beginPath(); leaf(ctx, -0.6, 0, -5.6, hsw, 2, hsw * 0.4); FS(ctx, hair);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-1.6, i * 0.75); ctx.quadraticCurveTo(-3.2, i * 1 + hsw * 0.4, -4.8, i * 0.5 + hsw); } ink(ctx, T('#8a96c8'), 0.3);
    ell(ctx, 0.45, 0, 1.55, 1.6, skin);
    ctx.beginPath(); ctx.ellipse(-0.45, 0, 1.6, 1.85, 0, 0, TAU); FS(ctx, hair);
    ctx.beginPath(); ctx.moveTo(-1.6, -0.5); ctx.quadraticCurveTo(-0.6, -0.9, 0.4, -0.5); ctx.moveTo(-1.5, 0.5); ctx.quadraticCurveTo(-0.6, 0.9, 0.4, 0.5); ink(ctx, T('#8a96c8'), 0.25);
    ctx.beginPath(); ctx.ellipse(-0.45, 0, 1.62, 1.84, 0, -1.2, 1.2); inked(ctx, gold, 0.45);
    if (!down) glow(ctx, 1.25, 0, 0.9 + pulse * 0.6, haze, 0.45);
    ctx.beginPath(); star4(ctx, 1.25, 0, 0.85); ctx.fillStyle = down ? gold : starC; ctx.fill(); ink(ctx, OUT, 0.2);
    if (!down) eyes(ctx, 1.75, 0.62, 0.2, T(k.eye), pulse); else shut(ctx, 1.7, 0.62, 0.28);
    RS(ctx);
    if (down) return;
    // ---- the shot: the arrow away with a trail of stars behind it
    if (atk >= 0 && atk < 0.7) {
      const a = 1 - atk / 0.7, x = lhx + 4 + atk * 26, y = lhy;
      ctx.beginPath(); ctx.moveTo(Math.max(lhx + 2, x - 12), y); ctx.lineTo(x, y); faint(ctx, haze, 2, 0.4 * a); faint(ctx, hot, 0.5, a);
      for (let i = 0; i < 3; i++) { const p = (i + 1) / 4; glow(ctx, x - p * 10, y + sin(i * 2.4 + t * 9) * 0.8, 0.7, starC, a * (1 - p)); }
      glow(ctx, x, y, 2.6, haze, 0.8 * a);
      ctx.beginPath(); star4(ctx, x, y, 1.6); ctx.fillStyle = hot; ctx.fill();
    }
    // ---- the cast: a sigil of stars burning before it, and arrows of light falling on the ground ahead
    if (cast > 0) {
      const cx = 15, r = 5 + (1 - cast) * 4;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.8, a2 = a + TAU * 3 / 8; ctx.moveTo(cx + cos(a) * r, sin(a) * r); ctx.lineTo(cx + cos(a2) * r, sin(a2) * r); } faint(ctx, con, 0.4, cast * 0.8);
      hoop(ctx, cx, 0, r, gold, 0.5, cast * 0.8);
      for (let i = 0; i < 6; i++) {
        const ph = (t * 1.6 + i / 6 + id * 0.1) % 1, x = 9 + rnd(i * 3.1 + id) * 18, y = (rnd(i * 5.7 + 1) - 0.5) * 22 - 6 + ph * 7;
        ctx.beginPath(); ctx.moveTo(x - 0.8, y - 3); ctx.lineTo(x, y); faint(ctx, haze, 1.1, cast * (1 - ph)); faint(ctx, hot, 0.35, cast * (1 - ph));
        ctx.beginPath(); star4(ctx, x, y, 0.6); wash(ctx, hot, cast * (1 - ph));
      }
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - t * 0.9, rr = 12 + (1 - cast) * 5; ctx.beginPath(); star4(ctx, -3 + cos(a) * rr, sin(a) * rr, 0.7); wash(ctx, starC, cast); }
    }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    echobat: { custom: 'echobat', fit: 0.84, cloth: '#5a4a6a', trim: '#e6dcf4', memb: '#3c3050', bone: '#9a88ac', ear: '#d898a8', earD: '#8a4a62', nose: '#c88c9c', ring: '#e6dcff', claw: '#2a2030', eye: '#ffd88a' },
    pistolshrimp: { custom: 'pistolshrimp', fit: 0.8, cloth: '#e86a4a', trim: '#f8c8a0', pale: '#f8c8a0', tip: '#fff2e2', bubble: '#d0f2ff', leg: '#b8543a', eye: '#1a1010', glow: '#a8e8ff' },
    dragonfly: { custom: 'dragonfly', fit: 0.72, cloth: '#4ab8c8', trim: '#b8f4f0', seg: '#173a4c', pale: '#b8f4f0', eye: '#2f8ad8', glass: '#dcf6ff', vein: '#3a6a7a', stigma: '#1c2a36', spark: '#f4fcff', glow: '#8ae8ff', leg: '#1a2a30' },
    blackswan: { custom: 'blackswan', fit: 0.7, cloth: '#2a2a30', trim: '#eeedf2', white: '#eeedf2', sheen: '#6a72a8', rib: '#8c8a9c', beak: '#d8283a', band: '#f4f0e8', eye: '#ff4a3a', omen: '#b01a2a', glow: '#ff6a6a', steel: '#d0d8e4' },
    cyclops: { custom: 'cyclops', fit: 0.8, cloth: '#a87a5a', trim: '#e8c060', pelt: '#6e5a46', peltL: '#a89478', peltD: '#3a2c20', bone: '#ece2c8', stone: '#8e8678', stoneD: '#4e483e', moss: '#7a8a4a', tooth: '#f0e8d0', dust: '#d8c8a8', white: '#f4ecd8', eye: '#f0b030', glow: '#ffcc55' },
    starcentaur: { custom: 'starcentaur', fit: 0.68, cloth: '#3a4a8a', trim: '#f0d070', star: '#fff6d0', con: '#a8c0ff', skin: '#c4d0ec', hair: '#eef2ff', mantle: '#161c40', mantleL: '#2c3874', bow: '#e8d8a0', bowL: '#fff8e0', quiver: '#2c3466', fletch: '#bcd8ff', hoof: '#c8d2ee', plate: '#8a9ad8', glow: '#bcd8ff', eye: '#e8f4ff' },
  });

  // ================= the calling tokens =================
  if (G.SumArt && G.SumArt.lib && G.ItemArt && G.ItemArt.lib) {
    const INK = '#14121a';
    const DRAW = G.SumArt.DRAW, TOKENS = G.SumArt.TOKENS;
    let X = null, path, tpoly, circ, oval, rr, tline, tglow, star, lin, rad, at, clip, rpoly;
    const use = function () {
      const L = G.ItemArt.lib, A = G.SumArt.lib;
      path = L.path; tpoly = L.poly; circ = L.circ; oval = L.oval; rr = L.rr; tline = L.line; tglow = L.glow; star = L.star;
      lin = A.lin; rad = A.rad; at = A.at; clip = A.clip; rpoly = A.rpoly;
      X = L.ctx();
    };
    const def = function (kind, fn) { DRAW[kind] = function (o) { use(); try { fn(o); } finally { X = null; } }; };
    const cord = function (f, col, w, edge) { path(f, null, edge || INK, w + 2); path(f, null, col, w); };

    // the Echo Bat's fork: a tuning fork of black horn, its two tines a bat's great ears, pink within; it hums
    def('c_echobat', function () {
      tglow(32, 28, 26, 'rgba(206,184,250,0.45)');
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) path(function () { const c = s > 0 ? 0 : PI; X.arc(32, 24, 18 + i * 5, c - 0.55, c + 0.55); }, null, 'rgba(240,232,255,' + (0.9 - i * 0.24).toFixed(2) + ')', 2.4 - i * 0.5);
      at(32, 32, 0, function () {
        // the stem, wound with a violet cord, a silver bead at its foot
        rr(-3.2, 5, 6.4, 18, 2.6, lin(-3, 0, 3, 0, ['#4a3c5c', '#9886b4', '#2a2036']), INK, 1.7);
        [9, 12.5, 16].forEach(function (y) { tline([-3.2, y, 3.2, y + 2], '#e0c4ff', 1.6); });
        circ(0, 25.5, 3.6, rad(0, 25.5, 3.8, ['#ffffff', '#c8c8d8', '#4a4a5a'], -1.2, 24.2), INK, 1.5);
        // the two ears, joined at the root
        for (const s of [-1, 1]) {
          const ear = function () { X.moveTo(s * 1, 8); X.bezierCurveTo(s * 12, 8, s * 17.5, -1, s * 16.5, -10); X.quadraticCurveTo(s * 15.5, -21, s * 10.5, -27); X.quadraticCurveTo(s * 5, -19, s * 3.6, -9); X.quadraticCurveTo(s * 3, -1, s * 1, 2); X.closePath(); };
          path(ear, lin(s * 2, 8, s * 14, -26, ['#2e2440', '#6a5888', '#b0a0cc']), null);
          clip(ear, function () {
            path(function () { X.moveTo(s * 5, 0); X.quadraticCurveTo(s * 15.4, -7, s * 10.8, -24.5); X.quadraticCurveTo(s * 6.4, -15, s * 5, 0); X.closePath(); }, lin(s * 6, -2, s * 11, -24, ['#ffc0cc', '#e898a8', '#b86a80']), null);
            for (let i = 0; i < 4; i++) tline([s * 5.6, -4 - i * 4.6, s * 12.6, -7 - i * 4.6], 'rgba(120,40,70,0.55)', 1.2);
            path(function () { X.moveTo(s * 15, -3); X.quadraticCurveTo(s * 15, -16, s * 11, -25); }, null, 'rgba(255,240,255,0.45)', 1.5);
          });
          path(ear, null, INK, 2.2);
        }
      });
      star(54, 50, 2, '#f6eeff'); star(10, 50, 1.6, '#f6eeff');
    });

    // the Pistol Shrimp's claw: its great snapping claw, red-orange and swollen, the finger cocked open like a hammer,
    // and the bubble it fired bursting before it
    def('c_pistolshrimp', function () {
      tglow(32, 34, 26, 'rgba(255,150,110,0.38)');
      at(18, 40, -0.35, function () {
        // the hammer finger, cocked open from its hinge at the top, hooked down at the tip
        const fing = function () { X.moveTo(0, -9); X.bezierCurveTo(6, -17, 16, -19, 23, -15.5); X.quadraticCurveTo(27, -13.5, 26, -8.6); X.quadraticCurveTo(24, -9.6, 22.4, -10.6); X.bezierCurveTo(16.5, -11, 11, -7.5, 7.5, -2.5); X.closePath(); };
        path(fing, lin(6, -18, 9, -3, ['#ffd2b8', '#f08a5a', '#a8402a']), INK, 2);
        path(function () { X.moveTo(4, -11.5); X.quadraticCurveTo(12, -16.6, 21, -15); }, null, 'rgba(255,240,225,0.65)', 1.7);
        tpoly([25.6, -10.2, 26.4, -12.6, 24.2, -10.8], '#fff2e2', null);
        // the fixed finger, thrust out ahead, toothed along its inner edge
        const fixd = function () { X.moveTo(6, -1.5); X.quadraticCurveTo(16, -2.6, 26.5, 0.6); X.quadraticCurveTo(25.5, 4.6, 21, 5.8); X.quadraticCurveTo(14, 8.6, 6.5, 9); X.closePath(); };
        path(fixd, lin(6, -2, 8, 9, ['#ffb898', '#e86a4a', '#9a3420']), INK, 2);
        [11, 15.5, 20].forEach(function (x) { tpoly([x - 1.4, -1.9 + x * 0.05, x, -3.6 + x * 0.06, x + 1.4, -1.6 + x * 0.06], '#fff0e0', INK, 0.9); });
        tpoly([26.5, 0.6, 24, 1.2, 24.6, 3.2], '#fff2e2', null);
        // the palm: swollen, broken ragged at the wrist
        const palm = function () {
          X.moveTo(-14, 9); X.lineTo(-11, 5.5); X.lineTo(-14.5, 1.5); X.lineTo(-11, -2.5); X.lineTo(-14, -6.5);
          X.bezierCurveTo(-9, -13, 3, -14, 8.5, -8.5); X.bezierCurveTo(11.5, -4.5, 11, 4, 8.5, 8.5);
          X.bezierCurveTo(0, 14, -8, 14, -14, 9); X.closePath();
        };
        path(palm, lin(-10, -13, 6, 13, ['#ffb08a', '#e86a4a', '#9a3420']), null);
        clip(palm, function () {
          poly8([-14, 9, -11, 5.5, -14.5, 1.5, -11, -2.5, -14, -6.5, -18, -6.5, -18, 9], '#ffe6d2');
          path(function () { X.moveTo(-9.5, -7.5); X.bezierCurveTo(-4, -11.5, 2, -11.5, 7, -7.5); }, null, 'rgba(255,240,225,0.75)', 2.6);
          [[-5, 4, 1.6], [1.5, 7, 1.3], [4.5, -1, 1.2], [-1.5, -3, 1], [-8, 1, 1.1]].forEach(function (p) { circ(p[0], p[1], p[2], 'rgba(150,40,20,0.45)', null); });
        });
        path(palm, null, INK, 2.4);
        // the bubble it fired, the crack of the snap between
        star(29.5, -4.5, 4.4, '#ffffff');
        circ(36, -5.5, 5.8, rad(36, -5.5, 6, ['rgba(255,255,255,0.15)', 'rgba(190,235,255,0.35)', 'rgba(150,215,255,0.85)'], 34.2, -7.4), 'rgba(235,250,255,0.95)', 1.5);
        oval(34, -7.9, 1.7, 1, 'rgba(255,255,255,0.9)', null, 0, -0.6);
        circ(30, -14, 1.6, null, 'rgba(225,245,255,0.85)', 1);
        circ(33.5, 4.5, 1.2, null, 'rgba(225,245,255,0.8)', 0.9);
      });
      path(function () { X.arc(50, 25, 9, -1.2, 1); }, null, 'rgba(225,245,255,0.55)', 1.3);
      star(12, 16, 1.8, '#fff0e8'); star(52, 52, 1.5, '#fff0e8');
    });
    function poly8(pts, fill) { tpoly(pts, fill, null); }

    // the Dragonfly's wings: a fore and a hind wing it shed, glassy and veined, bound at the root in copper wire;
    // static still crackles at their tips
    def('c_dragonfly', function () {
      tglow(34, 30, 27, 'rgba(120,225,240,0.42)');
      const wing = function (len, wid, base) { return function () { X.moveTo(0, -wid * 0.25); X.quadraticCurveTo(len * 0.5, -wid * 0.62, len * 0.92, -wid * 0.5); X.quadraticCurveTo(len * 1.04, -wid * 0.32, len * 0.98, wid * 0.08); X.quadraticCurveTo(len * 0.88, wid * 0.55, len * 0.6, wid * 0.6); X.bezierCurveTo(len * 0.36, wid * 0.62, len * 0.16, wid * (0.6 + base), 0, wid * 0.35); X.closePath(); }; };
      const one = function (a, len, wid, base) {
        at(13, 50, a, function () {
          const w = wing(len, wid, base);
          path(w, lin(0, 0, len, 0, ['rgba(110,214,232,0.92)', 'rgba(175,236,250,0.7)', 'rgba(220,248,255,0.6)']), null);
          clip(w, function () {
            path(function () { X.moveTo(len * 0.12, -wid * 0.5); X.quadraticCurveTo(len * 0.45, 0, len * 0.7, wid * 0.7); }, null, 'rgba(255,190,240,0.45)', 3);
            path(function () { X.moveTo(1, -wid * 0.22); X.quadraticCurveTo(len * 0.5, -wid * 0.5, len * 0.92, -wid * 0.42); }, null, 'rgba(20,60,74,0.9)', 1.3);
            path(function () { X.moveTo(1, 0); X.quadraticCurveTo(len * 0.5, -wid * 0.12, len * 0.96, -wid * 0.04); X.moveTo(1, wid * 0.2); X.quadraticCurveTo(len * 0.42, wid * (0.32 + base * 0.4), len * 0.8, wid * 0.36); }, null, 'rgba(20,60,74,0.75)', 0.9);
            for (let i = 1; i < 11; i++) { const x = len * i / 11.5; tline([x + 0.4, -wid, x - 0.6, wid * 1.2], 'rgba(20,60,74,0.5)', 0.7); }
            tpoly([len * 0.8, -wid * 0.58, len * 0.88, -wid * 0.54, len * 0.88, -wid * 0.28, len * 0.8, -wid * 0.32], '#1c2a36', null);
          });
          path(w, null, INK, 1.8);
        });
      };
      one(-0.2, 43, 11, 0.45);
      one(-1.05, 42, 9.5, 0);
      // the copper wire wound round their roots, a loop to hang it by
      path(function () { X.arc(8, 56, 3.6, 0, Math.PI * 2); }, null, INK, 3.4); path(function () { X.arc(8, 56, 3.6, 0, Math.PI * 2); }, null, '#d88a4a', 1.6);
      circ(13, 50, 4.8, rad(13, 50, 5, ['#ffd0a0', '#c87838', '#6a3414'], 11.6, 48.6), INK, 1.6);
      [0, 1].forEach(function (i) { tline([9.6 + i * 2.6, 47.4 - i * 0.4, 15.6 + i * 1.4, 53.4 - i * 1.6], 'rgba(90,40,10,0.7)', 1); });
      // static crackling at the tips
      const spark = function (x, y, a) {
        const c = Math.cos(a), s = Math.sin(a), pts = [x, y, x + c * 2.4 - s * 1.7, y + s * 2.4 + c * 1.7, x + c * 4 + s * 1.3, y + s * 4 - c * 1.3, x + c * 6.4, y + s * 6.4];
        tline(pts, 'rgba(140,230,255,0.8)', 3.4); tline(pts, '#ffffff', 1.2);
        tglow(x, y, 6, 'rgba(200,245,255,0.9)'); star(x, y, 2.8, '#ffffff');
      };
      spark(52.5, 40.5, -0.55); spark(34.4, 13.4, -1.35);
      star(51, 13, 2, '#e8fcff'); star(25, 30, 1.4, '#e8fcff');
    });

    // the Black Swan's feather: a black flight feather honed to a blade, glossed blue where the light takes it, its edge
    // bright as steel, a blood-red ribbon knotted at the quill
    def('c_blackswan', function () {
      tglow(32, 33, 26, 'rgba(230,80,100,0.36)');
      at(31, 34, -0.88, function () {
        const vane = function () { X.moveTo(-20, 2); X.bezierCurveTo(-15, -11, 6, -16, 28, -6); X.quadraticCurveTo(31.5, -3.5, 29.5, -1); X.bezierCurveTo(12, 8.5, -10, 12.5, -20, 2); X.closePath(); };
        path(vane, lin(0, -14, 0, 10, ['#7a84c0', '#2c2c38', '#0a0a10']), null);
        clip(vane, function () {
          for (let x = -14; x < 28; x += 4.2) { tline([x, -0.6, x - 6, -15], 'rgba(150,160,220,0.45)', 1.1); tline([x, -0.6, x - 6, 13], 'rgba(0,0,0,0.5)', 1.1); }
          path(function () { X.moveTo(-12, -4.5); X.bezierCurveTo(-4, -10.5, 10, -12, 25, -6.5); }, null, 'rgba(170,180,250,0.6)', 2.4);
          path(function () { X.moveTo(-16, -6.6); X.bezierCurveTo(-6, -14.2, 10, -16, 29, -5.6); }, null, '#f2f5fc', 2.8);
        });
        path(vane, null, INK, 2.3);
        cord(function () { X.moveTo(-29, 3.8); X.quadraticCurveTo(-2, 1.4, 28.5, -2.8); }, '#e6e0d4', 1.8);
        // the ribbon: wound at the quill, its two tails loose
        path(function () { X.moveTo(-24, 1.4); X.lineTo(-19.6, 0.9); X.lineTo(-19.2, 7); X.lineTo(-23.6, 7.2); X.closePath(); }, '#d82238', INK, 1.5);
        path(function () { X.moveTo(-22.2, 6.8); X.quadraticCurveTo(-25, 12, -21.6, 17); X.lineTo(-19.6, 15.6); X.quadraticCurveTo(-22, 11.4, -20, 7); X.closePath(); }, '#b01a2c', INK, 1.4);
        path(function () { X.moveTo(-21.4, 7); X.quadraticCurveTo(-14.6, 10, -13, 15.6); X.lineTo(-15.4, 16); X.quadraticCurveTo(-17, 11.5, -22, 8.2); X.closePath(); }, '#e02e44', INK, 1.4);
        circ(-21.8, 4, 1.5, '#ff6a78', null);
      });
      // a bead of red at the blade's point
      circ(49.6, 9.4, 2, rad(49.6, 9.4, 2.1, ['#ff8a90', '#c81830', '#6a0814'], 49, 8.8), INK, 1.1);
      star(13, 14, 2, '#ffe8ea'); star(54, 50, 1.6, '#ffe8ea');
    });

    // the Cyclops's eye: a round stone with one great eye cut in it and painted, staring; it has one eye, and it is on you
    def('c_cyclops', function () {
      tglow(32, 34, 28, 'rgba(255,196,100,0.42)');
      const P = [[13, 25], [21, 13], [35, 10], [48, 15], [55, 27], [54, 42], [45, 53], [30, 56], [17, 50], [10, 38]];
      const stoneP = function () { rpoly(P, 6); };
      path(stoneP, rad(26, 24, 36, ['#d4ccbc', '#9a9284', '#5a5448', '#3a3630']), null);
      clip(stoneP, function () {
        tline([15, 28, 21, 31, 19, 37], 'rgba(40,34,28,0.55)', 1.3);
        tline([44, 50, 48, 44, 53, 45], 'rgba(40,34,28,0.55)', 1.3);
        tline([37, 12, 39, 17], 'rgba(40,34,28,0.5)', 1.1);
        [[48, 22, 4.5, 2.6], [20, 47, 4, 2.4], [42, 52, 3, 1.6]].forEach(function (m) { oval(m[0], m[1], m[2], m[3], 'rgba(110,136,70,0.75)', null, 0, 0.4); });
        path(function () { X.moveTo(17, 22); X.quadraticCurveTo(25, 13, 37, 12.5); }, null, 'rgba(255,250,235,0.45)', 2.4);
        tglow(32, 33, 18, 'rgba(255,190,80,0.35)');
      });
      path(stoneP, null, INK, 2.4);
      // the brow: one heavy ridge cut over the eye
      path(function () { X.moveTo(15.5, 30); X.quadraticCurveTo(32, 15.5, 48.5, 30); }, null, INK, 4.2);
      path(function () { X.moveTo(16, 29.2); X.quadraticCurveTo(32, 15.2, 48, 29.2); }, null, '#c8bfae', 1.6);
      // the eye: an almond of white, an iris of amber, the pupil
      const eye = function () { X.moveTo(16.5, 34.5); X.quadraticCurveTo(32, 21.5, 47.5, 34.5); X.quadraticCurveTo(32, 45.5, 16.5, 34.5); X.closePath(); };
      path(eye, lin(0, 26, 0, 43, ['#fffaee', '#eee2c8', '#b8a888']), null);
      clip(eye, function () {
        circ(32, 34.5, 8, rad(32, 34.5, 8.2, ['#ffe58a', '#f0a428', '#8a4a10'], 31, 32), null);
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; tline([32 + Math.cos(a) * 4.4, 34.5 + Math.sin(a) * 4.4, 32 + Math.cos(a) * 7.4, 34.5 + Math.sin(a) * 7.4], 'rgba(120,60,10,0.45)', 0.8); }
        circ(32, 34.5, 3.8, '#120a06', null);
        circ(29.6, 31.8, 1.8, '#ffffff', null); circ(34.6, 37, 0.8, 'rgba(255,255,255,0.6)', null);
        path(function () { X.moveTo(16, 33); X.quadraticCurveTo(32, 22.5, 48, 33); X.lineTo(48, 26); X.lineTo(16, 26); X.closePath(); }, 'rgba(60,40,20,0.35)', null);
      });
      path(eye, null, INK, 2.2);
      star(53, 11, 2.4, '#fff4d8');
    });

    // the Star Centaur's arrow: a shaft of gold banded in silver, fletched in night-blue speckled with stars, and for its head
    // a star, burning
    def('c_starcentaur', function () {
      tglow(32, 32, 27, 'rgba(170,196,255,0.5)');
      at(30, 34, -0.8, function () {
        // the trail it leaves
        path(function () { X.moveTo(-31, 0); X.quadraticCurveTo(-8, -4.4, 14, 0); X.quadraticCurveTo(-8, 4.4, -31, 0); X.closePath(); }, 'rgba(200,222,255,0.4)', null);
        // the fletching
        for (const s of [-1, 1]) {
          const vane = function () { X.moveTo(-11, s * 1.2); X.quadraticCurveTo(-16, s * 10, -28, s * 11); X.lineTo(-24, s * 1.2); X.closePath(); };
          path(vane, lin(-28, 0, -11, 0, ['#2a3470', '#5a6cc0', '#1a2050']), INK, 1.7);
          clip(vane, function () { [[-16.5, 4.6], [-21, 7.6], [-24.5, 4]].forEach(function (p) { circ(p[0], s * p[1], 1, '#fff6d0', null); }); });
        }
        cord(function () { X.moveTo(-28, 0); X.lineTo(16, 0); }, '#f4da8e', 3.4);
        path(function () { X.moveTo(-26, -0.9); X.lineTo(14, -0.9); }, null, 'rgba(255,250,225,0.8)', 1);
        [-9.5, -1.5, 6.5].forEach(function (x) { rr(x - 1.2, -2.8, 2.6, 5.6, 0.7, rad(x, -1.4, 3, ['#ffffff', '#c8cce0', '#6a6e84'], x - 0.4, -1.8), INK, 1.1); });
        path(function () { X.moveTo(-28, 0); X.lineTo(-31, -3); X.moveTo(-28, 0); X.lineTo(-31, 3); }, null, INK, 2);
        // the head: a star of eight points, white-gold, burning
        tglow(22, 0, 16, 'rgba(255,240,190,0.95)');
        at(22, 0, Math.PI / 4, function () { tpoly([0, -8.4, 2, -2, 8.4, 0, 2, 2, 0, 8.4, -2, 2, -8.4, 0, -2, -2], '#ffe39a', INK, 1.4); });
        tpoly([22, -12.5, 25, -3, 34.5, 0, 25, 3, 22, 12.5, 19, 3, 9.5, 0, 19, -3], '#fffbea', INK, 1.6);
        circ(22, 0, 3, rad(22, 0, 3.2, ['#ffffff', '#fff0b0']), null);
      });
      star(12, 12, 2, '#f0f4ff'); star(55, 53, 1.7, '#f0f4ff'); star(52, 9, 1.4, '#f0f4ff');
    });

    for (const id of ['echobat', 'pistolshrimp', 'dragonfly', 'blackswan', 'cyclops', 'starcentaur']) TOKENS[id] = { k: 'c_' + id };
  }
})(typeof window !== 'undefined' ? window : globalThis);
