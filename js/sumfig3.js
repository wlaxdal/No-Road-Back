// NO ROAD BACK - summons on the field, part three: the small callings (a crab, a frog, a sprite, an idol, a cricket,
// a jackal) and the next rank (a mongoose, a wasp, an imp, a toad, a heron, a lynx).
// Drawn the way js/figures.js draws: a body radius of 10, facing +x, +y the figure's right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const F = G.Fig, L = F.lib, CUSTOM = F.CUSTOM, KITS = F.KITS;
  const TAU = L.TAU, OUT = L.OUT, PI = Math.PI, mix = L.mix, lerp = L.lerp, clamp01 = L.clamp01, easeOut = L.easeOut, smooth = L.smooth;
  const ell = L.ell, line = L.line, limb = L.limb, poly = L.poly, glow = L.glow, flame = L.flame, FS = L.FS, SV = L.SV, RS = L.RS, RT = L.RT;
  const sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------------- shared brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = L.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                  // stroke the open path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = L.inkOf(col); ctx.lineWidth = w + 1.2 * L.pk(); ctx.stroke(); ink(ctx, col, w); }
  function faint(ctx, col, w, a) { const A = L.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function tint(ctx, col, a) { const A = L.alpha(); ctx.globalAlpha = a * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }   // fill the open path, see-through
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }                // a strike: out fast, home slowly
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
  function dots(ctx, a, col, my, kx) {
    const q = kx || 1; ctx.beginPath();
    for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] * q + a[i + 2], a[i + 1]); ctx.arc(a[i] * q, a[i + 1], a[i + 2], 0, TAU); if (my) { ctx.moveTo(a[i] * q + a[i + 2], -a[i + 1]); ctx.arc(a[i] * q, -a[i + 1], a[i + 2], 0, TAU); } }
    ctx.fillStyle = col; ctx.fill();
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
  // the stride: GAMP is 0 standing, up to 1 on the move; GSTEP the phase the legs keep
  let GAMP = 0, GSTEP = 0;
  function gait(S) { GAMP = Math.sqrt(S.walk * S.walk + S.bounce * S.bounce); GSTEP = GAMP > 0 ? S.t * (S.u.moving ? 9.2 : 7.4) + S.id * 1.7 : 0; }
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
  // the pale flash of a bite or a cut
  function snap(ctx, x, y, r, k) {
    if (k <= 0.05) return;
    ctx.beginPath(); ctx.arc(x, y, r, -1.15, 1.15); ctx.arc(x, y, r * 0.55, 1.15, -1.15, true); ctx.closePath(); tint(ctx, '#ffffff', 0.6 * k);
  }
  function hoop(ctx, x, y, r, col, w, a) { if (a <= 0.02) return; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }
  // four legs at a trot, diagonal pairs together: o holds where they hang and how far they reach
  function legs4(ctx, S, o) {
    const walk = S.walk, down = S.down;
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = down ? 0 : (hind ? -walk : walk) * s * o.stride;
      const bx = hind ? o.hx : o.fx, px = bx + st + (hind ? -o.set - o.push : o.set + o.reach), py = s * (down ? o.out + 1 : hind ? o.outH : o.out);
      limb(ctx, bx, s * o.root, px, py, o.w, hind ? o.colH : o.col); ell(ctx, px + 0.3, py, o.paw * 1.3, o.paw, o.sock);
    }
  }
  const LG = { fx: 0, hx: 0, root: 1, out: 3, outH: 3, set: 1, reach: 0, push: 0, stride: 2.6, w: 1, paw: 0.7, col: '', colH: '', sock: '' };

  // ================= the razor crab =================
  const CRAB_A = [0.95, 1.4, 1.85, 2.3], CRAB_SPOT = [-3.6, 2.6, 0.5, -4.4, 0.9, 0.42, -2.6, 4.6, 0.4, 2.2, 4.2, 0.4];
  function pincer(ctx, S, open, steel, edge, dark) {
    // the palm, the long fixed blade on the outside and the thinner one that shuts on it
    ell(ctx, 1, 0.2, 2.3, 1.9, steel);
    SV(ctx); ctx.rotate(open * 0.35);
    ctx.beginPath(); ctx.moveTo(1.4, 1.9); ctx.quadraticCurveTo(7, 3.1, 10.6, 0.2); ctx.quadraticCurveTo(6.2, 0.9, 2.2, 0.1); ctx.closePath(); FS(ctx, steel);
    ctx.beginPath(); ctx.moveTo(2.6, 0.3); ctx.quadraticCurveTo(6.4, 1, 10.3, 0.3); ink(ctx, edge, 0.6);
    RS(ctx);
    SV(ctx); ctx.rotate(-open);
    ctx.beginPath(); ctx.moveTo(1.4, -1.7); ctx.quadraticCurveTo(5.6, -2.5, 9, -0.2); ctx.quadraticCurveTo(5.4, -0.6, 2.2, 0); ctx.closePath(); FS(ctx, dark);
    ctx.beginPath(); ctx.moveTo(2.6, -0.25); ctx.quadraticCurveTo(5.6, -0.7, 8.7, -0.3); ink(ctx, edge, 0.55);
    RS(ctx);
  }
  CUSTOM.razorcrab = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.25), wind = S.wind, cast = S.cast, leg = T(k.leg), edge = T(k.edge);
    ctx.translate(hit * 1.6 - wind * 0.8, 0);
    // eight legs, scuttling in turns
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const st = down ? 0 : GAMP > 0 ? sin(GSTEP + i * PI + (s > 0 ? PI / 2 : 0)) * GAMP : sin(t * 1.3 + i * 2 + id) * 0.1;
      const a = CRAB_A[i] + st * 0.22, f = down ? 0.62 : 1, b = down ? 1.7 : 0.6;
      const bx = 1.8 - i * 1.5, by = 4.2 + (i === 1 || i === 2 ? 0.8 : 0);
      const kx = bx + cos(a) * 3.3 * f, ky = by + sin(a) * 3.3 * f, fx = kx + cos(a + b) * 3.5 * f, fy = ky + sin(a + b) * 3.5 * f;
      limb(ctx, bx, s * by, kx, s * ky, 1.3, leg); limb(ctx, kx, s * ky, fx, s * fy, 0.85, leg);
    }
    // the pincers: drawn back and wide before the strike, thrown forward and shut with it
    for (const s of [-1, 1]) {
      let hx = 7.6, hy = 5.6, ha = -0.34, open = 0.3 + (down ? 0 : sin(t * 2.3 + id + s * 1.3) * 0.07);
      if (down) { hx = 6; hy = 7.4; ha = 0.5; open = 0.12; }
      else { hx += -wind * 2 + hit * 3.2 + cast * 0.6; hy += wind * 1.6 - hit * 2.6 + cast * 1.8; ha += wind * 0.5 - hit * 0.1 + cast * 0.5; open = Math.max(0, open + wind * 0.5 + cast * 0.45 - hit * 0.5); }
      const ex = 5 + (hx - 7.6) * 0.4, ey = 7.8 + (hy - 5.6) * 0.5;
      limb(ctx, 2.8, s * 5, ex, s * ey, 1.9, P.cloth); limb(ctx, ex, s * ey, hx, s * hy, 1.7, P.cloth);
      SV(ctx); ctx.translate(hx, s * hy); ctx.scale(1, s); RT(ctx, ha);
      pincer(ctx, S, open, P.clothL, edge, P.cloth);
      RS(ctx);
    }
    if (hit > 0.45) snap(ctx, 13.4, 0, 3, (hit - 0.45) * 1.8);
    // the shell: wider than it is long, a spine at each side, teeth along the brow
    for (const s of [-1, 1]) poly(ctx, [1.8, s * 6.5, 3, s * 8.7, -0.8, s * 7], P.clothD);
    ell(ctx, -0.4, 0, 5.2, 7.2, P.cloth);
    ctx.beginPath(); ctx.ellipse(0.1, 0, 3.4, 5.3, 0, 0, TAU); tint(ctx, P.clothL, 0.45);
    ctx.beginPath(); ctx.moveTo(1.9, -3.6); ctx.quadraticCurveTo(0.3, 0, 1.9, 3.6); ctx.moveTo(-1.4, -4.6); ctx.quadraticCurveTo(-2.9, 0, -1.4, 4.6); ink(ctx, P.clothD, 0.6);
    dots(ctx, CRAB_SPOT, edge, true);
    ctx.beginPath(); for (const y of [-2.4, -0.8, 0.8, 2.4]) { ctx.moveTo(4.3, y - 0.65); ctx.lineTo(5.7, y); ctx.lineTo(4.3, y + 0.65); ctx.closePath(); } FS(ctx, edge);
    // eyes on short stalks
    for (const s of [-1, 1]) limb(ctx, 4, s * 3.3, 5.9, s * 3.9, 0.7, leg);
    eyes(ctx, S, 6.2, 4, 0.72, k.eye, cast);
    if (cast > 0 && !down) hoop(ctx, 0, 0, 9 + (1 - cast) * 5, edge, 0.9, cast * 0.7);
  };

  // ================= the dart frog =================
  const FROG_SPOT = [-3.4, 1.9, 0.7, -1, 2.7, 0.6, 1.4, 2.2, 0.55, -4.6, 0.2, 0.5, -1.9, 0.5, 0.45];
  function toes(ctx, x, y, a, n, len, spread, col, w) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * spread; ctx.moveTo(x, y); ctx.lineTo(x + cos(b) * len, y + sin(b) * len); }
    inked(ctx, col, w);
    ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * spread, tx = x + cos(b) * len, ty = y + sin(b) * len; ctx.moveTo(tx + w * 0.8, ty); ctx.arc(tx, ty, w * 0.8, 0, TAU); } ctx.fill();
  }
  CUSTOM.dartfrog = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, hit = jab(atk, 0.18), wind = S.wind, cast = S.cast;
    const hop = down ? 0 : abs(S.walk), br = down ? 0 : sin(t * 3 + id), puff = down ? 0 : 0.22 + 0.16 * br + wind * 1.1 + cast * 0.8 - hit * 0.3;
    const legC = T(k.leg), yel = P.trim, blk = T(k.mark), ven = T(k.venom);
    ctx.translate(hit * 2.2 - wind * 0.9, 0);
    // hind legs, folded; they kick out on the hop
    for (const s of [-1, 1]) {
      const kx = down ? -2.4 : -0.4 - hop * 1.6, ky = down ? 7.6 : 6.2 - hop * 1, ax = down ? -7.6 : -5.2 - hop * 3.2, ay = down ? 8 : 5.9 - hop * 1.3;
      limb(ctx, -3.4, s * 2.4, kx, s * ky, 2, legC); limb(ctx, kx, s * ky, ax, s * ay, 1.5, legC);
      toes(ctx, ax, s * ay, s * (PI - 0.75), 3, 2.3, 0.5, legC, 0.55);
      // forelegs
      const hx = down ? 4.8 : 5.4 + hop * 1.2 - wind * 0.6, hy = down ? 6.6 : 5.4;
      limb(ctx, 2.6, s * 2.6, 3.2, s * 4.9, 1.3, legC); limb(ctx, 3.2, s * 4.9, hx, s * hy, 1.1, legC);
      toes(ctx, hx, s * hy, s * 0.5, 3, 1.7, 0.55, legC, 0.5);
    }
    // the throat pouch under the chin: it swells before the dart is spat
    if (puff > 0) ell(ctx, 5.6 + puff * 1.5, 0, 1.6 + puff * 1.7, 2.1 + puff * 1.8, T(k.throat));
    // the body: one smooth shape, broad at the head
    sym(ctx, [8, 0, 6.6, -3.9, 2.6, -4.4, -2.4, -5, -6.2, -3.4, -7, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(-0.6, -0.9, 3.6, 1.6, 0, 0, TAU); tint(ctx, P.clothL, 0.5);
    // warning marks: two yellow bands down the back, black spots between
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(4.6, s * 1.5); ctx.bezierCurveTo(1.6, s * 2.5, -2.6, s * 3.6, -5.2, s * 1.6); }
    ink(ctx, blk, 1.6); ink(ctx, yel, 0.9);
    dots(ctx, FROG_SPOT, blk, true);
    dots(ctx, [5.6, 0, 0.5, 2.6, 0, 0.6, 0.2, 0, 0.5], blk);
    // eyes that stand up from the head
    for (const s of [-1, 1]) ell(ctx, 4.2, s * 2.9, 1.5, 1.4, P.cloth);
    eyes(ctx, S, 4.5, 2.95, 0.9, k.eye, cast);
    if (down) return;
    // the dart
    if (wind > 0.3) glow(ctx, 8.6 + puff, 0, 0.9 + wind * 0.6, ven, 0.5 * wind);
    if (atk >= 0 && atk < 0.7) {
      const x = 9 + atk * 17;
      glow(ctx, x + 1.4, 0, 1.5, ven, 0.5 * (1 - atk)); line(ctx, x - 2, 0, x + 1.4, 0, OUT, 1.1); line(ctx, x - 2, 0, x + 1.2, 0, T('#3a2c22'), 0.5);
      poly(ctx, [x + 1, -0.5, x + 2.6, 0, x + 1, 0.5], ven, true); poly(ctx, [x - 2, 0, x - 3, -0.8, x - 2.4, 0, x - 3, 0.8], yel, true);
    }
    if (cast > 0) hoop(ctx, 0, 0, 8 + (1 - cast) * 6, ven, 0.9, cast * 0.7);
  };

  // ================= the dew sprite =================
  function gauze(ctx, len, wid) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.45, -wid, len, -wid * 0.25); ctx.quadraticCurveTo(len * 1.05, wid * 0.7, len * 0.7, wid * 0.8); ctx.quadraticCurveTo(len * 0.3, wid * 0.75, 0, 0); ctx.closePath(); }
  CUSTOM.dewsprite = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = jab(atk, 0.3), wind = S.wind, cast = S.cast, fling = cast > 0 ? Math.min(1, cast * 2.5) : 0;
    const light = T(k.light), glo = T(k.glow), white = T('#ffffff'), bob = down ? 0 : sin(t * 2.6 + id);
    ctx.translate(hit * 1.2 - wind * 0.6, 0);
    if (!down) {
      glow(ctx, 0, 0, 9 + bob * 0.6 + cast * 4, glo, 0.1 + cast * 0.12);
      for (let i = 0; i < 3; i++) { const ph = (t * 0.9 + i / 3 + id * 0.17) % 1; glow(ctx, -8 - ph * 7, sin(t * 3 + i * 2.1) * 1.6, 0.75 * (1 - ph) + 0.25, light, 0.8 * (1 - ph)); }      // drips shed behind
    }
    // four clear wings, beating too fast to see: each with its blur
    const fl = down ? 0 : sin(t * 34 + id * 2);
    for (const s of [-1, 1]) for (let w = 1; w >= 0; w--) {
      const len = w ? 8.2 : 10.4, a = (w ? 2.4 : 1.72) + (down ? (w ? 0.35 : 0.6) : fl * 0.13 - fling * (w ? 0.15 : 0.3) + wind * 0.2);
      SV(ctx); ctx.translate(1 - w * 1.2, s * 1); ctx.scale(1, s); RT(ctx, a);
      if (!down) { ctx.rotate(-fl * 0.3); gauze(ctx, len, 1.9); tint(ctx, white, 0.16); ctx.rotate(fl * 0.3); }
      gauze(ctx, len, 1.9); tint(ctx, T(k.wing), down ? 0.35 : 0.5); faint(ctx, T(k.vein), 0.45, 0.9);
      ctx.beginPath(); ctx.moveTo(0.6, 0); ctx.lineTo(len * 0.92, -0.1); ctx.moveTo(len * 0.45, 0); ctx.lineTo(len * 0.8, 0.9); faint(ctx, T(k.vein), 0.3, 0.7);
      RS(ctx);
    }
    // arms: at its sides, forward to cast a drop, flung wide for the splash
    const tw = down ? 1.6 : sin(t * 2.1 + id) * 0.9;
    for (const s of [-1, 1]) {
      let hx = 3 + bob * 0.2, hy = 3.5;
      if (down) { hx = -0.6; hy = 4.2; }
      else { hx = lerp(lerp(hx, 5.6, Math.max(wind, hit)), 1.2, fling) + hit * 1.2; hy = lerp(lerp(hy, 1.5, Math.max(wind, hit)), 6.6, fling); }
      limb(ctx, 1.4, s * 1.5, hx, s * hy, 0.8, light); ell(ctx, hx, s * hy, 0.7, 0.7, light);
    }
    // the body: a drop of water, its tail trailing
    ctx.beginPath(); ctx.moveTo(-8.6, tw); ctx.quadraticCurveTo(-3.4, -2.2, -0.6, -2.8); ctx.bezierCurveTo(2, -3.3, 3.6, -1.7, 3.6, 0); ctx.bezierCurveTo(3.6, 1.7, 2, 3.3, -0.6, 2.8); ctx.quadraticCurveTo(-3.4, 2.2, -8.6, tw); ctx.closePath();
    FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(-1.2, 0.5, 2.3, 1.2, 0.1, 0, TAU); tint(ctx, T(k.deep), 0.5);
    ctx.beginPath(); ctx.ellipse(0.2, -1.3, 1.7, 0.55, -0.15, 0, TAU); tint(ctx, white, 0.75);
    // the head, with a drop's curl for hair
    poly(ctx, [2.4, -1.2, 0.3, tw * 0.25, 2.4, 1.2], P.cloth);
    ell(ctx, 3.5, 0, 2.2, 2.1, light);
    ctx.beginPath(); ctx.ellipse(3, -0.8, 0.9, 0.45, -0.3, 0, TAU); tint(ctx, white, 0.8);
    if (down) { ctx.beginPath(); ctx.moveTo(4.2, -1.2); ctx.lineTo(4.9, -0.7); ctx.moveTo(4.2, 1.2); ctx.lineTo(4.9, 0.7); ink(ctx, OUT, 0.4); return; }
    dots(ctx, [4.6, 0.9, 0.42], T(k.eye), true);
    // a drop gathered between the hands, and thrown
    if (wind > 0.2) { glow(ctx, 6.6, 0, 1.2 + wind * 1.2, glo, 0.5 * wind); dots(ctx, [6.6, 0, 0.5 + wind * 0.5], light); }
    if (atk >= 0 && atk < 0.75) { const x = 7 + atk * 15; glow(ctx, x, 0, 1.9, glo, 0.5 * (1 - atk)); poly(ctx, [x - 2.4, 0, x - 0.4, -0.85, x - 0.4, 0.85], P.cloth, true); dots(ctx, [x, 0, 0.95], P.cloth); dots(ctx, [x + 0.25, -0.3, 0.3], white); }
    // the splash: a ring of drops thrown out all round
    if (cast > 0) {
      const r = 6 + (1 - cast) * 8;
      hoop(ctx, 0, 0, r - 1.2, light, 0.8, cast * 0.6);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, x = cos(a) * r, y = sin(a) * r; ctx.moveTo(x + 0.9, y); ctx.arc(x, y, 0.9, 0, TAU); } tint(ctx, P.cloth, Math.min(1, cast * 2));
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, x = cos(a) * r - 0.25, y = sin(a) * r - 0.3; ctx.moveTo(x + 0.3, y); ctx.arc(x, y, 0.3, 0, TAU); } tint(ctx, white, Math.min(1, cast * 2));
    }
  };

  // ================= the clay idol =================
  function slab(ctx, x, y, rx, ry, c) {
    const cx = rx * c, cy = ry * c;
    ctx.beginPath(); ctx.moveTo(x + rx, y - cy); ctx.quadraticCurveTo(x + rx, y - ry, x + cx, y - ry); ctx.lineTo(x - cx, y - ry); ctx.quadraticCurveTo(x - rx, y - ry, x - rx, y - cy);
    ctx.lineTo(x - rx, y + cy); ctx.quadraticCurveTo(x - rx, y + ry, x - cx, y + ry); ctx.lineTo(x + cx, y + ry); ctx.quadraticCurveTo(x + rx, y + ry, x + rx, y + cy); ctx.closePath();
  }
  CUSTOM.clayidol = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.35), wind = S.wind, cast = S.cast, walk = down ? 0 : S.walk;
    const clay = P.cloth, dark = P.clothD, glaze = T(k.glaze), fire = T(k.eye), hollow = T(k.hollow);
    const awake = down ? 0 : 0.35 + 0.15 * sin(t * 1.7 + id) + cast * 0.65 + wind * 0.2;
    SV(ctx);
    ctx.translate(hit * 2.2 - wind * 1, 0); RT(ctx, walk * 0.13 + (down ? 0.2 : 0));      // it rocks from foot to foot
    // feet: two lumps that shuffle under it
    for (const s of [-1, 1]) ell(ctx, 5.2 + s * walk * 1.9, s * 3.5, 2.6, 2.1, dark);
    for (const s of [-1, 1]) ell(ctx, -5.4 - s * walk * 1.5, s * 3.4, 2.2, 2, dark);
    // stubby arms with mitts for hands
    for (const s of [-1, 1]) {
      let hx = 2.4 - s * walk * 1.5, hy = 9.3;
      if (down) { hx = 0; hy = 9.8; } else { hx += hit * 4.4 - wind * 2.2 - cast * 1.6; hy += cast * 1.6 - hit * 1.6 + wind * 0.5; }
      limb(ctx, 0.4, s * 6, hx, s * hy, 2.7, clay); ell(ctx, hx + 0.2, s * hy, 1.9, 1.8, clay);
      ctx.beginPath(); ctx.arc(hx + 0.2, s * hy, 1.2, -0.6, 0.6); ink(ctx, dark, 0.5);
    }
    const puff = 1 + cast * 0.13 + (down ? 0 : sin(t * 1.6 + id) * 0.012);
    ctx.scale(puff, puff);
    // the body: a squat block of fired clay, thumbed round at the corners, with a raised rim
    slab(ctx, 0, 0, 7.2, 6.8, 0.42); FS(ctx, dark);
    slab(ctx, 0.25, 0, 6, 5.6, 0.4); ctx.fillStyle = clay; ctx.fill();
    slab(ctx, 0.9, -0.3, 4.4, 4.3, 0.4); tint(ctx, P.clothL, 0.55);
    // glaze: a zigzag band round the back, three thumbed dots on each shoulder
    ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = 1.75 + i * 0.278, r = i % 2 ? 5.9 : 6.9, x = cos(a) * r * 1.02, y = sin(a) * r * 0.96; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ink(ctx, glaze, 0.85);
    dots(ctx, [-0.6, 5.9, 0.5, 1.2, 6.1, 0.5, 3, 5.8, 0.5, -3.6, 1.3, 0.45, -3.6, 2.9, 0.4], glaze, true);
    // a lug at the back, as on a jar
    ell(ctx, -3.6, 0, 1.3, 1.5, dark);
    // the face carved into its top: heavy brows, hollow eyes, a slot of a mouth
    if (awake > 0) { glow(ctx, 1.9, -2.5, 1.9 + cast * 1.8, fire, awake * 0.6); glow(ctx, 1.9, 2.5, 1.9 + cast * 1.8, fire, awake * 0.6); if (cast > 0) glow(ctx, 4.6, 0, 2.6, fire, cast * 0.5); }
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(0.2, s * 4.3); ctx.quadraticCurveTo(-0.6, s * 2, 0.9, s * 0.7); } ink(ctx, dark, 1.1);
    ctx.beginPath(); ctx.moveTo(0.8, -0.6); ctx.lineTo(3.4, 0); ctx.lineTo(0.8, 0.6); ctx.closePath(); FS(ctx, clay);
    for (const s of [-1, 1]) ell(ctx, 1.9, s * 2.5, 1.2, 1.35, hollow);
    slab(ctx, 4.7, 0, 0.6 + cast * 0.3, 2.3 + cast * 0.4, 0.5); FS(ctx, hollow);
    if (awake > 0) {
      dots(ctx, [2, 2.5, 0.4 + awake * 0.55], fire, true); dots(ctx, [2.1, 2.4, 0.2 + awake * 0.2], T('#fff4c0'), true);
      if (cast > 0) { ctx.beginPath(); ctx.moveTo(4.7, -1.8); ctx.lineTo(4.7, 1.8); faint(ctx, fire, 0.7, cast); }
    }
    ctx.beginPath(); for (const y of [-1.2, 0, 1.2]) { ctx.moveTo(4.2, y); ctx.lineTo(5.2, y); } ink(ctx, clay, 0.4);
    // a firing crack; it splits wide when it falls
    ctx.beginPath(); ctx.moveTo(-6.6, -3.2); ctx.lineTo(-4.6, -3.6); ctx.lineTo(-3.4, -2.4);
    if (down) { ctx.lineTo(-1, -3.2); ctx.lineTo(0.6, -0.6); ctx.lineTo(3, -1.4); ctx.lineTo(4.4, 2.2); ctx.lineTo(6.6, 3); ctx.moveTo(0.6, -0.6); ctx.lineTo(-1, 2.6); ctx.lineTo(-3.4, 5.6); }
    ink(ctx, hollow, down ? 0.8 : 0.45);
    RS(ctx);
    // the taunt: rings that push out from it
    if (cast > 0 && !down) { hoop(ctx, 0, 0, 10 + (1 - cast) * 6, fire, 1.1, cast * 0.8); hoop(ctx, 0, 0, 8 + (1 - cast) * 3, fire, 0.7, cast * 0.5); }
    if (hit > 0.4) snap(ctx, 9.6, 0, 3, (hit - 0.4) * 1.6);
  };

  // ================= the hearth cricket =================
  function tegmen(ctx) { ctx.beginPath(); ctx.moveTo(0.6, -0.2); ctx.quadraticCurveTo(-1.6, 3.6, -6.2, 3.2); ctx.quadraticCurveTo(-9.2, 2.6, -9, 0.9); ctx.quadraticCurveTo(-5, 0.2, 0.6, -0.2); ctx.closePath(); }
  CUSTOM.hearthcricket = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const hit = jab(S.atk, 0.3), wind = S.wind, cast = S.cast, walk = down ? 0 : S.walk;
    const shell = P.cloth, legC = T(k.leg), ember = T(k.glow), hot = T(k.hot);
    const pulse = down ? 0 : 0.62 + 0.28 * sin(t * 3 + id) + cast * 0.5 + wind * 0.2;
    ctx.translate(hit * 2.2 - wind * 1, 0);
    // feelers, long and fine, swept out and back
    ctx.beginPath();
    for (const s of [-1, 1]) { const w = down ? 1.6 : sin(t * 1.9 + id + s) * 0.8; ctx.moveTo(5.8, s * 0.8); ctx.bezierCurveTo(9.4, s * 1.4, 10.6, s * (4.6 + w), 7.4 - (down ? 3 : 0), s * (8.6 + w)); }
    ink(ctx, OUT, 0.75 * L.pk()); ctx.beginPath();
    for (const s of [-1, 1]) { const w = down ? 1.6 : sin(t * 1.9 + id + s) * 0.8; ctx.moveTo(5.8, s * 0.8); ctx.bezierCurveTo(9.4, s * 1.4, 10.6, s * (4.6 + w), 7.4 - (down ? 3 : 0), s * (8.6 + w)); }
    ink(ctx, legC, 0.35);
    // four small legs, and the great jumping legs folded high at the knee
    for (const s of [-1, 1]) {
      const f = down ? 0.7 : 1;
      limb(ctx, 2.8, s * 1.8, 4.2 + s * walk, s * 4.4 * f, 0.8, legC); limb(ctx, 4.2 + s * walk, s * 4.4 * f, 5.9 + s * walk * 1.6, s * 5.2 * f, 0.6, legC);
      limb(ctx, 1.2, s * 2, 1 - s * walk, s * 4.9 * f, 0.8, legC); limb(ctx, 1 - s * walk, s * 4.9 * f, -0.4 - s * walk * 1.6, s * 6.3 * f, 0.6, legC);
      const kx = -3.9 + s * walk * 0.9 - wind * 0.8, ky = (6.6 + wind * 0.9 - hit * 1) * (down ? 0.8 : 1), fx = down ? -6.6 : -9.6 - s * walk * 1.4 + hit * 1.6, fy = down ? 8.6 : 5.4 + wind * 0.6;
      limb(ctx, -0.2, s * 2.2, kx, s * ky, 2.3, shell); limb(ctx, kx, s * ky, fx, s * fy, 0.85, legC);
      ctx.beginPath(); ctx.moveTo(-1.2, s * 3.2); ctx.lineTo(kx + 0.7, s * (ky - 0.9)); ink(ctx, P.clothL, 0.45);
    }
    // the abdomen: a coal that glows through its plates
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-7.4, s * 1.2); ctx.lineTo(-10.4, s * (2.4 + (down ? 0 : sin(t * 2 + id) * 0.3))); } ink(ctx, legC, 0.5);
    if (pulse > 0) glow(ctx, -3.6, 0, 6.4 + pulse * 1.6, ember, 0.3 * pulse);
    ell(ctx, -3.4, 0, 4.9, 3.6, down ? shell : T(k.belly));
    if (pulse > 0) { glow(ctx, -3.6, 0, 3.6, hot, 0.5 * Math.min(1.2, pulse)); }
    ctx.beginPath(); for (const x of [-1.2, -2.9, -4.6, -6.2]) { const q = (x + 3.4) / 4.9, h = 3.5 * Math.sqrt(Math.max(0, 1 - q * q)); ctx.moveTo(x, -h); ctx.quadraticCurveTo(x - 0.9, 0, x, h); }
    ink(ctx, down ? P.clothD : T(k.bandC), 0.6);
    // wing covers: folded along the back, raised and thrumming when it sings
    const lift = down ? 0.25 : cast > 0 ? 0.62 + sin(t * 46 + id) * 0.1 : 0.03 + wind * 0.12;
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(0.6, s * 0.5); ctx.scale(1, s); RT(ctx, -lift);
      if (cast > 0 && !down) { ctx.rotate(0.2); tegmen(ctx); tint(ctx, shell, 0.22); ctx.rotate(-0.4); tegmen(ctx); tint(ctx, shell, 0.22); ctx.rotate(0.2); }
      tegmen(ctx); tint(ctx, P.clothL, 0.86); ink(ctx, L.inkOf(shell), 0.6 * L.pk());
      ctx.beginPath(); ctx.moveTo(0, 0.4); ctx.quadraticCurveTo(-4, 1.4, -8.4, 1.3); ctx.moveTo(-2, 1); ctx.lineTo(-3.4, 2.9); ctx.moveTo(-4.6, 1.3); ctx.lineTo(-6, 2.9); ink(ctx, P.clothD, 0.4);
      RS(ctx);
    }
    // the saddle behind the head, and the head
    ell(ctx, 1.7, 0, 2.6, 3, shell);
    ctx.beginPath(); ctx.ellipse(2, -0.9, 1.4, 1, 0, 0, TAU); tint(ctx, P.clothL, 0.6);
    ctx.beginPath(); ctx.arc(1.7, 0, 2.2, 2.2, 4.08); ink(ctx, P.trim, 0.55);
    ell(ctx, 4.7, 0, 2, 2.3, shell);
    eyes(ctx, S, 5.3, 1.55, 0.72, k.eye, cast * 0.8);
    if (down) return;
    for (let i = 0; i < 2; i++) { const ph = (t * 0.6 + i / 2 + id * 0.21) % 1; glow(ctx, -4 - ph * 3 + sin(t * 2 + i * 3) * 1.2, (i ? 1 : -1) * (2 + ph * 5), 0.5 * (1 - ph) + 0.2, hot, 0.9 * (1 - ph)); }      // sparks off the coal
    if (hit > 0.4) snap(ctx, 7.2, 0, 2.4, (hit - 0.4) * 1.6);
    // the song: ripples off each wing
    if (cast > 0) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const q = (1 - cast) * 1.3 + i * 0.22; if (q > 1) continue;
      ctx.beginPath(); ctx.arc(-3.6, s * 2, 4.4 + q * 8, s * PI / 2 - 0.75, s * PI / 2 + 0.75); faint(ctx, i % 2 ? hot : ember, 0.9, (1 - q) * Math.min(1, cast * 3));
    }
  };

  // ================= the ash jackal =================
  const TLQ = spine(10);
  CUSTOM.ashjackal = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const bite = S.atk >= 0 ? sin(Math.min(1, S.atk * 1.6) * PI) : 0, wind = S.wind, cast = S.cast, walk = down ? 0 : S.walk;
    const soot = T(k.soot), ember = T(k.glow), pale = T(k.belly);
    ctx.translate(bite * 3.2 - wind * 1.7, 0);
    // the tail: a thin brush carried low, its end dipped in soot
    const sw = down ? 2.4 : sin(t * (GAMP > 0 ? 6 : 1.8) + id) * (GAMP > 0 ? 1.3 : 0.7) - wind * 0.6;
    for (let i = 0; i < 6; i++) { const s = i / 5; TLQ.x[i] = -5.4 - s * 7.4; TLQ.y[i] = sw * s * s; TLQ.w[i] = [0.7, 1.1, 1.35, 1.3, 1, 0.45][i]; }
    TLQ.n = 6; ribbon(ctx, TLQ, P.cloth);
    ctx.beginPath(); ctx.ellipse(TLQ.x[5] + 0.9, TLQ.y[5] - sw * 0.1, 1.9, 0.95, Math.atan2(TLQ.y[5] - TLQ.y[4], TLQ.x[5] - TLQ.x[4]), 0, TAU); ctx.fillStyle = soot; ctx.fill();
    // long legs in black stockings; it goes low on bent legs when it stalks
    LG.fx = 3.1; LG.hx = -3.9; LG.root = 1.1; LG.out = 3.1 + wind * 0.5; LG.outH = 3 + wind * 0.7; LG.set = 1; LG.reach = bite * 1.6 - wind * 0.4; LG.push = bite * 1.8; LG.stride = 2.9; LG.w = 1; LG.paw = 0.68; LG.col = soot; LG.colH = soot; LG.sock = soot;
    legs4(ctx, S, LG);
    // lean: a deep chest, a tucked waist, narrow hips
    sym(ctx, [5.6, 0, 4.6, -2.7, 1.2, -2.5, -2.2, -1.5, -5, -2.2, -6.8, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(3.3, 0, 1.3, 1.6, 0, 0, TAU); tint(ctx, pale, 0.7);
    // the dark saddle down its back, and the embers that never quite went out
    sym(ctx, [3.2, 0, 1.4, -1.5, -2.6, -0.8, -5.6, -1, -6.2, 0]); tint(ctx, P.clothD, 0.8);
    if (!down) for (let i = 0; i < 4; i++) { const x = 1.8 - i * 2.1, f = 0.55 + 0.45 * sin(t * 5 + i * 2.3 + id); glow(ctx, x, (i % 2 ? 0.4 : -0.4), 1.3 + f * 0.5 + cast, ember, 0.3 + f * 0.25); dots(ctx, [x, i % 2 ? 0.4 : -0.4, 0.3 + f * 0.14], T(k.hot)); }
    // the head, carried low and forward: a narrow muzzle, ears too big for it
    SV(ctx); ctx.translate(5.9 + bite * 1.3 + wind * 0.5, walk * 0.25); RT(ctx, S.look * 0.6);
    const back = wind * 0.5 + bite * 0.3 + (down ? 0.6 : 0);
    for (const s of [-1, 1]) {
      poly(ctx, [-0.8, s * 0.7, -2.2 - back * 2, s * (4.7 - back * 1.4), -0.6 - back, s * (4 - back), 1.1, s * 2.2], P.cloth);
      poly(ctx, [-0.7, s * 1.3, -1.8 - back * 1.8, s * (3.9 - back * 1.3), 0.5, s * 2.2], T(k.ear), true);
    }
    sym(ctx, [6.6, 0, 3, -0.9, 1.2, -2.6, -1.6, -2.2, -2.2, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(3.3, 0, 1.7, 0.72, 0, 0, TAU); tint(ctx, pale, 0.85);
    ctx.beginPath(); ctx.moveTo(-1.4, 0); ctx.lineTo(1.4, 0); faint(ctx, P.clothD, 1.1, 0.7);
    dots(ctx, [5.1, 0, 0.5], T('#1a1416'));
    eyes(ctx, S, 1.3, 1.25, 0.5, k.eye, wind * 0.8 + cast);
    if (bite > 0.3) dots(ctx, [4.7, 0.8, 0.36], T('#ffffff'), true);
    snap(ctx, 5.2, 0, 2.5, bite);
    RS(ctx);
    if (cast > 0 && !down) hoop(ctx, 0, 0, 8 + (1 - cast) * 6, ember, 0.9, cast * 0.7);
  };

  // ================= the copper mongoose =================
  const MG = spine(12), MT = spine(10), MTW = [1.5, 2, 2.15, 2, 1.7, 1.3, 0.9, 0.45];
  CUSTOM.mongoose = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const bite = jab(S.atk, 0.25), wind = S.wind, cast = S.cast, dodge = cast > 0 ? sin(cast * PI) : 0;
    const run = down ? 0 : Math.min(1, GAMP), beat = t * 12.4 + id * 1.7, side = id & 1 ? 1 : -1;
    const gather = Math.max(run * (0.5 + 0.5 * sin(beat)), wind * 0.8), reach = run * (0.5 - 0.5 * sin(beat)), lk = down ? 0 : S.look;
    const pale = T(k.belly), dark = T(k.band), paw = T(k.paw);
    const n = 9;
    // it bounds straight ahead, back arched up short and let go long (no weaving: user, 2026-12-21), and bows clean aside when it dodges
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      MG.x[i] = (5.2 - s * 10.6) * (1 + reach * 0.12 - gather * 0.2) + bite * 3.2 * (1 - s * 0.6) - wind * 1.5 * (1 - s);
      MG.y[i] = lk * 1.5 * (1 - s) * (1 - s) + side * dodge * (4.4 * sin(s * PI * 0.85 + 0.25) - 1) + (down ? sin(s * 3 + id) * 1.6 : 0);
      MG.w[i] = 1.45 + 1.25 * sin(PI * Math.min(1, s * 1.12 + 0.04)) * (1 + gather * 0.26 - reach * 0.08) + (s > 0.6 && s < 0.95 ? 0.3 : 0);
    }
    MG.n = n;
    for (let i = 0; i < 8; i++) {
      const s = i / 7;
      MT.x[i] = MG.x[n - 1] - 0.4 - s * (11 + reach * 1.2 - gather * 1.4); MT.y[i] = MG.y[n - 1] * (1 - s) + (run ? sin(beat - s * 1.4) * 0.7 * run : sin(t * 1.7 + id - s * 1.6) * 1.1) * s - side * dodge * 4 * s * s + (down ? sin(s * 2.4 + id) * 2.6 * s : 0);
      MT.w[i] = MTW[i];
    }
    MT.n = 8;
    // where it stood a moment ago
    if (dodge > 0.1 && !down) {
      SV(ctx); ctx.translate(0, -side * dodge * 3.6); ctx.globalAlpha = L.alpha() * 0.22 * dodge; ribbon(ctx, MG, P.clothL, true); ribbon(ctx, MT, P.clothL, true); ctx.globalAlpha = L.alpha(); RS(ctx);
      ctx.beginPath(); for (const x of [3, -1, -5]) { ctx.moveTo(x, -side * 5.6 * dodge); ctx.lineTo(x - 0.6, -side * 2.6 * dodge); } faint(ctx, T('#ffffff'), 0.6, 0.5 * dodge);
    }
    // the tail: a bottle-brush, ringed, black at the end
    ribbon(ctx, MT, P.cloth);
    bands(ctx, MT, 1, 5, 1, dark, 0.95, 0.9);
    ctx.beginPath(); dirAt(MT, 7); ctx.ellipse(MT.x[7] + FX * 0.9, MT.y[7] + FY * 0.9, 1.7, 0.85, Math.atan2(FY, FX), 0, TAU); ctx.fillStyle = paw; ctx.fill();
    // short quick legs, the pairs together: hind feet landing by the fore, then the fore reaching
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, i = hind ? 7 : 2; dirAt(MG, i);
      const st = down ? 0 : (hind ? gather * 2.8 - reach * 2.8 : reach * 3 - gather * 1.8) + s * run * 0.4 + (hind ? -0.6 : 0.7) + (hind ? -bite : bite) * 1.4;
      const bx = MG.x[i] - FY * s * 1.2, by = MG.y[i] + FX * s * 1.2, o = down ? 4.2 : 3.4, px = MG.x[i] - FY * s * o + FX * st, py = MG.y[i] + FX * s * o + FY * st;
      limb(ctx, bx, by, px, py, 1.1, P.clothD); ell(ctx, px + FX * 0.3, py + FY * 0.3, 0.95, 0.72, paw, Math.atan2(FY, FX));
    }
    // the coat: pale under, copper over, a bright line down the back and dark bars across the hindquarters
    ribbon(ctx, MG, pale);
    ribbon(ctx, MG, P.cloth, true, 0.8);
    bands(ctx, MG, 4, 7, 1, dark, 0.7, 0.72);
    ctx.beginPath(); ctx.moveTo(MG.x[1], MG.y[1]); for (let i = 2; i < n - 1; i++) ctx.lineTo(MG.x[i], MG.y[i]); faint(ctx, T(k.sheen), 0.9, 0.75);
    // the head: small round ears, a pointed pink nose, quick red eyes
    dirAt(MG, 0);
    SV(ctx); ctx.translate(MG.x[0], MG.y[0]); RT(ctx, Math.atan2(FY, FX) + S.look * 0.6);
    for (const s of [-1, 1]) { ell(ctx, -0.3, s * 1.9, 0.95, 0.85, P.clothD); dots(ctx, [-0.2, s * 1.85, 0.42], T(k.ear)); }
    sym(ctx, [6, 0, 3, -1.1, 0.8, -2.5, -1.6, -1.9, -2, 0]); FS(ctx, P.cloth);
    ctx.beginPath(); ctx.ellipse(2.9, 0, 1.5, 0.75, 0, 0, TAU); tint(ctx, pale, 0.9);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(3.4, s * 0.6); ctx.lineTo(3, s * 2.9); ctx.moveTo(3.6, s * 0.6); ctx.lineTo(4.2, s * 2.5); } faint(ctx, T('#ffffff'), 0.25, 0.8);
    dots(ctx, [4.55, 0, 0.48], T(k.nose));
    eyes(ctx, S, 1.5, 1.2, 0.5, k.eye, 0.5 + wind * 0.6 + cast);
    if (bite > 0.3) dots(ctx, [4.2, 0.7, 0.32], T('#ffffff'), true);
    snap(ctx, 4.8, 0, 2.3, bite);
    RS(ctx);
  };

  // ================= the needle wasp =================
  const WA = spine(8), WAW = [0.45, 1.5, 2.25, 2.2, 1.6, 0.8, 0.3];
  CUSTOM.needlewasp = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const atk = S.atk, hit = jab(atk, 0.2), wind = S.wind, cast = S.cast;
    const amber = P.trim, steel = T(k.needle), ven = T(k.venom), wingC = T(k.wing);
    const bob = down ? 0 : sin(t * 3.1 + id), curl = down ? 0.15 : clamp01(0.5 - wind * 0.5 + hit * 0.5 + cast * 0.2);
    ctx.translate(hit * 1.6 - wind * 1, 0);
    // the needle, carried forward under the body: drawn back to aim, whipped out to fire
    const tip = down ? 7.4 : 10.4 + hit * 4.4 - wind * 3.6 + bob * 0.2;
    line(ctx, 0.5, 0, tip - 1, 0, OUT, 1.9 * L.pk()); line(ctx, 0.5, 0, tip - 1, 0, T(k.sheath), 1.1);
    poly(ctx, [tip - 3.4, -0.55, tip + 1.6, 0, tip - 3.4, 0.55], steel);
    if (!down) { glow(ctx, tip + 1.2, 0, 0.8 + wind * 1.2 + cast, ven, 0.45 + wind * 0.4); }
    // six thin legs, trailing
    ctx.beginPath();
    for (const s of [-1, 1]) {
      const d = down ? 1.3 : 1 + bob * 0.05;
      ctx.moveTo(2.6, s * 1.4); ctx.lineTo(4.2, s * 3.5 * d); ctx.lineTo(3.2, s * 5 * d);
      ctx.moveTo(1.6, s * 1.6); ctx.lineTo(0.6, s * 4.1 * d); ctx.lineTo(-1.2, s * 5.2 * d);
      ctx.moveTo(0.6, s * 1.4); ctx.lineTo(-2.4, s * 3.3 * d); ctx.lineTo(-5, s * 3.7 * d);
    }
    inked(ctx, T(k.leg), 0.5);
    // the abdomen on its thread of a waist: long when it hangs back, short when it is tucked under to shoot
    const len = 10.4 * (1 - curl * 0.52), sway = down ? 1.4 : sin(t * 2.2 + id) * 0.5;
    for (let i = 0; i < 7; i++) { const s = i / 6; WA.x[i] = -0.6 - s * len; WA.y[i] = sway * s * s; WA.w[i] = WAW[i] * (1 + curl * 0.22); }
    WA.n = 7;
    ribbon(ctx, WA, P.cloth);
    bands(ctx, WA, 2, 5, 1, amber, 1.15 - curl * 0.3, 0.86);
    ctx.beginPath(); ctx.moveTo(WA.x[1], WA.y[1] - 0.5); ctx.lineTo(WA.x[4], WA.y[4] - 0.7); faint(ctx, T('#ffffff'), 0.4, 0.4);
    // four narrow wings, a blur of amber
    const fl = down ? 0 : sin(t * 38 + id * 2);
    for (const s of [-1, 1]) for (let w = 1; w >= 0; w--) {
      const wl = w ? 7.4 : 11, a = (w ? 2.5 : 1.95) + (down ? (w ? 0.3 : 0.55) : fl * 0.12 - wind * 0.15 + hit * 0.2);
      SV(ctx); ctx.translate(1.9 - w * 1, s * 1.1); ctx.scale(1, s); RT(ctx, a);
      if (!down) { ctx.rotate(-fl * 0.32); gauze(ctx, wl, 1.7); tint(ctx, wingC, 0.16); ctx.rotate(fl * 0.32); }
      gauze(ctx, wl, 1.7); tint(ctx, wingC, down ? 0.4 : 0.5); faint(ctx, T(k.vein), 0.45, 0.9);
      ctx.beginPath(); ctx.moveTo(0.5, -0.1); ctx.lineTo(wl * 0.94, -0.3); ctx.moveTo(wl * 0.4, -0.1); ctx.lineTo(wl * 0.78, 0.9); faint(ctx, T(k.vein), 0.3, 0.8);
      RS(ctx);
    }
    // thorax and head
    ell(ctx, 1.6, 0, 2.6, 2.15, P.cloth);
    dots(ctx, [0.5, 0.95, 0.55, 2.7, 1.1, 0.45], amber, true);
    ctx.beginPath(); ctx.ellipse(1.9, -0.7, 1.2, 0.6, 0, 0, TAU); tint(ctx, T('#ffffff'), 0.22);
    SV(ctx); ctx.translate(4.5, 0); RT(ctx, S.look * 0.5);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1, s * 0.7); ctx.lineTo(2.6, s * 2.1); ctx.lineTo(4.9, s * (2.5 + (down ? 0.8 : bob * 0.3))); } inked(ctx, T(k.leg), 0.45);
    ell(ctx, 0, 0, 1.7, 2.15, P.cloth);
    poly(ctx, [1.2, -0.7, 2.3, 0, 1.2, 0.7], amber, true);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(0.35, s * 1.35, 1.05, 0.85, s * 0.5, 0, TAU); ctx.fillStyle = down ? P.clothD : T(k.eye); ctx.fill(); ink(ctx, OUT, 0.4); }
    if (!down) dots(ctx, [0.5, -1.6, 0.26, 0.5, 1.1, 0.26], T('#ffffff'));
    RS(ctx);
    if (down) return;
    // three stings, one after the other
    if (atk >= 0) for (let i = 0; i < 3; i++) {
      const q = atk * 1.7 - i * 0.24; if (q <= 0 || q >= 1) continue;
      const x = 13 + q * 14, y = (i - 1) * 1.5 * q;
      glow(ctx, x + 1.4, y, 1.2, ven, 0.5 * (1 - q)); line(ctx, x - 2.2, y, x + 1.6, y, OUT, 1); line(ctx, x - 2.2, y, x + 1.6, y, steel, 0.5);
    }
    if (cast > 0) hoop(ctx, 0, 0, 8 + (1 - cast) * 6, ven, 0.9, cast * 0.7);
  };

  // ================= the cinder imp =================
  const IMP_CRACK = [1.6, -2.2, 0.2, -1.2, 0.8, 0, -0.8, 0.9, -0.2, 2.4, -2.2, -1.6, -1, -0.6, -2.4, 0.8, -1.6, 2.2];
  CUSTOM.cinderimp = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, hit = jab(atk, 0.25), wind = S.wind, cast = S.cast, walk = down ? 0 : S.walk;
    const soot = P.cloth, crack = T(k.crack), hot = T(k.hot), horn = T(k.horn);
    const hold = down ? 0 : Math.max(wind, cast * (1 - hit)), pulse = down ? 0 : 0.6 + 0.3 * sin(t * 4 + id) + hold * 0.4;
    const fire = [T('#ff5a1e'), T('#ffa62a'), T('#fff0a0')];
    ctx.translate(hit * 1.6 - wind * 0.9, 0);
    // the whip of a tail, a live coal at its end
    const sw = down ? 2.2 : sin(t * 2.6 + id) * 2.2 + walk * 1.2, tx = -10.6 + abs(sw) * 0.3, ty = sw * 1.3;
    ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.bezierCurveTo(-5.4, -sw * 1.4, -7.6, sw * 2.2, tx, ty); inked(ctx, soot, 1.15);
    poly(ctx, [tx + 1, ty - 0.9, tx - 1.9, ty + sw * 0.2, tx + 1, ty + 0.9], T(k.coal));
    if (!down) { glow(ctx, tx - 0.4, ty, 1.9 + pulse * 0.6, crack, 0.5); dots(ctx, [tx - 0.3, ty, 0.5], hot); }
    // clawed feet
    for (const s of [-1, 1]) { const fx = 0.6 + s * walk * 2.4; ell(ctx, fx, s * 2.3, 1.7, 1.15, P.clothD); ctx.beginPath(); for (const c of [-0.6, 0, 0.6]) { ctx.moveTo(fx + 1.5, s * 2.3 + c); ctx.lineTo(fx + 2.4, s * 2.3 + c * 1.3); } ink(ctx, horn, 0.4); }
    // thin arms: the hands cup a flame, then throw it
    for (const s of [-1, 1]) {
      let hx = 2.8 + sin(t * 2.2 + id + s) * 0.3 - s * walk * 1.2, hy = 4.5;
      if (down) { hx = 0.4; hy = 6; }
      else { hx = lerp(hx, 5.2, hold) + hit * 2.6; hy = lerp(hy, 1.9, hold) + hit * 1.4; }
      const ex = (1 + hx) / 2 - 0.9, ey = (3 + hy) / 2 + 1.1;
      limb(ctx, 0.6, s * 3, ex, s * ey, 1.2, soot); limb(ctx, ex, s * ey, hx, s * hy, 1, soot);
      ell(ctx, hx + 0.3, s * hy, 0.95, 0.85, P.clothD);
    }
    // the body, cracked like a banked fire
    if (pulse > 0) glow(ctx, -0.4, 0, 4.6, crack, 0.22 * pulse);
    ell(ctx, -0.5, 0, 3.1, 3.7, soot);
    ctx.beginPath(); for (let i = 0; i < IMP_CRACK.length; i += 6) { ctx.moveTo(IMP_CRACK[i], IMP_CRACK[i + 1]); ctx.lineTo(IMP_CRACK[i + 2], IMP_CRACK[i + 3]); ctx.lineTo(IMP_CRACK[i + 4], IMP_CRACK[i + 5]); }
    if (down) ink(ctx, P.clothD, 0.5); else { faint(ctx, crack, 1.3, 0.35 * pulse); ink(ctx, crack, 0.55); faint(ctx, hot, 0.25, pulse); }
    // the head: bat ears, two small horns, a grin full of fire
    SV(ctx); ctx.translate(1.7, 0); RT(ctx, S.look * 0.7);
    const ea = down ? 0.5 : sin(t * 1.7 + id) * 0.12 - hold * 0.25;
    for (const s of [-1, 1]) {
      poly(ctx, [0.6, s * 1.8, -1.4 - ea * 2, s * (5.9 - ea), -1.9, s * 3.6, -1.6, s * 1.4], soot);
      poly(ctx, [0.1, s * 2.2, -1.2 - ea * 1.6, s * (4.9 - ea), -1.3, s * 2.4], T(k.ear), true);
    }
    ell(ctx, 0.5, 0, 2.8, 2.7, soot);
    ctx.beginPath(); ctx.moveTo(-1.6, -0.4); ctx.lineTo(-0.4, 0.3); ctx.lineTo(0.5, -0.3); if (down) ink(ctx, P.clothD, 0.45); else ink(ctx, crack, 0.45);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.6, s * 1.9); ctx.quadraticCurveTo(2.6, s * 3.4, 4, s * 2.2); ctx.quadraticCurveTo(2.8, s * 2.3, 1.7, s * 1.2); ctx.closePath(); FS(ctx, horn); }
    if (down) { ctx.beginPath(); ctx.moveTo(1.6, -1.5); ctx.lineTo(2.6, -0.9); ctx.moveTo(1.6, 1.5); ctx.lineTo(2.6, 0.9); ink(ctx, OUT, 0.45); RS(ctx); return; }
    // slanted eyes like coals
    glow(ctx, 2.1, -1.05, 1.5 + hold, hot, 0.4); glow(ctx, 2.1, 1.05, 1.5 + hold, hot, 0.4);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(2.1, s * 1.05, 0.85, 0.5, s * 0.5, 0, TAU); ctx.fillStyle = hot; ctx.fill(); }
    dots(ctx, [2.35, 1, 0.24], T('#fff8d0'), true);
    ctx.beginPath(); ctx.arc(1.4, 0, 1.9, -0.42, 0.42); ink(ctx, crack, 0.5);
    RS(ctx);
    // embers off its back
    for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i / 2 + id * 0.19) % 1; glow(ctx, -2 - ph * 5, sin(t * 2.4 + i * 3) * 2.6, 0.5 * (1 - ph) + 0.2, hot, 0.9 * (1 - ph)); }
    // the flame between its hands, and the fireball it becomes
    if (hold > 0.1) flame(ctx, 5.9, 0, 0.3 + hold * 0.55, t, id + 3, fire);
    if (atk >= 0 && atk < 0.75) {
      const x = 7.6 + atk * 16;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 1.9, sin(t * 20 + i) * 0.4, 1.3 - i * 0.25, fire[1], 0.5 * (1 - atk));
      flame(ctx, x, 0, 0.62, t, id + 7, fire);
    }
    if (cast > 0) hoop(ctx, 5.9, 0, 3 + (1 - cast) * 5, fire[1], 0.9, cast * 0.7);
  };

  // ================= the bog toad =================
  const WARTS = [-4.8, -4.6, 1, -1.6, -6.2, 0.85, 1.6, -5.2, 0.9, -5.6, -1.2, 0.8, -2.4, -2.4, 1.15, 0.8, -2, 0.75, -6.2, 2.2, 0.9, -3.4, 4.6, 1.05, 0.4, 5.9, 0.9, 2.6, 2.6, 0.7, -1.2, 1.6, 0.7, 3.4, -2.6, 0.6, -0.4, 3.8, 0.6];
  const MOSS = [-4.4, 1.2, 1.5, -3, 2.6, 1.3, -5, 3, 1.2, -3.6, 0.2, 1.1, -1.4, -4.4, 1.2, -2.8, -5, 1];
  function webfoot(ctx, x, y, a, len, spread, skin, web) {
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = -1; i <= 1; i++) { const b = a + i * spread, l = i ? len * 0.9 : len; ctx.lineTo(x + cos(b) * l, y + sin(b) * l); if (i < 1) ctx.lineTo(x + cos(b + spread * 0.5) * len * 0.62, y + sin(b + spread * 0.5) * len * 0.62); }
    ctx.closePath(); FS(ctx, web);
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { const b = a + i * spread, l = i ? len * 0.9 : len; ctx.moveTo(x, y); ctx.lineTo(x + cos(b) * l, y + sin(b) * l); } ink(ctx, skin, 0.8);
  }
  CUSTOM.bogtoad = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, hit = jab(atk, 0.3), wind = S.wind, cast = S.cast;
    const hop = down ? 0 : abs(S.walk), br = down ? 0 : sin(t * 1.9 + id);
    const gape = down ? 0 : Math.max(clamp01(cast * 2.2), hit * 0.7, wind * 0.25), lash = down ? 0 : cast > 0 ? sin(clamp01(1.25 - cast * 1.25) * PI) : hit * 0.45;
    const mud = P.cloth, dark = P.clothD, pale = T(k.throat), moss = T(k.moss), mossD = T(mix(k.moss, '#000000', 0.35)), pink = T(k.tongue);
    ctx.translate(hit * 1.3 - wind * 0.7 - (cast > 0 ? 0.6 : 0), 0);
    // heavy hind legs folded at its sides, webbed feet; short bowed forelegs
    for (const s of [-1, 1]) {
      const kx = down ? -4 : -0.6 - hop * 1.4, ky = down ? 11.4 : 10.2 - hop * 0.8, ax = down ? -9 : -6.2 - hop * 2.6, ay = down ? 11 : 10.3 - hop * 1.2;
      limb(ctx, -3.8, s * 6, kx, s * ky, 3.3, dark); limb(ctx, kx, s * ky, ax, s * ay, 2.5, dark);
      webfoot(ctx, ax, s * ay, s * (PI - 0.5), 3.6, 0.52, dark, T(k.web));
      const hx = down ? 6.4 : 6.6 + hop * 1.2, hy = down ? 10.4 : 9.2;
      limb(ctx, 3.6, s * 6.2, 4.6, s * 8.6, 2.5, dark); limb(ctx, 4.6, s * 8.6, hx, s * hy, 2, dark);
      webfoot(ctx, hx, s * hy, s * 0.35, 2.7, 0.6, dark, T(k.web));
    }
    // the lower jaw and pale throat: it drops open, all pink inside
    const jx = 8.6 + gape * 3 + wind * 0.5 + br * 0.15;
    sym(ctx, [jx + 1.2, 0, jx - 0.6, -5.6 - wind, 3.4, -7.6, 0, 0]); FS(ctx, pale);
    if (gape > 0.1) {
      sym(ctx, [jx + 0.2, 0, jx - 1, -4.4, 5.4, -5.4, 4.6, 0]); ctx.fillStyle = T(k.maw); ctx.fill();
      if (lash < 0.15) ell(ctx, jx - 2.2, 0, 1.9, 2.5, pink);                                   // the tongue, bunched and ready
    }
    // the tongue, out and back
    if (lash > 0.05) {
      const len = lash * 16, x0 = jx - 2, wob = sin(t * 30) * 0.5 * lash;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.quadraticCurveTo(x0 + len * 0.5, wob * 2, x0 + len, 0); inked(ctx, pink, 1.7);
      ell(ctx, x0 + len + 0.8, 0, 2, 1.8, pink); ctx.beginPath(); ctx.ellipse(x0 + len + 0.5, -0.5, 0.8, 0.5, 0, 0, TAU); tint(ctx, T('#ffffff'), 0.6);
    }
    // the body: wider than it is long, flat-headed
    sym(ctx, [9, 0, 8, -5.4 - wind * 0.5, 3.4, -8.8 - br * 0.25, -3, -9.6 - br * 0.3, -7.6, -6.2, -8.8, 0]); FS(ctx, mud);
    sym(ctx, [5.6, 0, 3.6, -4.2, -2, -5.4, -6.4, -3, -7, 0]); tint(ctx, P.clothL, 0.32);
    ctx.beginPath(); ctx.moveTo(6.2, -5.4); ctx.quadraticCurveTo(8.4, 0, 6.2, 5.4); faint(ctx, dark, 0.6, 0.8);
    // warts, each with its own light
    dots(ctx, WARTS, dark);
    ctx.beginPath(); for (let i = 0; i < WARTS.length; i += 3) { const r = WARTS[i + 2] * 0.62, x = WARTS[i] - r * 0.3, y = WARTS[i + 1] - r * 0.35; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fillStyle = mud; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < WARTS.length; i += 3) { const r = WARTS[i + 2] * 0.26, x = WARTS[i] - WARTS[i + 2] * 0.4, y = WARTS[i + 1] - WARTS[i + 2] * 0.45; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } tint(ctx, T('#f0f0c0'), 0.7);
    // moss on its back, and the reeds that have taken root there
    dots(ctx, MOSS, mossD); ctx.beginPath(); for (let i = 0; i < MOSS.length; i += 3) { const r = MOSS[i + 2] * 0.72; ctx.moveTo(MOSS[i] - 0.25 + r, MOSS[i + 1] - 0.3); ctx.arc(MOSS[i] - 0.25, MOSS[i + 1] - 0.3, r, 0, TAU); } ctx.fillStyle = moss; ctx.fill();
    dots(ctx, [-4.8, 0.7, 0.4, -3.3, 2.1, 0.35, -1.7, -4.9, 0.35], T(mix(k.moss, '#ffffff', 0.4)));
    for (let i = 0; i < 3; i++) {
      const bx = -4.2 + i * 0.7, by = 1.2 + i * 0.9, a = 2.3 + i * 0.5 + (down ? 0.5 : sin(t * 1.5 + i * 1.3 + id) * 0.12), len = 5.2 - i * 0.7, ex = bx + cos(a) * len, ey = by + sin(a) * len;
      line(ctx, bx, by, ex, ey, OUT, 1.1 * L.pk()); line(ctx, bx, by, ex, ey, T(k.reed), 0.5);
      ell(ctx, bx + cos(a) * len * 0.82, by + sin(a) * len * 0.82, 1.5, 0.62, T(k.cattail), a);
    }
    ctx.beginPath(); ctx.moveTo(-4, 1.6); ctx.quadraticCurveTo(-6.4, 0.2, -8.4, 1.2); ctx.moveTo(-3.6, 2.2); ctx.quadraticCurveTo(-3.2, 5, -5, 6.6); inked(ctx, T(k.reed), 0.6);
    // the eyes, standing up from the flat head: gold, with a bar of a pupil
    for (const s of [-1, 1]) ell(ctx, 4.9, s * 4.7, 2.2, 2.1, mud);
    eyes(ctx, S, 5.2, 4.7, 1.3, k.eye, cast * 0.8, true);
    dots(ctx, [7.9, 0.9, 0.36], dark, true);
    if (cast > 0 && !down) hoop(ctx, 0, 0, 11 + (1 - cast) * 5, pink, 0.9, cast * 0.5);
    if (hit > 0.4 && cast <= 0) snap(ctx, 15.6, 0, 2.6, (hit - 0.4) * 1.6);
  };

  // ================= the prayer heron =================
  const HN = spine(8);
  function hwing(ctx, len, white, grey, dark) {
    // a wing from the shoulder, lying back: the long grey flight feathers past the white coverts
    ctx.beginPath(); ctx.moveTo(1, -0.9); ctx.quadraticCurveTo(-len * 0.3, 3.4, -len * 0.74, 2.6);
    ctx.lineTo(-len, 1.5); ctx.lineTo(-len * 0.9, 0.9); ctx.lineTo(-len * 0.97, 0.1); ctx.lineTo(-len * 0.84, -0.2); ctx.lineTo(-len * 0.88, -1); ctx.quadraticCurveTo(-len * 0.4, -1.5, 1, -0.9); ctx.closePath(); FS(ctx, grey);
    ctx.beginPath(); ctx.moveTo(1, -0.9); ctx.quadraticCurveTo(-len * 0.3, 3.3, -len * 0.7, 2.5); ctx.quadraticCurveTo(-len * 0.5, 0.6, -len * 0.66, -1.2); ctx.quadraticCurveTo(-len * 0.3, -1.4, 1, -0.9); ctx.closePath(); ctx.fillStyle = white; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-len * 0.66, 1.9); ctx.lineTo(-len * 0.93, 1.3); ctx.moveTo(-len * 0.62, 0.7); ctx.lineTo(-len * 0.9, 0.4); ctx.moveTo(-len * 0.62, -0.5); ctx.lineTo(-len * 0.82, -0.6);
    ctx.moveTo(-len * 0.16, 0.9); ctx.quadraticCurveTo(-len * 0.34, 1.5, -len * 0.5, 1.1); ink(ctx, dark, 0.4);
  }
  CUSTOM.prayerheron = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, hit = jab(atk, 0.22), wind = S.wind, cast = S.cast, walk = down ? 0 : S.walk;
    const bow = down ? 0 : smooth(clamp01(cast * 1.8)), white = P.cloth, grey = T(k.tip), gold = P.trim, legC = T(k.leg), shade = T(k.shade);
    ctx.translate(hit * 1 - wind * 0.5, 0);
    if (bow > 0) glow(ctx, 0.6, 0, 12 + sin(t * 3) * 0.6, gold, 0.1 + bow * 0.18);
    // long legs: all that shows from above is the spread toes, stepping slowly
    for (const s of [-1, 1]) {
      const fx = (down ? -3 : 1 + s * walk * 2.6), fy = s * (down ? 4.6 : 2.6);
      if (down) limb(ctx, -1, s * 1.6, fx, fy, 0.7, legC);
      ctx.beginPath(); for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(fx, fy); ctx.lineTo(fx + cos(a + s * 0.2) * 2.7, fy + sin(a + s * 0.2) * 2.7); } ctx.moveTo(fx, fy); ctx.lineTo(fx - 1.3, fy + s * 0.2);
      inked(ctx, legC, 0.55);
    }
    // a short grey tail
    poly(ctx, [-3.6, -1.5, -7, -1.2, -7.8, 0, -7, 1.2, -3.6, 1.5], grey);
    // wings: folded long down the back, half opened when it bows to pray
    const open = down ? 0.95 : bow * 0.72 + wind * 0.12 + abs(walk) * 0.04, wl = 9.8 + open * 3.6;
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(2.2 - open * 0.6, s * (1.9 + open * 0.5)); ctx.scale(1, s); RT(ctx, -open * 1.15 + (down ? s * 0.12 : 0));
      hwing(ctx, wl, white, grey, shade);
      RS(ctx);
    }
    // the body, with long loose plumes on the breast
    ell(ctx, 0.2, 0, 4.7, 3.1, white);
    ctx.beginPath(); ctx.moveTo(-3.6, -0.9); ctx.lineTo(-0.6, -0.5); ctx.moveTo(-3.9, 0.3); ctx.lineTo(-0.9, 0.5); ctx.moveTo(2.2, -1.5); ctx.quadraticCurveTo(3.6, -0.6, 4.4, -1.1); ctx.moveTo(2.2, 1.5); ctx.quadraticCurveTo(3.6, 0.6, 4.4, 1.1); ink(ctx, shade, 0.4);
    // the neck: an S held high; it straightens to stab, and folds right down in prayer
    const hx = down ? 8.6 : 8.9 + hit * 5 - wind * 1.6 - bow * 3.4, amp = down ? 2.6 : 1.5 * (1 - hit) + wind * 0.7 + bow * 0.8, nod = down ? 0 : sin(t * 1.3 + id) * 0.25;
    for (let i = 0; i < 6; i++) { const s = i / 5, q = 5 - i; HN.x[q] = lerp(3.4, hx, s); HN.y[q] = sin(s * TAU) * amp * (1 - s * 0.25) + (down ? s * 2.4 : nod * s); HN.w[q] = lerp(1.5, 0.95, s); }
    HN.n = 6; ribbon(ctx, HN, white);
    ctx.beginPath(); ctx.moveTo(HN.x[4], HN.y[4]); for (let i = 3; i >= 1; i--) ctx.lineTo(HN.x[i], HN.y[i]); faint(ctx, shade, 0.4, 0.6);
    // the head: a dagger of a bill, two fine plumes trailing from a thin gold crest
    dirAt(HN, 0);
    SV(ctx); ctx.translate(HN.x[0], HN.y[0]); RT(ctx, Math.atan2(FY, FX) * 0.6 + S.look * 0.5 + (down ? 0.3 : 0));
    const bl = 5.8 * (1 - bow * 0.55), pw = down ? 1.2 : sin(t * 1.6 + id) * 0.5;
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-0.4, s * 0.5); ctx.quadraticCurveTo(-3, s * (1 + pw * 0.3), -5.8 + bow, s * (1.5 + pw * s)); } inked(ctx, gold, 0.5);
    poly(ctx, [1.5, -0.62, 1.8 + bl, 0, 1.5, 0.62], T(k.bill));
    line(ctx, 1.8, 0, 1.4 + bl * 0.8, 0, T(k.billD), 0.3);
    ell(ctx, 0.6, 0, 1.75, 1.4, white);
    if (!down) glow(ctx, -0.1, 0, 2 + bow * 1.6, gold, 0.3 + bow * 0.35);
    ctx.beginPath(); ctx.ellipse(0.1, 0, 0.95, 1.2, 0, PI * 0.5, PI * 1.5); inked(ctx, gold, 0.6);
    dots(ctx, [-0.85, 0, 0.42], T(k.gem));
    eyes(ctx, S, 1.3, 0.95, 0.4, k.eye, 0);
    snap(ctx, 2 + bl, 0, 2.2, hit > 0.5 ? (hit - 0.5) * 2 : 0);
    RS(ctx);
    if (down) return;
    // the prayer: a ring of light and motes rising from it
    if (cast > 0) {
      hoop(ctx, 0.6, 0, 8 + (1 - cast) * 7, gold, 1, cast * 0.8);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * 1.2, r = 6 + (1 - cast) * 5; glow(ctx, 0.6 + cos(a) * r, sin(a) * r, 0.7, T('#fff4c8'), cast); }
    }
  };

  // ================= the red lynx =================
  const LYNX_SPOT = [-4.6, 2.1, 0.5, -3.2, 1.3, 0.42, -2.9, 2.6, 0.45, -1.4, 1.9, 0.45, 0.2, 1.4, 0.4, 0.4, 2.4, 0.42, 2, 1.9, 0.42, 3.4, 1.5, 0.36, -5.2, 0.9, 0.36];
  CUSTOM.redlynx = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    gait(S);
    const atk = S.atk, hit = jab(atk, 0.3), cast = S.cast, cr = down ? 0 : S.wind, leap = down ? 0 : Math.max(hit, cast > 0 ? sin(cast * PI) : 0);
    const pale = T(k.belly), spot = T(k.spot), blk = T('#1c1614'), walk = down ? 0 : S.walk;
    const Lf = 1 - cr * 0.17 + leap * 0.24, Wd = 1 + cr * 0.16 - leap * 0.1;
    ctx.translate(leap * 3.8 - cr * 2.2, 0);
    // streaks of the leap
    if (leap > 0.3) { ctx.beginPath(); for (const y of [-3, 0, 3]) { ctx.moveTo(-9 * Lf - (y ? 0 : 2), y); ctx.lineTo(-9 * Lf - 6 * leap - (y ? 0 : 2), y); } faint(ctx, T('#ffffff'), 0.7, (leap - 0.3) * 0.7); }
    // a bobbed tail, black at the tip; it twitches
    const tw = down ? 1 : sin(t * 4.4 + id) * Math.max(0, sin(t * 0.9 + id)) * 1.3 + cr * sin(t * 14) * 0.7, tx = -6 * Lf;
    limb(ctx, tx, 0, tx - 2.4, tw, 1.8, P.cloth); ell(ctx, tx - 3, tw * 1.2, 1.15, 1.05, blk);
    // big paws on strong legs: gathered under it for the spring, thrown out in the leap
    for (let j = 0; j < 4; j++) {
      const s = j & 1 ? 1 : -1, hind = j > 1, st = (hind ? -walk : walk) * s * 2.6;
      const bx = (hind ? -3.6 : 3) * Lf, px = hind ? bx - 0.8 + st - leap * 4.8 + cr * 1.8 : bx + 1.2 + st + leap * 4.6 - cr * 0.6, py = s * (down ? 4.6 : hind ? 3.7 + cr * 0.7 - leap * 1.3 : 3.3 - leap * 1.3);
      limb(ctx, bx, s * 1.5, px, py, 1.8, hind ? P.clothD : P.cloth);
      ell(ctx, px + 0.4, py, 1.5, 1.15, T(k.paw));
      if (!hind && leap > 0.3) { ctx.beginPath(); for (const c of [-0.6, 0, 0.6]) { ctx.moveTo(px + 1.6, py + c); ctx.lineTo(px + 2.8, py + c * 1.4); } ink(ctx, T('#ffffff'), 0.4); }
    }
    // the body: deep-chested, heavy in the haunch
    sym(ctx, [5.4 * Lf, 0, 4.4 * Lf, -3 * Wd, 0.2, -2.7 * Wd, -3.8 * Lf, -3.5 * Wd, -6.2 * Lf, -2 * Wd, -6.8 * Lf, 0]); FS(ctx, P.cloth);
    sym(ctx, [4.4 * Lf, 0, 2, -1.2 * Wd, -3, -1.5 * Wd, -6 * Lf, -0.8, -6.3 * Lf, 0]); tint(ctx, P.clothD, 0.45);
    ctx.beginPath(); ctx.moveTo(-5.4 * Lf, 0); ctx.lineTo(1.6 * Lf, 0); faint(ctx, T(k.sheen), 0.6, 0.6);
    for (let i = 1; i < LYNX_SPOT.length; i += 3) LYNX_SPOT[i] = abs(LYNX_SPOT[i]);
    dots(ctx, LYNX_SPOT, spot, true, Lf);
    // the head: ruffs at the cheeks, black tufts on the ears
    SV(ctx); ctx.translate(5.6 * Lf + leap * 0.9 - cr * 0.3, walk * 0.2); RT(ctx, S.look * 0.6);
    const flat = cr * 0.5 + leap * 0.7 + (down ? 0.5 : 0);
    for (const s of [-1, 1]) {
      poly(ctx, [0.9, s * 1.9, 0.1, s * 3.5, -0.5, s * 2.8, -1.5, s * 3.7, -1.5, s * 2.5, -2.6, s * 2.5, -1.6, s * 1], pale);
      ctx.beginPath(); ctx.moveTo(0.3, s * 2.1); ctx.lineTo(-0.2, s * 3); ctx.moveTo(-0.9, s * 2.1); ctx.lineTo(-1.4, s * 3.1); ink(ctx, spot, 0.4);
      const ex = -1.9 - flat * 1.6, ey = 3.3 - flat * 0.7;
      poly(ctx, [0.2, s * 2, ex, s * ey, -1.7, s * 1.1], blk);
      poly(ctx, [-0.3, s * 1.9, ex + 0.5, s * (ey - 0.5), -1.2, s * 1.4], T(k.ear), true);
      ctx.beginPath(); ctx.moveTo(ex, s * ey); ctx.lineTo(ex - 1.5 - flat * 0.6, s * (ey + 1.3 - flat)); ink(ctx, OUT, 0.65);
    }
    ell(ctx, 0.5, 0, 2.6, 2.5, P.cloth);
    ell(ctx, 2.5, 0, 1.3, 1.55, pale);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(-1.4, s * 0.6); ctx.lineTo(0.6, s * 0.5); ctx.moveTo(-1.2, s * 1.5); ctx.lineTo(0, s * 1.3); } ink(ctx, spot, 0.4);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.6, s * 0.9); ctx.lineTo(2.2, s * 3.4); ctx.moveTo(2.9, s * 0.9); ctx.lineTo(3.6, s * 3.1); } faint(ctx, T('#ffffff'), 0.25, 0.85);
    poly(ctx, [3.2, -0.45, 3.85, 0, 3.2, 0.45], T(k.nose), true);
    eyes(ctx, S, 1.55, 1.25, 0.58, k.eye, 0.4 + cr * 0.8 + leap * 0.6, true);
    if (leap > 0.4) dots(ctx, [3.5, 0.75, 0.34], T('#ffffff'), true);
    snap(ctx, 3.9, 0, 2.6, hit);
    RS(ctx);
  };

  // ---------------- the kits ----------------
  Object.assign(KITS, {
    razorcrab: { custom: 'razorcrab', fit: 0.78, cloth: '#4f7396', trim: '#dbe9f2', leg: '#3c5672', edge: '#dbe9f2', eye: '#ffb03a' },
    dartfrog: { custom: 'dartfrog', fit: 0.92, cloth: '#2a7ae8', trim: '#ffd83a', leg: '#1c3a94', mark: '#12162a', throat: '#f6e9a0', eye: '#ffd83a', venom: '#b8f040' },
    dewsprite: { custom: 'dewsprite', fit: 0.9, cloth: '#7fdcea', trim: '#e8fbff', light: '#c8f6fa', deep: '#3aa8cc', glow: '#9af0f4', wing: '#e8fbff', vein: '#6ab8d0', eye: '#1e4a66' },
    clayidol: { custom: 'clayidol', fit: 0.84, cloth: '#c06a3e', trim: '#3a9a8a', glaze: '#3aa894', hollow: '#4a2214', eye: '#ffb040' },
    hearthcricket: { custom: 'hearthcricket', fit: 0.88, cloth: '#5a3a24', trim: '#d89a4a', leg: '#3e2616', belly: '#e0622a', bandC: '#7a2c12', glow: '#ff8a2a', hot: '#ffd070', eye: '#ffb040' },
    ashjackal: { custom: 'ashjackal', fit: 0.84, cloth: '#9a968e', trim: '#ff8a3a', soot: '#2a2626', belly: '#d8d2c6', ear: '#c8a8a0', eye: '#ffa83a', glow: '#ff7a2a', hot: '#ffe08a' },
    mongoose: { custom: 'mongoose', fit: 0.84, cloth: '#c0703a', trim: '#f0b070', belly: '#f0d0a0', band: '#6a341a', paw: '#3a1e12', sheen: '#f6b47a', ear: '#e8a890', nose: '#e88a8a', eye: '#ff5a3a' },
    needlewasp: { custom: 'needlewasp', fit: 0.84, cloth: '#24202e', trim: '#f0a82a', leg: '#3a2c22', needle: '#e4ecf2', sheath: '#8a6a3a', wing: '#f8e2b0', vein: '#a87a3a', eye: '#e0442a', venom: '#c8f04a' },
    cinderimp: { custom: 'cinderimp', fit: 0.96, cloth: '#342a2c', trim: '#ff7a2a', crack: '#ff7a2a', hot: '#ffd060', horn: '#d8c0a0', coal: '#5a2a1a', ear: '#8a2a1e' },
    bogtoad: { custom: 'bogtoad', fit: 0.8, cloth: '#6c6a36', trim: '#7cae48', throat: '#dcd6a4', web: '#8a7c48', moss: '#6aa63e', reed: '#8ab04a', cattail: '#6a4226', tongue: '#e87a8a', maw: '#7a2a3a', eye: '#e8b83a' },
    prayerheron: { custom: 'prayerheron', fit: 0.9, cloth: '#f2f2ec', trim: '#f0c84a', tip: '#8a94a6', shade: '#a8aeb8', leg: '#6a6448', bill: '#eeb64a', billD: '#8a5a1e', gem: '#fff4c0', eye: '#ffd84a' },
    redlynx: { custom: 'redlynx', fit: 0.9, cloth: '#bc5e30', trim: '#f0e0c8', belly: '#f2e4cc', spot: '#5c2a14', paw: '#d88a56', sheen: '#e89a62', ear: '#f0e0c8', nose: '#d8707a', eye: '#c8e85a' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
