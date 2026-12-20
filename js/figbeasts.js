// NO ROAD BACK - soldiers that are beasts, part one: the Bristleback Boar, the Great Elk, the Sabrecat, the Great
// Armadillo and the War Rhino. Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow;
  const FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function shade(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }      // fill the path, thinly
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function tube(ctx, x0, y0, cx, cy, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); inked(ctx, col, w); }
  function dots(ctx, pts, r, col) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) { ctx.moveTo(pts[i] + r, pts[i + 1]); ctx.arc(pts[i], pts[i + 1], r, 0, TAU); } ctx.fillStyle = col; ctx.fill(); }
  function eyes(ctx, x, y, r, col) { dots(ctx, [x, -y, x, y], r, col); dots(ctx, [x + r * 0.3, -y - r * 0.3, x + r * 0.3, y - r * 0.3], r * 0.36, 'rgba(255,255,255,0.8)'); }
  // a body seen from above: deep at the shoulders (f), drawn in behind them, rounded at the rump (r)
  function trunk(ctx, L, wf, wm, wr, y, fill) {
    ctx.beginPath(); ctx.moveTo(L, y);
    ctx.bezierCurveTo(L, y - wf * 1.14, L * 0.3, y - wf * 1.1, -L * 0.1, y - wm);
    ctx.bezierCurveTo(-L * 0.45, y - wr * 1.12, -L * 1.03, y - wr * 0.95, -L, y);
    ctx.bezierCurveTo(-L * 1.03, y + wr * 0.95, -L * 0.45, y + wr * 1.12, -L * 0.1, y + wm);
    ctx.bezierCurveTo(L * 0.3, y + wf * 1.1, L, y + wf * 1.14, L, y);
    ctx.closePath(); FS(ctx, fill);
  }

  // ================= the Bristleback Boar =================
  // rows of quills from the rump forward: where the row stands, how many, how long
  const QROWS = [[-6.4, 5, 5.6], [-3.9, 6, 6.2], [-1.3, 7, 6.4], [1.4, 6, 6], [3.9, 5, 5], [5.9, 4, 3.6]];
  const Q = [];
  function quills(ctx, flare, t, id, shaft, tip, still) {
    for (let r = 0; r < QROWS.length; r++) {
      const q = QROWS[r], n = q[1]; let m = 0;
      for (let j = 0; j < n; j++) {
        const u = j - (n - 1) / 2, a = u * (0.2 + flare * 0.3) + (still ? 0 : Math.sin(t * 3.1 + j * 1.9 + r + id) * 0.04);
        Q[m++] = q[0] + rnd(r * 3 + j * 5) * 0.7; Q[m++] = u * 1.12; Q[m++] = -Math.cos(a); Q[m++] = Math.sin(a);
        Q[m++] = (q[2] - Math.abs(u) * 0.3 + rnd(r * 7 + j) * 1.3) * (1 + flare * 0.3);
      }
      ctx.beginPath();
      for (let i = 0; i < m; i += 5) { const x = Q[i], y = Q[i + 1], dx = Q[i + 2], dy = Q[i + 3], l = Q[i + 4]; ctx.moveTo(x - dy * 0.62, y + dx * 0.62); ctx.lineTo(x + dx * l, y + dy * l); ctx.lineTo(x + dy * 0.62, y - dx * 0.62); }
      FS(ctx, shaft);
      ctx.beginPath();
      for (let i = 0; i < m; i += 5) { const x = Q[i], y = Q[i + 1], dx = Q[i + 2], dy = Q[i + 3], l = Q[i + 4], b = l * 0.56; ctx.moveTo(x + dx * b - dy * 0.3, y + dy * b + dx * 0.3); ctx.lineTo(x + dx * (l - 0.15), y + dy * (l - 0.15)); ctx.lineTo(x + dx * b + dy * 0.3, y + dy * b - dx * 0.3); }
      ctx.fillStyle = tip; ctx.fill();
    }
  }
  CUSTOM.bristleboar = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.3), wind = S.wind;
    const flare = down ? -0.5 : Math.min(1.1, Math.max(wind * 0.8, S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.2) * Math.PI) : 0, S.cast || 0) + S.breathe * 0.12);
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, hoof = T(k.hoof), tusk = T('#f0ead0'), snout = T(k.snout);
    const by = walk * 0.35;
    ctx.translate(hit * 3 - wind * 1.5, 0);
    // ---- short legs on small trotters
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 4.4 : -4.8, sw = down ? -e * 1.5 : walk * s * e * 2.5;
      const fx = bx + e * 0.8 + sw, fy = s * (down ? 6.4 : 5.7);
      limb(ctx, bx, s * 3.2, fx, fy, 2.2, dark);
      ell(ctx, fx + 0.6, fy, 1.25, 1, hoof);
    }
    // ---- a thin tail with a tuft
    { const w1 = down ? 1.2 : Math.sin(t * 7 + id) * 1.3, w2 = down ? 2.2 : Math.sin(t * 7 + id - 1) * 2.2;
      tube(ctx, -7.8, by, -9.6, by + w1, -10.8, by + w2, 0.8, dark); ell(ctx, -11, by + w2, 0.9, 0.6, T(k.quill)); }
    // ---- the body, heavy at the shoulder
    trunk(ctx, 8.3, 5.1, 4.8, 4.5, by, hide);
    ctx.beginPath(); ctx.ellipse(-0.6, by, 6.4, 2.9, 0, 0, TAU); shade(ctx, dark, 0.7);
    // ---- the quills: the whole back, standing wider as it strikes
    quills(ctx, flare, t, id, T(k.quill), P.trim, down);
    // ---- the head: ears, a long snout, short tusks
    const hx = 8.4 + hit * 1.3;
    SV(ctx); ctx.translate(hx, by * 0.5); RT(ctx, down ? 0.35 : S.look * 0.35); ctx.scale(1.14, 1.14);
    for (const s of [-1, 1]) poly(ctx, [-0.4, s * 2.2, -2.6, s * 4.4, -2.2, s * 1.6], dark);
    ctx.beginPath(); ctx.moveTo(0.8, -2.5); ctx.quadraticCurveTo(4.6, -1.9, 6, -1.25); ctx.lineTo(6, 1.25); ctx.quadraticCurveTo(4.6, 1.9, 0.8, 2.5); ctx.closePath(); FS(ctx, lite);
    for (const s of [-1, 1]) {                                        // tusks curl up from the jaw
      ctx.beginPath(); ctx.moveTo(3.3, s * 1.7); ctx.quadraticCurveTo(4.6, s * 3.3, 6.1 + hit * 0.5, s * 3.1); ctx.quadraticCurveTo(5, s * 2.2, 4.5, s * 1.5); ctx.closePath(); FS(ctx, tusk);
    }
    ell(ctx, 0, 0, 3.3, 3.2, hide);
    ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.lineTo(1.6, 0); faint(ctx, dark, 1.5, 0.8);
    ell(ctx, 6, 0, 1, 1.5, snout);
    dots(ctx, [6.3, -0.6, 6.3, 0.6], 0.3, T('#2a1a1a'));
    eyes(ctx, 1.5, 1.9, 0.55, T('#140e0e'));
    RS(ctx);
  };

  // ================= the Great Elk =================
  // one palmate antler, on the side s: a short beam, then a broad blade edged with tines
  function palm(ctx, s, bone, boneD, moss, leaf) {
    ctx.beginPath(); ctx.moveTo(0.7, s * 0.6); ctx.lineTo(1, s * 2.7); ctx.lineTo(3.9, s * 3.3);
    ctx.quadraticCurveTo(1.2, s * 5.2, 5.6, s * 6.4); ctx.quadraticCurveTo(2.2, s * 8, 5.8, s * 9.7); ctx.quadraticCurveTo(2.2, s * 10.5, 4.3, s * 12.8); ctx.quadraticCurveTo(1.4, s * 11.6, 0.6, s * 14);
    ctx.quadraticCurveTo(-3.8, s * 13.2, -3.1, s * 8.4); ctx.quadraticCurveTo(-2.6, s * 4, -0.6, s * 0.6);
    ctx.closePath(); FS(ctx, bone);
    ctx.beginPath(); ctx.moveTo(0.1, s * 1.6); ctx.quadraticCurveTo(-0.6, s * 6, 0.2, s * 10.6); ctx.moveTo(-0.2, s * 5.4); ctx.lineTo(2.6, s * 6.6); ctx.moveTo(-0.1, s * 7.6); ctx.lineTo(3, s * 9.2); ctx.moveTo(0.1, s * 9.6); ctx.lineTo(-1.6, s * 11); ink(ctx, boneD, 0.45);
    // a little moss in the hollow of the blade, a strand of it hanging, and a few leaves caught on the tines
    ctx.beginPath(); ctx.ellipse(-1.5, s * 7.6, 1.2, 1.7, s * 0.2, 0, TAU); ctx.ellipse(-0.7, s * 4.2, 0.7, 0.9, 0, 0, TAU); ctx.fillStyle = moss; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2.3, s * 8); ctx.quadraticCurveTo(-3.8, s * 8.4, -4.3, s * 7.2); ink(ctx, moss, 0.6);
    ell(ctx, 3.9, s * 12.3, 1.1, 0.5, leaf, s * 0.9); ell(ctx, 5.3, s * 6.2, 1, 0.48, leaf, -s * 0.3);
  }
  CUSTOM.greatelk = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = jab(S.atk, 0.34), wind = S.wind, cast = down ? 0 : smooth(S.cast);
    const L = 9.3, W = 4.9, coat = P.cloth, dark = P.clothD, lite = P.clothL, ruff = P.trim;
    const legC = T(k.leg), hoof = T(k.hoof), bone = T(k.antler), boneD = T(mix(k.antler, '#5a4630', 0.5)), moss = T(k.moss), leaf = T(k.leaf), shine = T(k.glow);
    const pulse = down ? 0 : 0.6 + Math.sin(t * 2.2 + id) * 0.2;
    const by = walk * 0.3;
    ctx.translate(butt * 3 - wind * 1.6, 0);
    if (cast > 0) glow(ctx, 3, 0, 13 + cast * 4, shine, 0.22 * cast);                  // the blessing spreads over the ground
    // ---- long legs, swung in diagonal pairs
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? L * 0.52 : -L * 0.56, sw = down ? -e * 2 : walk * s * e * 3.8 + e * butt * 1.4;
      const fx = bx + e * 1.4 + sw, fy = s * (W + (down ? 0.8 : 2.1));
      limb(ctx, bx, s * W * 0.5, fx, fy, 1.5, legC);
      ell(ctx, fx + e * 0.3, fy, 1.2, 0.95, hoof);
    }
    ell(ctx, -L - 0.2, by, 1.2, 1, T(k.rump));
    // ---- the body
    trunk(ctx, L, W, W * 0.86, W * 0.9, by, coat);
    ctx.beginPath(); ctx.ellipse(-0.4, by, L * 0.74, W * 0.34, 0, 0, TAU); shade(ctx, dark, 0.6);
    ell(ctx, -L * 0.84, by, 1.5, W * 0.5, T(k.rump));
    // ---- neck and head, turned as one; the head comes up to cast
    SV(ctx); ctx.translate(L * 0.6, by); RT(ctx, down ? 0.55 : S.look * 0.45);
    const hx = 6 + butt * 1.6 - wind * 0.9 - cast * 1.5, sc = 1 + cast * 0.1;
    limb(ctx, -1.6, 0, hx - 2, 0, 4, coat);
    // the pale ruff about the neck
    ctx.beginPath(); ctx.moveTo(3.4, 0);
    for (let i = 1; i <= 12; i++) { const a = i * TAU / 12, m = a - TAU / 24, rx = 3.4, ry = 4, d = 1.16 + (i & 1) * 0.08; ctx.quadraticCurveTo(-0.2 + Math.cos(m) * rx * d, Math.sin(m) * ry * d, -0.2 + Math.cos(a) * rx, Math.sin(a) * ry); }
    ctx.closePath(); FS(ctx, ruff);
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.6, s * 1.2); ctx.lineTo(-0.2, s * 3.2); ctx.moveTo(-0.2, s * 0.8); ctx.lineTo(-2.4, s * 2.4); ctx.moveTo(1.8, s * 2.6); ctx.lineTo(0.8, s * 4); } faint(ctx, T(mix(k.trim, '#6a5a44', 0.5)), 0.5, 0.8);
    limb(ctx, 1.4, 0, hx - 2, 0, 3.1, coat);
    ctx.translate(hx, 0); ctx.scale(sc, sc);
    if (!down) for (const s of [-1, 1]) glow(ctx, 0.6, s * 8, 6.5 + cast * 3, shine, 0.1 + pulse * 0.08 + cast * 0.4);
    for (const s of [-1, 1]) ell(ctx, -2.3, s * 2.7, 2, 0.9, dark, s * 0.75);
    // the long head, and its dark nose
    ctx.beginPath(); ctx.moveTo(-0.6, -2.3); ctx.quadraticCurveTo(4.6, -1.7, 5.4, 0); ctx.quadraticCurveTo(4.6, 1.7, -0.6, 2.3); ctx.closePath(); FS(ctx, lite);
    ell(ctx, 4.6, 0, 1.1, 1.25, T('#2a2020'));
    ell(ctx, -0.2, 0, 2.9, 2.5, coat);
    for (const s of [-1, 1]) { SV(ctx); ctx.translate(-1.2, s * 0.6); RT(ctx, -s * (0.16 + butt * 0.5 + wind * 0.25)); palm(ctx, s, bone, boneD, moss, leaf); RS(ctx); }
    eyes(ctx, 1.1, 1.75, 0.5, T('#140e0e'));
    if (!down) for (const s of [-1, 1]) { glow(ctx, 0.6, s * 8, 2.6 + cast * 3, shine, 0.1 + cast * 0.4); if (cast > 0.2) glow(ctx, 1.1, s * 1.75, 1.2, shine, cast * 0.7); }
    RS(ctx);
    // ---- leaves let go from the antlers and drift round it
    if (cast > 0.02) for (let i = 0; i < 7; i++) {
      const q = (t * 0.55 + i * 0.37 + id * 0.11) % 1, a = i * TAU / 7 + t * 1.2 + id, r = 6 + q * 11;
      const A = lib.alpha(); ctx.globalAlpha = A * cast * Math.sin(q * Math.PI);
      ell(ctx, 6 + Math.cos(a) * r, Math.sin(a) * r, 1.15, 0.55, i % 3 ? leaf : shine, a * 2 + t * 3);
      ctx.globalAlpha = A;
    }
  };

  // ================= the Sabrecat =================
  CUSTOM.sabrecat = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.28), wind = S.wind, cr = down ? 0 : Math.max(smooth(S.cast), wind * 0.45);      // cr: how deep the crouch
    const L = 8.6 - cr * 0.9, coat = P.cloth, dark = P.clothD, lite = P.clothL, stripe = P.trim, fang = T('#fff6e0'), eye = T(k.eye);
    const by = walk * 0.4, side = id & 1 ? 1 : -1;
    ctx.translate(hit * 3.8 - wind * 1.4 - cr * 1.6, 0);
    // ---- legs: the forepaws reach out flat in the crouch, the hind feet are gathered under the haunches
    for (const s of [-1, 1]) {
      const sw = down ? 0 : walk * s * 3.2, strike = s === side ? hit : hit * 0.35;
      const fx = 6.4 + sw + cr * 2.8 + strike * 3.4 + (down ? 1.6 : 0), fy = s * (5.3 - cr * 1.7 - strike * 1.6 + (down ? 1 : 0));
      const bx = -6.2 - sw + cr * 3.2 - (down ? 2 : 0), byy = s * (5 + cr * 1.6 + (down ? 0.8 : 0));
      limb(ctx, -4.6, s * 2.8, bx + 0.4, byy, 2.3, dark);
      limb(ctx, 4.2, s * 2.8, fx - 0.6, fy, 2.1, dark);
      ell(ctx, bx, byy, 1.9, 1.4, coat); ell(ctx, fx, fy, 2, 1.5, coat);
      ctx.beginPath(); ctx.moveTo(fx + 0.9, fy - 0.5); ctx.lineTo(fx + 1.8, fy - 0.5); ctx.moveTo(fx + 0.9, fy + 0.5); ctx.lineTo(fx + 1.8, fy + 0.5); ctx.moveTo(bx + 0.9, byy - 0.45); ctx.lineTo(bx + 1.7, byy - 0.45); ctx.moveTo(bx + 0.9, byy + 0.45); ctx.lineTo(bx + 1.7, byy + 0.45); faint(ctx, stripe, 0.3, 0.8);
      if (hit > 0.15 && s === side) { ctx.beginPath(); for (const q of [-0.9, 0, 0.9]) { ctx.moveTo(fx + 1.7, fy + q); ctx.lineTo(fx + 3.2, fy + q * 1.3); } ink(ctx, fang, 0.5); }
    }
    // ---- a short tail, lashing stiffly when it means to spring
    { const f = 7 + cr * 9, w1 = down ? 0.8 : Math.sin(t * f + id) * (1 + cr * 0.6), w2 = down ? 1.6 : Math.sin(t * f + id - 1.1) * (1.6 + cr);
      tube(ctx, -L + 0.8, by, -L - 1.6, by + w1, -L - 3.4, by + w2, 1.5, coat); ell(ctx, -L - 3.5, by + w2, 1, 0.9, stripe); }
    // ---- the body: heavy shoulders, lean loins, haunches that rise as it crouches
    const wr = 3.9 + cr * 1.3;
    trunk(ctx, L, 4.5, 3.1 + cr * 0.4, wr, by, coat);
    ctx.beginPath(); ctx.ellipse(-0.4, by, L * 0.72, 1.4, 0, 0, TAU); shade(ctx, dark, 0.5);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(-L * 0.52, by + s * wr * 0.56, 2.9 + cr * 0.6, wr * 0.36, s * 0.2, 0, TAU); shade(ctx, lite, 0.5 + cr * 0.4);      // the muscle of the haunch
      ctx.beginPath(); ctx.ellipse(L * 0.44, by + s * 2.6, 2.6, 1.5, -s * 0.25, 0, TAU); shade(ctx, lite, 0.5);                                         // and of the shoulder
      ctx.beginPath();                                                // faint stripes in from the flank
      for (let i = 0; i < 4; i++) { const x = -L * 0.86 + i * 1.55, f = x / L, h = wr * Math.sqrt(Math.max(0.1, 1 - f * f)) * (i ? 0.96 : 0.8); ctx.moveTo(x + 0.5, by + s * h); ctx.quadraticCurveTo(x - 0.4, by + s * h * 0.7, x + 0.2, by + s * h * 0.4); }
      faint(ctx, stripe, 0.8, 0.6);
    }
    // ---- the head, held low; two long fangs past the chin
    const hx = L + 1.7 + hit * 1.3 - cr * 0.7, gape = hit > 0 ? Math.sin(Math.min(1, S.atk * 1.6) * Math.PI) : 0;
    SV(ctx); ctx.translate(hx, by * 0.5); RT(ctx, down ? 0.4 : S.look * 0.4); ctx.scale(1.12, 1.12);
    for (const s of [-1, 1]) {                                        // ears and a cheek ruff
      ctx.beginPath(); ctx.moveTo(-0.6, s * 2.1); ctx.quadraticCurveTo(-1.4, s * 4.3, -3.2, s * 3.5); ctx.quadraticCurveTo(-2.6, s * 2.4, -2, s * 1.4); ctx.closePath(); FS(ctx, dark);
      poly(ctx, [0.2, s * 2.6, -0.5, s * 4.1, 1.2, s * 3.2, 1.5, s * 4, 2.2, s * 2.3], lite);
    }
    for (const s of [-1, 1]) {                                        // the fangs
      const g = s * gape * 0.6;
      ctx.beginPath(); ctx.moveTo(2.6, s * 2.3 + g); ctx.quadraticCurveTo(6, s * 2.5 + g, 8.6, s * 1.5 + g); ctx.quadraticCurveTo(5.8, s * 1.3 + g, 2.8, s * 0.9 + g); ctx.closePath(); FS(ctx, fang);
    }
    ctx.beginPath(); ctx.moveTo(0.6, -2.5); ctx.quadraticCurveTo(4.5, -2.5 - gape * 0.4, 4.9, 0); ctx.quadraticCurveTo(4.5, 2.5 + gape * 0.4, 0.6, 2.5); ctx.closePath(); FS(ctx, lite);
    ell(ctx, 0, 0, 3.2, 3.1, coat);
    ctx.beginPath(); ctx.moveTo(-2.6, -0.9); ctx.lineTo(-0.4, -0.6); ctx.moveTo(-2.6, 0.9); ctx.lineTo(-0.4, 0.6); ctx.moveTo(-2.8, 0); ctx.lineTo(-1, 0); faint(ctx, stripe, 0.55, 0.6);
    ell(ctx, 4.5, 0, 0.8, 1, T('#3a2420'));
    for (const s of [-1, 1]) ell(ctx, 1.5, s * 1.75, 0.85, 0.6, eye, s * 0.5);
    dots(ctx, [1.6, -1.75, 1.6, 1.75], 0.3, T('#140e0e'));
    RS(ctx);
    if (hit > 0.35) { ctx.beginPath(); ctx.arc(hx - 1, 0, 11, -0.5, 0.5); faint(ctx, T('#ffffff'), 0.9, (hit - 0.35) * 1.1); }
  };

  // ================= the Great Armadillo =================
  const SCUTES = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) SCUTES.push(-0.93 + i * 0.232 + (j & 1) * 0.116, -0.84 + j * 0.28);
  function claws(ctx, x, y, e, n, len, col) {                         // digging claws, forward of a foot
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 0.95; ctx.moveTo(x, y + q - 0.4); ctx.lineTo(x + e * len, y + q * 1.25); ctx.lineTo(x, y + q + 0.4); }
    FS(ctx, col);
  }
  CUSTOM.armadillo = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.32), wind = S.wind, c = down ? 0 : smooth(Math.min(1, S.cast * 1.6));      // c: how far it has curled
    const shell = P.cloth, seam = T(k.seam), lite = P.clothL, rimC = P.trim, skin = T(k.skin), claw = T('#e8dcc0');
    const a = lerp(9.2, 7.5, c), b = lerp(6.5, 7.3, c), cx = lerp(-0.6, 0, c), by = walk * 0.3 * (1 - c);
    const out = 1 - c;                                                // how far head, tail and feet are out
    ctx.translate((hit * 2.6 - wind * 1.2) * out, 0);
    if (c > 0.02) ctx.translate(Math.sin(t * 30 + id) * 0.12 * c * (1 - c) * 4, 0);     // a shiver as the bands close
    // ---- short strong legs
    if (out > 0.04) for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 5.4 : -5.8, sw = down ? -e * 1.2 : walk * s * e * 2.2 + (e > 0 ? hit * 2.4 : 0);
      const fx = lerp(bx * 0.7, bx + e * 0.9 + sw, out), fy = s * lerp(b - 3, b + (down ? 1.9 : 1.2), out);
      limb(ctx, bx * 0.8, s * (b - 3), fx, fy, 2.4, skin);
      claws(ctx, fx + 0.6, fy, 1, 3, e > 0 ? 2.5 : 1.7, claw);
      ell(ctx, fx, fy, 1.6, 1.4, skin);
    }
    // ---- the plated tail
    if (out > 0.04) {
      const tl = 7.4 * out, w1 = down ? 1 : Math.sin(t * 2.6 + id) * 0.9 + walk * 0.8, w2 = w1 * 2.2, x0 = cx - a + 1.2;
      ctx.beginPath(); ctx.moveTo(x0, -2); ctx.quadraticCurveTo(x0 - tl * 0.5, w1 - 1.5, x0 - tl, w2); ctx.quadraticCurveTo(x0 - tl * 0.5, w1 + 1.5, x0, 2); ctx.closePath(); FS(ctx, shell);
      ctx.beginPath(); for (let i = 1; i < 6; i++) { const q = i / 6, x = x0 - tl * q, y = lerp(0, w2, q * q), h = 1.9 * (1 - q) + 0.2; ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x - 0.6, y, x, y + h); } ink(ctx, seam, 0.45);
    }
    // ---- the head: small ears, a long pointed snout, a plate on the brow (drawn in under the shell as it curls)
    if (out > 0.04) {
      SV(ctx); ctx.translate(lerp(cx + a - 3, cx + a + 0.6 + hit * 1.2, out), by * 0.5); RT(ctx, down ? 0.3 : S.look * 0.3);
      for (const s of [-1, 1]) ell(ctx, -0.2, s * 2.4, 1.7, 0.95, skin, s * 0.9);
      ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.quadraticCurveTo(4, -1.6, 7.4, -0.5); ctx.quadraticCurveTo(7.9, 0, 7.4, 0.5); ctx.quadraticCurveTo(4, 1.6, 0, 2.5); ctx.closePath(); FS(ctx, skin);
      ctx.beginPath(); ctx.moveTo(-0.6, -2); ctx.quadraticCurveTo(3, -1.7, 4.6, 0); ctx.quadraticCurveTo(3, 1.7, -0.6, 2); ctx.closePath(); FS(ctx, lite);
      ctx.beginPath(); ctx.moveTo(0.8, -1.7); ctx.lineTo(0.8, 1.7); ctx.moveTo(2.4, -1.3); ctx.lineTo(2.4, 1.3); ctx.moveTo(-0.4, 0); ctx.lineTo(4, 0); ink(ctx, seam, 0.4);
      dots(ctx, [7.3, 0], 0.5, T('#2a2020')); eyes(ctx, 3.6, 1.5, 0.42, T('#140e0e'));
      RS(ctx);
    }
    // ---- the shell: a shield over the shoulders, another over the hips, bands between that close up as it curls
    ell(ctx, cx, by, a, b, shell);
    ctx.beginPath(); ctx.ellipse(cx, by, a - 0.7, b - 0.7, 0, 0, TAU); faint(ctx, rimC, 0.5, 0.55);
    const sh = lerp(0.36, 0.84, c);
    ctx.beginPath();
    for (let i = 0; i < SCUTES.length; i += 2) { const fx = SCUTES[i], fy = SCUTES[i + 1]; if (Math.abs(fx) < sh + 0.08 || fx * fx + fy * fy > 0.78) continue; const x = cx + fx * a, y = by + fy * b; ctx.moveTo(x + 0.42, y); ctx.arc(x, y, 0.42, 0, TAU); }
    shade(ctx, seam, 0.6);
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i <= 7; i++) {
        const f = lerp(-sh, sh, i / 7), x = cx + f * a + (pass ? 0.42 : 0), h = b * Math.sqrt(1 - f * f) - 0.3, bow = lerp(0.9, f * a * 0.42, c);
        ctx.moveTo(x, by - h); ctx.quadraticCurveTo(x + bow * 2, by, x, by + h);
      }
      if (pass) faint(ctx, lite, 0.4, 0.75); else ink(ctx, seam, 0.7);
    }
    ctx.beginPath(); ctx.ellipse(cx + a * 0.1, by - b * 0.45, a * 0.5, b * 0.16, 0, 0, TAU); shade(ctx, T('#ffffff'), 0.12);
    // ---- curled: the brow plate and the tail's end lock into the last gap
    if (c > 0.5) {
      const A = lib.alpha(), q = (c - 0.5) * 2, x = cx + a - 1.5;
      ctx.globalAlpha = A * q;
      ctx.beginPath(); ctx.moveTo(x - 2.6, -2.9); ctx.quadraticCurveTo(x + 1.5, -2.6, x + 1.6, 0.2); ctx.lineTo(x - 1.6, 0.6); ctx.closePath(); FS(ctx, lite);
      ctx.beginPath(); ctx.moveTo(x - 1.8, -1.9); ctx.lineTo(x + 0.2, -0.6); ctx.moveTo(x - 0.4, -2.3); ctx.lineTo(x - 0.9, 0.3); ink(ctx, seam, 0.4);
      ctx.beginPath(); ctx.moveTo(x - 1.6, 0.6); ctx.lineTo(x + 1.6, 0.2); ctx.quadraticCurveTo(x + 1.3, 2.4, x - 2.4, 3.1); ctx.closePath(); FS(ctx, shell);
      ctx.beginPath(); ctx.moveTo(x - 0.9, 0.7); ctx.lineTo(x - 1.3, 2.7); ctx.moveTo(x + 0.3, 0.5); ctx.lineTo(x + 0.1, 2.2); ink(ctx, seam, 0.4);
      ctx.globalAlpha = A;
    }
  };

  // ================= the War Rhino =================
  const RL = 9.6, RW = 6.2;
  function rhw(x) { return RW * 1.1 * Math.pow(Math.max(0, 1 - x * x / ((RL + 0.3) * (RL + 0.3))), 0.42); }      // half the body's width at x
  CUSTOM.warrhino = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.3), wind = S.wind, cast = down ? 0 : S.cast;
    const hide = T(k.hide), hideD = T(mix(k.hide, '#000000', 0.3)), hideL = T(mix(k.hide, '#ffffff', 0.16)), plate = P.cloth, plateD = P.clothD, brass = P.trim, horn = T(k.horn), iron = P.steel, nail = T('#d8d0c0');
    const by = walk * 0.3;
    ctx.translate(hit * 5 - wind * 2.2 + cast * 1.2, 0);
    // ---- four pillars of legs
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 5.6 : -5.9, sw = down ? -e * 1.6 : walk * s * e * 2.6 - (e < 0 ? hit * 1.6 : 0);
      const fx = bx + e * 0.7 + sw, fy = s * (RW + (down ? 1.8 : 0.9));
      limb(ctx, bx, s * RW * 0.6, fx, fy, 3.3, hideD);
      ell(ctx, fx + 0.3, fy, 2.2, 1.9, hideD);
      dots(ctx, [fx + 2.2, fy - 0.9, fx + 2.5, fy, fx + 2.2, fy + 0.9], 0.42, nail);
    }
    // ---- a thin tail with a dark tuft
    { const w1 = down ? 1.4 : Math.sin(t * 5 + id) * 1.6, w2 = down ? 2.6 : Math.sin(t * 5 + id - 1) * 2.8;
      tube(ctx, -RL + 0.6, by, -RL - 2, by + w1, -RL - 3.6, by + w2, 0.9, hide); ell(ctx, -RL - 3.9, by + w2, 1, 0.7, T('#2a2422')); }
    // ---- the barrel of the body, its hide in folds
    trunk(ctx, RL, RW * 0.98, RW * 1.03, RW * 0.96, by, hide);
    ctx.beginPath(); ctx.moveTo(-5.6, by - rhw(-5.6) + 0.6); ctx.quadraticCurveTo(-4.6, by, -5.6, by + rhw(-5.6) - 0.6); ctx.moveTo(-7.6, by - rhw(-7.6) + 0.8); ctx.quadraticCurveTo(-7, by, -7.6, by + rhw(-7.6) - 0.8); faint(ctx, hideD, 0.6, 0.8);
    // ---- the saddle cloth, tasselled, with its girth
    { const x0 = -4.7, x1 = 1.6, w0 = rhw(x0) * 0.8, w1 = rhw(x1) * 0.8;
      ctx.beginPath(); ctx.moveTo(x0, by - w0); ctx.quadraticCurveTo(x0 - 0.7, by, x0, by + w0); ctx.lineTo(x1, by + w1); ctx.lineTo(x1, by - w1); ctx.closePath(); FS(ctx, plate);
      ctx.beginPath(); ctx.moveTo(x0 + 0.8, by - w0 + 0.8); ctx.quadraticCurveTo(x0 + 0.2, by, x0 + 0.8, by + w0 - 0.8); ctx.lineTo(x1 - 0.6, by + w1 - 0.8); ctx.moveTo(x0 + 0.8, by - w0 + 0.8); ctx.lineTo(x1 - 0.6, by - w1 + 0.8); ink(ctx, brass, 0.55);
      poly(ctx, [-1.5, by - 1.9, 0.1, by, -1.5, by + 1.9, -3.1, by], brass);
      poly(ctx, [-1.5, by - 0.9, -0.7, by, -1.5, by + 0.9, -2.3, by], plateD, true);
      for (const s of [-1, 1]) for (const x of [x0 + 0.5, x1 - 1.3]) { const sway = down ? 0 : walk * 0.4; line(ctx, x, by + s * (rhw(x) * 0.8), x - 0.3 + sway, by + s * (rhw(x) * 0.8 + 1.3), brass, 0.7); } }
    // ---- barding: riveted lames over the shoulders, each lapping the one behind
    for (let i = 0; i < 3; i++) {
      const x0 = 1.5 + i * 2.25, x1 = x0 + 2.9, w0 = rhw(x0) * 1.04, w1 = rhw(x1) * 1.03;
      ctx.beginPath(); ctx.moveTo(x0, by - w0); ctx.quadraticCurveTo(x0 + 1, by, x0, by + w0); ctx.lineTo(x1, by + w1); ctx.quadraticCurveTo(x1 + 1.5, by, x1, by - w1); ctx.closePath(); FS(ctx, plate);
      ctx.beginPath(); ctx.moveTo(x1 - 0.15, by + w1 - 0.3); ctx.quadraticCurveTo(x1 + 1.3, by, x1 - 0.15, by - w1 + 0.3); ink(ctx, brass, 0.6);
      const rv = []; for (const f of [-0.78, -0.4, 0, 0.4, 0.78]) rv.push(x1 - 0.95 + (1 - f * f) * 0.7, by + f * w1);
      dots(ctx, rv, 0.36, brass);
    }
    ctx.beginPath(); ctx.moveTo(1.8, by); ctx.lineTo(8.6, by); faint(ctx, plateD, 0.7, 0.8);
    // ---- the head, carried low: ears, a plated brow, the small horn and the great iron-shod one
    const hx = RL + 2.3 + hit * 1.6 + wind * 0.5;
    SV(ctx); ctx.translate(hx, by * 0.5); RT(ctx, down ? 0.3 : S.look * 0.22);
    for (const s of [-1, 1]) { ell(ctx, -2.7, s * 3.1, 1.9, 1.05, hideD, s * 0.8); }
    ctx.beginPath(); ctx.moveTo(-3.4, -3.2); ctx.quadraticCurveTo(2, -3.3, 5.4, -2.1); ctx.quadraticCurveTo(6.9, 0, 5.4, 2.1); ctx.quadraticCurveTo(2, 3.3, -3.4, 3.2); ctx.quadraticCurveTo(-4.4, 0, -3.4, -3.2); ctx.closePath(); FS(ctx, hideL);
    ctx.beginPath(); ctx.moveTo(3.3, -2.5); ctx.quadraticCurveTo(3.9, 0, 3.3, 2.5); faint(ctx, hideD, 0.5, 0.7);
    dots(ctx, [5.7, -1.1, 5.7, 1.1], 0.36, T('#2a2422'));
    eyes(ctx, 0.6, 2.75, 0.48, T('#140e0e'));
    // the brow plate
    ctx.beginPath(); ctx.moveTo(-3.2, -2.5); ctx.lineTo(0.4, -2.2); ctx.lineTo(2.3, 0); ctx.lineTo(0.4, 2.2); ctx.lineTo(-3.2, 2.5); ctx.quadraticCurveTo(-3.9, 0, -3.2, -2.5); ctx.closePath(); FS(ctx, plate);
    ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(0.2, -1.75); ctx.lineTo(1.7, 0); ctx.lineTo(0.2, 1.75); ctx.lineTo(-3, 2); ink(ctx, brass, 0.5);
    dots(ctx, [-2.2, -1.2, -2.2, 1.2, -0.4, 0], 0.4, brass);
    // the horns
    const toss = S.atk >= 0 ? Math.sin(S.atk * TAU) * hit * 1.8 : 0, tip = 11.6 + hit * 1.6 + wind * 0.8;
    ctx.beginPath(); ctx.moveTo(2.2, -1); ctx.lineTo(4.5, 0); ctx.lineTo(2.2, 1); ctx.quadraticCurveTo(1.6, 0, 2.2, -1); ctx.closePath(); FS(ctx, horn);
    ctx.beginPath(); ctx.moveTo(4.4, -1.7); ctx.quadraticCurveTo(8, -1.5, tip, toss); ctx.quadraticCurveTo(8, 1.5, 4.4, 1.7); ctx.quadraticCurveTo(3.7, 0, 4.4, -1.7); ctx.closePath(); FS(ctx, horn);
    { const m = 0.42, mx = lerp(4.4, tip, m), my = toss * m * m, mw = 1.28;                 // the iron shoe over its fore part
      ctx.beginPath(); ctx.moveTo(mx, my - mw); ctx.quadraticCurveTo(lerp(mx, tip, 0.5), toss * 0.5 - 0.95, tip, toss); ctx.quadraticCurveTo(lerp(mx, tip, 0.5), toss * 0.5 + 0.95, mx, my + mw); ctx.closePath(); FS(ctx, iron);
      line(ctx, mx, my - mw, mx, my + mw, brass, 0.7);
      ctx.beginPath(); ctx.moveTo(mx + 0.8, my - 0.5); ctx.lineTo(tip - 1.2, toss - 0.1); faint(ctx, T('#ffffff'), 0.4, 0.7); }
    RS(ctx);
    if (hit > 0.3) { ctx.beginPath(); ctx.arc(hx + 2, 0, 11.5, -0.45, 0.45); faint(ctx, T('#ffffff'), 1.1, (hit - 0.3) * 1.2); }
  };

  // ================= the War Badger =================
  // grizzled hairs on the back, and the hackles that stand along the spine when it snarls
  const GRIZ = []; for (let i = 0; i < 16; i++) GRIZ.push(-6.4 + rnd(i * 3.3) * 11.4, (rnd(i * 7.1 + 2) - 0.5) * 8.4, (rnd(i * 5.7) - 0.5) * 0.8);
  CUSTOM.warbadger = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const hit = jab(S.atk, 0.26), wind = S.wind, cr = down ? 0 : smooth(S.cast);              // cr: hunched, hackles up
    const gape = down ? 0 : Math.max(S.atk >= 0 ? Math.sin(Math.min(1, S.atk * 1.5) * Math.PI) : 0, cr * 0.8, wind * 0.3);
    const coat = P.cloth, dark = P.clothD, lite = P.clothL, belt = P.trim, beltD = T(mix(k.trim, '#000000', 0.35)), stud = P.steel;
    const white = T(k.stripe), mask = T(k.mask), legC = T(mix(k.mask, k.cloth, 0.3)), claw = T(k.claw), mouth = T('#7a2224'), fang = T('#fff6e0');
    const L = 7.6 - cr * 0.8, W = 5.5 + cr * 0.5, side = id & 1 ? 1 : -1;
    const by = walk * 0.45 + (down ? 1.2 : 0), sq = down ? 0.78 : 1;                          // on its side the back shows narrower
    ctx.translate(hit * 3.6 - wind * 1.8 - cr * 0.8, 0);
    if (!down && walk) RT(ctx, walk * 0.05);                                                 // a rolling waddle
    if (cr > 0.02) ctx.translate(Math.sin(t * 40 + id) * 0.12 * cr, 0);                       // a growl's shiver
    // ---- short black legs, set wide; long pale digging claws on the forefeet
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? 4 : -4.4, swipe = e > 0 && s === side ? hit : hit * 0.25;
      const sw = down ? e * 1.5 : walk * s * e * 2.4 + cr * e * 0.6;
      const fx = bx + e * 0.9 + sw + (e > 0 ? swipe * 3.4 : 0), fy = down ? (W + 2.6) * (s > 0 ? 1 : 0.55) + (e > 0 ? 0 : -0.6) : s * (W + 1.1 - swipe * 1.6 + cr * 0.5);
      limb(ctx, bx, s * W * 0.5 + (down ? 2 : 0), fx, fy, 2.1, legC);
      claws(ctx, fx + 0.5, fy, 1, e > 0 ? 4 : 3, e > 0 ? 2.7 + swipe * 0.6 : 1.5, claw);
      ell(ctx, fx, fy, 1.25, 1.15, legC);
      if (swipe > 0.2 && e > 0 && s === side) { ctx.beginPath(); for (const q of [-1, 0, 1]) { ctx.moveTo(fx + 2.6, fy + q * 1.1); ctx.quadraticCurveTo(fx + 4.2, fy + q * 1.3 - s * 0.8, fx + 5.2, fy + q * 1.6 - s * 1.8); } faint(ctx, T('#ffffff'), 0.5, (swipe - 0.2) * 1.2); }
    }
    // ---- a short bristly tail
    { const w = down ? 1 : Math.sin(t * 5 + id) * 0.7 + cr * Math.sin(t * 22) * 0.4;
      ctx.beginPath(); ctx.moveTo(-L + 0.6, by - 1.3); ctx.quadraticCurveTo(-L - 1.8, by + w - 1, -L - 2.9, by + w); ctx.quadraticCurveTo(-L - 1.8, by + w + 1, -L + 0.6, by + 1.3); ctx.closePath(); FS(ctx, lite); }
    // ---- the body: low, broad and flat
    SV(ctx); ctx.translate(0, by); ctx.scale(1, sq);
    trunk(ctx, L, W * 0.94, W * 1.04, W * 0.98, 0, coat);
    if (down) { ctx.beginPath(); ctx.ellipse(-0.4, W * 0.5, L * 0.8, W * 0.38, 0, 0, TAU); shade(ctx, T('#9a948c'), 0.55); }    // the paler belly, turned up
    ctx.beginPath(); for (const s of [-1, 1]) ctx.ellipse(-0.6, s * W * 0.62, L * 0.76, W * 0.3, 0, 0, TAU); shade(ctx, dark, 0.55);
    // grizzle: silver-tipped hairs over the back
    ctx.beginPath(); for (let i = 0; i < GRIZ.length; i += 3) { const x = GRIZ[i] * (L / 7.6), y = GRIZ[i + 1] * (W / 5.5); ctx.moveTo(x + 0.5, y + GRIZ[i + 2] * 0.6); ctx.lineTo(x - 0.5, y - GRIZ[i + 2] * 0.6); } faint(ctx, T('#bcb8b0'), 0.35, 0.45);
    // the white stripe, from the neck down the spine, thinning
    ctx.beginPath(); ctx.moveTo(L + 0.4, -1.35); ctx.quadraticCurveTo(0, -1.25, -L * 0.7, 0); ctx.quadraticCurveTo(0, 1.25, L + 0.4, 1.35); ctx.closePath(); shade(ctx, white, 0.95);
    // the hackles, standing in a jagged ridge along both sides of the stripe
    if (cr > 0.02) for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.7, s * 1.1);
      for (let i = 0; i <= 12; i++) { const x = L * 0.7 - i * L * 0.11, h = 1.2 + (2.6 + rnd(i + s) * 1.2) * Math.sin((i + 0.5) / 13 * Math.PI) * cr; ctx.lineTo(x + 0.5, s * (i & 1 ? 1.25 : h)); }
      ctx.lineTo(-L * 0.66, 0); ctx.closePath(); FS(ctx, T(mix(k.cloth, '#d8d4cc', 0.5)));
      ctx.beginPath(); ctx.moveTo(L * 0.6, s * 1.2); ctx.quadraticCurveTo(0, s * 1.4, -L * 0.6, s * 0.2); faint(ctx, dark, 0.6, 0.8);
    }
    // ---- the war harness: a broad studded strap over the shoulders, a thin girth strap behind the forelegs
    { const x0 = 3, w0 = W * 1.02;
      ctx.beginPath(); ctx.moveTo(x0 - 1.6, -W * 0.98); ctx.quadraticCurveTo(x0 - 2.5, 0, x0 - 1.6, W * 0.98); faint(ctx, beltD, 0.8, 0.9);
      ctx.beginPath(); ctx.moveTo(x0 + 1.1, -w0); ctx.quadraticCurveTo(x0 - 0.3, 0, x0 + 1.1, w0); ctx.lineTo(x0 - 0.9, w0); ctx.quadraticCurveTo(x0 - 2.3, 0, x0 - 0.9, -w0); ctx.closePath(); FS(ctx, belt);
      ctx.beginPath(); ctx.moveTo(x0 + 0.5, -w0 + 0.5); ctx.quadraticCurveTo(x0 - 0.8, 0, x0 + 0.5, w0 - 0.5); faint(ctx, T(mix(k.trim, '#ffffff', 0.3)), 0.35, 0.7);
      ctx.beginPath(); for (const f of [-0.76, -0.42, 0.42, 0.76]) { const y = f * w0, x = x0 - 0.45 + f * f * 1.2 - 0.25; ctx.moveTo(x + 0.44, y); ctx.arc(x, y, 0.44, 0, TAU); } ctx.fillStyle = stud; ctx.fill();
      ctx.beginPath(); ctx.rect(x0 - 1.45, -1.05, 1.5, 2.1); ctx.strokeStyle = T(k.buckle); ctx.lineWidth = 0.6; ctx.stroke(); pen(ctx);          // the buckle on the spine
      line(ctx, x0 - 0.7, -1, x0 - 0.7, 1, T(k.buckle), 0.4); }
    RS(ctx);
    // ---- the head: a broad wedge, white with a black band through each eye, small round ears, a studded collar
    const hx = L - 0.2 + hit * 1.8 - cr * 1.2 + wind * 0.4;
    SV(ctx); ctx.translate(hx, by * (down ? 1 : 0.5)); RT(ctx, down ? 0.5 : S.look * 0.35); if (down) ctx.scale(1, 0.85);
    const hs = 1 - cr * 0.06; ctx.scale(hs, hs);
    ctx.beginPath(); ctx.ellipse(-0.6, 0, 1.4, W * 0.72, 0, 0, TAU); FS(ctx, belt);                                    // the collar
    dots(ctx, [-0.6, -2.6, -0.2, -1.2, -0.2, 1.2, -0.6, 2.6], 0.36, stud);
    if (gape > 0.05) {                                                                                                   // jaws open: the red of the mouth, the teeth
      ctx.beginPath(); ctx.moveTo(3, -1.2 - gape * 0.4); ctx.lineTo(6.6 + gape * 0.5, -0.9 - gape * 0.6); ctx.lineTo(6.6 + gape * 0.5, 0.9 + gape * 0.6); ctx.lineTo(3, 1.2 + gape * 0.4); ctx.closePath(); FS(ctx, mouth);
      ctx.beginPath(); for (const s of [-1, 1]) { const x = 6.3 + gape * 0.5, y = s * (0.8 + gape * 0.5); ctx.moveTo(x, y); ctx.lineTo(x - 0.4, y - s * 0.9); ctx.lineTo(x - 0.9, y); } ctx.fillStyle = fang; ctx.fill();
    }
    const head = function () { ctx.beginPath(); ctx.moveTo(-0.4, -3.3); ctx.quadraticCurveTo(3.6, -2.9, 6.2, -0.8); ctx.quadraticCurveTo(6.8, 0, 6.2, 0.8); ctx.quadraticCurveTo(3.6, 2.9, -0.4, 3.3); ctx.quadraticCurveTo(-1.3, 0, -0.4, -3.3); ctx.closePath(); };
    head(); FS(ctx, white);
    // the black bands, from the snout back over the eyes and ears
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(5.6, s * 0.5); ctx.quadraticCurveTo(3, s * 0.9, -0.8, s * 1.15); ctx.lineTo(-0.7, s * 2.85); ctx.quadraticCurveTo(2.6, s * 2.4, 5.6, s * 0.85); ctx.closePath(); ctx.fillStyle = mask; ctx.fill(); }
    for (const s of [-1, 1]) { ell(ctx, -0.2, s * 2.9, 1.15, 1.05, mask); ell(ctx, -0.45, s * 3.05, 0.55, 0.62, T('#d8d2c8')); }  // small round ears, white-tipped
    ctx.beginPath(); ctx.moveTo(-0.6, -0.3); ctx.lineTo(4.2, -0.15); ctx.moveTo(-0.6, 0.3); ctx.lineTo(4.2, 0.15); faint(ctx, T('#b8b0a4'), 0.3, 0.5);
    ell(ctx, 6.3, 0, 0.75, 1.05, mask);                                                                                  // the nose
    dots(ctx, [6.6, -0.3, 6.6, 0.3], 0.18, T('#5a5050'));
    dots(ctx, [2.5, -1.75, 2.5, 1.75], 0.48, T(cr > 0.3 || hit > 0.3 ? '#3a1414' : '#0a0808'));
    dots(ctx, [2.7, -1.95, 2.7, 1.55], 0.17, 'rgba(255,255,255,0.85)');
    RS(ctx);
    if (hit > 0.35) { ctx.beginPath(); ctx.arc(hx - 1, 0, 10.5, -0.45, 0.45); faint(ctx, T('#ffffff'), 0.9, (hit - 0.35) * 1.1); }
  };

  Object.assign(KITS, {
    warbadger: { custom: 'warbadger', fit: 0.92, cloth: '#5e5852', trim: '#6e4628', stripe: '#ece8de', mask: '#18161a', claw: '#e4dac4', buckle: '#c8a050' },
    bristleboar: { custom: 'bristleboar', fit: 0.9, cloth: '#5e4230', trim: '#eadcb4', quill: '#33241a', hoof: '#241a14', snout: '#a8766a' },
    greatelk: { custom: 'greatelk', fit: 0.96, cloth: '#96683c', trim: '#d0b88c', leg: '#5a3c24', hoof: '#2a2018', rump: '#d8c298', antler: '#bea272', moss: '#5a8a3a', leaf: '#8ac850', glow: '#8cf07a' },
    sabrecat: { custom: 'sabrecat', fit: 0.98, cloth: '#c4924c', trim: '#6a4420', eye: '#f0d040' },
    armadillo: { custom: 'armadillo', fit: 0.9, cloth: '#a89474', trim: '#d8c8a4', seam: '#5a4a38', skin: '#8a7464' },
    warrhino: { custom: 'warrhino', fit: 0.84, cloth: '#8e2e26', trim: '#d8a848', hide: '#878a8e', horn: '#d8ceb4' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
