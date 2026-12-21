// NO ROAD BACK - beasts that used to go about in another's body (2026-12-21): the Giant Crab, the Dune Wurm, the Carrion
// Vulture and the Roc, and the leap of the toads. The Giant Scorpion, Thunderbird, Glass Stag and Cliff Lynx among the foes
// wear drawings made for others, in colours of their own (their kits are in js/figures.js).
// Same space as js/figures.js: body radius 10, facing +x, +y on the right.
(function (root) {
  'use strict';
  const G = root.G;
  if (!G || !G.Fig || !G.Fig.lib) return;
  const CUSTOM = G.Fig.CUSTOM, lib = G.Fig.lib;
  const TAU = lib.TAU, OUT = lib.OUT, mix = lib.mix, lerp = lib.lerp, easeOut = lib.easeOut, smooth = lib.smooth;
  const ell = lib.ell, limb = lib.limb, poly = lib.poly, FS = lib.FS, SV = lib.SV, RS = lib.RS, RT = lib.RT;
  const sin = Math.sin, cos = Math.cos;

  function pen(ctx) { ctx.strokeStyle = OUT; ctx.lineWidth = lib.pw(); }
  function ink(ctx, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); pen(ctx); }
  function faint(ctx, col, w, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ink(ctx, col, w); ctx.globalAlpha = A; }
  function shade(ctx, col, a) { const A = lib.alpha(); ctx.globalAlpha = a * A; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = A; }
  function jab(a, k) { return a < 0 ? 0 : a < k ? easeOut(a / k) : 1 - smooth((a - k) / (1 - k)); }            // a strike: out fast, home slowly
  function rnd(n) { const h = sin(n * 12.9898 + 78.233) * 43758.5453; return h - Math.floor(h); }
  function amount(S) { return S.down ? 0 : Math.min(1, Math.hypot(S.walk, S.bounce)); }                        // 0 standing, 1 on the move

  // ================= the Giant Crab: it scuttles half sideways, and squares up to strike =================
  const TURN = new WeakMap();
  CUSTOM.crab = function (ctx, S) {
    const u = S.u, q = TURN.get(u) || { a: 0, t: S.t }, want = S.down || S.atk >= 0 || S.ready ? 0 : amount(S) * (S.id & 1 ? 1 : -1) * 0.95;
    q.a += (want - q.a) * Math.min(1, Math.max(0, S.t - q.t) * 7); q.t = S.t; TURN.set(u, q);
    SV(ctx); RT(ctx, q.a); CUSTOM.razorcrab(ctx, S); RS(ctx);
  };

  // ================= the Dune Wurm: no legs, a ringed hide, the tail still under the sand =================
  const WX = [], WY = [], WR = [3.4, 4.2, 4.9, 5.4, 5.7, 5.8, 5.8, 5.7, 5.5];
  CUSTOM.wurm = function (ctx, S) {
    const P = S.P, T = S.T, k = S.k, t = S.t, id = S.id, down = S.down, go = amount(S), hit = jab(S.atk, 0.28), wind = S.wind;
    const sand = T(k.sand), sandD = T(mix(k.sand, '#5a3c1c', 0.4)), n = WR.length;
    // the rings push along from the tail: each swells as the wave goes through it, and the whole back bends slowly
    const beat = go > 0 ? S.step * 0.8 : t * 1.5 + id;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1);
      WX[i] = lerp(-12.5, 6.4, q) + q * (hit * 5 - wind * 3) + sin(beat - i * 0.75) * (0.25 + go * 0.55);
      WY[i] = down ? sin(q * 5 + id) * 2.6 : sin(beat * 0.6 - i * 0.55) * (0.9 + go * 1.1) * (1.25 - q * 0.75);
    }
    // the sand it comes up through: a heap that shifts, and clods thrown off to the sides
    ctx.beginPath(); ctx.ellipse(-12.6, WY[0], 6.6, 7, 0, 0, TAU); shade(ctx, sandD, 0.5);
    ell(ctx, -13.4, WY[0], 5.4, 5.8 + sin(beat) * 0.3, sand);
    // the body, ring over ring
    for (let i = 0; i < n; i++) {
      const r = WR[i] * (1 + sin(beat - i * 0.75) * (down ? 0 : 0.035 + go * 0.05)), a = i ? Math.atan2(WY[i] - WY[i - 1], WX[i] - WX[i - 1]) : 0;
      ell(ctx, WX[i], WY[i], 2.9, r, P.cloth, a);
      const c = cos(a), s = sin(a);
      ctx.beginPath(); ctx.ellipse(WX[i] - c * 0.9, WY[i] - s * 0.9, 1.6, r * 0.9, a, Math.PI * 0.6, Math.PI * 1.4); faint(ctx, P.clothD, 0.8, 0.75);
      if (i < n - 1) poly(ctx, [WX[i] + c * 0.9 + s * 1.1, WY[i] + s * 0.9 - c * 1.1, WX[i] - c * 2.5, WY[i] - s * 2.5, WX[i] + c * 0.9 - s * 1.1, WY[i] + s * 0.9 + c * 1.1], P.trim, true);      // the ridge of its back
      for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(WX[i] - s * e * r * 0.72, WY[i] + c * e * r * 0.72, 0.42, 0, TAU); shade(ctx, P.clothD, 0.9); }                                           // breathing holes
    }
    // the near edge of the heap lies over the tail
    ctx.beginPath(); ctx.moveTo(-18, WY[0] - 4.6); ctx.quadraticCurveTo(-11.6, WY[0] - 6, -10.8, WY[0] - 2.4); ctx.quadraticCurveTo(-12.6, WY[0], -10.8, WY[0] + 2.4); ctx.quadraticCurveTo(-11.6, WY[0] + 6, -18, WY[0] + 4.6); ctx.quadraticCurveTo(-20, WY[0], -18, WY[0] - 4.6); ctx.closePath(); FS(ctx, sand);
    ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = -18 + rnd(i + id) * 6, y = WY[0] + (rnd(i * 3 + id) - 0.5) * 8; ctx.moveTo(x + 0.4, y); ctx.arc(x, y, 0.4, 0, TAU); } shade(ctx, sandD, 0.7);
    if (!down && (go > 0.05 || hit > 0.1)) {
      ctx.beginPath();
      for (let i = 0; i < 7; i++) { const p = (t * 1.5 + i / 7 + rnd(i + id)) % 1, e = i & 1 ? 1 : -1, x = -11 - p * 5 + rnd(i * 5) * 3, y = WY[0] + e * (4.6 + p * 6), r = 0.95 * (1 - p); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      shade(ctx, sandD, 0.8);
    }
    // the head: four horn plates round a pit of teeth, that spring apart when it strikes
    const e = n - 1, open = down ? 0.35 : Math.max(0.18 + sin(t * 1.7 + id) * 0.06, wind * 0.55, S.atk >= 0 ? sin(Math.min(1, S.atk * 1.7) * Math.PI) : 0);
    SV(ctx); ctx.translate(WX[e] + 1.6, WY[e]); RT(ctx, Math.atan2(WY[e] - WY[e - 1], WX[e] - WX[e - 1]) * 0.8 + S.look * 0.35);
    ell(ctx, 0, 0, 4, 5.7, P.cloth);
    ell(ctx, 2.4 + open, 0, 1.8 + open * 1.4, 3.2 + open * 1.5, T('#4a1414'));
    ctx.beginPath(); ctx.ellipse(2.9 + open, 0, 1 + open * 0.8, 1.7 + open, 0, 0, TAU); ctx.fillStyle = T('#180606'); ctx.fill();
    ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * 0.2, rx = 1.8 + open * 1.4, ry = 3.1 + open * 1.4; for (const q of [-0.16, 0, 0.16]) ctx[q === -0.16 ? 'moveTo' : 'lineTo'](2.4 + open + cos(a + q) * rx * (q ? 1 : 0.42), sin(a + q) * ry * (q ? 1 : 0.5)); ctx.closePath(); } ctx.fillStyle = T('#fbf2d8'); ctx.fill();
    for (const s of [-1, 1]) {
      SV(ctx); ctx.translate(1.2, s * 3.2); RT(ctx, s * (0.12 + open * 0.7));
      ctx.beginPath(); ctx.moveTo(-2.6, s * 1.6); ctx.quadraticCurveTo(2, s * 3, 6.6, -s * 0.7); ctx.quadraticCurveTo(2.6, s * 0.1, -1.6, -s * 1.1); ctx.closePath(); FS(ctx, P.trim);
      ctx.beginPath(); ctx.moveTo(-1.6, s * 1.2); ctx.quadraticCurveTo(2, s * 1.9, 5, 0); faint(ctx, P.clothD, 0.5, 0.7);
      RS(ctx);
    }
    poly(ctx, [-3.4, -2.4, 1.6 - open * 2, -1.5, 3.4 - open * 2.6, 0, 1.6 - open * 2, 1.5, -3.4, 2.4], P.trim);      // the brow plate
    RS(ctx);
  };

  // ================= great soaring birds: the Carrion Vulture and the Roc =================
  const RAPTOR = {
    vulture: { span: 21, chord: 6.6, tips: 6, rate: 4.2, tail: 5, tl: 6.6, spread: 0.34, bl: 6.2, bw: 3.9 },
    roc: { span: 25, chord: 8, tips: 7, rate: 5, tail: 7, tl: 9.4, spread: 0.5, bl: 7.6, bw: 4.7 },
  };
  CUSTOM.raptor = function (ctx, S) {
    const k = S.k, o = RAPTOR[k.bird], P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, vul = k.bird === 'vulture';
    const hit = jab(S.atk, 0.3), wind = S.wind, dark = P.clothD, pale = P.trim, quillC = T(k.quill);
    // slow, deep beats, with a glide between them. fl: 1 wings down and wide, -1 drawn up and in
    const glide = 0.35 + 0.65 * Math.max(0, sin(t * 0.7 + id)), fl = down ? 0.2 : sin(t * o.rate + id * 1.3) * glide;
    const f = down ? 0.8 : 0.84 + fl * 0.16 - wind * 0.18 + hit * 0.04, back = down ? 3 : (1 - fl) * 1.3 + wind * 3.4 - hit * 2.4;
    ctx.translate(hit * 3.4 - wind * 1.4, 0);
    // the tail: a fan of feathers that steers
    const steer = down ? 0.3 : sin(t * 1.2 + id) * 0.09 + S.look * 0.2, wide = o.spread * (1 + wind * 0.5 + hit * 0.7);
    for (let i = 0; i < o.tail; i++) {
      const j = i % 2 ? o.tail - 1 - (i >> 1) : i >> 1, q = j / (o.tail - 1) * 2 - 1, a = Math.PI + q * wide + steer, len = o.tl * (vul ? 1 - q * q * 0.3 : 1 - q * q * 0.12);
      ell(ctx, -o.bl * 0.6 + cos(a) * len * 0.62, sin(a) * len * 0.62, len * 0.56, 1.35, j % 2 ? dark : P.cloth, a);
    }
    if (!vul) { ctx.beginPath(); ctx.arc(-o.bl * 0.6, 0, o.tl * 0.92, Math.PI - wide + steer, Math.PI + wide + steer); faint(ctx, pale, 1.1, 0.9); }
    // the wings: a plank of coverts, the flight feathers behind, the last of them parted like fingers
    for (const s of [-1, 1]) {
      const sp = o.span * f, x0 = 3.2, wx = x0 + 1 - back * 0.25, tx = x0 - back, wy = s * sp * 0.52, ty = s * sp * 0.78;
      for (let i = 0; i < o.tips; i++) {                    // the fingers: they bend up with the beat
        const q = i / (o.tips - 1), a = s * (Math.PI / 2 + 0.05 + q * 0.95 + back * 0.05 - fl * 0.07 * (1 - q)), len = o.span * f * lerp(0.36, 0.29, q), bx = lerp(tx, tx - o.chord * 0.72, q), byy = lerp(ty, ty - s * sp * 0.06, q);
        ell(ctx, bx + cos(a) * len * 0.5, byy + sin(a) * len * 0.5, len * 0.58, 1.05 + (vul ? 0 : 0.2), quillC, a);
      }
      ctx.beginPath(); ctx.moveTo(x0, s * 1.6);
      ctx.quadraticCurveTo(wx + 2.4, s * sp * 0.3, wx + 0.6, wy); ctx.quadraticCurveTo(tx + 1.8, s * sp * 0.68, tx + 0.4, ty);
      ctx.quadraticCurveTo(tx - o.chord * 0.6, ty + s * 0.6, tx - o.chord, ty - s * sp * 0.05);
      for (let i = 1; i <= 5; i++) { const q = i / 5, y = lerp(ty - s * sp * 0.05, s * 2.2, q), x = lerp(tx - o.chord, x0 - o.chord * 1.12, q) - sin(q * Math.PI) * 0.7; ctx.lineTo(x + 0.9, y + s * sp * 0.05); ctx.lineTo(x, y); }
      ctx.closePath(); FS(ctx, dark);
      ctx.beginPath(); ctx.moveTo(x0 - 0.1, s * 1.9); ctx.quadraticCurveTo(wx + 1.7, s * sp * 0.3, wx + 0.1, wy); ctx.quadraticCurveTo(tx + 1.1, s * sp * 0.68, tx, ty - s * 0.4); ctx.quadraticCurveTo(tx - o.chord * 0.3, s * sp * 0.6, x0 - o.chord * 0.5 - back * 0.3, s * sp * 0.42); ctx.quadraticCurveTo(x0 - o.chord * 0.66, s * sp * 0.2, x0 - o.chord * 0.6, s * 2); ctx.closePath(); ctx.fillStyle = P.cloth; ctx.fill();
      ctx.beginPath(); for (let i = 1; i < 6; i++) { const q = i / 6, y = s * lerp(2.6, sp * 0.72, q); ctx.moveTo(x0 - o.chord * 0.5 - back * 0.4 * q, y); ctx.lineTo(x0 - o.chord * 0.98 - back * q, y + s * 0.5); } faint(ctx, OUT, 0.45, 0.5);
      ctx.beginPath(); ctx.moveTo(x0 - 0.6, s * 3); ctx.quadraticCurveTo(wx + 0.9, s * sp * 0.3, wx - 0.6, wy); faint(ctx, P.clothL, 0.9, 0.7);
    }
    // the talons come forward as it stoops
    if (hit > 0.05 || wind > 0.2) for (const s of [-1, 1]) {
      const fx = 6 + hit * 6 + wind, fy = s * 3.1; limb(ctx, 2, s * 2.2, fx, fy, 1.5, T(k.beak));
      for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + cos(a) * 2.7, fy + sin(a) * 2.7); ink(ctx, OUT, 1.3); ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + cos(a) * 2.4, fy + sin(a) * 2.4); ink(ctx, T(k.beak), 0.7); }
    }
    ell(ctx, -0.8, 0, o.bl, o.bw, P.cloth);
    ctx.beginPath(); for (let x = -o.bl * 0.7; x < o.bl * 0.5; x += 1.9) for (const y of [-1.7, 0, 1.7]) { const xx = x + (y ? 0.9 : 0); ctx.moveTo(xx + 0.5, y - 0.8); ctx.quadraticCurveTo(xx - 0.9, y, xx + 0.5, y + 0.8); } faint(ctx, dark, 0.5, 0.8);
    // the head
    const skin = T(k.head);
    if (vul) {                                               // a bare pink neck out of a ruff, never still, peering down
      ell(ctx, o.bl - 1.7, 0, 2.3, 3.5, pale);
      ctx.beginPath(); for (let i = -3; i <= 3; i++) { const a = i * 0.36; ctx.moveTo(o.bl - 1.7 + cos(a) * 0.8, sin(a) * 2); ctx.lineTo(o.bl - 1.5 + cos(a) * 2.2, sin(a) * 3.3); } faint(ctx, dark, 0.4, 0.6);
      const nx = o.bl + 1.8 + hit * 2.4 - wind * 1.4, ny = down ? 1.6 : S.look * 1.6 + sin(t * 2.1 + id) * 0.35;
      limb(ctx, o.bl - 0.6, 0, nx, ny, 1.9, skin);
      SV(ctx); ctx.translate(nx + 1, ny); RT(ctx, down ? 0.6 : S.look * 0.6);
      ell(ctx, 0, 0, 2, 1.7, skin);
      ctx.beginPath(); ctx.moveTo(1.2, -1); ctx.quadraticCurveTo(4, -0.9, 5, 0.3); ctx.quadraticCurveTo(3.4, 0.9, 1.2, 1); ctx.closePath(); FS(ctx, T(k.beak));
      ctx.beginPath(); ctx.moveTo(3.7, -0.5); ctx.quadraticCurveTo(4.9, -0.2, 5, 0.4); ctx.lineTo(3.9, 0.3); ctx.closePath(); ctx.fillStyle = T('#3a3028'); ctx.fill();
      dotEyes(ctx, S, 0.7, 1.05, 0.38);
      RS(ctx);
    } else {                                                 // an eagle's pale head, the feathers of its neck laid back in points
      const hx = o.bl + 0.4 + hit * 1.2 - wind * 0.8;
      for (const q of [[-0.62, 3.4], [0.62, 3.4], [-0.3, 4.3], [0.3, 4.3], [0, 4.8]]) { const a = Math.PI + q[0], c = cos(a), s = sin(a); poly(ctx, [hx - s * 1.3, c * 1.3, hx + c * q[1] * 1.35, s * q[1] * 1.35, hx + s * 1.3, -c * 1.3], pale); }
      SV(ctx); ctx.translate(hx, 0); RT(ctx, down ? 0.5 : S.look * 0.55);
      ell(ctx, 0, 0, 3.2, 2.9, skin);
      ctx.beginPath(); ctx.moveTo(1.9, -1.5); ctx.quadraticCurveTo(5.4, -1.5, 6.8, 0.6); ctx.quadraticCurveTo(4.6, 1.3, 1.9, 1.5); ctx.closePath(); FS(ctx, T(k.beak));
      ctx.beginPath(); ctx.moveTo(5.1, -0.9); ctx.quadraticCurveTo(6.6, -0.4, 6.8, 0.8); ctx.lineTo(5.3, 0.4); ctx.closePath(); ctx.fillStyle = T('#4a3010'); ctx.fill();
      ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(2.2, s * 1.2); ctx.lineTo(-0.4, s * 2.3); } ink(ctx, dark, 0.8);
      dotEyes(ctx, S, 1, 1.6, 0.52);
      RS(ctx);
    }
  };
  function dotEyes(ctx, S, x, y, r) {
    ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + r, s * y); ctx.arc(x, s * y, r, 0, TAU); } ctx.fillStyle = S.T('#140e0e'); ctx.fill();
    if (!S.down) { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + r * 0.7, s * y - r * 0.3); ctx.arc(x + r * 0.3, s * y - r * 0.3, r * 0.4, 0, TAU); } ctx.fillStyle = '#ffffff'; ctx.fill(); }
  }

  // ================= toads: gathered low, then a real leap, hind legs trailing, and a heavy landing =================
  CUSTOM.toad = function (ctx, S) {
    const P = S.P, T = S.T, t = S.t, id = S.id, down = S.down, go = amount(S);
    const snap = S.atk >= 0 ? (S.atk < 0.3 ? easeOut(S.atk / 0.3) : 1 - smooth((S.atk - 0.3) / 0.7)) : 0, puff = down ? 0 : sin(t * 2.4 + id) * 0.3 + S.wind * 0.6;
    const h = sin(S.step * 0.62), air = go * Math.max(0, h), low = go * Math.max(0, -h), w = Math.max(low, S.wind * 0.7);      // air: off the ground; low: bunched up on it
    const zoom = 1 + air * 0.13, lx = 1 + air * 0.13 - w * 0.1, ly = 1 - air * 0.1 + w * 0.1;
    SV(ctx); ctx.translate(air * 1.6 - w * 0.8, 0); ctx.scale(zoom, zoom);
    for (const s of [-1, 1]) {
      const hx = lerp(-6.2 + w * 1.6, -14, air) - (down ? 3 : 0), hy = s * lerp(10 + w * 0.6, 6, air), kx = lerp(-7.6 + w * 1.2, -9.4, air), ky = s * lerp(7.4 + w, 6.4, air);
      limb(ctx, -3.4, s * 4.6, kx, ky, 3.4, P.clothD); limb(ctx, kx, ky, hx + 1, hy, 2.2, P.clothD); ell(ctx, hx, hy, 3.3, 1.7, P.clothD, air * s * 0.25);
      const fx = lerp(7.2 - w * 0.6, 9.6, air) + (down ? 1.5 : 0), fy = s * lerp(8.4 + w * 0.4, 5.6, air);
      limb(ctx, 3.4, s * 5, fx - 1, fy - s * 0.4, 2.3, P.clothD); ell(ctx, fx, fy, 2.2, 1.5, P.clothD);
    }
    SV(ctx); ctx.scale(lx, ly);
    ell(ctx, -1.4, 0, 7.6, 7.4 + puff, P.cloth);
    ctx.beginPath(); for (const q of [[-4, -3, 1.4], [-2, 3.4, 1.7], [-6, 1.2, 1.1], [1, -4.6, 1.2], [-0.6, 0.2, 1]]) { ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, TAU); } ctx.fillStyle = P.clothD; ctx.fill();
    ell(ctx, 5.4, 0, 4.6, 5.8, P.clothL);
    ell(ctx, 7.6, 0, 2.2, 3.8 + puff, T('#d8e0b0'));                                  // throat
    RS(ctx);
    if (snap > 0) { limb(ctx, 9, 0, 9 + snap * 13, 0, 1.5, T('#e87a8a')); ell(ctx, 9.6 + snap * 13, 0, 1.7, 1.7, T('#e87a8a')); }
    for (const s of [-1, 1]) { ell(ctx, 5.6 * lx, s * 3.9 * ly, 2, 2, P.trim); if (down) { ctx.beginPath(); ctx.moveTo(5 * lx, s * 3.9); ctx.lineTo(7 * lx, s * 3.9); ink(ctx, OUT, 0.7); } else ell(ctx, 6.1 * lx, s * 3.9 * ly, 0.8, 1.3, '#10140c'); }
    RS(ctx);
  };
})(typeof window !== 'undefined' ? window : globalThis);
