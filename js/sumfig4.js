// NO ROAD BACK - summons figures, part four: the rare and epic callings. The glass scorpion, frost owl, coral seer, basalt
// crab, sun koi and ghost elk; the molten hound, spine wyvern, wailing shade, standing stone, pearl dragonet and dread boar.
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, KITS = G.Fig.KITS, lib = G.Fig.lib;
  const TAU = lib.TAU, PI = Math.PI, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, line = lib.line, limb = lib.limb, poly = lib.poly, glow = lib.glow, flame = lib.flame;
  const FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos;

  // ---------------- brushes ----------------
  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }                 // stroke the path, put the pen back
  function inked(ctx, col, w) { ctx.strokeStyle = lib.inkOf(col); ctx.lineWidth = w + 1.3 * lib.pk(); ctx.stroke(); ink(ctx, col, w); }  // the same with a dark edge
  function faint(ctx, col, w, a) { const A = ctx.globalAlpha; ctx.globalAlpha = A * (a > 1 ? 1 : a < 0 ? 0 : a); ink(ctx, col, w); ctx.globalAlpha = A; }
  function fillA(ctx, col, a) { const A = ctx.globalAlpha; ctx.globalAlpha = A * (a > 1 ? 1 : a < 0 ? 0 : a); ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function veil(ctx, col, a, edge, w) { fillA(ctx, col, a); ink(ctx, edge, w); }                                   // a see-through fill with a thin edge
  function glassy(ctx, fill, edge, rim, a) {                           // glass: seen through, a dark edge with a bright rim on it
    fillA(ctx, fill, a);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.15 * lib.pk(); ctx.stroke(); ctx.strokeStyle = rim; ctx.lineWidth = 0.42 * lib.pk(); ctx.stroke(); pen(ctx);
  }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }               // a strike: out fast, home slowly
  function swing(a) { return a >= 0 ? sin(Math.min(1, a * 1.6) * PI) : 0; }
  function eyes(ctx, x, y, r, col, a) { for (const s of [-1, 1]) { glow(ctx, x, s * y, r * 2.4, col, 0.38 * a); glow(ctx, x, s * y, r, col, 1); } }
  function dots(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, -y, r, 0, TAU); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function rays(ctx, x, y, r0, r1, n, rot, col, w, a) { ctx.beginPath(); for (let i = 0; i < n; i++) { const q = rot + i * TAU / n, c = cos(q), sn = sin(q); ctx.moveTo(x + c * r0, y + sn * r0); ctx.lineTo(x + c * r1, y + sn * r1); } faint(ctx, col, w, a); }
  function ring(ctx, x, y, r, col, w, a) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); faint(ctx, col, w, a); }

  // a spine laid from its front point backwards; each step turns with a travelling wave and a steady curl
  const SX = new Float64Array(24), SY = new Float64Array(24), SW = new Float64Array(24);
  const AX = new Float64Array(24), AY = new Float64Array(24), BX = new Float64Array(24), BY = new Float64Array(24);
  let SN = 0, FX = 1, FY = 0;
  function lay(n, x0, y0, step, wave, ph, grow, curl) {
    SN = n; let x = x0, y = y0;
    for (let i = 0; i < n; i++) {
      SX[i] = x; SY[i] = y;
      const h = PI + sin(ph - i * 0.55) * wave * (grow + (1 - grow) * i / n) + curl * (i + 1);
      x += cos(h) * step; y += sin(h) * step;
    }
  }
  function centre(k, tx, ty) {                                        // draw a curled spine in about its own middle
    let cx = 0, cy = 0; for (let i = 0; i < SN; i++) { cx += SX[i]; cy += SY[i]; }
    cx = (cx / SN - tx) * k; cy = (cy / SN - ty) * k;
    for (let i = 0; i < SN; i++) { SX[i] -= cx; SY[i] -= cy; }
  }
  function at(i) {                                                    // the way the spine points at i (towards the front): FX, FY; its right is (-FY, FX)
    const a = i > 0 ? i - 1 : 0, b = i < SN - 1 ? i + 1 : SN - 1, dx = SX[a] - SX[b], dy = SY[a] - SY[b], d = Math.sqrt(dx * dx + dy * dy) || 1;
    FX = dx / d; FY = dy / d;
  }
  function ribPath(ctx, a, b, m) {                                    // the body between two points of the spine, as one closed path
    for (let i = a; i <= b; i++) { at(i); const w = SW[i] * m; AX[i] = SX[i] - FY * w; AY[i] = SY[i] + FX * w; BX[i] = SX[i] + FY * w; BY[i] = SY[i] - FX * w; }
    ctx.beginPath(); ctx.moveTo(AX[a], AY[a]);
    for (let i = a + 1; i < b; i++) ctx.quadraticCurveTo(AX[i], AY[i], (AX[i] + AX[i + 1]) / 2, (AY[i] + AY[i + 1]) / 2);
    ctx.lineTo(AX[b], AY[b]);
    at(b); ctx.quadraticCurveTo(SX[b] - FX * SW[b] * m * 1.7, SY[b] - FY * SW[b] * m * 1.7, BX[b], BY[b]);
    for (let i = b - 1; i > a; i--) ctx.quadraticCurveTo(BX[i], BY[i], (BX[i] + BX[i - 1]) / 2, (BY[i] + BY[i - 1]) / 2);
    ctx.lineTo(BX[a], BY[a]);
    at(a); ctx.quadraticCurveTo(SX[a] + FX * SW[a] * m * 1.7, SY[a] + FY * SW[a] * m * 1.7, AX[a], AY[a]);
    ctx.closePath();
  }
  // a feathered wing, as a path: from the shoulder at the origin out along s * y, a scalloped trailing edge
  function featherWing(ctx, s, L, ch) {
    ctx.beginPath(); ctx.moveTo(1.4, -s * 0.4);
    ctx.quadraticCurveTo(3.2, s * L * 0.5, 0.8, s * L);
    let px = 0.8, py = s * L;
    for (let i = 1; i <= 5; i++) { const q = i / 5, x = 0.8 - q * ch, y = s * L * (1 - q * 0.84); ctx.quadraticCurveTo((px + x) / 2 - 1.3, (py + y) / 2 + s * 1.2 * (1 - q * 0.5), x, y); px = x; py = y; }
    ctx.lineTo(-ch * 0.55, -s * 0.4); ctx.closePath();
  }

  // ================= the glass scorpion =================
  CUSTOM.glassscorpion = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const whip = down ? 0 : jab(S.atk, 0.26), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const gl = P.cloth, edge = T(k.edge), rim = T(k.rim), white = T('#ffffff'), shine = T(k.glow), core = T(k.core);
    const al = down ? 0.8 : 0.56, pulse = down ? 0 : 0.6 + sin(t * 2.3 + id) * 0.25 + cast * 0.4;
    ctx.translate(whip * 1.4 - wind * 1.1, 0);
    if (!down) glow(ctx, -1, 0, 9 + cast * 3, shine, 0.1 + cast * 0.14);
    // ---- eight thin legs
    const f = down ? 0.66 : 1;
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const st = down ? 0 : ((i & 1) ? -s : s) * walk * 1.7 + sin(t * 1.1 + i + id) * 0.12, bx = 2.8 - i * 2, kx = bx + 1.9 - i * 1.25 + st * 0.4, fx = bx + 3.9 - i * 2.6 + st;
      ctx.moveTo(bx, s * 2.4); ctx.lineTo(kx, s * 6.3 * f); ctx.lineTo(down ? lerp(fx, kx, 0.5) : fx, s * (9.9 - (i === 0 ? 0.8 : 0)) * f);
    }
    ctx.strokeStyle = edge; ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = gl; ctx.lineWidth = 0.95; ctx.stroke(); ctx.strokeStyle = rim; ctx.lineWidth = 0.3; ctx.stroke(); pen(ctx);
    // ---- the pincers
    for (const s of [-1, 1]) {
      const open = down ? 0.5 : 0.25 + wind * 0.5 + cast * 0.5 + sin(t * 1.7 + id + s) * 0.1, reach = wind * 0.6 + whip * 0.8;
      const ex = 7.4 + reach * 0.5, ey = s * (5.7 + wind * 1.2), hx = 10 + reach, hy = s * (4.1 + wind * 1.6 + cast);
      ctx.beginPath(); ctx.moveTo(4.6, s * 2.4); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy);
      ctx.strokeStyle = edge; ctx.lineWidth = 2.3; ctx.stroke(); ctx.strokeStyle = gl; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = rim; ctx.lineWidth = 0.35; ctx.stroke(); pen(ctx);
      SV(ctx); ctx.translate(hx, hy); RT(ctx, -s * (0.55 - wind * 0.3));
      ctx.beginPath(); ctx.moveTo(1.2, -s * 0.6); ctx.quadraticCurveTo(3.4, -s * (1.3 + open * 1.5), 5, -s * (0.3 + open * 1.9)); ctx.lineTo(2.6, -s * 0.05); ctx.closePath(); glassy(ctx, gl, edge, rim, al);
      ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.quadraticCurveTo(-1.3, s * 2, 1.4, s * 1.8); ctx.quadraticCurveTo(3.8, s * 1.7, 5.3, s * 0.25); ctx.lineTo(2.3, s * 0.45); ctx.lineTo(1.6, -s * 1); ctx.quadraticCurveTo(-0.7, -s * 1.5, -1.5, 0); ctx.closePath(); glassy(ctx, gl, edge, rim, al + 0.1);
      RS(ctx);
    }
    // ---- the heart seen through the plates, then the plates from the back forwards
    if (!down) glow(ctx, -1.6, 0, 2.6 + pulse, core, 0.5 * pulse);
    ctx.beginPath(); ctx.ellipse(-1.6, 0, 2.6, 1, 0, 0, TAU); fillA(ctx, core, down ? 0.4 : 0.85);
    for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.ellipse(-6.3 + j * 1.9, 0, 1.75, 2.7 + j * 0.42, 0, 0, TAU); glassy(ctx, gl, edge, rim, al); }
    ctx.beginPath(); ctx.moveTo(1.8, -4.4); ctx.quadraticCurveTo(5.6, -4.5, 7.2, -1.7); ctx.lineTo(7.2, 1.7); ctx.quadraticCurveTo(5.6, 4.5, 1.8, 4.4); ctx.quadraticCurveTo(0.8, 0, 1.8, -4.4); ctx.closePath();
    glassy(ctx, gl, edge, rim, al + 0.12);
    ctx.beginPath(); ctx.moveTo(2.8, -3.3); ctx.quadraticCurveTo(5.2, -3.4, 6.3, -1.7);
    for (let j = 0; j < 5; j++) { const x = -6.3 + j * 1.9, ry = (2.7 + j * 0.42) * 0.6; ctx.moveTo(x - 0.5, -ry - 0.5); ctx.lineTo(x + 0.6, -ry + 0.2); }
    faint(ctx, white, 0.5, 0.85);
    dots(ctx, 6.2, 1.1, 0.5, edge);
    if (!down) eyes(ctx, 6.3, 1.1, 0.28, shine, pulse);
    // ---- the tail: a hook over the back, whipped over the head on a strike
    let x2 = -2.6 + sin(t * 1.5 + id) * 0.4 - wind * 2.6 + cast * 1.4, y2 = 2.2 + sin(t * 1.9 + id) * 0.5 - wind * 0.8, cx = -17, cy = -5.4 - wind * 1.4;
    if (whip > 0) { x2 = lerp(x2, 14.4, whip); y2 = lerp(y2, 0, whip); cx = lerp(cx, -6, whip); cy = lerp(cy, -2.6, whip); }
    if (down) { x2 = -16.4; y2 = 5.2; cx = -11.5; cy = -0.4; }
    const x0 = -7.4;
    let ang = 0;
    for (let i = 0; i < 6; i++) {
      const q = (i + 0.7) / 6.5, m = 1 - q, x = m * m * x0 + 2 * m * q * cx + q * q * x2, y = 2 * m * q * cy + q * q * y2;
      ang = Math.atan2(m * cy + q * (y2 - cy), m * (cx - x0) + q * (x2 - cx));
      ctx.beginPath(); ctx.ellipse(x, y, 1.6 - i * 0.05, 1.3 - i * 0.05, ang, 0, TAU); glassy(ctx, gl, edge, rim, al + 0.08);
    }
    ang = Math.atan2(y2 - cy, x2 - cx);
    SV(ctx); ctx.translate(x2, y2); RT(ctx, ang);
    ctx.beginPath(); ctx.ellipse(0, 0, 1.8, 1.45, 0, 0, TAU); glassy(ctx, gl, edge, rim, al + 0.1);
    ctx.beginPath(); ctx.moveTo(1.1, -0.8); ctx.quadraticCurveTo(3.6, -1.1, 5, 1); ctx.quadraticCurveTo(3, 0.3, 1.1, 0.8); ctx.closePath(); glassy(ctx, rim, edge, white, 0.95);
    if (!down) {
      glow(ctx, 5, 1, 1.1 + pulse * 0.5 + whip * 2, white, 0.55 + whip * 0.4);
      rays(ctx, 5, 1, 0.9, 1.9 + pulse * 0.6 + whip * 3.4, 4, t * 0.8, white, 0.4, 0.6 + whip * 0.4);
      if (whip > 0.45) rays(ctx, 5, 1, 2.2, 5.4, 6, 0.5, shine, 0.6, (whip - 0.45) * 1.8);      // the sting that stuns
    }
    RS(ctx);
    if (cast > 0) ring(ctx, -1, 0, 8 + (1 - cast) * 7, rim, 0.8, cast * 0.8);
  };

  // ================= the frost owl =================
  const FLECKS = [[-3.6, -1.6], [-3.2, 1.2], [-1.6, -2.4], [-1.2, 0], [-1.4, 2.4], [0.6, -1.4], [0.8, 1.5]];
  CUSTOM.frostowl = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const a = S.atk, hit = down ? 0 : jab(a, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : smooth(S.cast);
    const fl = down ? 0 : sin(t * 5.2 + id * 1.3);
    const f = down ? 0.95 : 0.85 + 0.15 * fl - wind * 0.1, fwd = down ? -0.55 : -0.16 - (1 - fl) * 0.13 - wind * 0.6 + hit * 1.2 + cast * 1.05;
    const snow = P.cloth, bar = T(k.bar), ice = T(k.glow), white = T('#ffffff'), fleck = T(k.fleck), L = 12.6 * f;
    ctx.translate(wind * 0.6 - hit * 1.3, 0);
    if (!down) glow(ctx, 0, 0, 11 + cast * 3, ice, 0.08 + cast * 0.1);
    // ---- a short fanned tail
    const sway = down ? 0.2 : sin(t * 1.3 + id) * 0.05;
    for (let i = -2; i <= 2; i++) {
      SV(ctx); ctx.translate(-3.2, 0); RT(ctx, PI + i * 0.26 + sway);
      ell(ctx, 2.8, 0, 3.2, 1.15, snow); line(ctx, 4.3, -0.85, 4.3, 0.85, bar, 0.7);
      RS(ctx);
    }
    // ---- broad wings, barred with ice; frost falls from the tips
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(1.2, s * 2.3); RT(ctx, -s * (fwd + (down && s > 0 ? 0.3 : 0)));
      featherWing(ctx, s, L, 6.6); FS(ctx, snow);
      ctx.beginPath(); ctx.moveTo(0.6, s * L * 0.99); ctx.quadraticCurveTo(-0.9, s * L * 0.92, -1.2, s * L * 0.82); ctx.lineTo(1.5, s * L * 0.8); ctx.closePath(); fillA(ctx, bar, 0.8);      // the dipped tip
      ctx.beginPath();
      for (const q of [0.3, 0.47, 0.64]) { ctx.moveTo(2.1 - q * 1.3, s * L * q); ctx.quadraticCurveTo(-0.6, s * L * (q + 0.1), -4.9 + q * 4.4, s * L * (q + 0.03)); }
      ink(ctx, bar, 0.85);
      ctx.beginPath(); ctx.moveTo(1.5, s * 0.6); ctx.quadraticCurveTo(2.7, s * L * 0.5, 0.9, s * L * 0.93); faint(ctx, white, 0.6, 0.9);
      if (!down) for (let j = 0; j < 3; j++) { const ph = (t * 0.9 + j / 3 + id * 0.13 + s * 0.2) % 1; glow(ctx, 0.2 - ph * 6.5, s * (L - ph * 1.2) + sin(t * 3 + j * 2) * ph, 0.85 * (1 - ph) + 0.3, j & 1 ? white : ice, 0.75 * (1 - ph)); }
      RS(ctx);
    }
    // ---- the body, flecked
    ell(ctx, -0.5, 0, 5, 4, snow);
    ctx.beginPath(); for (const q of FLECKS) { ctx.moveTo(q[0] - 0.55, q[1] - 0.45); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[0] - 0.55, q[1] + 0.45); } ink(ctx, fleck, 0.45);
    // ---- the round head: no ear tufts, a pale face, gold eyes
    SV(ctx); ctx.translate(3.5, 0); RT(ctx, down ? 0.5 : S.look * 1.3);
    ell(ctx, 0.2, 0, 3.7, 3.9, snow);
    ctx.beginPath(); ctx.arc(-0.3, 0, 2.6, 1.9, TAU - 1.9); ctx.moveTo(-1.6, -1); ctx.lineTo(-1, -0.5); ctx.moveTo(-1.6, 1); ctx.lineTo(-1, 0.5); ink(ctx, fleck, 0.45);
    for (const s of [-1, 1]) ell(ctx, 1.5, s * 1.6, 2.05, 1.85, T(k.face));
    ctx.beginPath(); ctx.moveTo(0.4, -2.5); ctx.lineTo(2.4, 0); ctx.lineTo(0.4, 2.5); ink(ctx, bar, 0.6);
    if (!down) { eyes(ctx, 2.05, 1.6, 0.95, T(k.eye), 0.7 + wind * 0.6 + cast); dots(ctx, 2.3, 1.6, 0.42, T('#1a1008')); ctx.fillStyle = white; ctx.beginPath(); ctx.arc(2.0, -1.85, 0.2, 0, TAU); ctx.arc(2.0, 1.35, 0.2, 0, TAU); ctx.fill(); }
    else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.4, s * 1.6); ctx.lineTo(2.7, s * 1.6); } ink(ctx, T('#1a1008'), 0.45); }
    poly(ctx, [3.2, -0.55, 4.6, 0, 3.2, 0.55], T(k.beak));
    RS(ctx);
    if (down) return;
    // ---- the shard: gathered between the wings, then loosed
    const grow = Math.max(wind, cast);
    if (a < 0 && grow > 0.05) { glow(ctx, 8.6, 0, 1.6 + grow * 2, ice, 0.5 * grow); poly(ctx, [7.2, 0, 8.4, -0.6 * grow, 8.4 + 3.6 * grow, 0, 8.4, 0.6 * grow], T(k.shard)); }
    if (a >= 0 && a < 0.75) {
      const x = 8.5 + a * 22, fade = 1 - a / 0.75;
      for (let i = 1; i <= 3; i++) glow(ctx, x - i * 2.4, sin(i * 2.2 + t * 9) * 0.5, 1.1 - i * 0.2, i & 1 ? white : ice, 0.5 * fade);
      glow(ctx, x + 1.8, 0, 2.6, ice, 0.5 * fade);
      const A = ctx.globalAlpha; ctx.globalAlpha = A * Math.min(1, fade * 2);
      poly(ctx, [x - 1.4, 0, x, -0.8, x + 4.6, 0, x, 0.8], T(k.shard)); line(ctx, x - 0.4, 0, x + 3.6, 0, white, 0.4);
      ctx.globalAlpha = A;
    }
    if (cast > 0) ring(ctx, 0, 0, 8 + (1 - cast) * 7, ice, 0.9, cast * 0.8);
  };

  // ================= the coral seer =================
  // branches of coral out of one root, laid as a path (a is where the middle branch points)
  function coral(ctx, x, y, a, sc, n, spread, sway) {
    for (let i = 0; i < n; i++) {
      const q = n > 1 ? i / (n - 1) - 0.5 : 0, b = a + q * spread + sway * (1 + (i & 1)), len = sc * (1 - Math.abs(q) * 0.3 + (i & 1) * 0.12), c = cos(b), sn = sin(b);
      const mx = x + c * len * 0.55, my = y + sn * len * 0.55, f = b + ((i & 1) ? 0.62 : -0.62);
      ctx.moveTo(x, y); ctx.lineTo(mx, my); ctx.lineTo(x + c * len, y + sn * len);
      ctx.moveTo(mx, my); ctx.lineTo(mx + cos(f) * len * 0.42, my + sin(f) * len * 0.42);
      if (i === (n >> 1)) { const m2x = x + c * len * 0.8, m2y = y + sn * len * 0.8; ctx.moveTo(m2x, m2y); ctx.lineTo(m2x + cos(b - 0.7) * len * 0.3, m2y + sin(b - 0.7) * len * 0.3); }
    }
  }
  CUSTOM.coralseer = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const a = S.atk, thrust = down ? 0 : jab(a, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(cast);
    const skin = P.cloth, lite = P.clothL, dark = P.clothD, cor = T(k.coral), corL = T(k.coralL), gill = T(k.gill), pearl = T(k.pearl), shine = T(k.glow), tide = T(k.tide), white = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.22;
    const sway = down ? 0 : sin(t * 1.6 + id) * 0.07;
    ctx.translate(thrust * 1.2 - wind * 0.6, 0);
    // ---- the tide it calls: rings of water spreading under it
    if (cast > 0) {
      glow(ctx, 1, 0, 13 + (1 - cast) * 5, tide, 0.26 * cast);
      for (let j = 0; j < 2; j++) { const r = 7 + (1 - cast) * 9 + j * 3.2; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const q = i * TAU / 24, rr = r + sin(q * 6 + t * 6 + j) * 0.6; if (i) ctx.lineTo(cos(q) * rr, sin(q) * rr); else ctx.moveTo(rr, 0); } faint(ctx, j ? white : tide, 1 - j * 0.3, cast * (0.85 - j * 0.3)); }
    }
    // ---- the spine: body and finned tail (drawn up short when it rears)
    lay(12, 4.4 - e * 1.6, 0, 1.6 - e * 0.32, down ? 0 : 0.13 + Math.abs(walk) * 0.12, (S.u.moving ? t * 9.2 : t * 2.2) + id, 0.2, down ? 0.07 : 0);
    for (let i = 0; i < 12; i++) SW[i] = i < 6 ? 0.4 : 0.4 + sin((i - 5) / 6.4 * PI) * 2.1;      // the fin round the tail
    ribPath(ctx, 5, 11, 1); veil(ctx, T(k.fin), 0.6, dark, 0.5 * lib.pk());
    for (let i = 0; i < 12; i++) SW[i] = i < 6 ? 2.7 + sin(i / 5 * PI) * 0.65 + (i < 3 ? e * 0.5 : 0) : 0.35 + 2.7 * Math.pow(1 - (i - 5) / 6.2, 0.85);
    // ---- hind legs, toes spread
    at(4);
    for (const s of [-1, 1]) {
      const bx = SX[4] - FY * s * 2.2, by = SY[4] + FX * s * 2.2, sw = down ? -1.2 : walk * s * 1.6, fx = bx - FY * s * 3.3 + FX * (sw - 0.6), fy = by + FX * s * 3.3 + FY * (sw - 0.6);
      limb(ctx, bx, by, fx, fy, 1.25, skin);
      ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(fx, fy); ctx.lineTo(fx - FY * s * 1.3 + FX * j * 0.9, fy + FX * s * 1.3 + FY * j * 0.9); } inked(ctx, skin, 0.5);
    }
    ribPath(ctx, 0, 11, 1); FS(ctx, skin);
    ctx.beginPath(); ctx.moveTo(SX[1], SY[1]); for (let i = 2; i < 11; i++) ctx.lineTo(SX[i], SY[i]); faint(ctx, lite, 1.5, 0.7);
    // ---- where the pearl is held
    const hx = 6.5 - e * 1.5, hs = 1 + e * 0.2;
    let px = hx + 4.9 + thrust * 2.6 - wind * 0.8, py = 0, pr = 1.55;
    if (e > 0) { px = lerp(px, hx + 0.9, e); pr = 1.55 + e * 0.55; }
    if (down) { px = 10.4; py = 4.2; }
    const arms = function () {
      for (const s of [-1, 1]) {
        const sx = 2.4 - e * 1.2, sy = s * (2.7 + e * 0.6), ax = down ? 6.2 : px - 0.3, ay = down ? s * 5.4 : py + s * (pr * 0.85 + e * 1.6);
        limb(ctx, sx, sy, ax, ay, 1.25, skin); ell(ctx, ax, ay, 0.9, 0.9, lite);
      }
    };
    if (e < 0.5) arms();
    // ---- the head: frilled gills, a wide flat face, a crown of coral
    SV(ctx); ctx.translate(hx, 0); RT(ctx, down ? 0.35 : S.look * 0.6); ctx.scale(hs, hs);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
      const th = s * (down ? 2.5 + j * 0.2 : 1.75 + j * 0.44 + sin(t * 2 + j * 1.3 + id) * 0.1 - e * 0.35 - wind * 0.2), len = (down ? 3.6 : 4.9) - j * 0.35;
      const bx = -1.2 - j * 0.5, by = s * (3 + j * 0.15), c = cos(th), sn = sin(th), tx = bx + c * len, ty = by + sn * len;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + c * len * 0.5 - sn * 0.6 * s, by + sn * len * 0.5 + c * 0.6 * s, tx, ty); inked(ctx, gill, 1);
      ctx.beginPath(); for (let m = 1; m <= 4; m++) { const q = 0.2 + m * 0.2, mx = bx + c * len * q, my = by + sn * len * q; ctx.moveTo(mx + sn * 1.25, my - c * 1.25); ctx.lineTo(mx - sn * 1.25, my + c * 1.25); } ink(ctx, gill, 0.5);
    }
    ell(ctx, 0, 0, 3.3, 4.1, skin);
    ctx.beginPath(); ctx.ellipse(1, 0, 2, 2.9, 0, 0, TAU); fillA(ctx, lite, 0.6);
    ctx.beginPath(); ctx.moveTo(2.5, -1.7); ctx.quadraticCurveTo(3.1, 0, 2.5, 1.7); ink(ctx, dark, 0.4);
    if (!down) { dots(ctx, 1.5, 2.75, 0.6, T('#1e1420')); dots(ctx, 1.7, 2.6, 0.2, white); }
    else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1, s * 2.75); ctx.lineTo(2, s * 2.75); } ink(ctx, T('#1e1420'), 0.4); }
    ctx.beginPath(); coral(ctx, -0.9, 0, PI, 4.6, 5, 2.5, sway); inked(ctx, cor, 0.95); ink(ctx, corL, 0.32);
    RS(ctx);
    // ---- coral down the back
    ctx.beginPath();
    for (const q of [[2, 3.6, 5], [4, 3.2, 4], [6, 2.5, 3]]) {
      at(q[0]); const b = Math.atan2(-FY, -FX);
      for (const s of [-1, 1]) coral(ctx, SX[q[0]], SY[q[0]], b + s * 1.15, q[1], q[2] - 1, 1.5, sway * s);
    }
    inked(ctx, cor, 0.9); ink(ctx, corL, 0.3);
    if (e >= 0.5) arms();
    // ---- the pearl
    if (!down) {
      glow(ctx, px, py, pr * 2.2 + pulse + e * 4 + thrust * 2, shine, 0.4 + e * 0.35 + thrust * 0.3);
      if (e > 0.05) rays(ctx, px, py, pr + 0.6, pr + 2 + e * 3.4, 8, t * 1.4, white, 0.5, e * 0.85);
    }
    ell(ctx, px, py, pr, pr, pearl);
    ctx.fillStyle = white; ctx.beginPath(); ctx.arc(px - pr * 0.3, py - pr * 0.35, pr * 0.3, 0, TAU); ctx.fill();
    if (down) return;
    if (a >= 0 && a < 0.7) { const x = px + 2 + a * 16, fade = 1 - a / 0.7; glow(ctx, x, 0, 2.4, tide, 0.6 * fade); glow(ctx, x, 0, 1, white, 0.9 * fade); glow(ctx, x - 2.6, 0, 1.3, tide, 0.4 * fade); }
  };

  // ================= the basalt crab =================
  // six-sided columns: where each stands and how tall (lowest first, so the tall ones are drawn over them)
  const COLS = (function () {
    const ab = [[0, 0, 1.7], [0, 1, 1.2], [0, -1, 1.35], [1, 0, 0.85], [1, -1, 1.05], [-1, 0, 1.25], [-1, 1, 0.8], [0, 2, 0.55], [0, -2, 0.7], [1, 1, 0.45], [1, -2, 0.6], [-1, 2, 0.6], [-1, -1, 0.4], [2, -1, 0.35], [-2, 1, 0.5]];
    return ab.map(function (q) { return [q[0] * 2.815, q[0] * 1.625 + q[1] * 3.25, q[2]]; }).sort(function (p, q) { return p[2] - q[2]; });
  })();
  function hex(ctx, x, y, r) { ctx.moveTo(x + r, y); for (let i = 1; i < 6; i++) ctx.lineTo(x + cos(i * PI / 3) * r, y + sin(i * PI / 3) * r); ctx.closePath(); }
  CUSTOM.basaltcrab = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down, u = S.u;
    const a = S.atk, wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    if (a >= 0 && !u.bcOn) { u.bcOn = true; u.bcSide = !u.bcSide; } else if (a < 0) u.bcOn = false;
    const hs = u.bcSide ? -1 : 1, next = -hs, hit = down ? 0 : jab(a, 0.28);
    const rock = P.cloth, hi = P.clothL, low = T(k.low), wall = T(k.wall), legC = T(k.leg), edge = T(k.edge), eye = T(k.eye);
    const settle = down ? 0 : sin(t * 1.5 + id) * 0.5 + 0.5;
    ctx.translate(hit * 0.9 - wind * 0.4, 0);
    // ---- eight short, thick legs, set wide
    const f = down ? 0.8 : 1;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const st = down ? 0 : ((i & 1) ? 1 : -1) * s * walk * 1.3, bx = 3.2 - i * 2.1, kx = bx + 1.5 - i * 0.95 + st * 0.5, fx = kx + 0.9 - i * 0.75 + st * 0.6;
      limb(ctx, bx, s * 6.2, kx, s * 10.6 * f, 2, legC);
      poly(ctx, [kx - 0.9, s * 10.4 * f, kx + 0.9, s * 10.4 * f, down ? kx : fx, s * (down ? 11.6 : 13.2)], legC);
    }
    // ---- the claws: short and heavy
    for (const s of [-1, 1]) {
      const act = s === hs ? hit : 0, back = s === next ? wind : wind * 0.3;
      const open = down ? 0.7 : 0.3 + back * 0.6 + cast * 0.5 - act * 0.3 + sin(t * 1.3 + id + s) * 0.08;
      const ex = 7.2 - back * 0.8, ey = s * (6.9 + back * 0.8), hx = 9.7 + act * 4.2 - back * 1.4, hy = s * (4.5 - act * 1.6 + back * 1.2 + (down ? 1.5 : 0));
      limb(ctx, 4, s * 5.6, ex, ey, 2.7, legC); limb(ctx, ex, ey, hx - 0.8, hy + s * 0.5, 2.5, legC);
      SV(ctx); ctx.translate(hx, hy); RT(ctx, -s * (0.45 - back * 0.3));
      poly(ctx, [0.8, -s * 0.3, 4.9, -s * (0.9 + open * 1.7), 3.8, -s * (2 + open * 1.5), 0.6, -s * 2.3], rock);
      poly(ctx, [-2.6, -s * 1.5, -1.2, -s * 2.7, 1.8, -s * 2.4, 2.4, s * 0.2, 5.4, s * 1.5, 2.6, s * 2.9, -1.4, s * 2.8, -2.9, s * 0.9], rock);
      ctx.beginPath(); hex(ctx, -0.3, s * 0.3, 1.55); FS(ctx, hi);
      ctx.beginPath(); ctx.moveTo(2.6, s * 0.75); ctx.lineTo(4.6, s * 1.55); faint(ctx, edge, 0.4, 0.8);
      RS(ctx);
      if (act > 0.5) { ctx.beginPath(); ctx.arc(hx + 2, hy, 3.6, -0.9, 0.9); faint(ctx, T('#ffffff'), 0.9, (act - 0.5) * 1.6); }
    }
    // ---- eyes on stalks
    for (const s of [-1, 1]) {
      const ex = 7.3 + (down ? -0.6 : sin(t * 0.9 + id + s) * 0.2), ey = s * (1.7 + (down ? 0.5 : sin(t * 0.7 + id) * 0.15));
      line(ctx, 5.2, s * 1.4, ex, ey, legC, 0.9);
      if (!down) glow(ctx, ex, ey, 1.7, eye, 0.35);
      ell(ctx, ex, ey, 0.85, 0.85, down ? wall : eye);
      if (!down) { ctx.fillStyle = T('#1a1008'); ctx.beginPath(); ctx.arc(ex + 0.25, ey, 0.36, 0, TAU); ctx.fill(); }
    }
    // ---- the shell: a low dome, then the columns standing out of it
    ell(ctx, -0.2, 0, 6.5, 8.8, T(k.shell));
    const lift = 0.085 * (1 + cast * 1.1 + settle * 0.12), r0 = 1.92;
    ctx.beginPath(); for (const c of COLS) hex(ctx, c[0], c[1], r0); ctx.fillStyle = wall; ctx.fill();
    for (const c of COLS) {
      const h = c[2];
      ctx.beginPath(); hex(ctx, c[0] * (1 + h * lift), c[1] * (1 + h * lift), 1.62 + (h > 1.5 ? 0.06 : 0));
      FS(ctx, h > 1.1 ? hi : h > 0.58 ? rock : low);
    }
    ctx.beginPath(); for (const c of COLS) if (c[2] > 0.9) { const h = c[2], x = c[0] * (1 + h * lift), y = c[1] * (1 + h * lift); hex(ctx, x, y, 1.05); }
    faint(ctx, edge, 0.3, down ? 0.25 : 0.55 + cast * 0.4);
    if (cast > 0) {                                                   // the edges it turns on whoever strikes it
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i * TAU / 10 + 0.3, r1 = 9.6, r2 = 11.4 + cast * 2.2; ctx.moveTo(cos(q - 0.1) * 6.4, sin(q - 0.1) * r1); ctx.lineTo(cos(q) * 7.6 * r2 / 9.6, sin(q) * r2); ctx.lineTo(cos(q + 0.1) * 6.4, sin(q + 0.1) * r1); }
      faint(ctx, edge, 0.7, cast * 0.9);
    }
  };

  // ================= the sun koi =================
  const KOIW = [2.2, 2.95, 3.3, 3.4, 3.3, 3.1, 2.8, 2.4, 2, 1.65, 1.3, 1.05, 0.9, 0.8];
  CUSTOM.sunkoi = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const a = S.atk, dart = down ? 0 : jab(a, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(cast);
    const pale = P.cloth, orange = T(k.patch), gold = T(k.gold), fin = T(k.fin), sun = T(k.sun), shine = T(k.glow), white = T('#ffffff'), dark = P.clothD;
    const ph = t * (S.u.moving ? 4 : 2.3) + id, pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.25;
    ctx.translate(dart * 2.2 - wind * 0.9, 0);
    lay(14, 7.4, 0, 1.45, down ? 0 : 0.24 - e * 0.14, ph, 0.22, down ? 0.07 : e * 0.36);
    if (e > 0) centre(e, -1.6, 0);
    for (let i = 0; i < 14; i++) SW[i] = KOIW[i];
    if (!down) glow(ctx, e > 0 ? -1.6 : -1, 0, 11 + e * 5, shine, 0.1 + e * 0.3);
    // ---- the tail: two long lobes that follow the body
    at(13);
    const tx = SX[13], ty = SY[13], bxv = -FX, byv = -FY, nx = -FY, ny = FX, wv = down ? 0.6 : sin(ph - 7.6) * 2.2, wv2 = down ? -0.4 : sin(ph - 8.6) * 2.6;
    ctx.beginPath(); ctx.moveTo(tx + nx * 0.8 - bxv, ty + ny * 0.8 - byv);
    ctx.quadraticCurveTo(tx + bxv * 3.4 + nx * 4, ty + byv * 3.4 + ny * 4, tx + bxv * 9 + nx * (3.4 + wv), ty + byv * 9 + ny * (3.4 + wv));
    ctx.quadraticCurveTo(tx + bxv * 5.4 + nx * (0.8 + wv * 0.4), ty + byv * 5.4 + ny * (0.8 + wv * 0.4), tx + bxv * 3.4, ty + byv * 3.4);
    ctx.quadraticCurveTo(tx + bxv * 5.6 - nx * (0.8 - wv2 * 0.4), ty + byv * 5.6 - ny * (0.8 - wv2 * 0.4), tx + bxv * 9.6 - nx * (3 - wv2), ty + byv * 9.6 - ny * (3 - wv2));
    ctx.quadraticCurveTo(tx + bxv * 3.4 - nx * 4, ty + byv * 3.4 - ny * 4, tx - nx * 0.8 - bxv, ty - ny * 0.8 - byv);
    ctx.closePath(); veil(ctx, fin, 0.8, dark, 0.55 * lib.pk());
    ctx.beginPath();
    for (const q of [[7.6, 2.9, wv], [6.2, 1.6, wv * 0.6], [8.2, -2.6, wv2], [6.6, -1.4, wv2 * 0.6]]) { ctx.moveTo(tx + bxv * 0.6, ty + byv * 0.6); ctx.quadraticCurveTo(tx + bxv * q[0] * 0.5 + nx * q[1] * 0.8, ty + byv * q[0] * 0.5 + ny * q[1] * 0.8, tx + bxv * q[0] + nx * (q[1] + q[2]), ty + byv * q[0] + ny * (q[1] + q[2])); }
    faint(ctx, orange, 0.45, 0.8);
    // ---- flowing fins at the breast and the belly
    for (const q of [[3, 1, 0], [8, 0.52, 1.7]]) {
      at(q[0]);
      for (const s of [-1, 1]) {
        const w = SW[q[0]] * 0.75, x = SX[q[0]] - FY * s * w, y = SY[q[0]] + FX * s * w, sc = q[1], fw = down ? 0 : sin(ph - q[0] * 0.55 - 1 + s * 0.4) * 1.6 * sc;
        const ox = -FY * s, oy = FX * s, tipx = x + ox * (5.4 * sc + fw) - FX * 7.4 * sc, tipy = y + oy * (5.4 * sc + fw) - FY * 7.4 * sc;
        ctx.beginPath(); ctx.moveTo(x + FX * 1.3 * sc, y + FY * 1.3 * sc);
        ctx.quadraticCurveTo(x + ox * 5.2 * sc + FX * 0.4, y + oy * 5.2 * sc + FY * 0.4, tipx, tipy);
        ctx.quadraticCurveTo(x - FX * 4 * sc + ox * 1.4 * sc, y - FY * 4 * sc + oy * 1.4 * sc, x - FX * 2 * sc, y - FY * 2 * sc);
        ctx.closePath(); veil(ctx, fin, 0.8, dark, 0.5 * lib.pk());
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + ox * 3.4 * sc - FX * 1.4 * sc, y + oy * 3.4 * sc - FY * 1.4 * sc, tipx + FX * 1.2 * sc, tipy + FY * 1.2 * sc);
        ctx.moveTo(x - FX * sc, y - FY * sc); ctx.quadraticCurveTo(x + ox * 1.9 * sc - FX * 3 * sc, y + oy * 1.9 * sc - FY * 3 * sc, tipx + FX * 2.6 * sc - ox * 1.2 * sc, tipy + FY * 2.6 * sc - oy * 1.2 * sc);
        faint(ctx, orange, 0.4, 0.8);
      }
    }
    // ---- the body: white, with patches of sunset on it
    ribPath(ctx, 0, 13, 1); FS(ctx, pale);
    ribPath(ctx, 3, 6, 0.84); ctx.fillStyle = orange; ctx.fill();
    ribPath(ctx, 9, 12, 0.8); ctx.fillStyle = orange; ctx.fill();
    ribPath(ctx, 7, 8, 0.5); ctx.fillStyle = gold; ctx.fill();
    ctx.beginPath();
    for (let i = 3; i <= 11; i += 2) { at(i); const w = SW[i] * 0.66; ctx.moveTo(SX[i] - FY * w, SY[i] + FX * w); ctx.quadraticCurveTo(SX[i] + FX * 1.1, SY[i] + FY * 1.1, SX[i] + FY * w, SY[i] - FX * w); }
    faint(ctx, gold, 0.4, 0.75);
    ctx.beginPath(); ctx.moveTo(SX[3], SY[3]); for (let i = 4; i <= 9; i++) ctx.lineTo(SX[i], SY[i]); inked(ctx, fin, 0.8);      // the fin along the back
    // ---- the head, and the sun on its brow
    at(0);
    SV(ctx); ctx.translate(SX[0], SY[0]); RT(ctx, Math.atan2(FY, FX));
    ctx.beginPath(); for (const s of [-1, 1]) { const bw = down ? 0 : sin(t * 3 + id + s) * 0.4; ctx.moveTo(2.9, s * 0.9); ctx.quadraticCurveTo(4.6, s * 1.6, 4.9 + bw, s * (3.2 + bw)); } ink(ctx, gold, 0.45);
    ell(ctx, 0.7, 0, 2.6, 2.45, pale);
    dots(ctx, 1.3, 2.05, 0.72, T('#20140c')); if (!down) dots(ctx, 1.5, 1.9, 0.24, white);
    ctx.beginPath(); ctx.moveTo(3, -0.6); ctx.quadraticCurveTo(3.4, 0, 3, 0.6); ink(ctx, dark, 0.4);
    if (!down) { glow(ctx, -0.3, 0, 2.2 + pulse + e * 3 + dart * 1.5, sun, 0.4 + e * 0.3); rays(ctx, -0.3, 0, 1.6, 2.3 + pulse * 0.5 + e * 2.4, 8, t * 0.6, gold, 0.45, 0.7 + e * 0.3); }
    ell(ctx, -0.3, 0, 1.3, 1.3, sun);
    RS(ctx);
    if (down) return;
    // ---- it shines: light poured out around it
    if (e > 0) {
      ring(ctx, -1.6, 0, 9 + (1 - cast) * 7, gold, 1, cast * 0.8);
      for (let i = 0; i < 6; i++) { const q = i * TAU / 6 - t * 1.6, r = 9.5 + sin(t * 3 + i) * 1.2; glow(ctx, -1.6 + cos(q) * r, sin(q) * r, 1 + e * 0.5, i & 1 ? white : gold, e * 0.9); }
    }
    for (let i = 0; i < 3; i++) { const p2 = (t * 0.7 + i / 3 + id * 0.11) % 1; glow(ctx, tx + bxv * (4 + p2 * 7), ty + byv * (4 + p2 * 7) + sin(t * 3 + i * 2) * 2, 0.8 * (1 - p2) + 0.25, i & 1 ? white : gold, 0.7 * (1 - p2)); }
    if (a >= 0 && a < 0.6) { const x = 12 + a * 14, fade = 1 - a / 0.6; glow(ctx, x, 0, 2.2, gold, 0.6 * fade); glow(ctx, x, 0, 0.9, white, 0.9 * fade); }
  };

  // ================= the ghost elk =================
  function ghostAntler(ctx, s) {                                      // one wide antler as a path: the beam sweeps out, then forward
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.8, s * 4.6, -0.8, s * 8.4); ctx.quadraticCurveTo(0.9, s * 10.9, 4.4, s * 11.8);
    ctx.moveTo(-0.5, s * 1.2); ctx.lineTo(3, s * 2.3);
    ctx.moveTo(-1.6, s * 4.2); ctx.quadraticCurveTo(0.6, s * 5.5, 3.5, s * 5.2);
    ctx.moveTo(-1.2, s * 7.2); ctx.quadraticCurveTo(1.4, s * 7.9, 4.3, s * 7.5);
    ctx.moveTo(0, s * 9.6); ctx.quadraticCurveTo(2.4, s * 9.8, 4.9, s * 9.5);
    ctx.moveTo(-1.3, s * 7.4); ctx.lineTo(-3.9, s * 9.4);
  }
  const TINES = [[4.4, 11.8], [3, 2.3], [3.5, 5.2], [4.3, 7.5], [4.9, 9.5], [-3.9, 9.4]];
  CUSTOM.ghostelk = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const butt = down ? 0 : jab(S.atk, 0.34), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    const coat = P.cloth, lite = P.clothL, dark = P.clothD, shine = T(k.glow), bone = T(k.antler), eye = T(k.eye), white = T('#ffffff');
    const pulse = down ? 0 : 0.6 + sin(t * 2 + id) * 0.22 + cast * 0.4, by = walk * 0.3, Lb = 8.8, W = 3.9;
    if (down) ctx.globalAlpha = 0.6;
    ctx.translate(butt * 3.8 - wind * 1.7, 0);
    // ---- the mist it trails, and the cold light under it
    if (!down) {
      glow(ctx, 0, 0, 13 + cast * 4, shine, 0.1 + cast * 0.16);
      for (let i = 0; i < 4; i++) { const ph = (t * 0.55 + i / 4 + id * 0.17) % 1; glow(ctx, -Lb - 1 - ph * 10 - butt * 3, sin(t * 1.7 + i * 2.1 + id) * (1.5 + ph * 3), 2.4 + ph * 2.2, i & 1 ? white : shine, (1 - ph) * 0.3); }
    }
    // ---- legs that fade into mist
    for (const s of [-1, 1]) for (const e of [1, -1]) {
      const bx = e > 0 ? Lb * 0.5 : -Lb * 0.55, sw = down ? -e * 1.6 : walk * s * e * 4 + e * butt * 2;
      const fx = bx + e * 1.5 + sw, fy = s * (W + (down ? 0.6 : 2.5)), mx = lerp(bx, fx, 0.55), my = lerp(s * W * 0.4, fy, 0.55);
      ctx.beginPath(); ctx.moveTo(bx, s * W * 0.4); ctx.lineTo(mx, my); faint(ctx, dark, 2.1, 0.85); ctx.beginPath(); ctx.moveTo(bx, s * W * 0.4); ctx.lineTo(mx, my); faint(ctx, coat, 1.4, 0.9);
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(fx, fy); faint(ctx, coat, 1, 0.45);
      if (!down) glow(ctx, fx + e * 0.3, fy, 2.3 + sin(t * 3 + s + e + id) * 0.4, white, 0.3);
    }
    // ---- a wisp for a tail, the deep-chested body, the ribs showing through
    ctx.beginPath(); ctx.moveTo(-Lb + 0.6, by); ctx.quadraticCurveTo(-Lb - 2, by + sin(t * 3 + id) * 0.8, -Lb - 3.4, by + sin(t * 3 + id - 1) * 1.4); faint(ctx, lite, 1.5, 0.7);
    ctx.beginPath(); ctx.moveTo(Lb * 0.92, by);
    ctx.bezierCurveTo(Lb * 0.9, by + W * 1.45, Lb * 0.1, by + W * 1.1, -Lb * 0.3, by + W * 0.86);
    ctx.bezierCurveTo(-Lb * 0.7, by + W * 1.12, -Lb * 1.06, by + W * 0.8, -Lb, by);
    ctx.bezierCurveTo(-Lb * 1.06, by - W * 0.8, -Lb * 0.7, by - W * 1.12, -Lb * 0.3, by - W * 0.86);
    ctx.bezierCurveTo(Lb * 0.1, by - W * 1.1, Lb * 0.9, by - W * 1.45, Lb * 0.92, by);
    ctx.closePath(); FS(ctx, coat);
    ctx.beginPath(); ctx.moveTo(Lb * 0.6, by); ctx.lineTo(-Lb * 0.86, by); faint(ctx, white, 1, 0.5 + pulse * 0.25);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = 3.6 - i * 2.2; for (const s of [-1, 1]) { ctx.moveTo(x, by + s * 0.8); ctx.quadraticCurveTo(x - 1.5, by + s * 2.2, x - 0.5, by + s * (3.6 - i * 0.25)); } }
    faint(ctx, white, 0.5, 0.35 + pulse * 0.3);
    // ---- neck and head, the antlers lowered for the charge
    SV(ctx); ctx.translate(Lb * 0.62, by); RT(ctx, down ? 0.6 : S.look * 0.5);
    const hx = 6.6 + butt * 1.6 - wind * 1, low = down ? 0.15 : butt * 0.62 + wind * 0.34 + cast * 0.2;
    ctx.beginPath(); ctx.moveTo(-1.4, 0); ctx.lineTo(hx - 1.6, 0); ctx.strokeStyle = lib.inkOf(S.k.cloth); ctx.lineWidth = 4.4; ctx.stroke(); ink(ctx, coat, 3.3);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const x = 0.2 + i * 1.2; for (const s of [-1, 1]) { ctx.moveTo(x, s * 1.5); ctx.lineTo(x - 1.6, s * (3 + (i & 1) * 0.5)); } } faint(ctx, lite, 0.8, 0.8);      // the ruff
    for (const s of [-1, 1]) ell(ctx, hx - 1.6, s * 2.6, 1.9, 0.8, lite, s * 0.75);
    ell(ctx, hx, 0, 2.9, 2.05, coat);
    ell(ctx, hx + 2.7, 0, 2, 1.35, lite);
    dots(ctx, hx + 4, 0.5, 0.32, dark);
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(hx - 0.9, s * 0.95); RT(ctx, -s * low);
      ctx.beginPath(); ghostAntler(ctx, s);
      if (!down) faint(ctx, shine, 2.6, 0.2 + pulse * 0.14 + butt * 0.2);
      inked(ctx, bone, 1);
      if (!down) for (let i = 0; i < 6; i += (butt > 0.1 || cast > 0.1 ? 1 : 2)) glow(ctx, TINES[i][0], s * TINES[i][1], 1.3 + butt + cast, white, 0.35 * pulse + butt * 0.3);
      RS(ctx);
    }
    if (!down) eyes(ctx, hx + 0.6, 1.5, 0.48, eye, pulse + butt);
    else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(hx + 0.1, s * 1.5); ctx.lineTo(hx + 1.1, s * 1.5); } ink(ctx, dark, 0.4); }
    RS(ctx);
    if (down) return;
    // ---- the dread it carries before it
    if (butt > 0.2) { for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(Lb * 0.62 + hx - 3 + j * 2.6, 0, 9.4, -0.8 + j * 0.2, 0.8 - j * 0.2); faint(ctx, j ? white : shine, 1.3 - j * 0.5, (butt - 0.2) * 1.1); } }
    if (cast > 0) { ring(ctx, 0, 0, 9 + (1 - cast) * 9, shine, 1.1, cast * 0.7); ring(ctx, 0, 0, 6 + (1 - cast) * 9, white, 0.5, cast * 0.6); }
  };

  // ================= the epic callings: brushes of their own =================
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function qx(a, b, c, q) { const m = 1 - q; return m * m * a + 2 * m * q * b + q * q * c; }                     // a point along a curve
  function tongue(ctx, x, y, a, len, w, bend) {                       // a tongue of flame as a path: from its root out along a, its tip bent aside
    const c = cos(a), sn = sin(a), tx = x + c * len - sn * bend, ty = y + sn * len + c * bend;
    ctx.moveTo(x - sn * w, y + c * w);
    ctx.quadraticCurveTo(x + c * len * 0.55 - sn * (w + bend * 0.3), y + sn * len * 0.55 + c * (w + bend * 0.3), tx, ty);
    ctx.quadraticCurveTo(x + c * len * 0.55 + sn * (w - bend * 0.3), y + sn * len * 0.55 - c * (w - bend * 0.3), x + sn * w, y - c * w);
    ctx.closePath();
  }
  function rings(ctx, x, y, r0, span, k, col, w, half, rot) {        // three rings of a cry, spreading as it fades
    for (let j = 0; j < 3; j++) {
      const q = ((1 - k) * 1.1 + j * 0.3) % 1;
      ctx.beginPath(); ctx.arc(x, y, r0 + q * span, (rot || 0) - half, (rot || 0) + half); faint(ctx, col, w * (1 - q * 0.5), k * (1 - q) * 0.9);
    }
  }
  function spiral(ctx, x, y, r, turns, rot) {                         // a carved spiral from its heart outwards
    const n = Math.round(turns * 14); ctx.moveTo(x, y);
    for (let i = 1; i <= n; i++) { const q = i / n, a = rot + q * turns * TAU, rr = r * q; ctx.lineTo(x + cos(a) * rr, y + sin(a) * rr); }
  }
  function spike(ctx, x, y, a, len, w) { const c = cos(a), sn = sin(a); ctx.moveTo(x - sn * w, y + c * w); ctx.lineTo(x + c * len, y + sn * len); ctx.lineTo(x + sn * w, y - c * w); ctx.closePath(); }   // a spine from (x, y) out along a

  // ================= the molten hound =================
  // the crust: plates of cooled rock over the lava, each a rough six-sided slab (x, y from -1 to 1 along the body)
  const CRUST = (function () {
    const at = [[-0.76, 0], [-0.36, 0.03], [0.06, -0.03], [0.46, 0.02], [-0.56, -0.58], [-0.14, -0.62], [0.28, -0.6], [0.64, -0.46], [-0.56, 0.58], [-0.14, 0.62], [0.28, 0.6], [0.64, 0.46]], out = [];
    for (let n = 0; n < at.length; n++) {
      const c = at[n], side = c[1] !== 0, pts = [], rx = side ? 0.235 : 0.25, ry = side ? 0.36 : 0.4;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd(n * 3.3) * 0.8, f = 0.78 + rnd(n * 7.1 + i * 1.7) * 0.34; pts.push(c[0] + cos(a) * rx * f, c[1] + sin(a) * ry * f); }
      out.push(pts);
    }
    return out;
  })();
  const PL = new Array(12);
  CUSTOM.moltenhound = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const bite = down ? 0 : jab(S.atk, 0.3), crouch = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 2.2));
    const rock = P.cloth, crust = T(k.crust), lava = T(down ? k.cool : k.lava), hot = T(k.hot), eye = T(k.eye);
    const fc = [T(k.flame), T(k.flameM), T(k.flameC)];
    const Lb = 9.8, W = 4.6 + crouch * 0.3, by = walk * 0.35;
    const pulse = down ? 0 : 0.6 + sin(t * 3.1 + id) * 0.2 + sin(t * 7.3 + id * 2) * 0.08;
    ctx.translate(bite * 3.6 - crouch * 1.6 + e * 1.2, 0);
    if (!down) glow(ctx, 2, 0, 14 + e * 4, T(k.glow), 0.1 + e * 0.12);
    // ---- the tail: lumps of rock on a seam of lava, a flame at its end
    const tw = down ? 2.4 : sin(t * 2.4 + id) * 2 + walk * 1.4, tx = -Lb - 7.4, ty = tw * 1.3, tcx = -Lb - 3.2, tcy = by + tw * 0.15;
    ctx.beginPath(); ctx.moveTo(-Lb + 1.5, by); ctx.quadraticCurveTo(tcx, tcy, tx, ty); inked(ctx, rock, 2.6);
    ctx.beginPath(); ctx.moveTo(lerp(-Lb + 1.5, tx, 0.45), lerp(by, ty, 0.45)); ctx.quadraticCurveTo(lerp(tcx, tx, 0.5), lerp(tcy, ty, 0.5), tx, ty); ink(ctx, rock, 1.6);
    ctx.beginPath(); for (const m of [0.3, 0.55, 0.78]) { const x = qx(-Lb + 1.5, tcx, tx, m), y = qx(by, tcy, ty, m); ctx.moveTo(x + 0.4, y - 1.2 + m * 0.5); ctx.lineTo(x - 0.3, y); ctx.lineTo(x + 0.3, y + 1.2 - m * 0.5); }
    if (down) ink(ctx, crust, 0.4); else faint(ctx, lava, 0.7, 0.9);
    if (!down) flame(ctx, tx - 0.4, ty, 0.72, t, id, fc);
    // ---- legs: long and stony, embers where the paws come down
    for (const s of [-1, 1]) {
      const fx = Lb * 0.66 + walk * s * 3.4 + bite * 3 - crouch * 0.6, fy = s * (W + 1.9 + (down ? 0.9 : 0));
      const hx = -Lb * 0.6 - walk * s * 3.4 - bite * 2.2, hy = s * (W + 1.6 + (down ? 0.9 : 0));
      limb(ctx, Lb * 0.42, s * W * 0.5, fx - 1.2, fy, 2.3, rock); limb(ctx, -Lb * 0.44, s * W * 0.5, hx + 1.2, hy, 2.6, rock);
      for (const p of [[fx, fy], [hx, hy]]) {
        if (!down) glow(ctx, p[0] + 0.6, p[1], 2.3, lava, 0.25 + pulse * 0.2);
        ell(ctx, p[0], p[1], 2.4, 1.8, crust);
        ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(p[0] + 1.9, p[1] + i * 0.8); ctx.lineTo(p[0] + 3.2, p[1] + i * 1); } ink(ctx, down ? rock : hot, 0.5);
        ctx.beginPath(); ctx.moveTo(p[0] - 1.2, p[1] - 0.2); ctx.lineTo(p[0] + 0.2, p[1] + 0.3); ctx.lineTo(p[0] + 1.3, p[1] - 0.4); if (down) ink(ctx, rock, 0.35); else faint(ctx, lava, 0.6, 0.9);
      }
    }
    // ---- the body: lava under a crust that has split into plates
    ell(ctx, 0, by, Lb, W, lava);
    if (!down) glow(ctx, -0.6, by, Lb * 0.62, hot, 0.22 + pulse * 0.25);
    for (const pl of CRUST) {
      for (let q = 0; q < 12; q += 2) { PL[q] = pl[q] * Lb; PL[q + 1] = by + pl[q + 1] * W; }
      poly(ctx, PL, crust);
    }
    ctx.beginPath();                                                  // fine cracks in the plates, and their light
    for (let i = 0; i < 5; i++) { const x = (-0.8 + i * 0.36) * Lb, y = by + (i & 1 ? 1 : -1) * W * 0.42; ctx.moveTo(x - 0.9, y - 0.7); ctx.lineTo(x, y + 0.2); ctx.lineTo(x + 1, y - 0.3); }
    if (down) ink(ctx, rock, 0.4); else { faint(ctx, lava, 1.2, 0.7); faint(ctx, hot, 0.4, 0.5 + pulse * 0.4); }
    // ---- the mane: a crest of flame round the neck, blown back when it runs
    const hx = Lb + 3.4 + bite * 1.4 + e * 1.8, gape = Math.max(e, bite * 0.85);
    const nx = Lb * 0.86, mv = S.u.moving ? 0.5 : 0;
    ctx.beginPath(); ctx.moveTo(Lb * 0.5, by); ctx.lineTo(hx - 1.5, by); inked(ctx, rock, 4.6);      // the neck
    if (!down) {
      glow(ctx, nx, by, 6 + pulse, fc[1], 0.3 + e * 0.2);
      for (let L = 0; L < 3; L++) {
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const q = -2.5 + i * 5 / 8, s = q < 0 ? -1 : 1, rx = nx + cos(q) * 2.2, ry = by + sin(q) * 3;
          const dir = s * (PI - (PI - Math.abs(q)) * 0.55 * (1 - mv * 0.5)) + sin(t * 4 + i * 1.9 + id) * 0.16;
          const len = (5 + sin(t * 11 + i * 2.3 + id) * 1.1 + (i === 0 || i === 8 ? -1 : 0) + e * 1.4 + mv * 1.2) * (1 - L * 0.32), w = 1.35 * (1 - L * 0.25);
          tongue(ctx, rx + cos(dir) * L * 0.5, ry + sin(dir) * L * 0.5, dir, len, w, s * sin(t * 6 + i) * 0.8);
        }
        ctx.fillStyle = fc[L]; ctx.fill();
      }
    } else { ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = -2.2 + i * 4.4 / 6; ctx.moveTo(nx + cos(q) * 2, by + sin(q) * 2.8); ctx.lineTo(nx - 2.4 + cos(q) * 2.6, by + sin(q) * 4.4); } ink(ctx, rock, 0.9); }
    // ---- the head: a hound's skull of rock, the jaws open on fire
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.5 : S.look * (1 - e) * 0.6); ctx.scale(1.12, 1.12);
    for (const s of [-1, 1]) { poly(ctx, [0.2, s * 1.6, -3.6, s * 4.6, -2.4, s * 1.4], rock); ctx.beginPath(); ctx.moveTo(-0.6, s * 1.9); ctx.lineTo(-2.8, s * 3.7); if (down) ink(ctx, crust, 0.4); else faint(ctx, lava, 0.7, 0.9); }      // ears pricked back
    if (gape > 0.1) {                                                 // the open mouth, the throat full of fire
      const mw = 1.3 + gape * 1.3;
      ctx.beginPath(); ctx.moveTo(3, -mw * 0.9); ctx.quadraticCurveTo(7.6 + gape * 0.6, -mw * 1.15, 8.4 + gape, 0); ctx.quadraticCurveTo(7.6 + gape * 0.6, mw * 1.15, 3, mw * 0.9); ctx.closePath();
      ctx.fillStyle = lava; ctx.fill(); ctx.stroke();
      if (!down) { glow(ctx, 5, 0, 2 + gape * 2.4, hot, 0.6 + gape * 0.3); glow(ctx, 4.4, 0, 1.2 + gape, fc[2], 0.9); }
      ctx.fillStyle = T('#f4e8d0'); ctx.beginPath();
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 4 + i * 1.4; ctx.moveTo(x - 0.4, s * mw * 1.02); ctx.lineTo(x + 0.2, s * (mw * 1.02 - 0.8)); ctx.lineTo(x + 0.6, s * mw); }
      ctx.fill();
    }
    ell(ctx, 0, 0, 3.5, 3.3, rock);
    poly(ctx, [1.4, -2.4, 4.6, -1.7 - gape * 0.3, 7.2, -1.3 - gape * 0.3, 8, 0, 7.2, 1.3 + gape * 0.3, 4.6, 1.7 + gape * 0.3, 1.4, 2.4], rock);
    poly(ctx, [-2, -1.5, 0.6, -2.2, 3, -1.2, 6.6, -0.7, 7.2, 0, 6.6, 0.7, 3, 1.2, 0.6, 2.2, -2, 1.5, -2.6, 0], crust);
    ctx.beginPath(); ctx.moveTo(-2, -0.4); ctx.lineTo(-0.6, 0.2); ctx.lineTo(0.6, -0.2); ctx.moveTo(3.4, 0.5); ctx.lineTo(4.6, -0.1); ctx.lineTo(6, 0.2);
    if (down) ink(ctx, rock, 0.4); else { faint(ctx, lava, 1.1, 0.8); faint(ctx, hot, 0.35, 0.6 + pulse * 0.3); }
    dots(ctx, 7.5, 0.5, 0.3, T('#120c0a'));
    if (!down) {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(1.2, s * 1.4); ctx.lineTo(2.5, s * 2.2); faint(ctx, eye, 1.3, 0.5); }
      eyes(ctx, 1.9, 1.8, 0.5, eye, pulse + bite + e);
      // lava drips from the jaws: one gathers at each corner, falls, and cools where it lands
      for (const s of [-1, 1]) {
        const p = (t * 0.8 + id * 0.37 + (s > 0 ? 0.5 : 0)) % 1, x = 5.4 - p * p * 3.2, y = s * (2.1 + p * 0.6);
        if (p < 0.6) { ctx.beginPath(); ctx.ellipse(5.6, s * 1.9, 0.45 + p * 0.5, 0.42 + p * 0.3, 0, 0, TAU); ctx.fillStyle = hot; ctx.fill(); }
        else glow(ctx, x, y, 0.9, lava, (1 - p) * 2.2);
      }
    } else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.4, s * 1.8); ctx.lineTo(2.5, s * 1.8); } ink(ctx, T('#120c0a'), 0.45); }
    // ---- the breath: a cone of fire out of the open jaws
    if (cast > 0) {
      const L = 7 + Math.min(1, (1 - cast) * 3) * 13, a = Math.min(1, cast * 1.6), x0 = 7.8, hw = 0.44;
      for (let i = 0; i < 5; i++) { const q = (i + 0.6) / 5; glow(ctx, x0 + L * q, 0, 1.6 + q * L * hw * 0.8, i & 1 ? fc[0] : fc[1], a * (0.55 - q * 0.25)); }
      ctx.beginPath(); ctx.moveTo(x0, -0.9); ctx.lineTo(x0 + L * 0.9, -L * hw); ctx.quadraticCurveTo(x0 + L * 1.12, 0, x0 + L * 0.9, L * hw); ctx.lineTo(x0, 0.9); ctx.closePath(); fillA(ctx, fc[0], a * 0.18);
      for (let L2 = 0; L2 < 3; L2++) {                                // tongues of it licking forward, the hottest at the heart
        ctx.beginPath();
        for (let i = 0; i < 5; i++) { const q = (i - 2) / 2, f = rnd(i * 5.7 + L2 + Math.floor(t * 9 + i)) * 0.25, len = L * (0.95 - Math.abs(q) * 0.25 - f) * (1 - L2 * 0.3); tongue(ctx, x0, 0, q * (hw - L2 * 0.08) * 0.9, len, 0.9 + (1 - L2 * 0.3) * 0.9, sin(t * 13 + i * 2 + L2) * 1.2); }
        fillA(ctx, fc[L2], a * (0.6 + L2 * 0.15));
      }
      for (let i = 0; i < 6; i++) { const q = (t * 2.6 + i / 6) % 1, d = x0 + q * L, w = (rnd(i * 3.1 + Math.floor(t * 2.6 + i / 6)) - 0.5) * 2 * q * L * hw * 0.8; glow(ctx, d, w, 0.6 + q * 1.2, i & 1 ? fc[1] : fc[2], a * (1 - q) * 0.9); }
    }
    RS(ctx);
  };

  // ================= the spine wyvern =================
  // a leathern wing: bones from the wrist out to each point, the skin between them notched and frayed
  function hideWing(ctx, s, f, sw, memb, bone, vein, spot, spur) {
    const wx = 5.4 - sw * 0.5, wy = s * 8.4 * f, x1 = 2.6 - sw * 1.6, y1 = s * 19 * f, x2 = -4.4 - sw * 1.3, y2 = s * 16 * f, x3 = -8.6 - sw * 0.8, y3 = s * 10.6 * f, x4 = -8.2, y4 = s * 4.4 * f;
    ctx.beginPath(); ctx.moveTo(2.2, s * 1.8); ctx.lineTo(wx, wy); ctx.lineTo(x1, y1);
    ctx.quadraticCurveTo(lerp((x1 + x2) / 2, wx, 0.36), lerp((y1 + y2) / 2, wy, 0.36), x2, y2);
    ctx.lineTo(lerp(x2, x3, 0.42) + 0.5, lerp(y2, y3, 0.42) - s * 0.4); ctx.lineTo(lerp(x2, x3, 0.5), lerp(y2, y3, 0.5) - s * 1.4);  // a tear
    ctx.quadraticCurveTo(lerp((x2 + x3) / 2, wx, 0.12), lerp((y2 + y3) / 2, wy, 0.12), x3, y3);
    ctx.quadraticCurveTo(lerp((x3 + x4) / 2, wx, 0.3), lerp((y3 + y4) / 2, wy, 0.3), x4, y4);
    ctx.quadraticCurveTo(-5.6, s * 2.6, -3.8, s * 1.4); ctx.closePath(); FS(ctx, memb);
    ctx.beginPath(); for (const q of [[0.5, 0.42], [0.62, 0.66], [0.36, 0.7]]) { const x = lerp(wx, lerp(x2, x3, q[0]), q[1]), y = lerp(wy, lerp(y2, y3, q[0]), q[1]); ctx.moveTo(x + 0.9, y); ctx.ellipse(x, y, 0.9, 0.7, 0, 0, TAU); } ctx.fillStyle = spot; ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(x2, y2); ctx.moveTo(wx, wy); ctx.lineTo(x3, y3); ctx.moveTo(wx, wy); ctx.lineTo(x4, y4); ink(ctx, vein, 0.5);
    limb(ctx, 2.2, s * 1.8, wx, wy, 1.5, bone); limb(ctx, wx, wy, x1, y1, 0.95, bone);
    ctx.beginPath(); for (const q of [0.3, 0.55, 0.8]) { const x = lerp(2.2, wx, q), y = lerp(s * 1.8, wy, q); ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 2.3 - q * 0.6, y + s * 0.5); ctx.lineTo(x - 0.4, y + s * 0.3); }
    ctx.moveTo(wx + 0.3, wy - s * 0.4); ctx.lineTo(wx + 3, wy + s * 1.2); ctx.lineTo(wx + 0.2, wy + s * 0.8);
    FS(ctx, spur);                                                    // spurs along the arm and a hook at the wrist
  }
  CUSTOM.spinewyvern = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const a = S.atk, lash = down ? 0 : jab(a, 0.42), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 1.8));
    const hide = P.cloth, dark = P.clothD, lite = P.clothL, bone = T(k.bone), eye = T(k.eye), belly = T(k.belly);
    const fl = down ? -0.4 : sin(t * 4.1 + id * 1.3);
    const f = down ? 0.92 : 0.84 + 0.16 * fl + e * 0.12, sw = down ? 2.4 : (1 - fl) * 1.2 + wind * 0.8 - e * 0.8;
    const bris = 1 + e * 0.5 + wind * 0.25;
    ctx.translate(-wind * 0.6 + lash * 0.6, 0);
    // ---- the tail: a curve from the hips, curled up on the wind-up, whipped over the left shoulder to throw
    const tw = down ? 0 : sin(t * 2.2 + id), tw2 = down ? 0 : sin(t * 2.2 + id - 1.2);
    let cx = -12.5, cy = tw * 2.4, x2 = -21, y2 = tw2 * 4;
    if (wind > 0) { cx = lerp(cx, -14, wind); cy = lerp(cy, -5.5, wind); x2 = lerp(x2, -9, wind); y2 = lerp(y2, -9.5, wind); }
    if (lash > 0) { cx = lerp(cx, -9, lash); cy = lerp(cy, -11.5, lash); x2 = lerp(x2, 9.5, lash); y2 = lerp(y2, -6.2, lash); }
    if (down) { cx = -11; cy = 3; x2 = -18; y2 = 7.5; }
    const tail = function () {
      SN = 11;
      for (let i = 0; i < 11; i++) { const m = i / 10; SX[i] = qx(-4.2, cx, x2, m); SY[i] = qx(0, cy, y2, m); SW[i] = 2.3 * Math.pow(1 - m, 0.8) + 0.35; }
      ctx.beginPath();
      for (let i = 1; i < 11; i++) { at(i); const L = (5 - i * 0.28) * bris, ang = Math.atan2(-FY, -FX); for (const s of [-1, 1]) spike(ctx, SX[i] - FY * s * SW[i] * 0.5, SY[i] + FX * s * SW[i] * 0.5, ang + s * (0.8 + e * 0.35 + (i & 1) * 0.15), L, 0.8 - i * 0.03); }
      FS(ctx, bone);
      ribPath(ctx, 0, 10, 1); FS(ctx, hide);
      ctx.beginPath(); ctx.moveTo(SX[0], SY[0]); for (let i = 1; i < 10; i++) ctx.lineTo(SX[i], SY[i]); faint(ctx, dark, 0.7, 0.6);
      at(10); const ang = Math.atan2(-FY, -FX);                       // the flail of spines at the end, the ones it throws
      ctx.beginPath(); for (let j = -2; j <= 2; j++) spike(ctx, SX[10], SY[10], ang + j * (0.38 + e * 0.1), 5.6 - Math.abs(j) * 0.8, 0.8); FS(ctx, bone);
      if (!down && (lash > 0.2 || e > 0.1)) glow(ctx, SX[10], SY[10], 2 + lash * 1.6, T(k.glow), 0.35 * Math.max(lash, e));
    };
    if (lash < 0.3) tail();
    // ---- two legs tucked under
    for (const s of [-1, 1]) {
      limb(ctx, -1.8, s * 2.4, -4.6, s * 4.6, 1.8, dark);
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(-4.6, s * 4.6); ctx.lineTo(-6.6, s * (4.9 + i * 0.9)); } inked(ctx, bone, 0.5);
    }
    // ---- wings
    for (const s of [-1, 1]) hideWing(ctx, s, f, sw, T(k.memb), hide, T(k.vein), T(k.spot), bone);
    // ---- the body, the ridge of long spines down its back
    ell(ctx, -0.6, 0, 6.2, 3.8, hide);
    ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(-0.6, 0, 4.4, 1.7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const x = 3.6 - i * 1.7, s = i & 1 ? 1 : -1, L = (3.2 + sin(i / 5 * PI) * 2.4) * bris; spike(ctx, x, s * 0.4, PI + s * (0.3 + e * 0.3), L, 0.85); }
    FS(ctx, bone);
    ctx.beginPath(); ctx.moveTo(4.4, 0); ctx.lineTo(-5.6, 0); faint(ctx, dark, 0.6, 0.6);
    // ---- neck and head: a frill of spines swept back from the skull
    const hx = 11 - wind * 1.2 + lash * 0.6, hy = lash * 1.2;
    ctx.beginPath(); ctx.moveTo(4.2, 0); ctx.quadraticCurveTo(7.6, wind * 1.6, hx - 0.8, hy); inked(ctx, hide, 2.6);
    SV(ctx); ctx.translate(hx, hy); RT(ctx, down ? 0.5 : S.look * 0.5 + lash * 0.18);
    ctx.beginPath(); for (let j = -3; j <= 3; j++) spike(ctx, -0.6, j * 0.5, PI + j * (0.36 + e * 0.08), 4.8 - Math.abs(j) * 0.5 + e, 0.7); FS(ctx, bone);
    poly(ctx, [-1.6, -2, 1.4, -2.2, 4.6, -1.1, 5.8, 0, 4.6, 1.1, 1.4, 2.2, -1.6, 2], hide);
    ctx.fillStyle = lite; ctx.beginPath(); ctx.moveTo(-0.6, -0.9); ctx.lineTo(2.6, -0.9); ctx.lineTo(4.6, 0); ctx.lineTo(2.6, 0.9); ctx.lineTo(-0.6, 0.9); ctx.closePath(); ctx.fill();
    for (const s of [-1, 1]) poly(ctx, [1.6, s * 1.6, 3, s * 2.9, 2.6, s * 1.5], bone);      // brow horns
    dots(ctx, 5.1, 0.55, 0.28, T('#1a120c'));
    if (!down) { eyes(ctx, 1.8, 1.45, 0.48, eye, 0.7 + lash + e); dots(ctx, 2, 1.45, 0.2, T('#1a120c')); }
    else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.3, s * 1.45); ctx.lineTo(2.3, s * 1.45); } ink(ctx, T('#1a120c'), 0.4); }
    RS(ctx);
    if (lash >= 0.3) tail();
    if (down) return;
    // ---- the spine it throws, and the volley it looses on a cast
    if (a >= 0.34 && a < 0.9) {
      const q = (a - 0.34) / 0.56, x = 10 + q * 22, y = -6 + q * 5.4, fade = 1 - q * q;
      ctx.beginPath(); ctx.moveTo(x - 6, y + 1.4); ctx.lineTo(x - 1, y + 0.2); faint(ctx, T('#ffffff'), 0.5, 0.5 * fade);
      const A = ctx.globalAlpha; ctx.globalAlpha = A * fade; ctx.beginPath(); spike(ctx, x - 4.4, y + 0.8, -0.2, 6, 0.75); FS(ctx, bone); ctx.globalAlpha = A;
    }
    if (cast > 0) {
      const A = ctx.globalAlpha; ctx.globalAlpha = A * Math.min(1, cast * 1.6); ctx.beginPath();
      for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + 0.4, r = 8 + (1 - cast) * 12; spike(ctx, -2 + cos(q) * (r - 2.4), sin(q) * (r - 2.4), q, 4, 0.7); }
      FS(ctx, bone); ctx.globalAlpha = A;
    }
  };

  // ================= the wailing shade =================
  CUSTOM.wailingshade = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const a = S.atk, claw = down ? 0 : jab(a, 0.32), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 2));
    const shroud = P.cloth, sD = P.clothD, sL = P.clothL, edge = T(k.edge), voidC = T(k.void), arm = T(k.arm), eye = T(k.eye), shine = T(k.glow), white = T('#ffffff');
    const ph = t * (S.u.moving ? 4.2 : 2.4) + id, pulse = down ? 0 : 0.6 + sin(t * 2.7 + id) * 0.25;
    if (down) ctx.globalAlpha = 0.55;
    ctx.translate(claw * 1.6 - wind * 1, 0);
    // ---- the cold it trails: wisps drawn out behind
    if (!down) {
      glow(ctx, 0, 0, 12 + e * 5, shine, 0.08 + e * 0.12);
      for (let i = 0; i < 4; i++) { const p = (t * 0.5 + i / 4 + id * 0.19) % 1; glow(ctx, -12 - p * 10, sin(t * 1.6 + i * 2.4 + id) * (2 + p * 4), 2.2 + p * 2.4, i & 1 ? white : shine, (1 - p) * 0.28); }
    }
    // ---- the shroud: wide at the shoulders, torn into long rags behind
    const n = 7, flat = down ? 1.25 : 1;
    ctx.beginPath(); ctx.moveTo(2.4, -4.4 * flat);
    ctx.quadraticCurveTo(-1.5, -7.6 * flat, -6 + sin(ph - 1) * 0.6, -7.8 * flat);
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), y = (-7.2 + q * 14.4) * flat, w = down ? 0.2 : sin(ph - 2 - i * 0.8), long = 13.5 + (i & 1 ? 0 : 3) + rnd(i + 3) * 2.2;
      const tx = -long + w * 0.8, ty = y + w * 1.6, ny = (-7.2 + (q + 0.5 / (n - 1)) * 14.4) * flat;
      ctx.quadraticCurveTo(-long * 0.7, y + w * 0.6, tx, ty);
      if (i < n - 1) ctx.lineTo(-8.4 - rnd(i * 2 + 1) * 1.6 + w * 0.4, ny + w * 0.8);
    }
    ctx.quadraticCurveTo(-1.5, 7.6 * flat, 2.4, 4.4 * flat); ctx.closePath();
    veil(ctx, shroud, down ? 0.75 : 0.82, edge, 0.55 * lib.pk());
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const y = (-4.6 + i * 3.1) * flat, w = down ? 0 : sin(ph - 2.6 - i) * 1.2; ctx.moveTo(-1, y * 0.6); ctx.quadraticCurveTo(-6, y + w * 0.4, -11.4, y * 1.15 + w); } faint(ctx, sD, 0.8, 0.7);
    ctx.beginPath(); for (let i = 0; i < 3; i++) { const y = (-3 + i * 3) * flat; ctx.moveTo(0, y * 0.5); ctx.quadraticCurveTo(-4, y + 0.4, -8, y * 1.1); } faint(ctx, sL, 0.6, 0.55);
    // ---- the long thin arms: drifting before it, clawing on a strike, flung wide to wail
    for (const s of [-1, 1]) {
      const dr = down ? 0 : sin(t * 1.8 + id + s) * 0.6;
      let ex = 5.6 + dr, ey = s * 7, hx = 9.6 + dr * 1.4, hy = s * (5.6 + dr * 0.6);
      if (claw > 0) { ex = lerp(ex, 8.4, claw); ey = lerp(ey, s * 5, claw); hx = lerp(hx, 14.6, claw); hy = lerp(hy, s * 2.2, claw); }
      if (wind > 0) { ex = lerp(ex, 3.4, wind); ey = lerp(ey, s * 7.6, wind); hx = lerp(hx, 6.4, wind); hy = lerp(hy, s * 9, wind); }
      if (e > 0) { ex = lerp(ex, 2.6, e); ey = lerp(ey, s * 9.8, e); hx = lerp(hx, 2.2, e); hy = lerp(hy, s * 15, e); }
      if (down) { ex = 4.4; ey = s * 7.8; hx = 7.4; hy = s * 10.4; }
      ctx.beginPath(); ctx.moveTo(1.6, s * 3.6); ctx.quadraticCurveTo(lerp(1.6, ex, 0.5) - 1.6, lerp(s * 3.6, ey, 0.5) + s * 1.8, ex - 2.4, ey + s * 0.9); ctx.lineTo(ex, ey); ctx.closePath();
      veil(ctx, shroud, 0.7, edge, 0.45 * lib.pk());                  // the torn sleeve
      ctx.beginPath(); ctx.moveTo(1.6, s * 3.6); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); inked(ctx, arm, 0.7);
      ctx.beginPath(); ctx.arc(ex, ey, 0.5, 0, TAU); ctx.fillStyle = arm; ctx.fill();
      const ang = Math.atan2(hy - ey, hx - ex), sp = 0.3 + e * 0.22 + claw * 0.08;
      ctx.beginPath(); for (let j = -1.5; j <= 1.5; j++) { const q = ang + j * sp, L = 3.8 - Math.abs(j) * 0.5, c = q + s * 0.35; ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + cos(q) * L * 0.65, hy + sin(q) * L * 0.65, hx + cos(c) * L, hy + sin(c) * L); }
      inked(ctx, arm, 0.32);
      if (!down && (claw > 0.3 || e > 0.3)) glow(ctx, hx, hy, 2.4, shine, 0.3 * Math.max(claw, e));
    }
    // ---- the hood, peaked behind; the hollow face with its wide wailing mouth
    const hx = 2.4 + e * 0.6, gape = down ? 0.15 : 0.35 + sin(t * 1.3 + id) * 0.08 + e * 0.9 + claw * 0.3;
    // the cowl: drawn as a fold of cloth, its peak dragged back and its brim torn, open at the front on nothing
    ctx.beginPath(); ctx.moveTo(hx + 3.6, -3.4);
    ctx.quadraticCurveTo(hx + 0.6, -5.4, hx - 3.4, -4); ctx.quadraticCurveTo(hx - 6.4, -2.2, hx - 8.6 + (down ? 0 : sin(ph - 1.5) * 0.6), 0.2);
    ctx.quadraticCurveTo(hx - 6.4, 2.4, hx - 3.4, 4); ctx.quadraticCurveTo(hx + 0.6, 5.4, hx + 3.6, 3.4);
    ctx.lineTo(hx + 4.4, 2.2); ctx.lineTo(hx + 3.7, 1.7); ctx.lineTo(hx + 4.6, 0.6); ctx.lineTo(hx + 4.6, -0.6); ctx.lineTo(hx + 3.8, -1.6); ctx.lineTo(hx + 4.4, -2.3); ctx.closePath();
    FS(ctx, sL);
    ctx.beginPath(); ctx.moveTo(hx - 7.6, 0.2); ctx.quadraticCurveTo(hx - 3, -1.2, hx + 0.4, -2.6); ctx.moveTo(hx - 7, 0.4); ctx.quadraticCurveTo(hx - 3, 1.4, hx + 0.4, 2.7); faint(ctx, sD, 0.6, 0.75);
    if (!down) glow(ctx, hx + 2.3, 0, 3.1, voidC, 0.95);                  // the dark inside the hood
    ctx.beginPath(); ctx.moveTo(hx + 3.9, -2.7); ctx.quadraticCurveTo(hx + 0.6, -3.1, hx + 0.4, 0); ctx.quadraticCurveTo(hx + 0.6, 3.1, hx + 3.9, 2.7); ctx.quadraticCurveTo(hx + 4.4, 0, hx + 3.9, -2.7); ctx.closePath();
    ctx.fillStyle = voidC; ctx.fill();
    if (!down) {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + 1.7, s * 1.5); ctx.lineTo(hx + 2.5, s * 0.9); faint(ctx, eye, 0.55, 0.9); }
      eyes(ctx, hx + 2.1, 1.15, 0.3, eye, pulse + e);
      glow(ctx, hx + 3.2, 0, 1.2 + gape * 1.4, shine, 0.2 + e * 0.35);
    }
    ctx.beginPath(); ctx.ellipse(hx + 3.2, 0, 0.35 + gape * 0.5, 0.55 + gape * 1, 0, 0, TAU); ctx.fillStyle = T('#000000'); ctx.fill(); if (!down) faint(ctx, eye, 0.35, 0.55 + e * 0.4);      // the mouth, stretched in its cry
    if (down) return;
    // ---- the wail: rings of sound that fill the place around it
    if (cast > 0) {
      rings(ctx, hx + 3, 0, 5, 16, cast, shine, 1.4, PI);
      rings(ctx, hx + 3, 0, 4, 10, Math.min(1, cast * 1.2), white, 0.6, 1.1);
    }
    if (a >= 0 && a < 0.7) {                                          // a shriek flung at its foe
      const q = a / 0.7, x = hx + 5 + q * 18;
      for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x - j * 2.2, 0, 2 + j * 0.9, -0.9, 0.9); faint(ctx, j ? shine : white, 0.8, (1 - q) * (0.9 - j * 0.25)); }
    }
  };

  // ================= the standing stone =================
  // It is drawn upright, rising toward the top of the screen, whichever way it faces: a stone has no front to turn
  const MEN = [-6.3, 1.2, -6.9, -5.8, -6.3, -13.4, -4.9, -19, -2.2, -21.6, 1.2, -21.6, 4.2, -19.9, 5.9, -15.4, 6.7, -7.4, 6.1, 1.2, 0, 2.6];
  const MSIDE = [2.6, 1.9, 3.3, -6.6, 3, -14.4, 1.8, -20, 4.2, -19.9, 5.9, -15.4, 6.7, -7.4, 6.1, 1.2];
  const MTOP = [-4.6, -19.2, -2, -21.4, 1.2, -21.4, 4, -19.8, 1.4, -18.7, -2, -18.6];
  const STONES = [[0, 1.2, -5.5], [1.26, 0.9, -8.4], [2.5, 1.05, -4.2], [3.8, 0.8, -9.8], [5, 0.95, -6.5]];
  function carvings(ctx, x, y) {                                      // the carved marks: a spiral, rings round a cup, a zigzag, cups
    spiral(ctx, x - 0.8, y - 12.2, 3.3, 2.3, 0.5);
    ctx.moveTo(x + 1.9, y - 4.6); ctx.arc(x + 0.3, y - 4.6, 1.6, 0, TAU); ctx.moveTo(x + 0.9, y - 4.6); ctx.arc(x + 0.3, y - 4.6, 0.6, 0, TAU);
    spiral(ctx, x + 3.6, y - 16, 1.4, 1.4, 2.4);
    ctx.moveTo(x - 3.4, y - 17.2); ctx.lineTo(x - 2, y - 18.4); ctx.lineTo(x - 0.6, y - 17.2); ctx.lineTo(x + 0.8, y - 18.4); ctx.lineTo(x + 2.2, y - 17.2);
    ctx.moveTo(x - 3.6, y - 6.4); ctx.lineTo(x - 3.6, y - 3.2); ctx.moveTo(x + 3.6, y - 12.6); ctx.lineTo(x + 2.8, y - 9.6);
  }
  CUSTOM.standingstone = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, u = S.u;
    const slam = down ? 0 : jab(S.atk, 0.36), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 2));
    const stone = P.cloth, side = T(k.side), top = P.clothL, groove = T(k.groove), moss = T(k.moss), mossL = T(k.mossL), rune = T(k.rune), shine = T(k.glow), white = T('#ffffff');
    const pulse = down ? 0 : 0.5 + sin(t * 1.6 + id) * 0.2 + e * 0.6;
    if (down) {                                                       // toppled: it lies along the ground, its marks gone dark
      ctx.beginPath(); ctx.moveTo(-11, -4.6); ctx.quadraticCurveTo(-1, -6.6, 9.4, -5.2); ctx.quadraticCurveTo(12.6, -3.6, 12.4, 0); ctx.quadraticCurveTo(12.4, 4.4, 8.6, 5.6); ctx.quadraticCurveTo(-1, 6.8, -11.2, 5); ctx.quadraticCurveTo(-12.4, 0, -11, -4.6); ctx.closePath(); FS(ctx, stone);
      ctx.beginPath(); ctx.moveTo(-11.2, 5); ctx.quadraticCurveTo(-1, 6.8, 8.6, 5.6); ctx.quadraticCurveTo(-1, 4.4, -10.6, 3.2); ctx.closePath(); fillA(ctx, side, 0.6);
      SV(ctx); RT(ctx, -PI / 2); ctx.translate(0, 9.6); ctx.scale(0.95, 0.95);
      ctx.beginPath(); carvings(ctx, 0, 0); ink(ctx, groove, 0.8);
      RS(ctx);
      for (const s of [-1, 1]) { ell(ctx, -11.4, s * 2.6, 1.8, 1.4, moss); }
      for (let i = 0; i < 5; i++) { const q = i * 1.3 + id; ell(ctx, cos(q) * (13 + (i & 1) * 3), sin(q) * (9 + (i & 1) * 2), 1.2, 1, stone, q); }
      return;
    }
    // ---- turn to the screen
    const fa = u.face || 0; RT(ctx, -fa); ctx.translate(0, 6);      // its foot a little below the middle, so it stands over its shadow
    const hop = S.bounce * 2.6 * (u.moving ? 1 : 0.6), lean = slam * 0.32 - wind * 0.12, fx = cos(fa), fy = sin(fa);
    // ---- the ward it raises: a ring of runes on the ground round it
    if (e > 0) {
      glow(ctx, 0, 0, 15 + (1 - cast) * 6, shine, 0.22 * e);
      const r = 12 + (1 - cast) * 5;
      ctx.beginPath(); ctx.ellipse(0, 0, r, r, 0, 0, TAU); faint(ctx, rune, 1.1, e * 0.85);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + t * 0.4, c = cos(q), sn = sin(q); ctx.moveTo(c * (r - 1.6), sn * (r - 1.6)); ctx.lineTo(c * (r + 1.6), sn * (r + 1.6)); } faint(ctx, white, 0.6, e * 0.8);
    }
    // ---- the small stones that circle it slowly (wider on a cast): those behind first
    const orb = 10.5 + e * 6, spin = t * 0.55 + id;
    const stones = function (front) {
      for (const st of STONES) {
        const q = spin + st[0], sn = sin(q);
        if ((sn > 0) !== front) continue;
        const x = cos(q) * orb, y = st[2] - hop * 0.5 + sn * orb * 0.5 + sin(t * 1.9 + st[0] * 2) * 0.6;
        if (e > 0.05) glow(ctx, x, y, 2.4, shine, 0.3 * e);
        ell(ctx, x, y, 1.5 * st[1], 1.25 * st[1], stone, q);
        ctx.beginPath(); ctx.arc(x + 0.1, y, 0.5 * st[1], 0, TAU); fillA(ctx, rune, 0.35 + pulse * 0.4);
      }
    };
    stones(false);
    // ---- the stone itself: up off the ground in a hop, leaning into a blow
    SV(ctx); ctx.translate(fx * slam * 2.4 - fx * wind * 0.6, fy * slam * 1.4 - hop); RT(ctx, lean * fx);
    poly(ctx, MEN, stone);
    poly(ctx, MSIDE, side, true);
    poly(ctx, MTOP, top, true);
    ctx.beginPath(); ctx.moveTo(-5.6, -9); ctx.lineTo(-4.6, -8.2); ctx.lineTo(-5.2, -6.8); ctx.moveTo(4.6, -2); ctx.lineTo(3.8, -0.6); ctx.moveTo(-2.2, -20.4); ctx.lineTo(-1.2, -19.6); faint(ctx, groove, 0.5, 0.7);
    // the carvings: cut deep, then lit from within
    glow(ctx, -0.8, -12.2, 4 + e * 3, shine, 0.16 + e * 0.3); glow(ctx, 0.3, -4.6, 2.2 + e * 2, shine, 0.1 + e * 0.3);
    ctx.beginPath(); carvings(ctx, 0, 0);
    ink(ctx, groove, 1.05);
    faint(ctx, rune, 1.6, pulse * 0.32); faint(ctx, rune, 0.6, 0.4 + pulse * 0.6); if (e > 0.2) faint(ctx, white, 0.3, e * 0.8);
    // moss at the foot, and creeping up the shaded side
    ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = -6 + i * 2, y = 1 - (i === 0 || i === 6 ? 1.2 : 0) + (i & 1) * 0.4, r = 1.5 + (i & 1) * 0.4; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fillStyle = moss; ctx.fill();
    ctx.beginPath(); for (const q of [[5.4, -3.6, 1.2], [5.9, -6.2, 0.9], [-5.8, -1.8, 1]]) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU); } ctx.fillStyle = moss; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const x = -5.4 + i * 2.1; ctx.moveTo(x - 0.6, 0.2); ctx.arc(x - 0.2, 0.2, 0.5, PI, TAU); } ctx.fillStyle = mossL; ctx.fill();
    RS(ctx);
    stones(true);
    if (slam > 0.35) {                                                // the ground cracks where it comes down
      const cx = fx * 5.5, cy = fy * 3.5 + 1.5, k2 = (slam - 0.35) * 1.5;
      ctx.beginPath(); for (let i = 0; i < 5; i++) { const q = Math.atan2(fy, fx) + (i - 2) * 0.5, r = 3 + slam * 4; ctx.moveTo(cx, cy); ctx.lineTo(cx + cos(q + 0.2) * r * 0.5, cy + sin(q + 0.2) * r * 0.5); ctx.lineTo(cx + cos(q) * r, cy + sin(q) * r); }
      faint(ctx, groove, 0.7, k2); ctx.beginPath(); ctx.ellipse(cx, cy, 3 + slam * 3.4, 1.8 + slam * 2, 0, 0, TAU); faint(ctx, white, 0.5, k2 * 0.5);
    }
  };

  // ================= the pearl dragonet =================
  const PEARLW = [1.55, 1.85, 2.05, 2.1, 2.05, 1.9, 1.7, 1.48, 1.26, 1.04, 0.84, 0.64, 0.46];
  CUSTOM.pearldragonet = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, down = S.down;
    const a = S.atk, snap = down ? 0 : jab(a, 0.3), wind = down ? 0 : S.wind, cast = down ? 0 : S.cast, e = smooth(Math.min(1, cast * 1.6));
    const pearl = P.cloth, dark = P.clothD, pink = T(k.pink), gold = T(k.gold), horn = T(k.horn), shine = T(k.glow), light = T(k.light), white = T('#ffffff');
    const ph = t * (S.u.moving ? 4.4 : 2.6) + id, pulse = down ? 0 : 0.6 + sin(t * 2.4 + id) * 0.22;
    const fl = down ? -0.5 : sin(t * 5 + id * 1.3);
    ctx.translate(snap * 1.8 - wind * 0.8, 0);
    lay(13, 6.6, 0, 1.4, down ? 0 : 0.26 - e * 0.12, ph, 0.25, down ? 0.06 : e * 0.48);
    if (e > 0) centre(e, -1.6, 0);
    for (let i = 0; i < 13; i++) SW[i] = PEARLW[i];
    if (!down) glow(ctx, e > 0 ? -1.6 : -1, 0, 11 + e * 4, shine, 0.1 + e * 0.2);
    // ---- the tail's tuft: three feathered plumes
    at(12);
    { const x = SX[12], y = SY[12], bx = -FX, byy = -FY, nx = -FY, ny = FX;
      for (let j = -1; j <= 1; j++) { const w = down ? 0 : sin(ph - 7 + j) * 0.8, L = 4.6 - Math.abs(j) * 0.9; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + bx * L * 0.5 + nx * (j * 2.2 + 1.2), y + byy * L * 0.5 + ny * (j * 2.2 + 1.2), x + bx * L + nx * (j * 2 + w), y + byy * L + ny * (j * 2 + w)); ctx.quadraticCurveTo(x + bx * L * 0.5 + nx * (j * 2.2 - 1.2), y + byy * L * 0.5 + ny * (j * 2.2 - 1.2), x, y); ctx.closePath(); FS(ctx, j ? pink : pearl); } }
    // ---- four small legs, held close
    for (const q of [[2, 1.2], [7, 1]]) {
      at(q[0]);
      for (const s of [-1, 1]) {
        const w = SW[q[0]], bx = SX[q[0]] - FY * s * w * 0.8, by = SY[q[0]] + FX * s * w * 0.8, fx = bx - FY * s * 2 - FX * 1.4, fy = by + FX * s * 2 - FY * 1.4;
        limb(ctx, bx, by, fx, fy, 0.95 * q[1], pearl);
        ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(fx, fy); ctx.lineTo(fx + FX * 0.9 - FY * s * 0.5 + j * 0.4 * FY, fy + FY * 0.9 + FX * s * 0.5 - j * 0.4 * FX); } ink(ctx, gold, 0.35);
      }
    }
    // ---- wings: small and feathered, pearl edged with rose and gold; folded close as it loops
    at(3);
    const wf = down ? 0.9 : (0.8 + 0.2 * fl) * (1 - e * 0.35), wsw = down ? 0 : (1 - fl) * 0.18 - e * 0.3;
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(SX[3] - FY * s * 1.2, SY[3] + FX * s * 1.2); RT(ctx, Math.atan2(FY, FX) - s * (wsw + (down && s > 0 ? 0.3 : 0)));
      featherWing(ctx, s, 9.6 * wf, 5.4); FS(ctx, pink);                // the rose-gold fringe, then the pearl over it
      SV(ctx); ctx.translate(0.6, 0); featherWing(ctx, s, 8.2 * wf, 3.6); ctx.fillStyle = pearl; ctx.fill(); RS(ctx);
      ctx.beginPath(); for (let i = 1; i < 5; i++) { const q = i / 5, x = 0.8 - q * 5.4, y = s * 9.6 * wf * (1 - q * 0.84); ctx.moveTo(x + 0.2, y - s * 0.2); ctx.lineTo(x + 1.6 - q, y - s * 1.9); }
      faint(ctx, gold, 0.4, 0.9);
      ctx.beginPath(); ctx.moveTo(1.4, s * 0.6); ctx.quadraticCurveTo(2.8, s * 9.6 * wf * 0.5, 0.9, s * 9.6 * wf * 0.95); ink(ctx, gold, 0.6);
      RS(ctx);
    }
    // ---- the body: pearl, a sheen of rose and gold along it, fine scales
    ribPath(ctx, 0, 12, 1); FS(ctx, pearl);
    ribPath(ctx, 1, 11, 0.42); fillA(ctx, pink, 0.55);
    ctx.beginPath(); ctx.moveTo(SX[1], SY[1]); for (let i = 2; i < 12; i++) ctx.lineTo(SX[i], SY[i]); faint(ctx, gold, 0.5, 0.8);
    ctx.beginPath(); for (let i = 2; i <= 10; i += 2) { at(i); const w = SW[i] * 0.7; ctx.moveTo(SX[i] - FY * w, SY[i] + FX * w); ctx.quadraticCurveTo(SX[i] - FX * 0.9, SY[i] - FY * 0.9, SX[i] + FY * w, SY[i] - FX * w); }
    faint(ctx, dark, 0.35, 0.7);
    ctx.beginPath(); for (let i = 2; i <= 9; i++) { at(i); ctx.moveTo(SX[i] + FX * 0.5, SY[i] + FY * 0.5); ctx.lineTo(SX[i] - FX * 0.6 - FY * 0.5, SY[i] - FY * 0.6 + FX * 0.5); ctx.lineTo(SX[i] - FX * 0.6 + FY * 0.5, SY[i] - FY * 0.6 - FX * 0.5); ctx.closePath(); }
    ctx.fillStyle = gold; ctx.fill();                                 // a crest of small gold plates down the back
    // ---- the head: slim, two horns swept back, long whiskers flowing
    at(0);
    SV(ctx); ctx.translate(SX[0], SY[0]); RT(ctx, Math.atan2(FY, FX) + (down ? 0.4 : S.look * 0.5));
    ctx.beginPath(); for (const s of [-1, 1]) { const w = down ? 0.4 : sin(t * 3.4 + id + s * 0.6), w2 = down ? 0.8 : sin(t * 3.4 + id + s * 0.6 - 1.4); ctx.moveTo(3.4, s * 0.8); ctx.bezierCurveTo(4.4, s * 1.9, 2.2, s * (2.8 + w * 0.6), 0, s * (3 + w * 0.6)); ctx.quadraticCurveTo(-2.2, s * (3.2 + w2 * 0.9), -3.8, s * (2.4 + w2 * 1.2)); }
    ink(ctx, gold, 0.42);
    { const w = down ? 0.6 : sin(t * 3 + id) * 0.5; ctx.beginPath(); ctx.moveTo(-0.6, -0.9); ctx.quadraticCurveTo(-3, -1.5, -5.2, w); ctx.quadraticCurveTo(-3, 1.5, -0.6, 0.9); ctx.closePath(); FS(ctx, pink); }      // a soft crest behind the head
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.2, s * 0.9); ctx.quadraticCurveTo(-2, s * 1.9, -4.2, s * 1.6); inked(ctx, horn, 0.75); }
    ell(ctx, 0.5, 0, 2.4, 1.85, pearl);
    poly(ctx, [1.4, -1.3, 3.6, -0.75, 4.4, 0, 3.6, 0.75, 1.4, 1.3], pearl);
    ctx.beginPath(); ctx.moveTo(-1.4, 0); ctx.lineTo(-0.2, -0.5); ctx.lineTo(1.2, 0); ctx.lineTo(-0.2, 0.5); ctx.closePath(); ctx.fillStyle = gold; ctx.fill();
    if (!down) { dots(ctx, 1.4, 1.15, 0.5, T(k.eye)); dots(ctx, 1.55, 1.05, 0.18, white); } else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1, s * 1.15); ctx.lineTo(1.9, s * 1.15); } ink(ctx, T(k.eye), 0.35); }
    dots(ctx, 4, 0.4, 0.2, dark);
    if (!down && (e > 0 || snap > 0.05 || wind > 0.05)) {             // the pearl of light it holds between its horns
      const g = Math.max(e, wind * 0.6, snap * 0.5), x = -1.6;
      glow(ctx, x, 0, 2.4 + g * 3.4 + pulse, light, 0.5 * g + 0.15);
      rays(ctx, x, 0, 1.4, 2.4 + g * 3, 6, t * 1.2, white, 0.4, g * 0.9);
      ell(ctx, x, 0, 0.6 + g * 0.8, 0.6 + g * 0.8, light);
      ctx.fillStyle = white; ctx.beginPath(); ctx.arc(x - 0.3, -0.3, 0.25 + g * 0.2, 0, TAU); ctx.fill();
    }
    RS(ctx);
    if (down) return;
    // ---- light leaping from it to its friends, and the soft bolt it spits
    if (cast > 0) {
      ring(ctx, -1.6, 0, 8 + (1 - cast) * 8, gold, 0.9, cast * 0.75);
      for (let i = 0; i < 3; i++) { const q = i * TAU / 3 + t * 1.2, r = 6 + (1 - cast) * 10; glow(ctx, -1.6 + cos(q) * r, sin(q) * r, 1.6, light, cast); glow(ctx, -1.6 + cos(q - 0.35) * (r - 2), sin(q - 0.35) * (r - 2), 0.8, white, cast * 0.7); }
    }
    for (let i = 0; i < 2; i++) { const p = (t * 0.6 + i * 0.5 + id * 0.13) % 1; glow(ctx, SX[12] - p * 6, SY[12] + sin(t * 2.6 + i * 3) * 2, 0.7 * (1 - p) + 0.25, i ? gold : white, 0.7 * (1 - p)); }
    if (a >= 0 && a < 0.65) { const x = SX[0] + 5 + a * 18, fade = 1 - a / 0.65; glow(ctx, x, SY[0], 2.2, light, 0.6 * fade); glow(ctx, x, SY[0], 0.9, white, 0.9 * fade); }
  };

  // ================= the dread boar =================
  // a high ridge of black bristles down the back: where each tuft stands, how long it is
  const RIDGE = (function () { const o = []; for (let i = 0; i < 15; i++) { const m = i / 14; o.push([7.4 - m * 12.6, 1.4 + sin(Math.min(1, m * 1.4) * PI * 0.9) * 2.4 + rnd(i) * 0.6]); } return o; })();
  CUSTOM.dreadboar = function (ctx, S) {
    const k = S.k, P = S.P, T = S.T, t = S.t, id = S.id, walk = S.walk, down = S.down;
    const a = S.atk, charge = down ? 0 : jab(a, 0.3), crouch = down ? 0 : S.wind, cast = down ? 0 : S.cast;
    // the cast: up on the hind legs, held, then down with a slam
    const rear = down ? 0 : cast > 0.62 ? smooth((1 - cast) / 0.38) : cast > 0.42 ? 1 : cast > 0.3 ? smooth((cast - 0.3) / 0.12) : 0;
    const quake = !down && cast > 0 && cast <= 0.3 ? cast / 0.3 : 0;
    const hide = P.cloth, lite = P.clothL, dark = P.clothD, ridge = T(k.ridge), tusk = T(k.tusk), scar = T(k.scar), hoof = T(k.hoof), eye = T(k.eye), snout = T(k.snout), dust = T(k.dust);
    const Lb = 9.6, W = 5.5 + crouch * 0.3, by = walk * 0.35;
    const pulse = down ? 0 : 0.6 + sin(t * 2.2 + id) * 0.2;
    ctx.translate(charge * 4.6 - crouch * 2 - rear * 1.4, 0);
    if (!down) glow(ctx, 4, 0, 13, eye, 0.05 + charge * 0.06 + rear * 0.08);
    // ---- the quake of the slam
    if (quake > 0) {
      glow(ctx, Lb + 3, 0, 9 + (1 - quake) * 8, dust, 0.35 * quake);
      for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(Lb + 3, 0, 5 + (1 - quake) * 12 + j * 3, 0, TAU); faint(ctx, j ? T('#ffffff') : dust, 1.4 - j * 0.6, quake * (0.9 - j * 0.3)); }
      ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = i * TAU / 7 + 0.3, r0 = 3.4, r1 = 6 + (1 - quake) * 7; ctx.moveTo(Lb + 3 + cos(q) * r0, sin(q) * r0); ctx.lineTo(Lb + 3 + cos(q + 0.15) * (r0 + r1) * 0.55, sin(q + 0.15) * (r0 + r1) * 0.55); ctx.lineTo(Lb + 3 + cos(q - 0.05) * r1, sin(q - 0.05) * r1); }
      ink(ctx, T(k.crack), 0.7);
    }
    // ---- dust kicked up behind a charge
    if (charge > 0.2) for (let i = 0; i < 3; i++) glow(ctx, -Lb - 2 - i * 2.6 - charge * 3, (i - 1) * 3.4, 2.6 + i * 0.6, dust, (charge - 0.2) * 0.5);
    // ---- the tail: thin, a black tuft, lashing
    const tw = down ? 2 : sin(t * 4.2 + id) * 1.6 + walk * 1.2;
    ctx.beginPath(); ctx.moveTo(-Lb + 0.6, by); ctx.quadraticCurveTo(-Lb - 2, by + tw * 0.4, -Lb - 3.4, by + tw); inked(ctx, hide, 0.8);
    ell(ctx, -Lb - 3.8, by + tw * 1.1, 1.1, 0.8, ridge, tw * 0.2);
    // ---- legs: short and heavy on split black hooves
    const sc = 1 - rear * 0.2;                                         // reared: the body seen end-on, shorter
    for (const s of [-1, 1]) {
      const hx = -Lb * 0.56 - walk * s * 2.8 - charge * 2 + rear * 1.6, hy = s * (W - 0.2 + (down ? 0.9 : 0) + rear * 0.6);
      limb(ctx, -Lb * 0.4 + rear * 1.2, s * W * 0.5, hx + 0.8, hy, 2.9, dark);
      ell(ctx, hx, hy, 1.5, 1.3, hoof); line(ctx, hx + 0.4, hy, hx + 1.7, hy, T('#000000'), 0.4);
      if (rear < 0.5) {
        const fx = Lb * 0.6 + walk * s * 2.8 + charge * 2.6 - crouch * 0.6, fy = s * (W + 0.1 + (down ? 0.9 : 0));
        limb(ctx, Lb * 0.44, s * W * 0.55, fx - 0.8, fy, 2.8, dark);
        ell(ctx, fx, fy, 1.5, 1.3, hoof); line(ctx, fx + 0.4, fy, fx + 1.7, fy, T('#000000'), 0.4);
      }
    }
    SV(ctx); ctx.scale(sc, 1);
    // ---- the body: a great humped forehand, the hindquarters slung lower
    ctx.beginPath(); ctx.moveTo(Lb * 0.98, by);
    ctx.bezierCurveTo(Lb * 0.96, by + W * 1.2, Lb * 0.2, by + W * 1.18, -Lb * 0.36, by + W * 0.86);
    ctx.bezierCurveTo(-Lb * 0.86, by + W * 0.84, -Lb * 1.04, by + W * 0.5, -Lb, by);
    ctx.bezierCurveTo(-Lb * 1.04, by - W * 0.5, -Lb * 0.86, by - W * 0.84, -Lb * 0.36, by - W * 0.86);
    ctx.bezierCurveTo(Lb * 0.2, by - W * 1.18, Lb * 0.96, by - W * 1.2, Lb * 0.98, by);
    ctx.closePath(); FS(ctx, hide);
    ctx.beginPath(); ctx.ellipse(Lb * 0.3, by, Lb * 0.5, W * 0.72, 0, 0, TAU); fillA(ctx, lite, 0.3 + rear * 0.25);    // the hump of the shoulders
    // the scars: three claw rakes on the left flank, a long cut on the right
    ctx.beginPath(); for (let i = 0; i < 3; i++) { ctx.moveTo(-4.4 + i * 1.3, by - 2.4 - i * 0.2); ctx.lineTo(-1.8 + i * 1.3, by - 4.7 - i * 0.1); } ctx.moveTo(-6.4, by + 2.4); ctx.quadraticCurveTo(-2, by + 4.6, 2.6, by + 4.4);
    ink(ctx, scar, 0.5);
    // the ridge: a crest of stiff black bristles, standing up higher on a charge or a rearing
    const up = 1 + charge * 0.35 + crouch * 0.3 + rear * 0.3 + (down ? -0.3 : 0);
    ctx.beginPath(); ctx.moveTo(RIDGE[0][0] + 1.8, by);
    for (let i = 0; i < RIDGE.length; i++) { const r = RIDGE[i]; ctx.lineTo(r[0] + 0.5, by - 0.5); ctx.lineTo(r[0] - 0.5, by - r[1] * up * (i & 1 ? 0.6 : 1)); }
    ctx.lineTo(-6.6, by);
    for (let i = RIDGE.length - 1; i >= 0; i--) { const r = RIDGE[i]; ctx.lineTo(r[0] - 0.7, by + r[1] * up * (i & 1 ? 1 : 0.6)); ctx.lineTo(r[0] + 0.3, by + 0.5); }
    ctx.closePath(); FS(ctx, ridge);
    ctx.beginPath();                                                  // the hairs of it, catching the light
    for (let i = 0; i < RIDGE.length; i++) { const r = RIDGE[i], L = r[1] * up, sw = down ? 0 : sin(t * 3 + i * 0.7 + id) * 0.12; for (const s of [-1, 1]) { ctx.moveTo(r[0] + 0.2, by + s * 0.4); ctx.lineTo(r[0] - 0.7, by + s * L * (0.86 + sw) * ((i & 1) === (s > 0 ? 0 : 1) ? 0.6 : 1)); } }
    faint(ctx, lite, 0.35, 0.65);
    ctx.beginPath(); ctx.moveTo(RIDGE[0][0] + 1.4, by); ctx.lineTo(-6, by); ink(ctx, ridge, 0.8);
    RS(ctx);
    // ---- reared: the forelegs up in front, hooves raised to come down
    if (rear >= 0.5) for (const s of [-1, 1]) {
      const r = (rear - 0.5) * 2, pw = sin(t * 9 + s * 1.5) * 0.9 * r, fx = Lb * 0.66 + 1.4 + r * 2.8 + pw, fy = s * (W * 0.96 + r * 0.6);
      limb(ctx, Lb * 0.5, s * W * 0.6, fx - 0.6, fy, 3.1, dark);
      ell(ctx, fx + 0.6, fy, 1.9, 1.7, hoof); ell(ctx, fx + 0.9, fy, 1.1, 1.1, T(k.sole)); line(ctx, fx + 0.6, fy, fx + 2.3, fy, T('#000000'), 0.45);      // hooves raised: their soles show
    }
    // ---- the head: low and long, four tusks, burning red eyes; it gores to the side on a strike
    const hs = 1 + rear * 0.24, hx = Lb * 0.86 * sc + 2.4 + charge * 1.6 + rear * 1.6;
    SV(ctx); ctx.translate(hx, by); RT(ctx, down ? 0.5 : S.look * 0.5 + (charge > 0.5 ? (charge - 0.5) * ((id & 1) ? 0.6 : -0.6) : 0)); ctx.scale(hs, hs);
    for (const s of [-1, 1]) poly(ctx, [-2.4, s * 2.3, -4.8, s * 3.6, -3.2, s * 1.7], hide);      // small ears laid back
    ctx.beginPath(); ctx.moveTo(-3.4, -3.2); ctx.quadraticCurveTo(0, -3.9, 3.4, -2.4); ctx.quadraticCurveTo(6.2, -1.7, 6.6, 0); ctx.quadraticCurveTo(6.2, 1.7, 3.4, 2.4); ctx.quadraticCurveTo(0, 3.9, -3.4, 3.2); ctx.quadraticCurveTo(-4.4, 0, -3.4, -3.2); ctx.closePath(); FS(ctx, hide);
    ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.lineTo(4.4, 0); faint(ctx, ridge, 1.4, 0.8);
    ctx.beginPath(); ctx.moveTo(0.6, 2.4); ctx.lineTo(3.4, 0.6); ink(ctx, scar, 0.5);    // the old cut across the snout
    // the tusks: a great pair curling out and back from the lower jaw, a smaller pair above
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(5.2, s * 1.4); ctx.quadraticCurveTo(7.8, s * 2.6, 6.4, s * 4.6); ctx.quadraticCurveTo(5.2, s * 5.6, 3.6, s * 5.2); ctx.quadraticCurveTo(5.6, s * 4.2, 5.4, s * 2.4); ctx.closePath(); FS(ctx, tusk);
      ctx.beginPath(); ctx.moveTo(3.4, s * 2); ctx.quadraticCurveTo(4.6, s * 3.2, 3.2, s * 3.7); ctx.lineTo(2.8, s * 2.4); ctx.closePath(); FS(ctx, tusk);
    }
    ell(ctx, 6.6, 0, 1.25, 1.6, snout);
    dots(ctx, 7.1, 0.55, 0.3, T('#0a0808'));
    if (!down) {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.6, s * 2.9); ctx.lineTo(2.6, s * 2.3); ink(ctx, ridge, 0.6); }     // a heavy brow
      eyes(ctx, 1.6, 1.85, 0.5, eye, pulse + charge + rear);
      const p = (t * 0.45 + id * 0.3) % 1;                            // breath steaming from the snout
      if (p < 0.5) for (const s of [-1, 1]) glow(ctx, 8 + p * 5, s * (0.8 + p * 2.6), 1.2 + p * 2.4, dust, (0.5 - p) * 0.5);
    } else { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(1.1, s * 1.85); ctx.lineTo(2.2, s * 1.85); } ink(ctx, T('#0a0808'), 0.45); }
    RS(ctx);
    if (down) return;
    if (charge > 0.4) { ctx.beginPath(); ctx.arc(hx + 4, by, 7.4, -0.8, 0.8); ctx.arc(hx + 4, by, 4.6, 0.8, -0.8, true); ctx.closePath(); fillA(ctx, T('#ffffff'), (charge - 0.4) * 0.7); }
  };

  // ================= the kits =================
  Object.assign(KITS, {
    glassscorpion: { custom: 'glassscorpion', fit: 0.82, cloth: '#bfeedd', trim: '#f2fff8', edge: '#2e7a68', rim: '#eafff4', core: '#5ae0a8', glow: '#aaffdc' },
    frostowl: { custom: 'frostowl', fit: 0.8, cloth: '#f4f6fa', trim: '#8ecbf0', bar: '#79bfe8', fleck: '#93a6bc', face: '#fdfdff', eye: '#ffd23e', beak: '#39404e', shard: '#c4ecff', glow: '#bfe9ff' },
    coralseer: { custom: 'coralseer', fit: 0.84, cloth: '#f2b4c4', trim: '#e8485a', coral: '#e2475c', coralL: '#ffb49c', gill: '#d83a6a', fin: '#f7cdd6', pearl: '#f6f2ff', glow: '#d6f4ff', tide: '#58b8e8' },
    basaltcrab: { custom: 'basaltcrab', fit: 0.76, cloth: '#5e616e', trim: '#b8c0d0', low: '#474a56', wall: '#1e1f26', shell: '#33353f', leg: '#3c3e4a', edge: '#c9d2e2', eye: '#ffb040' },
    sunkoi: { custom: 'sunkoi', fit: 0.8, cloth: '#fbf6ea', trim: '#f0882a', patch: '#f07a22', gold: '#f8c444', fin: '#ffe2ae', sun: '#f2542a', glow: '#ffe28a' },
    ghostelk: { custom: 'ghostelk', fit: 0.78, ghostly: 0.8, cloth: '#cfe5f2', trim: '#f0faff', antler: '#f2fbff', eye: '#7ae8ff', glow: '#9fdcff' },
    moltenhound: { custom: 'moltenhound', fit: 0.8, cloth: '#262020', trim: '#ff7a22', crust: '#4a403a', lava: '#e8521a', cool: '#5a2a1e', hot: '#ffd27a', flame: '#ff5a1e', flameM: '#ffa62a', flameC: '#fff0a0', eye: '#fff2a0', glow: '#ff8a2a' },
    spinewyvern: { custom: 'spinewyvern', fit: 0.72, cloth: '#76764a', trim: '#e8dcc0', memb: '#8a6c48', vein: '#4e3c28', spot: '#5e4a30', bone: '#ece0c4', belly: '#a8a272', eye: '#ffc83a', glow: '#fff0c0' },
    wailingshade: { custom: 'wailingshade', fit: 0.85, ghostly: 0.85, cloth: '#a2a6c2', trim: '#e8ecff', edge: '#4a4a68', void: '#0c0a16', arm: '#c8cce2', eye: '#d8f6ff', glow: '#a8c2ff' },
    standingstone: { custom: 'standingstone', fit: 0.7, cloth: '#8c9090', trim: '#5ae8d0', side: '#5c6062', groove: '#3c4244', moss: '#5a7a34', mossL: '#8eae4c', rune: '#4ef0d0', glow: '#7af8e0' },
    pearldragonet: { custom: 'pearldragonet', fit: 0.86, cloth: '#f6f0f2', trim: '#f0c070', pink: '#f6bccc', gold: '#eec070', horn: '#f2dca8', eye: '#5a3a6a', glow: '#ffe8f0', light: '#fff6d8' },
    dreadboar: { custom: 'dreadboar', fit: 0.8, cloth: '#36302b', trim: '#c0302a', ridge: '#141110', tusk: '#efe6cc', scar: '#a87672', hoof: '#151212', eye: '#ff3a2a', snout: '#4a3a38', dust: '#a89a84', crack: '#3a3028', sole: '#5a504a' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
